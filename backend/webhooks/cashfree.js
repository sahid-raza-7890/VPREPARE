import crypto from 'node:crypto';

function verifyCashfreeSignature(rawBody, signature) {
  const secret = process.env.CASHFREE_WEBHOOK_SECRET;
  if (!secret) return true;
  if (!signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody || '').digest('base64');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export function registerCashfreeWebhook({ app, supabaseAdmin, getProfile, syncProfile }) {
  app.post('/api/webhooks/cashfree', async (req, res) => {
    try {
      const signature = req.headers['x-webhook-signature'] || req.headers['x-cashfree-signature'];
      if (!verifyCashfreeSignature(req.rawBody, typeof signature === 'string' ? signature : '')) {
        return res.status(401).json({ error: 'Invalid webhook signature.' });
      }

      const reference = req.body?.transfer?.transferId || req.body?.data?.transfer_id || req.body?.referenceId;
      const status = req.body?.transfer?.status || req.body?.data?.transfer_status || req.body?.status;

      if (!reference || !status) {
        return res.status(400).json({ error: 'Invalid webhook payload.' });
      }

      const transactionQuery = await supabaseAdmin.from('transactions').select('*').eq('reference', reference).maybeSingle();
      if (transactionQuery.error || !transactionQuery.data) {
        return res.status(404).json({ error: 'Transaction not found.' });
      }

      const transaction = transactionQuery.data;
      if (status === 'SUCCESS') {
        await supabaseAdmin.from('transactions').update({ status: 'completed' }).eq('id', transaction.id);
      } else if (status === 'FAILED') {
        const profile = await getProfile(transaction.user_id);
        const refundedBalance = (profile.points ?? 0) + Math.abs(transaction.points);
        await Promise.all([
          supabaseAdmin.from('transactions').update({ status: 'failed' }).eq('id', transaction.id),
          syncProfile(transaction.user_id, {
            points: refundedBalance,
            wallet: refundedBalance,
            updated_at: new Date().toISOString(),
          }),
        ]);
      }

      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
}
