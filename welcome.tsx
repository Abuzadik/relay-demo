import { useAppearance } from './local';
import { Head, router } from './local';
import { ArrowUpRight, AudioLines, CalendarCheck, Moon, PhoneCall, Play, Sun, Users } from 'lucide-react';
import { useState } from 'react';
export default function Welcome({
  plans,
}: {
  plans: { name: string; price: number; annual: number; agents: number; members: number; minutes: number }[];
}) {
  const { updateAppearance } = useAppearance();
  const [annual, cycle] = useState(false);
  const [speaking, speak] = useState(false);
  const [message, say] = useState('Hi, I’m Maya, your AI receptionist at Cedar Hotel. How can I help?');
  function demo(answer: string) {
    say(answer);
    router.speak(answer, speak);
  }
  return (
    <div className="relay market min-h-screen">
      <Head title="Voice reception for service teams" />
      <header className="mx-auto flex max-w-6xl items-center gap-3 border-b px-4 py-5 text-sm sm:gap-7">
        <strong className="mr-auto flex items-center gap-2 text-2xl">
          <AudioLines className="text-emerald-600" />
          Relay
        </strong>
        <a className="hidden sm:block" href="#features">
          How it works
        </a>
        <a href="#pricing">Pricing</a>
        <button
          aria-label="Change color theme"
          onClick={() => updateAppearance(document.documentElement.classList.contains('dark') ? 'light' : 'dark')}
        >
          <Moon size={17} className="dark:hidden" />
          <Sun size={17} className="hidden dark:block" />
        </button>
        <a className="action" href="#desk">
          Enter demo
        </a>
      </header>
      <main className="mx-auto max-w-6xl px-6">
        <section className="grid items-center gap-9 py-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
          <div>
            <p className="mb-5 text-xs font-semibold tracking-widest text-emerald-700 uppercase dark:text-emerald-300">
              Voice reception for service teams
            </p>
            <h1 className="text-[clamp(2.55rem,5.3vw,4.8rem)] leading-[1.03] !tracking-[-.055em]">
              Turn calls into <span className="text-emerald-700 dark:text-emerald-300">appointments.</span>
            </h1>
            <p className="text-muted-foreground my-7 max-w-md text-lg leading-8">
              Give callers answers, check your team’s availability and keep a record of each conversation with Relay’s AI
              receptionist.
            </p>
            <a className="action" href="#desk">
              Explore the workspace <ArrowUpRight size={17} />
            </a>
          </div>
          <section className="rounded-2xl bg-[#102521] p-5 text-white sm:p-8">
            <div className="flex items-center gap-3">
              <PhoneCall size={18} /> Maya · Cedar Hotel <span className="ml-auto text-xs text-emerald-200">Simulated call</span>
            </div>
            <div
              className={
                'my-7 flex h-24 items-center justify-center gap-1 border-y border-white/10 ' + (speaking ? 'playing' : '')
              }
            >
              {Array.from({ length: 48 }, (_, i) => (
                <i
                  key={i}
                  className="w-1 rounded-full bg-emerald-300"
                  style={{ animationDelay: i * -0.043 + 's', height: 6 + Math.abs(Math.sin(i * 0.69) * Math.sin(i * 0.17)) * 68 }}
                />
              ))}
            </div>
            <p aria-live="polite" className="min-h-24 text-lg">
              {message}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                className="action"
                disabled={typeof window !== 'undefined' && !window.speechSynthesis}
                onClick={() => (speaking ? speechSynthesis.cancel() : demo(message))}
              >
                <Play size={15} />
                {speaking ? 'Stop' : 'Listen'}
              </button>
              <button className="soft" onClick={() => demo('Our front desk is open from nine to five daily.')}>
                Hours?
              </button>
              <button className="soft" onClick={() => demo('I can’t verify room availability. Please contact the front desk.')}>
                Book a room
              </button>
            </div>
          </section>
        </section>
        <section id="features" className="grid gap-8 border-y py-12 md:grid-cols-3">
          {[PhoneCall, Users, CalendarCheck].map((Icon, i) => (
            <div key={i}>
              <Icon className="mb-4 text-emerald-600" />
              <h2>{['Configure your agent', 'Track inquiries', 'Reserve a time'][i]}</h2>
              <p className="text-muted-foreground mt-2">
                {
                  [
                    'Choose a voice and preview a welcome message before connecting a line.',
                    'Review call summaries, qualify new leads and assign follow-ups.',
                    'Schedule a visit against staff hours and holidays.',
                  ][i]
                }
              </p>
            </div>
          ))}
        </section>
        <section id="pricing" className="py-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2>Plans · simulated billing</h2>
            <div className="flex gap-2">
              {['Monthly', 'Annual'].map((v, i) => (
                <button
                  key={v}
                  aria-pressed={annual === !!i}
                  className={annual === !!i ? 'action' : 'soft'}
                  onClick={() => cycle(!!i)}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((p) => (
              <div key={p.name} className="panel p-5">
                {p.name}
                <strong className="my-3 block text-3xl">
                  ${annual ? p.annual : p.price}{' '}
                  <small className="text-muted-foreground text-sm">USD / {annual ? 'yr' : 'mo'}</small>
                </strong>
                <p>{p.minutes} voice minutes / month</p>
                <p className="text-muted-foreground mt-2 text-sm">
                  {p.agents} AI {p.agents === 1 ? 'agent' : 'agents'} · {p.members} seats
                </p>
              </div>
            ))}
          </div>
        </section>
        <footer className="space-y-4 pb-14">
          {Object.entries({
            'Can I receive real calls?': 'This demo uses browser speech. No telephone line is connected.',
            'How do I get support?': 'Enter demo and open Tickets to log an issue locally.',
            'Where are my changes saved?':
              'Sample records stay in this browser. Use fictional details only. Reset the demo to clear changes. ',
            'Demo limits': 'Evaluation only. No payments or emergency services. ',
          }).map(([q, a]) => (
            <details key={q} className="border-t pt-4 text-sm leading-7">
              <summary className="cursor-pointer font-semibold">{q}</summary>
              {a}
            </details>
          ))}
        </footer>
      </main>
    </div>
  );
}
