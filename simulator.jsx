import { useState } from 'react';
import { router, db } from './local';
import { AudioLines } from 'lucide-react';
export default function Simulator({ agent, sources }) {
  const [lines, set] = useState([]),
    [input, ask] = useState(''),
    [silent, mute] = useState(false),
    [state, status] = useState('Ready');
  const [saved, mark] = useState(false);
  const topics = sources.filter((s) => s.agent_id === agent.id);
  function answer(q = '') {
    const text = q.toLowerCase().trim();
    const match = topics.find(
      (s) =>
        text.includes(s.name.toLowerCase()) ||
        s.name
          .toLowerCase()
          .split(' ')
          .some((w) => w.length > 3 && text.includes(w)),
    );
    const reply = !q
      ? agent.greeting
      : match && db.voice.tools
        ? match.content
        : /hours|open/.test(text)
          ? agent.hours
          : /book|visit/.test(text)
            ? 'Would you prefer a morning or afternoon consultation?'
            : /morning|afternoon/.test(text)
              ? 'I can suggest ' + (text.includes('morning') ? '10 am' : '2 pm') + '. This preview does not reserve a slot.'
              : /transfer|human/.test(text) && db.voice.transfers
                ? 'I would transfer you to ' + agent.transfer + '.'
                : agent.fallback + '. Please check with the front desk.';
    mark(false);
    set((previous) => [...previous, { q, reply }]);
    ask('');
    status(
      silent ? 'Muted' : router.speak(reply, (playing) => status(playing ? 'Speaking' : 'Ready')) ? 'Playing' : 'Transcript only',
    );
  }
  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2">
        <AudioLines />
        Test {agent.name}
      </h2>
      <p>Simulation · Local speech when available · No microphone or calls</p>
      <div className="flex flex-wrap items-center gap-2">
        <button className="action" onClick={() => answer()}>
          Play greeting
        </button>
        <button
          className="soft"
          onClick={() => {
            window.speechSynthesis?.cancel();
            mute(!silent);
            status(silent ? 'Ready' : 'Muted');
          }}
        >
          {silent ? 'Unmute' : 'Mute'}
        </button>
        {state}
      </div>
      <div aria-live="polite" className="space-y-2">
        {lines.slice(-4).map(({ q, reply }, i) => (
          <div key={i}>
            <p className="text-right">{q}</p>
            <p className="bg-muted rounded-xl p-3">{reply}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {[...topics.map((t) => t.name), 'Book a visit', 'Transfer'].map((q) => (
          <button key={q} className="soft" onClick={() => answer(q)}>
            {q}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          answer(input);
        }}
      >
        <input placeholder="Ask about a service" value={input} required onChange={(e) => ask(e.target.value)} />
        <button className="action">Ask</button>
      </form>
      {lines.length > 0 && (
        <div className="flex gap-2">
          <button
            className="soft"
            onClick={() => {
              window.speechSynthesis?.cancel();
              set([]);
              status('Ready');
            }}
          >
            Restart
          </button>
          {['Owner', 'Administrator'].includes(db.role) && (
            <button
              className="action"
              disabled={saved}
              onClick={() => {
                router.change('calls', {
                  agent_id: agent.id,
                  caller: 'Voice simulator',
                  outcome: 'Answered',
                  summary: lines.at(-1).q || 'Greeting',
                  seconds: lines.length * 8,
                  transcript: lines.map((l) => [l.q, l.reply].join(' · ')).join('\n'),
                });
                mark(true);
              }}
            >
              {saved ? 'Saved to history' : 'Save test call'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
