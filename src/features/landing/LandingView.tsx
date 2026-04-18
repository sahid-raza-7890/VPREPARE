import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BrainCircuit, CreditCard, Flame, GraduationCap, IndianRupee, ShieldCheck, Sparkles, Target, Trophy, WalletCards } from 'lucide-react';

interface LandingViewProps {
  onGetStarted: () => void;
}

type RevealKey = 'hero' | 'steps' | 'earn' | 'features' | 'cta';

const LOGO = (
  <span className="font-jakarta text-3xl font-black tracking-tight">
    <span style={{ color: '#3B82F6' }}>V</span>
    <span style={{ color: '#F97316' }}>prepa</span>
    <span style={{ color: '#10B981' }}>R</span>
    <span style={{ color: '#F97316' }}>e</span>
  </span>
);

const steps = [
  {
    number: '01',
    icon: '📚',
    title: 'Choose Your Course',
    description:
      'Browse courses from Class 1 to Professional degrees. School, Intermediate, B.Tech, MBBS, Law — everything in one place. Select your subject and enroll free.',
    visual: (
      <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-white">B.Tech DSA</p>
            <p className="text-xs text-gray-500">Semester 3 • 124 lessons</p>
          </div>
          <span className="rounded-full bg-[rgba(var(--brand-rgb),0.18)] px-3 py-1 text-xs font-bold text-[var(--brand)]">Free</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-gray-400">
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">School</div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">MBBS</div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">Law</div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">MBA</div>
        </div>
      </div>
    ),
  },
  {
    number: '02',
    icon: '📖',
    title: 'Watch Ad, Then Study',
    description:
      "A short 15-second ad plays before your lesson begins. This is how the platform stays free for you. Then study at your own pace — our camera verifies you're present. No faking allowed.",
    visual: (
      <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>Rewarded ad</span>
          <span>00:15</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-[var(--brand)] to-[#3B82F6]" />
        </div>
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-sm font-bold text-white">Reading Screen</p>
          <p className="mt-2 text-xs leading-5 text-gray-400">Presence camera active • Focus tracking running</p>
        </div>
      </div>
    ),
  },
  {
    number: '03',
    icon: '🎯',
    title: 'Prove You Learned',
    description:
      "After reading, take a 10-question quiz. Score 7/10 or higher to pass. This is the 'Proof of Learning' — we only pay you if you actually understood the topic. Anti-cheat system active during quiz.",
    visual: (
      <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm font-bold text-white">Topic Quiz</p>
            <p className="text-xs text-gray-500">10 questions • live proctoring</p>
          </div>
          <span className="font-jakarta text-2xl font-black text-emerald-400">8/10</span>
        </div>
        <div className="mt-4 grid grid-cols-5 gap-2">
          {[1, 1, 1, 1, 0].map((passed, index) => (
            <div key={index} className={`h-9 rounded-xl ${passed ? 'bg-emerald-500/20' : 'bg-white/5'} border border-white/10`} />
          ))}
        </div>
      </div>
    ),
  },
  {
    number: '04',
    icon: '💰',
    title: 'Earn & Withdraw',
    description:
      'Pass the quiz → earn V-Coins instantly. 100 points = ₹1. Redeem directly to your UPI account (min ₹10) or get gift vouchers (min ₹3). Your learning, your earnings.',
    visual: (
      <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-white">Wallet balance</p>
            <p className="text-xs text-gray-500">2,450 pts = ₹24.50</p>
          </div>
          <IndianRupee className="h-5 w-5 text-emerald-400" />
        </div>
        <button className="mt-4 w-full rounded-xl bg-emerald-500/20 px-3 py-3 text-sm font-bold text-emerald-300">Withdraw to UPI</button>
      </div>
    ),
  },
];

const earnRows = [
  ['📝 Quiz Pass (7+/10)', '+150 pts'],
  ['🎯 Perfect Score (10/10)', '+200 pts'],
  ['🔥 Daily Streak Bonus', 'up to +200'],
  ['🔄 Day 1 Revision', '+80 pts'],
  ['🔄 Day 3 Revision', '+120 pts'],
  ['🔄 Day 7 Revision', '+200 pts'],
  ['📺 Watch Rewarded Ad', '+50 pts'],
  ['⚔️ Arena Win', '+wager×2'],
  ['📖 StoryBook Reading (1hr)', '+60 pts'],
];

const features = [
  {
    title: 'Full Syllabus Coverage',
    description: 'School Class 1–10, Intermediate (MPC/BiPC/CEC), B.Tech, MBBS, Law, MBA, MCA and more',
    icon: GraduationCap,
    color: 'bg-blue-500/15 text-blue-300',
  },
  {
    title: 'Proof of Learning',
    description: 'Camera presence check + Anti-cheat quiz system. Only genuine learners earn. No shortcuts.',
    icon: ShieldCheck,
    color: 'bg-[rgba(var(--brand-rgb),0.15)] text-[var(--brand)]',
  },
  {
    title: 'Spaced Revision',
    description: 'AI-powered revision on Day 1, 3, and 7 after each topic. Science-backed memory retention.',
    icon: BrainCircuit,
    color: 'bg-emerald-500/15 text-emerald-300',
  },
  {
    title: 'The Arena',
    description: 'Compete in 1v1 duels or 10-player tournaments. Wager points and win big. Real-time leaderboard.',
    icon: Trophy,
    color: 'bg-amber-500/15 text-amber-300',
  },
  {
    title: 'LAI Score',
    description: 'Learning Accuracy Index — your personal learning quality score. Tracks quiz, time spent and focus.',
    icon: Target,
    color: 'bg-cyan-500/15 text-cyan-300',
  },
  {
    title: 'Instant UPI Payout',
    description: 'Real money to any UPI ID. Cashfree-powered payouts. Safe, fast, and KYC-verified.',
    icon: CreditCard,
    color: 'bg-orange-500/15 text-orange-300',
  },
];

function SectionShell({
  id,
  children,
  dark = true,
}: {
  id?: string;
  children: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <section id={id} className={dark ? 'bg-[#050505]' : 'bg-[rgb(var(--bg-card))]'}>
      <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-24">{children}</div>
    </section>
  );
}

export function LandingView({ onGetStarted }: LandingViewProps) {
  const [revealed, setRevealed] = useState<Record<RevealKey, boolean>>({
    hero: true,
    steps: false,
    earn: false,
    features: false,
    cta: false,
  });
  const sectionRefs = useRef<Partial<Record<Exclude<RevealKey, 'hero'>, HTMLElement | null>>>({});
  const howItWorksRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const key = entry.target.getAttribute('data-reveal') as Exclude<RevealKey, 'hero'> | null;
          if (!key) return;
          setRevealed((current) => ({ ...current, [key]: true }));
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.18 },
    );

    Object.values(sectionRefs.current).forEach((element) => {
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  const stats = useMemo(
    () => [
      ['🟢', '1,240 students studying right now'],
      ['⚡', '₹45,600 earned this week'],
      ['🔥', '89% pass rate'],
    ],
    [],
  );

  const scrollToHowItWorks = () => {
    howItWorksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const placeholderLink = (label: string) => (
    <button type="button" onClick={() => window.alert('Coming soon')} className="transition hover:text-white">
      {label}
    </button>
  );

  return (
    <div className="bg-[#050505] text-white">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(168,85,247,0.18),transparent_28%),radial-gradient(circle_at_80%_18%,rgba(59,130,246,0.18),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.14),transparent_24%)]" />
        <div className="absolute inset-0 opacity-[0.08] bg-[linear-gradient(to_right,rgba(255,255,255,0.14)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:30px_30px]" />

        <SectionShell dark>
          <div className="relative min-h-[100vh]">
            <nav className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">{LOGO}</div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:scale-[1.02] hover:bg-white/10"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-black text-white transition hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(var(--brand-rgb),0.35)]"
                >
                  Create Account →
                </button>
              </div>
            </nav>

            <div className="grid min-h-[calc(100vh-96px)] items-center gap-14 py-12 lg:grid-cols-[1.05fr_0.95fr]">
              <div className={revealed.hero ? 'animate-[slide-up-fade_0.4s_ease-out]' : 'opacity-0'}>
                <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(var(--brand-rgb),0.25)] bg-[rgba(var(--brand-rgb),0.1)] px-4 py-2 text-xs font-bold text-[var(--brand)]">
                  <Sparkles className="h-4 w-4" />
                  🇮🇳 India's First Proof-of-Learning Platform
                </div>

                <h1 className="mt-8 font-jakarta text-5xl font-black tracking-tight text-white md:text-7xl">
                  <span className="block">Study Smart.</span>
                  <span className="block bg-gradient-to-r from-[#A855F7] to-[#3B82F6] bg-clip-text text-transparent">
                    Earn Real Money.
                  </span>
                </h1>

                <p className="mt-6 max-w-xl text-base leading-8 text-gray-400 md:text-lg">
                  Read, prove you learned, and get paid. 100 Points = ₹1 real money in your UPI account.
                </p>

                <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="rounded-xl bg-[var(--brand)] px-8 py-4 text-base font-black text-white transition hover:scale-[1.02] hover:shadow-[0_0_36px_rgba(var(--brand-rgb),0.35)]"
                  >
                    Create your smarter version →
                  </button>
                  <button
                    type="button"
                    onClick={scrollToHowItWorks}
                    className="rounded-xl border border-white/10 bg-white/5 px-8 py-4 text-base font-semibold text-white transition hover:scale-[1.02] hover:bg-white/10"
                  >
                    See how it works ↓
                  </button>
                </div>

                <div className="mt-10 grid gap-3 md:grid-cols-3">
                  {stats.map(([icon, label], index) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-gray-200 animate-[slide-up-fade_0.4s_ease-out]"
                      style={{ animationDelay: `${150 + index * 110}ms` }}
                    >
                      <span className="mr-2">{icon}</span>
                      {label}
                    </div>
                  ))}
                </div>
              </div>

              <div className="hidden lg:flex lg:justify-end">
                <div className="relative w-full max-w-md animate-[slide-up-fade_0.4s_ease-out] rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(19,19,27,0.96),rgba(10,10,10,0.96))] p-5 shadow-[0_40px_120px_rgba(0,0,0,0.65)]">
                  <div className="absolute -left-16 top-16 h-28 w-28 rounded-full bg-[rgba(var(--brand-rgb),0.18)] blur-3xl" />
                  <div className="absolute -right-10 bottom-12 h-24 w-24 rounded-full bg-blue-500/20 blur-3xl" />
                  <div className="rounded-[1.75rem] border border-white/10 bg-black/40 p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.22em] text-gray-500">Points Balance</p>
                        <p className="mt-2 font-jakarta text-3xl font-black text-white">2,450 pts = ₹24.50</p>
                      </div>
                      <div className="rounded-2xl bg-[rgba(var(--brand-rgb),0.15)] p-3 text-[var(--brand)]">
                        <WalletCards className="h-6 w-6" />
                      </div>
                    </div>

                    <div className="mt-6 grid gap-3">
                      <div className="rounded-2xl border border-orange-400/20 bg-orange-500/10 p-4">
                        <p className="text-xs uppercase tracking-[0.22em] text-orange-200/80">Streak</p>
                        <p className="mt-2 flex items-center gap-2 text-lg font-black text-white">
                          <Flame className="h-5 w-5 text-orange-400" />
                          🔥 7 day streak
                        </p>
                      </div>
                      <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4">
                        <p className="text-xs uppercase tracking-[0.22em] text-emerald-200/80">Recent</p>
                        <p className="mt-2 text-lg font-black text-white">+150 pts · DSA Quiz Passed</p>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-white">UPI Ready</p>
                          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">Live</span>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-emerald-400 to-blue-500" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SectionShell>

        <SectionShell dark={false}>
          <div
            ref={(node) => {
              howItWorksRef.current = node;
              sectionRefs.current.steps = node;
            }}
            data-reveal="steps"
            className={revealed.steps ? 'animate-[slide-up-fade_0.4s_ease-out]' : 'opacity-0'}
          >
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--brand)]">How VprepaRe Works</p>
              <h2 className="mt-4 font-jakarta text-3xl font-black tracking-tight text-white md:text-4xl">
                4 simple steps to study and earn
              </h2>
            </div>

            <div className="mt-16 grid gap-6 lg:grid-cols-4">
              {steps.map((step, index) => (
                <div key={step.number} className="relative">
                  <div className="rounded-[1.75rem] border border-white/10 bg-[#050505] p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[rgba(var(--brand-rgb),0.16)] text-2xl">
                        {step.icon}
                      </div>
                      <span className="font-jakarta text-2xl font-black text-[var(--brand)]">{step.number}</span>
                    </div>
                    <h3 className="mt-6 font-jakarta text-2xl font-black tracking-tight text-white">{step.title}</h3>
                    <p className="mt-4 text-sm leading-7 text-gray-400">{step.description}</p>
                    <div className="mt-6">{step.visual}</div>
                  </div>

                  {index < steps.length - 1 ? (
                    <>
                      <div className="absolute -right-5 top-1/2 hidden h-[2px] w-10 -translate-y-1/2 border-t border-dashed border-[rgba(var(--brand-rgb),0.55)] lg:block" />
                      <ArrowRight className="absolute -right-7 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-[var(--brand)] lg:block" />
                    </>
                  ) : null}

                  {index < steps.length - 1 ? (
                    <div className="mx-auto mt-4 flex h-8 w-[2px] border-l border-dashed border-[rgba(var(--brand-rgb),0.55)] lg:hidden" />
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </SectionShell>

        <SectionShell dark>
          <div
            ref={(node) => {
              sectionRefs.current.earn = node;
            }}
            data-reveal="earn"
            className={revealed.earn ? 'animate-[slide-up-fade_0.4s_ease-out]' : 'opacity-0'}
          >
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--brand)]">What You Earn</p>
              <h2 className="mt-4 font-jakarta text-3xl font-black tracking-tight text-white md:text-4xl">
                Every proof-of-learning action adds up
              </h2>
            </div>

            <div className="mt-14 overflow-hidden rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))]">
              <div className="grid grid-cols-[1.4fr_0.6fr] border-b border-white/10 bg-white/5 px-6 py-4 text-sm font-bold text-white">
                <div>Action</div>
                <div>Points</div>
              </div>
              {earnRows.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[1.4fr_0.6fr] border-b border-white/10 px-6 py-4 text-sm text-gray-300 last:border-b-0">
                  <div>{label}</div>
                  <div className="font-bold text-white">{value}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-3 text-sm text-gray-400 md:flex-row md:justify-center md:gap-8">
              <p>1000 pts = ₹10 (UPI minimum redeem)</p>
              <p>300 pts = ₹3 (Gift voucher minimum)</p>
            </div>
          </div>
        </SectionShell>

        <SectionShell dark={false}>
          <div
            ref={(node) => {
              sectionRefs.current.features = node;
            }}
            data-reveal="features"
            className={revealed.features ? 'animate-[slide-up-fade_0.4s_ease-out]' : 'opacity-0'}
          >
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--brand)]">Everything You Need to Learn & Earn</p>
              <h2 className="mt-4 font-jakarta text-3xl font-black tracking-tight text-white md:text-4xl">
                Built for serious learners who want real outcomes
              </h2>
            </div>

            <div className="mt-14 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-white/10 bg-[rgb(var(--bg-card))] p-6 transition hover:-translate-y-1 hover:border-[rgba(var(--brand-rgb),0.3)]"
                  >
                    <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${feature.color}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 font-jakarta text-2xl font-black tracking-tight text-white">{feature.title}</h3>
                    <p className="mt-4 text-sm leading-7 text-gray-400">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </SectionShell>

        <SectionShell dark>
          <div
            ref={(node) => {
              sectionRefs.current.cta = node;
            }}
            data-reveal="cta"
            className={revealed.cta ? 'animate-[slide-up-fade_0.4s_ease-out]' : 'opacity-0'}
          >
            <div className="rounded-[2rem] border border-[rgba(var(--brand-rgb),0.22)] bg-gradient-to-r from-[rgba(var(--brand-rgb),0.2)] to-blue-500/20 px-6 py-12 text-center md:px-10">
              <h2 className="font-jakarta text-3xl font-black tracking-tight text-white md:text-5xl">
                Ready to get paid for studying?
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-gray-200">
                Join 12,000+ students already earning on VprepaRe
              </p>
              <button
                type="button"
                onClick={onGetStarted}
                className="mt-8 rounded-xl bg-[var(--brand)] px-8 py-4 text-base font-black text-white transition hover:scale-[1.02] hover:shadow-[0_0_36px_rgba(var(--brand-rgb),0.35)]"
              >
                Create your smarter version →
              </button>
              <p className="mt-5 text-sm text-gray-200/80">Free forever · No credit card · Instant UPI payouts</p>
            </div>

            <footer className="mt-16 flex flex-col gap-6 border-t border-white/10 pt-8 text-sm text-gray-400 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex items-center gap-3">{LOGO}</div>
                <p className="mt-2">India's First Proof-of-Learning Platform</p>
              </div>
              <div className="flex flex-wrap gap-4">
                {placeholderLink('Privacy Policy')}
                {placeholderLink('Terms of Use')}
                {placeholderLink('Security')}
                {placeholderLink('Contact')}
              </div>
              <p>© 2026 VprepaRe. Made with ❤️ in India 🇮🇳</p>
            </footer>
          </div>
        </SectionShell>
      </div>
    </div>
  );
}
