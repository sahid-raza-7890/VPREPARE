import React, { useMemo, useState } from 'react';
import { apiRequest } from '../../lib/api-client';
import { useWalletData } from '../../hooks/useWalletData';
import { useAuth } from '../../hooks/useAuth';
import { useUserStore } from '../../store/userStore';

declare global {
  interface Window {
    __adzone?: Array<{ id: string }>;
    onAdComplete?: () => void | Promise<void>;
  }
}

const PAGE_SIZE = 20;

export function RewardsView() {
  const { profile, refreshProfile } = useAuth();
  const { wallet, isLoading, error, refresh } = useWalletData();
  const { currentPoints } = useUserStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'redeem'>('overview');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [redeemMode, setRedeemMode] = useState<'upi' | 'voucher' | 'freeze'>('upi');
  const [upiId, setUpiId] = useState('');
  const [beneficiaryName, setBeneficiaryName] = useState(profile?.kyc_name ?? '');
  const [redeemPoints, setRedeemPoints] = useState(1000);
  const [actionState, setActionState] = useState<{ busy: boolean; message: string; error: string }>({
    busy: false,
    message: '',
    error: '',
  });
  const propellerZone = import.meta.env.VITE_PROPELLER_ZONE || import.meta.env.NEXT_PUBLIC_PROPELLER_ZONE;

  const categories = useMemo(() => {
    const values = new Set((wallet?.history ?? []).map((item) => item.category));
    return ['all', ...values];
  }, [wallet?.history]);

  const filteredHistory = useMemo(() => {
    const history = wallet?.history ?? [];
    return categoryFilter === 'all' ? history : history.filter((item) => item.category === categoryFilter);
  }, [wallet?.history, categoryFilter]);

  const pagedHistory = filteredHistory.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageCount = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE));

  async function runAction(action: () => Promise<string>) {
    setActionState({ busy: true, message: '', error: '' });
    try {
      const message = await action();
      setActionState({ busy: false, message, error: '' });
      await Promise.all([refresh(), refreshProfile()]);
    } catch (nextError) {
      setActionState({
        busy: false,
        message: '',
        error: nextError instanceof Error ? nextError.message : 'Request failed.',
      });
    }
  }

  if (isLoading) {
    return <div className="text-sm text-gray-400">Loading wallet...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.25em] text-emerald-300">Wallet</p>
            <h2 className="mt-2 text-3xl font-black text-white">V-Coins</h2>
            <p className="mt-2 text-sm text-gray-400">Balance, history, redemptions, and streak freeze purchases are now served by the backend.</p>
          </div>
          <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-500/10 px-5 py-4">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-200">Balance</p>
            <p className="mt-2 text-4xl font-black text-white">{currentPoints.toLocaleString()}</p>
            <p className="mt-1 text-sm text-emerald-300">≈ ₹{(currentPoints * 0.1).toFixed(2)}</p>
          </div>
        </div>
      </div>

      {error ? <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
      {actionState.error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{actionState.error}</div>
      ) : null}
      {actionState.message ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{actionState.message}</div>
      ) : null}

      <div className="flex gap-2 overflow-x-auto">
        {(['overview', 'history', 'redeem'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-[0.2em] ${
              activeTab === tab ? 'bg-emerald-400 text-slate-950' : 'border border-white/10 bg-white/5 text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'overview' ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total earned" value={wallet?.summary.total_earned ?? 0} />
            <StatCard label="Total redeemed" value={wallet?.summary.total_redeemed ?? 0} />
            <StatCard label="This month" value={wallet?.summary.this_month_earned ?? 0} />
            <StatCard label="Pending" value={wallet?.summary.pending_redemptions ?? 0} />
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">Rewarded ads</p>
                <h3 className="mt-2 text-xl font-black text-white">Watch a rewarded ad for +50 points</h3>
                <p className="mt-2 text-sm text-gray-400">Server-side capped at 3 rewarded ads per day.</p>
              </div>
              <ActionButton
                busy={actionState.busy}
                onClick={() =>
                  runAction(async () => {
                    if (!propellerZone) {
                      const payload = await apiRequest<{ earned: number }>('/api/wallet/earn-ad-reward', {
                        method: 'POST',
                        body: JSON.stringify({ fallback: true }),
                      });
                      return `Rewarded ad fallback granted. +${payload.earned} points.`;
                    }

                    return new Promise<string>((resolve, reject) => {
                      window.__adzone = window.__adzone || [];
                      window.__adzone.push({ id: propellerZone });
                      window.onAdComplete = async () => {
                        try {
                          const payload = await apiRequest<{ earned: number }>('/api/wallet/earn-ad-reward', {
                            method: 'POST',
                            body: JSON.stringify({ zone: propellerZone }),
                          });
                          resolve(`Rewarded ad complete. +${payload.earned} points.`);
                        } catch (error) {
                          reject(error);
                        } finally {
                          window.onAdComplete = undefined;
                        }
                      };

                      window.setTimeout(() => {
                        if (window.onAdComplete) {
                          Promise.resolve(window.onAdComplete()).catch(reject);
                        }
                      }, 1200);
                    });
                  })
                }
              >
                Watch rewarded ad
              </ActionButton>
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === 'history' ? (
        <div className="rounded-[2rem] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">Transactions</p>
              <h3 className="mt-2 text-xl font-black text-white">Newest first</h3>
            </div>
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === 'all' ? 'All categories' : category}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6 space-y-3">
            {pagedHistory.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-white">{item.description}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    {item.category} • {new Date(item.created_at).toLocaleString()} • {item.status}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-lg font-black ${item.points >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {item.points >= 0 ? '+' : ''}
                    {item.points}
                  </p>
                  <p className="text-xs text-gray-500">₹{Number(item.rupees ?? 0).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-black uppercase tracking-[0.2em] text-white"
            >
              Prev
            </button>
            <p className="text-sm text-gray-400">
              Page {page} of {pageCount}
            </p>
            <button
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-black uppercase tracking-[0.2em] text-white"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      {activeTab === 'redeem' ? (
        <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[2rem] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">Redeem modes</p>
            <div className="mt-4 space-y-3">
              <RedeemModeButton current={redeemMode} value="upi" onClick={setRedeemMode} label="UPI payout" />
              <RedeemModeButton current={redeemMode} value="voucher" onClick={setRedeemMode} label="Voucher code" />
              <RedeemModeButton current={redeemMode} value="freeze" onClick={setRedeemMode} label="Buy streak freeze" />
            </div>
            <div className="mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-4 text-sm text-cyan-100">
              <p className="font-bold">KYC status</p>
              <p className="mt-2">{profile?.kyc_verified ? 'Verified for UPI redemptions.' : 'UPI redemption requires KYC first.'}</p>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
            {redeemMode === 'upi' ? (
              <div className="space-y-4">
                <h3 className="text-xl font-black text-white">Request UPI payout</h3>
                <p className="text-sm text-gray-400">Minimum 1000 points. One payout request every 24 hours.</p>
                <label className="block">
                  <span className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-gray-500">UPI ID</span>
                  <input value={upiId} onChange={(e) => setUpiId(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white" />
                </label>
                <label className="block">
                  <span className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-gray-500">Account holder</span>
                  <input
                    value={beneficiaryName}
                    onChange={(e) => setBeneficiaryName(e.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-gray-500">Points</span>
                  <input
                    type="range"
                    min={1000}
                    max={Math.max(1000, wallet?.balance ?? 1000)}
                    step={100}
                    value={redeemPoints}
                    onChange={(e) => setRedeemPoints(Number(e.target.value))}
                    className="w-full"
                  />
                  <p className="mt-2 text-sm text-gray-300">
                    {redeemPoints} points = ₹{(redeemPoints / 100).toFixed(2)} to {upiId || 'your UPI ID'}
                  </p>
                </label>
                <ActionButton
                  busy={actionState.busy}
                  onClick={() =>
                    runAction(async () => {
                      const result = await apiRequest<{ reference: string }>('/api/wallet/redeem/upi', {
                        method: 'POST',
                        body: JSON.stringify({
                          points: redeemPoints,
                          upi_id: upiId,
                          beneficiary_name: beneficiaryName,
                        }),
                      });
                      return `UPI payout requested. Reference: ${result.reference}`;
                    })
                  }
                >
                  Request payout
                </ActionButton>
              </div>
            ) : null}

            {redeemMode === 'voucher' ? (
              <div className="space-y-4">
                <h3 className="text-xl font-black text-white">Generate voucher</h3>
                <p className="text-sm text-gray-400">Minimum 300 points. Voucher is created instantly and stored in transactions.</p>
                <label className="block">
                  <span className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-gray-500">Points</span>
                  <input
                    type="number"
                    min={300}
                    step={100}
                    value={redeemPoints}
                    onChange={(e) => setRedeemPoints(Number(e.target.value))}
                    className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white"
                  />
                </label>
                <ActionButton
                  busy={actionState.busy}
                  onClick={() =>
                    runAction(async () => {
                      const result = await apiRequest<{ code: string }>('/api/wallet/redeem/voucher', {
                        method: 'POST',
                        body: JSON.stringify({ points: redeemPoints }),
                      });
                      return `Voucher created: ${result.code}`;
                    })
                  }
                >
                  Generate voucher
                </ActionButton>
              </div>
            ) : null}

            {redeemMode === 'freeze' ? (
              <div className="space-y-4">
                <h3 className="text-xl font-black text-white">Buy streak freeze</h3>
                <p className="text-sm text-gray-400">100 points per freeze. You can hold up to 3 freezes at once.</p>
                <p className="rounded-2xl border border-cyan-400/20 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-100">
                  Current freeze inventory: {wallet?.streak_freeze ?? 0}
                </p>
                <ActionButton
                  busy={actionState.busy}
                  onClick={() =>
                    runAction(async () => {
                      const result = await apiRequest<{ streak_freeze: number }>('/api/wallet/buy-freeze', {
                        method: 'POST',
                        body: JSON.stringify({}),
                      });
                      return `Freeze purchased. You now have ${result.streak_freeze} freeze(s).`;
                    })
                  }
                >
                  Buy freeze
                </ActionButton>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))] p-5">
      <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">{label}</p>
      <p className="mt-3 text-3xl font-black text-white">{value.toLocaleString()}</p>
    </div>
  );
}

function RedeemModeButton({
  current,
  value,
  onClick,
  label,
}: {
  current: string;
  value: 'upi' | 'voucher' | 'freeze';
  onClick: (value: 'upi' | 'voucher' | 'freeze') => void;
  label: string;
}) {
  return (
    <button
      onClick={() => onClick(value)}
      className={`w-full rounded-2xl px-4 py-4 text-left text-sm font-black uppercase tracking-[0.15em] ${
        current === value ? 'bg-emerald-400 text-slate-950' : 'border border-white/10 bg-white/5 text-white'
      }`}
    >
      {label}
    </button>
  );
}

function ActionButton({
  busy,
  onClick,
  children,
}: {
  busy: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-4 text-sm font-black uppercase tracking-[0.2em] text-slate-950 disabled:opacity-60"
    >
      {busy ? 'Working...' : children}
    </button>
  );
}
