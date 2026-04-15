import { createUpiPayout } from '../src/lib/cashfree.mjs';

function randomCode() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

export function registerWalletRoutes({ app, supabaseAdmin, authGuard, getProfile, syncProfile, addTransaction }) {
  app.get('/api/wallet', authGuard, async (req, res) => {
    try {
      const profile = await getProfile(req.user.id);
      const { data: history, error } = await supabaseAdmin
        .from('transactions')
        .select('*')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;

      const totalEarned = history.filter((tx) => tx.points > 0).reduce((sum, tx) => sum + tx.points, 0);
      const totalRedeemed = Math.abs(history.filter((tx) => tx.points < 0).reduce((sum, tx) => sum + tx.points, 0));
      const pendingRedemptions = history.filter((tx) => tx.type === 'redeem' && tx.status === 'pending');
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const thisMonthEarned = history
        .filter((tx) => tx.points > 0 && new Date(tx.created_at) >= monthStart)
        .reduce((sum, tx) => sum + tx.points, 0);

      res.json({
        balance: profile.points ?? 0,
        rupees: Number(((profile.points ?? 0) / 100).toFixed(2)),
        streak_freeze: profile.streak_freeze ?? 0,
        summary: {
          total_earned: totalEarned,
          total_redeemed: totalRedeemed,
          this_month_earned: thisMonthEarned,
          pending_redemptions: pendingRedemptions.length,
        },
        history,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/wallet/buy-freeze', authGuard, async (req, res) => {
    try {
      const profile = await getProfile(req.user.id);
      const points = profile.points ?? 0;
      const currentFreeze = profile.streak_freeze ?? 0;

      if (points < 100) return res.status(400).json({ error: '100 points are required to buy a streak freeze.' });
      if (currentFreeze >= 3) return res.status(400).json({ error: 'Freeze inventory already at the 3-freeze limit.' });

      const nextPoints = points - 100;
      const nextFreeze = currentFreeze + 1;
      await Promise.all([
        syncProfile(req.user.id, {
          points: nextPoints,
          wallet: nextPoints,
          streak_freeze: nextFreeze,
          updated_at: new Date().toISOString(),
        }),
        addTransaction({
          user_id: req.user.id,
          type: 'redeem',
          category: 'freeze_buy',
          points: -100,
          rupees: 1,
          description: 'Purchased one streak freeze.',
          status: 'completed',
        }),
      ]);

      res.json({ points: nextPoints, streak_freeze: nextFreeze });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/wallet/earn-ad-reward', authGuard, async (req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const profile = await getProfile(req.user.id);
      const countQuery = await supabaseAdmin
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', req.user.id)
        .eq('category', 'ad_reward')
        .gte('created_at', today);

      if ((countQuery.count ?? 0) >= 3) {
        return res.status(400).json({ error: 'Max 3 rewarded ads per day reached.' });
      }

      const nextPoints = (profile.points ?? 0) + 50;
      await Promise.all([
        syncProfile(req.user.id, {
          points: nextPoints,
          wallet: nextPoints,
          updated_at: new Date().toISOString(),
        }),
        addTransaction({
          user_id: req.user.id,
          type: 'earn',
          category: 'ad_reward',
          points: 50,
          rupees: 0.5,
          description: 'Rewarded ad completed.',
          status: 'completed',
        }),
        supabaseAdmin.from('ad_views').insert({
          user_id: req.user.id,
          ad_type: 'rewarded',
          pts_earned: 50,
        }),
      ]);

      res.json({ points: nextPoints, earned: 50 });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/wallet/redeem/voucher', authGuard, async (req, res) => {
    try {
      const { points } = req.body;
      const profile = await getProfile(req.user.id);
      const balance = profile.points ?? 0;
      if (points < 300) return res.status(400).json({ error: 'Voucher redeem minimum is 300 points.' });
      if (balance < points) return res.status(400).json({ error: 'Insufficient points.' });

      const code = `VPR-${randomCode()}`;
      const nextPoints = balance - points;
      await Promise.all([
        syncProfile(req.user.id, {
          points: nextPoints,
          wallet: nextPoints,
          updated_at: new Date().toISOString(),
        }),
        addTransaction({
          user_id: req.user.id,
          type: 'redeem',
          category: 'voucher_redeem',
          points: -Math.abs(points),
          rupees: Number((points / 100).toFixed(2)),
          description: 'Voucher redemption generated.',
          status: 'completed',
          reference: code,
        }),
      ]);

      res.json({ code, points: nextPoints });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/wallet/redeem/upi', authGuard, async (req, res) => {
    try {
      const { points, upi_id, beneficiary_name } = req.body;
      const profile = await getProfile(req.user.id);
      const balance = profile.points ?? 0;

      if (balance < points) return res.status(400).json({ error: 'Insufficient points.' });
      if (points < 1000) return res.status(400).json({ error: 'Minimum UPI redeem is 1000 points.' });
      if (!profile.kyc_verified) return res.status(400).json({ error: 'KYC is required before UPI redemption.' });

      const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
      const recentRedeem = await supabaseAdmin
        .from('transactions')
        .select('*', { head: true, count: 'exact' })
        .eq('user_id', req.user.id)
        .eq('category', 'upi_redeem')
        .gte('created_at', oneDayAgo);

      if ((recentRedeem.count ?? 0) >= 1) {
        return res.status(400).json({ error: 'Only one UPI redeem is allowed every 24 hours.' });
      }

      const rupees = points / 100;
      const beneficiaryId = `VPR_${req.user.id}_${Date.now()}`;
      const transferId = `VPR_${Date.now()}`;
      const payout = await createUpiPayout({
        beneId: beneficiaryId,
        amount: rupees,
        transferId,
        upi: upi_id,
        name: beneficiary_name,
        remarks: 'Vprepare V-Coins Redemption',
      });

      const nextPoints = balance - points;
      await Promise.all([
        syncProfile(req.user.id, {
          points: nextPoints,
          wallet: nextPoints,
          updated_at: new Date().toISOString(),
        }),
        addTransaction({
          user_id: req.user.id,
          type: 'redeem',
          category: 'upi_redeem',
          points: -Math.abs(points),
          rupees: Number(rupees.toFixed(2)),
          description: `UPI payout requested for ${upi_id}.`,
          status: 'pending',
          reference: payout.reference ?? transferId,
        }),
      ]);

      res.json({ status: 'pending', reference: payout.reference ?? transferId, balance: nextPoints });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
}
