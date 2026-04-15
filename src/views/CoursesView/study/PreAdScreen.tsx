import React, { useEffect, useMemo, useState } from 'react';
import type { Subject } from '../../../lib/courseCatalog';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface PreAdScreenProps {
  view: string;
  subject: Subject | null;
  adCountdown: number;
  setAdCountdown: (value: number | ((prev: number) => number)) => void;
  onStart: () => void;
}

export const PreAdScreen: React.FC<PreAdScreenProps> = ({
  view,
  subject,
  adCountdown,
  setAdCountdown,
  onStart,
}) => {
  const adClient = import.meta.env.VITE_ADSENSE_CLIENT || import.meta.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const adSlot = import.meta.env.VITE_ADSENSE_SLOT || import.meta.env.NEXT_PUBLIC_ADSENSE_SLOT;
  const [adBlockDetected, setAdBlockDetected] = useState(false);

  useEffect(() => {
    if (view !== 'pre-ad') return undefined;
    setAdCountdown(6);
    const timer = window.setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [setAdCountdown, view]);

  useEffect(() => {
    if (view !== 'pre-ad' || !adClient || !adSlot) return;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch (_error) {
      // Learning should continue even if ad initialization fails.
    }

    const timeout = window.setTimeout(() => {
      const adElement = document.getElementById('adsbygoogle');
      setAdBlockDetected(!adElement);
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [adClient, adSlot, view]);

  const meta = useMemo(() => {
    if (!subject) return '';
    return `${subject.pages} pages · ${subject.time} · 10 questions · min 7/10 to pass`;
  }, [subject]);

  if (!subject) return null;

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-[rgb(var(--bg-main))] p-6">
      <div className="w-full max-w-lg rounded-[32px] border border-white/10 bg-[rgb(var(--bg-card))] p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] bg-brand/10 text-5xl">{subject.icon}</div>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.3em] text-brand">About to start</p>
        <h2 className="mt-3 font-jakarta text-3xl font-black text-white">{subject.name}</h2>
        <p className="mt-2 text-sm text-gray-400">{meta}</p>

        <div className="mt-8 rounded-[28px] border border-dashed border-white/10 bg-gradient-to-br from-black via-[#121218] to-[#17171f] p-6">
          {adClient && adSlot ? (
            <>
              <ins
                id="adsbygoogle"
                className="adsbygoogle"
                style={{ display: 'block', minHeight: '128px' }}
                data-ad-client={adClient}
                data-ad-slot={adSlot}
                data-ad-format="auto"
                data-full-width-responsive="true"
              />
              <p className="mt-4 text-xs text-gray-500">Ad supports free learning on Vprepare.</p>
            </>
          ) : (
            <>
              <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/5 text-sm font-black uppercase tracking-[0.3em] text-gray-500">
                Configure AdSense client and slot
              </div>
              <p className="mt-4 text-xs text-gray-500">Learning still starts even when ads are not configured.</p>
            </>
          )}
          {adBlockDetected ? (
            <p className="mt-4 text-xs text-amber-300">Please disable ad blocker to support free learning.</p>
          ) : null}
        </div>

        <div className="mt-8 flex justify-center">
          {adCountdown > 0 ? (
            <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-black text-white">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
              <span>{adCountdown}s Starting in...</span>
            </div>
          ) : (
            <button type="button" onClick={onStart} className="rounded-2xl bg-brand px-6 py-3 text-sm font-black text-white">
              Start Reading →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
