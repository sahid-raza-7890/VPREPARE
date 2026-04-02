import React, { useState } from 'react';
import { WALLET_LEDGER, GLOBAL_PAYOUTS, STORE_ITEMS } from '../../lib/constants';
import { useUserStore } from '../../store/userStore'; // ⬅️ The Vault!

export const RewardsView: React.FC = () => {
  // 🟢 Pulling directly from the Vault! No props needed.
  const { currentPoints, pointValueINR, deductPoints, addPoints } = useUserStore();

  const [storeFilter, setStoreFilter] = useState('All Items');
  const [dailyClaimed, setDailyClaimed] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState('upi');
  const [withdrawId, setWithdrawId] = useState('');
  const [withdrawSuccess, setWithdrawSuccess] = useState(false);

  const handleWithdrawSubmit = () => {
    if (!withdrawAmount || Number(withdrawAmount) > currentPoints || !withdrawId) return;
    setWithdrawSuccess(true);
    setTimeout(() => { 
      setShowWithdrawModal(false); 
      setWithdrawSuccess(false); 
      deductPoints(Number(withdrawAmount)); // ⬅️ Store Action
      setWithdrawAmount(''); 
      setWithdrawId(''); 
    }, 3000);
  };

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full h-full flex flex-col pb-20 pt-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-black font-jakarta text-white mb-2 tracking-tight">V-Rewards Vault</h2>
          <p className="text-gray-400 text-sm font-medium">Convert your knowledge into real cash or exclusive digital items.</p>
        </div>
      </div>

      {/* ── HERO BANNER: Premium Balance Card & Actions ── */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-8 mb-10">
        <div className="w-full lg:w-1/2 relative p-[1px] rounded-[2.5rem] bg-gradient-to-br from-white/20 via-transparent to-white/5 overflow-hidden group shadow-2xl">
          <div className="absolute inset-0 bg-[#0A0A0A] rounded-[2.5rem] z-0"></div>
          {/* Metallic Sheen */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent skew-x-12 translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-1000 z-10"></div>
          {/* Subtle Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] z-10 pointer-events-none"></div>

          <div className="relative z-20 p-8 md:p-10 flex flex-col justify-between h-[230px]">
             <div className="flex justify-between items-start">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2">
                   <span className="w-2 h-2 rounded-full bg-brand animate-pulse shadow-[0_0_10px_rgba(var(--brand-rgb),0.8)]"></span>
                   Vault Balance
                </span>
                <span className="text-brand font-black italic text-sm border border-brand/30 bg-brand/10 px-2.5 py-0.5 rounded shadow-sm opacity-80 backdrop-blur-md">VP</span>
             </div>
             
             <div>
                <p className="text-5xl md:text-7xl font-black text-white font-jakarta tracking-tighter drop-shadow-md">
                  {currentPoints.toLocaleString()}<span className="text-xl md:text-2xl text-brand ml-2 tracking-normal font-bold">PTS</span>
                </p>
                <p className="text-xs font-bold text-[#22c55e] mt-2 tracking-widest uppercase">
                  ≈ ₹{(currentPoints * pointValueINR).toFixed(0)} INR
                </p>
             </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-1/2 relative z-10">
          <button 
            onClick={() => { setDailyClaimed(true); if (!dailyClaimed) { addPoints(15); alert("Daily Bonus Claimed! +15 PTS"); } }} 
            className={`w-full sm:w-auto px-6 py-4 min-h-[44px] rounded-xl flex items-center justify-center gap-3 transition-all border font-black uppercase tracking-widest text-xs ${dailyClaimed ? 'bg-[#22c55e]/10 border-[#22c55e]/20 text-[#22c55e] cursor-not-allowed' : 'bg-[rgb(var(--bg-main))] border-white/10 hover:border-brand/50 hover:bg-brand/10 text-white shadow-md'}`}
          >
            {dailyClaimed ? '✓ Claimed' : '🎁 Daily Bonus'}
          </button>
          
          <button 
            onClick={() => setShowWithdrawModal(true)} 
            className="w-full sm:w-auto px-8 py-4 min-h-[44px] rounded-xl font-black uppercase tracking-widest text-xs transition-all flex justify-center items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] transform-gpu hover:-translate-y-0.5"
          >
             Withdraw Cash
            <svg className="w-4 h-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </button>
        </div>
      </div>

      {/* ── DATA ROW: Ledger & Payouts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        {/* Recent Ledger */}
        <div className="lg:col-span-2 bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-6 md:p-8 shadow-xl flex flex-col h-[350px] hover:border-white/20 transition-all duration-300">
          <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-6">Recent Ledger</h3>
          <div className="flex flex-col flex-1 overflow-y-auto pr-2 space-y-3 scrollbar-hide">
            {WALLET_LEDGER.map(tx => (
              <div key={tx.id} className="bg-white/[0.02] border border-white/5 rounded-xl p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-[rgb(var(--bg-main))] border border-white/5 flex items-center justify-center text-lg shrink-0">{tx.icon}</div>
                  <div>
                     <h4 className="text-white font-bold text-sm leading-tight">{tx.title}</h4>
                     <p className="text-[10px] text-gray-500 font-medium mt-1">{tx.date}</p>
                  </div>
                </div>
                <span className={`text-base font-black font-jakarta ${tx.color}`}>{tx.amount}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Live Payouts */}
        <div className="lg:col-span-1 bg-[rgb(var(--bg-card))] border border-[#22c55e]/20 rounded-2xl p-6 shadow-[inset_0_0_30px_rgba(34,197,94,0.05)] flex flex-col h-[350px] relative overflow-hidden hover:border-[#22c55e]/30 transition-all duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#22c55e]/10 blur-[50px] rounded-full pointer-events-none"></div>
          <div className="flex items-center gap-2 mb-6">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22c55e] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#22c55e]"></span>
            </span>
            <h3 className="text-xs font-black text-[#22c55e] uppercase tracking-widest">Live Payouts</h3>
          </div>
          <div className="flex-1 overflow-hidden relative">
            <div className="absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[rgb(var(--bg-card))] to-transparent z-10"></div>
            <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[rgb(var(--bg-card))] to-transparent z-10"></div>
            <div className="flex flex-col gap-3 animate-scroll-up hover:[animation-play-state:paused]">
              {[...GLOBAL_PAYOUTS, ...GLOBAL_PAYOUTS].map((payout, index) => (
                <div key={index} className="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex items-center justify-between hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[rgb(var(--bg-main))] flex items-center justify-center text-xs font-bold text-gray-400 shrink-0">{payout.user.charAt(0)}</div>
                    <div>
                      <p className="text-xs font-bold text-white leading-tight">{payout.user}</p>
                      <p className="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">via {payout.method} • {payout.time}</p>
                    </div>
                  </div>
                  <span className="text-sm font-black text-[#22c55e]">{payout.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Reward Store */}
      <div className="bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-6 lg:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
          <div><h3 className="text-xl font-black text-white font-jakarta mb-1">Reward Store</h3><p className="text-xs text-gray-400 font-medium">Exchange your hard-earned points for exclusive digital benefits.</p></div>
          <div className="flex gap-2 w-full sm:w-auto overflow-x-auto scrollbar-hide">
            {['All Items', 'Mystery', 'Utilities', 'Cosmetics', 'Content Unlock'].map(filter => (
              <button key={filter} onClick={() => setStoreFilter(filter)} className={`whitespace-nowrap px-4 py-2 min-h-[44px] rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${storeFilter === filter ? 'bg-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.3)]' : 'bg-[#0A0A0A] text-gray-500 hover:text-white border border-white/5'}`}>{filter}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {STORE_ITEMS.map(item => (
            <div key={item.id} className="bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-2 flex flex-col group hover:border-white/20 transition-all duration-300 shadow-lg relative overflow-hidden">
              {item.category === 'Mystery' && <div className="absolute top-4 right-4 bg-red-500/10 border border-red-500/30 text-red-500 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded shadow-sm z-20">Hot</div>}
              <div className={`w-full h-32 rounded-xl bg-gradient-to-br ${item.bg} flex items-center justify-center text-4xl mb-4 relative`}>
                 <div className="absolute inset-0 bg-black/10"></div>
                 <span className="relative z-10 opacity-90">{item.icon}</span>
                 <span className="absolute bottom-3 left-3 bg-black/40 backdrop-blur-md px-2 py-1 rounded text-[9px] font-black text-white/80 uppercase tracking-widest border border-white/5">{item.category}</span>
              </div>
              <div className="px-3 pb-3 flex-1 flex flex-col">
                 <h4 className="text-white font-bold text-base mb-1.5">{item.title}</h4>
                 <p className="text-[11px] text-gray-400 font-medium leading-relaxed mb-6">{item.desc}</p>
                 <button 
                  onClick={() => {
                    if (currentPoints >= item.price) {
                      deductPoints(item.price);
                      alert(`${item.title} purchased successfully!`);
                    } else {
                      alert("Not enough points!");
                    }
                  }}
                  className="w-full mt-auto bg-white/5 hover:bg-brand border border-white/10 hover:border-transparent text-white font-black text-xs py-3 rounded-xl transition-all shadow-sm group-hover:shadow-[0_4px_20px_rgba(var(--brand-rgb),0.3)] flex justify-center items-center uppercase tracking-widest">
                    {item.price} PTS
                 </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 💸 WITHDRAW REAL MONEY MODAL */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => !withdrawSuccess && setShowWithdrawModal(false)}></div>
          <div className="relative bg-[#0A0A0A] border border-white/10 rounded-[2.5rem] p-8 w-full max-w-md shadow-[0_30px_60px_rgba(0,0,0,0.8)] animate-modal overflow-hidden">
            {!withdrawSuccess ? (
              <>
                <button onClick={() => setShowWithdrawModal(false)} className="absolute top-6 right-6 text-gray-500 hover:text-white bg-white/5 p-2 rounded-full transition-colors"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>
                <h3 className="text-2xl font-black text-white font-jakarta mb-1">Withdraw Cash</h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">Rate: 10 PTS = ₹1.00 INR</p>
                <div className="bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-5 mb-6">
                  <div className="flex justify-between items-center mb-2"><span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Withdraw Amount</span><button onClick={() => setWithdrawAmount(currentPoints.toString())} className="text-[10px] font-bold text-brand bg-brand/10 border border-brand/20 px-2 py-1 rounded transition-colors hover:bg-brand/20">MAX</button></div>
                  <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-4"><input type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} placeholder="0" className="w-full bg-transparent text-4xl font-black text-white font-jakarta focus:outline-none placeholder:text-gray-800" /><span className="text-xl font-bold text-gray-500">PTS</span></div>
                  <div className="flex justify-between items-center"><span className="text-xs font-bold text-gray-500">You will receive:</span><span className="text-xl font-black text-[#22c55e]">₹{(Number(withdrawAmount) * pointValueINR || 0).toFixed(2)}</span></div>
                </div>
                <div className="mb-8">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3 block">Payout Method</span>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <button onClick={() => setWithdrawMethod('upi')} className={`p-3 rounded-xl border text-xs font-black uppercase tracking-widest flex flex-col items-center gap-2 transition-all ${withdrawMethod === 'upi' ? 'bg-[#22c55e]/10 border-[#22c55e] text-[#22c55e]' : 'bg-[rgb(var(--bg-card))] border-white/5 text-gray-500 hover:text-white hover:border-white/20'}`}><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>UPI</button>
                    <button onClick={() => setWithdrawMethod('bank')} className={`p-3 rounded-xl border text-xs font-black uppercase tracking-widest flex flex-col items-center gap-2 transition-all ${withdrawMethod === 'bank' ? 'bg-[#22c55e]/10 border-[#22c55e] text-[#22c55e]' : 'bg-[rgb(var(--bg-card))] border-white/5 text-gray-500 hover:text-white hover:border-white/20'}`}><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>Bank</button>
                  </div>
                  <div className="relative"><input type="text" value={withdrawId} onChange={(e) => setWithdrawId(e.target.value)} placeholder={withdrawMethod === 'upi' ? 'Enter UPI ID (e.g. ravi@ybl)' : 'Enter Account Number'} className="w-full bg-[rgb(var(--bg-card))] border border-white/10 rounded-xl px-4 py-3.5 text-sm text-white font-medium focus:outline-none focus:border-[#22c55e] transition-all placeholder:text-gray-600" /></div>
                </div>
                <button onClick={handleWithdrawSubmit} disabled={!withdrawAmount || Number(withdrawAmount) === 0 || Number(withdrawAmount) > currentPoints || !withdrawId} className={`w-full py-4 rounded-xl font-black uppercase tracking-widest text-sm transition-all ${(!withdrawAmount || Number(withdrawAmount) === 0 || Number(withdrawAmount) > currentPoints || !withdrawId) ? 'bg-[rgb(var(--bg-card))] text-gray-600 border border-white/5 cursor-not-allowed' : 'bg-[#22c55e] text-white shadow-[0_0_20px_rgba(34,197,94,0.4)] hover:bg-[#16a34a] hover:scale-[1.02]'}`}>
                  {Number(withdrawAmount) > currentPoints ? 'Insufficient Funds' : 'Confirm Transfer'}
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center animate-[slide-up-fade_0.3s_ease-out]">
                <div className="w-20 h-20 bg-[#22c55e]/20 rounded-full flex items-center justify-center text-[#22c55e] mb-6 shadow-[0_0_30px_rgba(34,197,94,0.4)]"><svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg></div>
                <h3 className="text-2xl font-black text-white font-jakarta mb-2">Funds Sent!</h3>
                <p className="text-sm text-gray-400 mb-8 leading-relaxed"><strong className="text-white">₹{(Number(withdrawAmount) * pointValueINR).toFixed(2)}</strong> is being processed to your {withdrawMethod === 'upi' ? 'UPI' : 'Bank'} account.<br /><span className="text-[10px] text-gray-500 mt-2 block">Transaction ID: TXN-{Math.floor(Math.random() * 1000000)}</span></p>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest animate-pulse">Closing automatically...</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};