import React from 'react'
import { Link } from 'react-router-dom'
import LandingNav    from '../../components/landing/LandingNav'
import HeroDemo      from '../../components/landing/HeroDemo'
import Reveal        from '../../components/landing/Reveal'
import StatCounter   from '../../components/landing/StatCounter'
import LandingFooter from '../../components/landing/LandingFooter'

function Check() { return <span className="text-emerald-500 flex-shrink-0 mt-0.5">✓</span> }
function Cross() { return <span className="text-slate-400 dark:text-slate-600 flex-shrink-0 mt-0.5">—</span> }

function PricingFeature({ children, available = true }) {
  return (
    <li className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
      {available ? <Check /> : <Cross />}
      <span className={available ? '' : 'text-slate-400 dark:text-slate-600'}>{children}</span>
    </li>
  )
}

function SectionLabel({ children, light }) {
  return (
    <span className={`text-xs font-medium tracking-[.08em] uppercase ${
      light ? 'text-brand-600 dark:text-brand-400' : 'text-brand-400 dark:text-brand-300'
    }`}>
      {children}
    </span>
  )
}

export default function LandingPage() {
  return (
    <div className="bg-white dark:bg-[#151823] text-slate-900 dark:text-white overflow-x-hidden transition-colors duration-300">

      <style>{`
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        @keyframes heroPop { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }
        .hero-anim > * { opacity:0; animation: heroPop .65s cubic-bezier(.16,1,.3,1) forwards; }
        .hero-anim > *:nth-child(1){animation-delay:.1s}
        .hero-anim > *:nth-child(2){animation-delay:.22s}
        .hero-anim > *:nth-child(3){animation-delay:.34s}
        .hero-anim > *:nth-child(4){animation-delay:.46s}
        .hero-anim > *:nth-child(5){animation-delay:.58s}
        .hero-right-anim { opacity:0; animation: heroPop .9s .38s cubic-bezier(.16,1,.3,1) forwards; }
        .landing-reveal { opacity:0; transform:translateY(24px); transition:opacity .6s cubic-bezier(.16,1,.3,1), transform .6s cubic-bezier(.16,1,.3,1); }
        .landing-reveal.reveal-visible { opacity:1; transform:none; }
        @media(prefers-reduced-motion:reduce){
          .hero-anim>*,.hero-right-anim,.landing-reveal{opacity:1;transform:none;animation:none;transition:none;}
        }
        .grid-bg { background-image:linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px); background-size:60px 60px; mask-image:radial-gradient(ellipse 80% 80% at 50% 50%,black 40%,transparent 100%); }
        .grid-bg-light { background-image:linear-gradient(rgba(0,0,0,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.04) 1px,transparent 1px); background-size:60px 60px; mask-image:radial-gradient(ellipse 80% 80% at 50% 50%,black 40%,transparent 100%); }
      `}</style>

      <LandingNav />

      {/* ══ HERO ══ */}
      <section
        className="relative min-h-screen flex items-center pt-16 overflow-hidden
                   bg-[#151823] dark:bg-[#151823]"
        aria-label="Hero"
      >
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="absolute -top-1/4 -left-1/4 w-3/4 h-[140%] bg-[radial-gradient(ellipse_at_30%_40%,rgba(79,70,229,.18),transparent_60%)]" />
          <div className="absolute top-1/4 -right-1/4 w-1/2 h-4/5 bg-[radial-gradient(ellipse_at_70%_50%,rgba(16,185,129,.07),transparent_60%)]" />
          <div className="absolute inset-0 grid-bg" />
        </div>

        <div className="max-w-6xl mx-auto px-6 w-full">
          <div className="grid md:grid-cols-2 gap-16 items-center py-20">
            <div className="hero-anim flex flex-col items-start">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-brand-600/35 bg-brand-600/10 text-brand-300 text-xs mb-7">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Now in open beta — join 12,000+ learners
              </div>
              <h1 className="text-5xl md:text-[3.6rem] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
                The LMS that moves<br />
                <span className="text-brand-400">at your speed</span>
              </h1>
              <p className="mt-5 text-lg text-slate-400 leading-relaxed max-w-[460px]">
                busy-learner adapts to your schedule. Build real skills through structured courses, track progress honestly, and get unstuck with an AI tutor that knows your lessons.
              </p>
              <div className="flex items-center gap-3 mt-9 flex-wrap">
                <Link to="/register" className="btn btn-primary px-6 py-3 text-base rounded-xl shadow-lg shadow-brand-600/25">
                  Start learning free
                </Link>
                <a href="#how" className="btn border border-white/10 text-white hover:bg-white/[0.04] hover:border-white/20 px-6 py-3 text-base rounded-xl transition-all">
                  See how it works
                </a>
              </div>
              <div className="flex items-center gap-4 mt-7">
                <div className="flex" aria-hidden="true">
                  {[['JD','bg-brand-700'],['MK','bg-purple-700'],['SR','bg-cyan-700'],['AL','bg-red-700']].map(([initials, bg], i) => (
                    <div key={i} className={`w-8 h-8 rounded-full border-2 border-[#151823] flex items-center justify-center text-[11px] font-semibold text-white ${bg} ${i > 0 ? '-ml-2' : ''}`}>
                      {initials}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-amber-400 text-sm tracking-widest">★★★★★</div>
                  <p className="text-xs text-slate-400 mt-0.5"><strong className="text-white">4.9/5</strong> from 2,400+ learners</p>
                </div>
              </div>
            </div>
            <div className="hidden md:block hero-right-anim">
              <HeroDemo />
            </div>
          </div>
        </div>
      </section>

      {/* ══ TRUST BAR ══ */}
      <div className="bg-slate-50 dark:bg-[#13162A] border-y border-slate-200 dark:border-white/[0.05] py-8 transition-colors duration-300">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-xs text-slate-400 dark:text-slate-600 text-center mb-5">Trusted by teams at</p>
          <div className="flex items-center justify-center gap-10 flex-wrap opacity-40 select-none">
            {['Accenture','Infosys','Wipro','HCLTech','Persistent','Mphasis'].map(co => (
              <span key={co} className="text-base font-semibold tracking-tight text-slate-800 dark:text-white">{co}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ══ PROBLEM ══ */}
      <section className="py-24 bg-white dark:bg-[#151823] transition-colors duration-300" id="problem" aria-labelledby="problem-heading">
        <div className="max-w-6xl mx-auto px-6">
          <Reveal>
            <div className="max-w-xl mb-14">
              <SectionLabel>The problem</SectionLabel>
              <h2 id="problem-heading" className="text-3xl md:text-4xl font-semibold tracking-tight mt-3 mb-4 text-slate-900 dark:text-white">
                Most online courses collect dust after week one
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-base leading-relaxed">
                You start strong, then life intervenes. Without structure, accountability, or a clear way to pick back up, 94% of learners drop out before finishing.
              </p>
            </div>
          </Reveal>
          <div className="grid sm:grid-cols-2 gap-5">
            {[
              { emoji: '😤', title: 'No feedback loop',        body: "You finish a video but don't know if you actually understood it. There's no way to check, so you keep going and fall behind." },
              { emoji: '🔇', title: 'Silent progress decay',   body: "You haven't touched that course in three weeks. Nobody told you, nothing reminded you. The motivation to restart feels impossible." },
              { emoji: '🧩', title: 'Content without context', body: "Generic courses aren't built for your role. You sit through 40 minutes of irrelevant material looking for the two minutes you need." },
              { emoji: '🤷', title: 'Nowhere to get unstuck',  body: "You hit a concept you don't get. The forum is dead, the instructor never replied. Searching takes you to Stack Overflow rabbit holes." },
            ].map((item, i) => (
              <Reveal key={i} delay={i * 80}>
                <div className="p-7 rounded-2xl border border-slate-200 dark:border-white/[0.07] bg-slate-50 dark:bg-white/[0.02] hover:border-brand-300 dark:hover:border-brand-600/30 transition-colors h-full">
                  <div className="text-3xl mb-4">{item.emoji}</div>
                  <h3 className="text-base font-semibold mb-2 text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══ HOW IT WORKS ══ */}
      <section className="py-24 bg-slate-50 dark:bg-[#13162A] transition-colors duration-300" id="how" aria-labelledby="how-heading">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-16 items-start">
            <Reveal>
              <div className="sticky top-24">
                <SectionLabel light>How it works</SectionLabel>
                <h2 id="how-heading" className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white mt-3 mb-4">
                  From enrolled to employed, one lesson at a time
                </h2>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  busy-learner structures your path so you always know what to do next — and gets out of your way when you're in flow.
                </p>
              </div>
            </Reveal>
            <div className="flex flex-col divide-y divide-slate-200 dark:divide-white/[0.07]">
              {[
                { n: 1, title: 'Enroll in a structured course',       body: 'Browse courses built by instructors, not aggregators. Each course has a clear sequence, estimated time per lesson, and a defined outcome.' },
                { n: 2, title: 'Learn with video and written notes',   body: 'Every lesson has a video and structured notes side by side. Watch, read, and copy the exercise files — all in one place, no tab-switching.' },
                { n: 3, title: "Ask the AI when you're stuck",         body: 'The AI assistant reads your current lesson and answers questions about it specifically — Gemini 2.0 Flash with real-time SSE streaming.' },
                { n: 4, title: 'Track progress, finish what you start',body: "Your dashboard shows exactly where you are. If you go quiet for 14 days, we'll nudge you once — not guilt-spam you." },
              ].map((step, i) => (
                <Reveal key={i} delay={i * 100}>
                  <div className="grid grid-cols-[48px_1fr] gap-6 py-10">
                    <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center text-white font-semibold text-lg flex-shrink-0">
                      {step.n}
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">{step.title}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{step.body}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ FEATURES ══ */}
      <section className="py-24 bg-white dark:bg-[#151823] transition-colors duration-300" id="features" aria-labelledby="features-heading">
        <div className="max-w-6xl mx-auto px-6">
          <Reveal>
            <div className="max-w-lg mb-14">
              <SectionLabel>Features</SectionLabel>
              <h2 id="features-heading" className="text-3xl md:text-4xl font-semibold tracking-tight mt-3 mb-4 text-slate-900 dark:text-white">
                Everything a serious learner needs
              </h2>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                Built for people who have already paid for a course they didn't finish. This one is different.
              </p>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-2 gap-px bg-slate-200 dark:bg-white/[0.06] rounded-2xl overflow-hidden">
            {[
              { emoji: '🎬', bg: 'bg-brand-100 dark:bg-brand-600/15',   title: 'Video + content split view',        body: "Watch the lesson and read the notes at the same time. Tabs for resources, exercises, and discussion. No tab-switching, no lost context." },
              { emoji: '✦',  bg: 'bg-emerald-100 dark:bg-emerald-500/12',title: 'AI tutor that knows your lesson',    body: "Ask anything about the lesson you're on. The AI reads the content before it answers — Gemini 2.0 Flash with real-time SSE streaming." },
              { emoji: '📊', bg: 'bg-amber-100 dark:bg-amber-400/12',   title: 'Honest progress tracking',           body: "Not finished = not finished. No fake progress. See your real completion rate, an 8-week activity chart, and time since you last studied." },
              { emoji: '💬', bg: 'bg-purple-100 dark:bg-purple-500/12', title: 'Per-lesson discussions',             body: "Every lesson has its own thread. Ask a question, get an answer from the instructor or a peer who was stuck in the same place last week." },
              { emoji: '🔔', bg: 'bg-brand-100 dark:bg-brand-600/15',   title: 'Inactivity alerts that respect you', body: "After 14 days without progress, one nudge. Dismiss it and we won't fire it again unless you fall inactive a second time. No guilt loops." },
              { emoji: '👥', bg: 'bg-emerald-100 dark:bg-emerald-500/12',title: 'Bulk enroll for teams',             body: "Paste a list of emails, choose a course, and enroll a whole cohort in seconds. Per-address results and CSV export included." },
            ].map((f, i) => (
              <Reveal key={i} delay={(i % 2) * 80}>
                <div className={`bg-white dark:bg-[#13162A] hover:bg-slate-50 dark:hover:bg-[#1A1E38] transition-colors p-9 h-full ${
                  i === 0 ? 'rounded-tl-2xl' : i === 1 ? 'rounded-tr-2xl' :
                  i === 4 ? 'rounded-bl-2xl' : i === 5 ? 'rounded-br-2xl' : ''
                }`}>
                  <div className={`w-11 h-11 rounded-xl ${f.bg} flex items-center justify-center text-2xl mb-5`}>{f.emoji}</div>
                  <h3 className="text-base font-semibold mb-2 text-slate-900 dark:text-white">{f.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══ STATS ══ */}
      <section className="py-24 bg-slate-50 dark:bg-[#13162A] transition-colors duration-300" aria-label="Platform statistics">
        <div className="max-w-6xl mx-auto px-6">
          <Reveal>
            <div className="text-center max-w-md mx-auto mb-14">
              <SectionLabel>By the numbers</SectionLabel>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mt-3 text-slate-900 dark:text-white">
                Real results, not marketing math
              </h2>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-200 dark:bg-white/[0.06] rounded-2xl overflow-hidden">
            <StatCounter value={68}    suffix="%" label="Average completion rate"        sublabel="vs 6% industry average" />
            <StatCounter value={12000} suffix="+" label="Active learners on the platform" />
            <StatCounter value={94000} suffix="+" label="Lessons completed this month"   />
            <StatCounter value={0.4}   suffix="s" label="AI response — first token"      />
          </div>
        </div>
      </section>

      {/* ══ TESTIMONIALS ══ */}
      <section className="py-24 bg-white dark:bg-[#151823] transition-colors duration-300" id="testimonials" aria-labelledby="testi-heading">
        <div className="max-w-6xl mx-auto px-6">
          <Reveal>
            <div className="max-w-md mb-14">
              <SectionLabel>Learner stories</SectionLabel>
              <h2 id="testi-heading" className="text-3xl md:text-4xl font-semibold tracking-tight mt-3 text-slate-900 dark:text-white">
                People who actually finished
              </h2>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { stars: 5, quote: "I'd started three Python courses before this. The inactivity alerts felt weirdly caring — like a gym buddy, not a subscription service trying to retain me.",       name: 'Janvi Desai',    role: 'Junior Developer, Infosys',       bg: 'bg-indigo-100 dark:bg-indigo-900',  fg: 'text-brand-700 dark:text-brand-300',    initials: 'JD' },
              { stars: 5, quote: "The AI tutor saved me hours. I asked it why my JOIN wasn't working and it walked me through the exact lesson content — not a generic StackOverflow answer.",       name: 'Sameer Rathi',   role: 'Data Analyst, Persistent Systems', bg: 'bg-emerald-100 dark:bg-emerald-900', fg: 'text-emerald-700 dark:text-emerald-300', initials: 'SR' },
              { stars: 5, quote: "We enrolled 60 engineers in our internal Python upskilling cohort using bulk enroll. It took 90 seconds. The dashboard showed who was falling behind.",            name: 'Meera Krishnan', role: 'L&D Lead, Wipro',                  bg: 'bg-indigo-100 dark:bg-indigo-950',  fg: 'text-brand-700 dark:text-brand-400',    initials: 'MK' },
              { stars: 4, quote: "Split video + notes view is exactly what I needed. I was switching between YouTube and a PDF before. Now it's one tab and I actually read the notes.",            name: 'Arjun Lal',     role: 'Backend Engineer, Mphasis',       bg: 'bg-red-100 dark:bg-red-950',        fg: 'text-red-700 dark:text-red-300',        initials: 'AL' },
              { stars: 5, quote: "As an instructor, the per-lesson discussion threads changed how I teach. I can see which concept trips people up and update the notes before the next cohort.",   name: 'Dr. Tejas Patel',role: 'Instructor, ML Foundations',       bg: 'bg-cyan-100 dark:bg-cyan-950',      fg: 'text-cyan-700 dark:text-cyan-300',      initials: 'TP' },
              { stars: 5, quote: "Completed React Fundamentals in 11 days. I work full-time. The 'mark complete' button sounds trivial but it makes such a difference to momentum.",               name: 'Priya Varma',   role: 'UI Developer, HCLTech',           bg: 'bg-purple-100 dark:bg-purple-950',  fg: 'text-purple-700 dark:text-purple-300',  initials: 'PV' },
            ].map((t, i) => (
              <Reveal key={i} delay={(i % 3) * 80}>
                <div className="bg-slate-50 dark:bg-[#13162A] border border-slate-200 dark:border-white/[0.07] rounded-2xl p-7 flex flex-col gap-5 hover:border-brand-300 dark:hover:border-brand-600/30 hover:-translate-y-1 transition-all duration-200 h-full">
                  <div className="text-amber-400 tracking-widest">{'★'.repeat(t.stars)}{'☆'.repeat(5 - t.stars)}</div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex-1">"{t.quote}"</p>
                  <div className="flex items-center gap-3 mt-auto">
                    <div className={`w-10 h-10 rounded-full ${t.bg} ${t.fg} flex items-center justify-center text-xs font-semibold flex-shrink-0`}>{t.initials}</div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{t.name}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{t.role}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══ PRICING ══ */}
      <section className="py-24 bg-slate-50 dark:bg-[#13162A] transition-colors duration-300" id="pricing" aria-labelledby="pricing-heading">
        <div className="max-w-6xl mx-auto px-6">
          <Reveal>
            <div className="text-center max-w-md mx-auto mb-14">
              <SectionLabel>Pricing</SectionLabel>
              <h2 id="pricing-heading" className="text-3xl md:text-4xl font-semibold tracking-tight mt-3 text-slate-900 dark:text-white">
                Simple. No per-seat surprises.
              </h2>
              <p className="text-slate-500 dark:text-slate-400 mt-3">Start free. Pay when you're sure it's working.</p>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6 items-start">

            {/* Free */}
            <Reveal>
              <div className="bg-white dark:bg-[#151823] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-8">
                <p className="text-xs font-medium text-slate-400 mb-3">Free</p>
                <div className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-white mb-1">
                  ₹0 <span className="text-base font-normal text-slate-400">forever</span>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-500 mb-6">For learners exploring the platform.</p>
                <ul className="flex flex-col gap-2.5 mb-7">
                  <PricingFeature>3 course enrollments</PricingFeature>
                  <PricingFeature>Full lesson player</PricingFeature>
                  <PricingFeature>Progress tracking</PricingFeature>
                  <PricingFeature>Discussion access</PricingFeature>
                  <PricingFeature available={false}>AI tutor</PricingFeature>
                  <PricingFeature available={false}>Certificates</PricingFeature>
                </ul>
                <Link to="/register" className="btn border border-slate-300 dark:border-white/10 text-slate-700 dark:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04] w-full justify-center transition-all">
                  Get started free
                </Link>
              </div>
            </Reveal>

            {/* Pro */}
            <Reveal delay={80}>
              <div className="relative bg-white dark:bg-[#151823] border border-brand-500 rounded-2xl p-8" style={{ background: 'linear-gradient(135deg,rgba(79,70,229,.08),rgba(79,70,229,.02))' }}>
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-xs font-semibold px-4 py-1 rounded-full whitespace-nowrap">Most popular</div>
                <p className="text-xs font-medium text-slate-400 mb-3">Pro</p>
                <div className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-white mb-1">
                  ₹499 <span className="text-base font-normal text-slate-400">/month</span>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-500 mb-6">For learners serious about finishing.</p>
                <ul className="flex flex-col gap-2.5 mb-7">
                  <PricingFeature>Unlimited enrollments</PricingFeature>
                  <PricingFeature>Full lesson player</PricingFeature>
                  <PricingFeature>Progress tracking + alerts</PricingFeature>
                  <PricingFeature>Discussion access</PricingFeature>
                  <PricingFeature>AI tutor (Gemini Flash)</PricingFeature>
                  <PricingFeature>Completion certificates</PricingFeature>
                </ul>
                <Link to="/register" className="btn btn-primary w-full justify-center shadow-lg shadow-brand-600/25">
                  Start Pro free for 14 days
                </Link>
              </div>
            </Reveal>

            {/* Teams */}
            <Reveal delay={160}>
              <div className="bg-white dark:bg-[#151823] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-8">
                <p className="text-xs font-medium text-slate-400 mb-3">Teams</p>
                <div className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-white mb-1">
                  ₹299 <span className="text-base font-normal text-slate-400">/seat/mo</span>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-500 mb-6">For companies upskilling engineers.</p>
                <ul className="flex flex-col gap-2.5 mb-7">
                  <PricingFeature>Everything in Pro</PricingFeature>
                  <PricingFeature>Bulk enroll + CSV export</PricingFeature>
                  <PricingFeature>Instructor dashboard</PricingFeature>
                  <PricingFeature>Team analytics</PricingFeature>
                  <PricingFeature>Immutable activity log</PricingFeature>
                  <PricingFeature>Priority support</PricingFeature>
                </ul>
                <a href="mailto:teams@busy-learner.dev" className="btn border border-slate-300 dark:border-white/10 text-slate-700 dark:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04] w-full justify-center transition-all">
                  Talk to us
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ══ FINAL CTA ══ */}
      <section className="py-24 bg-white dark:bg-[#151823] transition-colors duration-300" aria-label="Call to action">
        <div className="max-w-6xl mx-auto px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-brand-200 dark:border-brand-600/25 p-16 text-center transition-colors" style={{ background: 'linear-gradient(135deg,rgba(79,70,229,.1),rgba(16,185,129,.04))' }}>
              <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[250px] bg-[radial-gradient(ellipse,rgba(79,70,229,.18),transparent_70%)]" />
              </div>
              <div className="relative">
                <SectionLabel>Start today</SectionLabel>
                <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mt-4 max-w-xl mx-auto text-slate-900 dark:text-white">
                  The course you enrolled in deserves to be finished
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mt-4 max-w-md mx-auto leading-relaxed">
                  Join 12,000+ learners who chose structure over willpower. It's free to start — no credit card, no catch.
                </p>
                <div className="flex items-center justify-center gap-4 mt-10 flex-wrap">
                  <Link to="/register" className="btn btn-primary px-8 py-3.5 text-base rounded-xl shadow-xl shadow-brand-600/25">
                    Create your free account
                  </Link>
                  <a href="#features" className="btn border border-slate-300 dark:border-white/10 text-slate-700 dark:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04] px-8 py-3.5 text-base rounded-xl transition-all">
                    Explore features
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <LandingFooter />
    </div>
  )
}