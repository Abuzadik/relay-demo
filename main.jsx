import { ArrowUpRight, AudioLines, Bot, CalendarDays, CreditCard, LayoutDashboard, PhoneCall, PhoneMissed, Play, Timer, Users } from 'lucide-react';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './relay.css';
import './style.css';

const pages = ['Overview', 'Call analytics', 'CRM', 'Appointments', 'AI receptionist', 'Voice simulator', 'Billing'];
const icons = [LayoutDashboard, PhoneCall, Users, CalendarDays, Bot, AudioLines, CreditCard];
const names = [
    'Mira Bell',
    'Eli Brooks',
    'Nora Wells',
    'Theo Park',
    'Ada West',
    'Miles Lane',
    'Lena Holt',
    'Ezra Kim',
    'Zoe Quinn',
    'Finn Reed',
    'Leah Chen',
    'Leo Banks',
];
const stages = ['New', 'Qualified', 'Booked', 'Returning'];
function day(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString('sv-SE');
}
const seed = {
    agent: 'Ivy',
    greeting: 'Thanks for calling Willow & Pine. How can I help today?',
    pace: 'Natural',
    plan: 0,
    contacts: names.map((name, i) => ({
        name,
        stage: stages[i % 4],
        note: ['Requested a quote', 'Interested in a spring refresh', 'Prefers afternoon visits', 'Monthly garden care'][i % 4],
    })),
    slots: [
        { person: 2, time: day(1) + 'T14:00' },
        { person: 6, time: day(2) + 'T15:30' },
        { person: 10, time: day(3) + 'T13:00' },
    ],
};
const key = 'relay.portfolio.v1';
function read() {
    try {
        return JSON.parse(localStorage.getItem(key)) || seed;
    } catch {
        return seed;
    }
}
const outcomes = ['Resolved', 'Booked', 'Transferred', 'Missed'];
const scripts = [
    ['Do you cover North Hill?', 'Yes, our team serves North Hill and the surrounding neighborhoods.'],
    ['Can I schedule a garden consultation?', 'Absolutely. I’ll reserve a consultation and send your appointment details.'],
    ['Could I speak to the landscape designer?', 'Of course. I’ll connect you to the design team.'],
    ['No answer', 'Caller disconnected before pickup.'],
];
const calls = [7, 10, 6, 12, 9, 5, 8].flatMap((count, d) =>
    Array.from({ length: count }, (_, i) => {
        const result = [1, 0, 2, 0, 0, 3, 1, 0, 2, 0, 1, 0][i];
        return {
            d,
            time: day(-d) + ' · ' + (18 - i) + ':' + String((i * 17 + d * 7 + 23) % 60).padStart(2, '0'),
            name: names[(i * 5 + d) % names.length],
            result,
            seconds: result === 3 ? 0 : 58 + ((i * 53 + d * 41) % 240),
        };
    }),
);
const minutes = (list) => Math.ceil(list.reduce((sum, c) => sum + c.seconds, 0) / 60);
function Side({ page, go }) {
    return (
        <aside className="rail">
            <div className="brand">
                <AudioLines />
                <strong>Relay</strong>
            </div>
            <nav>
                {pages.map((name, i) => {
                    const Icon = icons[i];
                    return (
                        <section key={name}>
                            {[0, 4, 6].includes(i) && <h2>{i === 0 ? 'Workspace' : i === 4 ? 'Reception' : 'Administration'}</h2>}
                            <button aria-current={page === i ? 'page' : undefined} onClick={() => go(i)}>
                                <Icon size={17} />
                                {name}
                            </button>
                        </section>
                    );
                })}
            </nav>
        </aside>
    );
}
function Analytics({ overview, filter, show, go }) {
    const list = calls.filter((c) => filter === '' || c.d === Number(filter));
    const [query, search] = useState('');
    return (
        <>
            <div className="stats">
                {['Total calls', 'Voice minutes', 'Missed calls', 'Transfers'].map((k, i) => {
                    const Icon = [PhoneCall, Timer, PhoneMissed, ArrowUpRight][i];
                    return (
                        <div className="panel metric" key={k}>
                            <Icon size={17} />
                            <div>{k}</div>
                            <strong>
                                {
                                    [
                                        list.length,
                                        minutes(list),
                                        list.filter((c) => c.result === 3).length,
                                        list.filter((c) => c.result === 2).length,
                                    ][i]
                                }
                            </strong>
                        </div>
                    );
                })}
            </div>
            <div className="split">
                <section className="panel">
                    <h2>Call activity · last 7 days</h2>
                    <div className="activity">
                        {[6, 5, 4, 3, 2, 1, 0].map((d) => {
                            const count = calls.filter((c) => c.d === d).length;
                            return (
                                <button key={d} aria-pressed={filter === String(d)} onClick={() => show(String(d))}>
                                    {count}
                                    <span style={{ height: count * 10 }} />
                                    {new Date(day(-d) + 'T12:00').toLocaleDateString('en', { weekday: 'short' })}
                                </button>
                            );
                        })}
                    </div>
                </section>
                <section className="panel">
                    <h2>Call outcomes</h2>
                    {outcomes.map((o, i) => {
                        const n = list.filter((c) => c.result === i).length;
                        return (
                            <div key={o}>
                                <div className="row">
                                    {o}
                                    <b>{n}</b>
                                </div>
                                <progress value={n} max={list.length} />
                            </div>
                        );
                    })}
                </section>
            </div>
            <section className="panel">
                <div className="row">
                    <h2>{overview ? 'Recent calls' : 'Call history'}</h2>
                    {overview ? (
                        <button className="soft" onClick={() => go(1)}>
                            View all
                        </button>
                    ) : (
                        <select aria-label="Day" value={filter} onChange={(e) => show(e.target.value)}>
                            <option value="">Last 7 days</option>
                            {Array.from({ length: 7 }, (_, i) => (
                                <option key={i} value={i}>
                                    {day(-i)}
                                </option>
                            ))}
                        </select>
                    )}
                </div>
                {!overview && <input placeholder="Search callers or outcomes" value={query} onChange={(e) => search(e.target.value)} />}
                {list
                    .filter((c) => (c.name + ' ' + outcomes[c.result]).toLowerCase().includes(query.toLowerCase()))
                    .slice(0, overview ? 4 : undefined)
                    .map((c) => (
                        <details key={c.time}>
                            <summary>
                                <b>{c.name}</b> <small>{c.time}</small> <em>{outcomes[c.result]}</em> {Math.floor(c.seconds / 60)}:
                                {String(c.seconds % 60).padStart(2, '0')}
                            </summary>
                            <p>{scripts[c.result][0]}</p>
                            {scripts[c.result][1]}
                        </details>
                    ))}
            </section>
        </>
    );
}
function Voice({ data }) {
    const [lines, set] = useState([]);
    const [silent, warn] = useState(false);
    function speak(line) {
        try {
            const synth = window.speechSynthesis;
            synth.cancel();
            const voice = synth.getVoices().find((v) => v.localService && v.lang.startsWith('en'));
            if (!voice) throw Error();
            const msg = new SpeechSynthesisUtterance(line);
            msg.voice = voice;
            msg.rate = data.pace === 'Calm' ? 0.82 : 1;
            msg.onerror = () => warn(true);
            synth.speak(msg);
        } catch {
            warn(true);
        }
    }
    function add(...parts) {
        set([...lines, ...parts]);
        speak(parts.at(-1));
    }
    return (
        <section className="panel">
            <h2>{data.agent} · Simulated call</h2>
            <p>Choose caller prompts. Replies use local speech when available. No microphone, bookings or phone connection.</p>
            {lines.map((line, i) => (
                <p className="bubble" key={i}>
                    <b>{i % 2 ? 'Caller' : data.agent}</b>
                    <br />
                    {line}
                </p>
            ))}
            {silent && <p>Local audio unavailable. Transcript mode is active.</p>}
            <div className="row">
                {lines.length === 0 ? (
                    <button className="action" onClick={() => add(data.greeting)}>
                        Start simulation
                    </button>
                ) : (
                    <>
                        {scripts.slice(0, 3).map((pair) => (
                            <button className="soft" key={pair[0]} onClick={() => add(...pair)}>
                                {pair[0]}
                            </button>
                        ))}
                        <button
                            className="action"
                            onClick={() => {
                                window.speechSynthesis?.cancel();
                                set([]);
                            }}
                        >
                            End call
                        </button>
                    </>
                )}
            </div>
        </section>
    );
}
function App() {
    const [data, set] = useState(read);
    const [page, visit] = useState(0);
    const [filter, select] = useState('');
    const [notice, say] = useState('');
    const { contacts, slots, plan } = data;
    function go(i) {
        window.speechSynthesis?.cancel();
        visit(i);
        select('');
        say('');
        window.scrollTo(0, 0);
    }
    function save(change) {
        const next = { ...data, ...change };
        set(next);
        try {
            localStorage.setItem(key, JSON.stringify(next));
            say('Saved in this browser');
        } catch {
            say('Storage unavailable. Changes last until reload.');
        }
    }
    return (
        <div className="relay desk">
            <Side page={page} go={go} />
            <main>
                <header className="row">
                    <b>Relay · Simulated workspace</b>
                    <button
                        className="soft"
                        onClick={() => {
                            if (confirm('Reset all local demo changes?')) {
                                go(0);
                                save(seed);
                            }
                        }}
                    >
                        Reset demo
                    </button>
                </header>
                <div className="content">
                    <div className="row">
                        <div>
                            <h1>{pages[page]}</h1>
                            <small>Willow & Pine Landscaping · Fictional data only</small>
                        </div>
                        {page !== 5 && (
                            <button className="action" onClick={() => go(5)}>
                                <Play size={15} />
                                Try voice demo
                            </button>
                        )}
                    </div>
                    {notice && <em role="status">{notice}</em>}
                    {page < 2 && (
                        <Analytics
                            key={page}
                            overview={!page}
                            go={go}
                            filter={filter}
                            show={(v) => {
                                go(1);
                                select(v);
                            }}
                        />
                    )}
                    {page === 2 && (
                        <section className="panel">
                            <h2>Sales pipeline</h2>
                            {contacts.map((c, i) => (
                                <details key={c.name}>
                                    <summary>
                                        {c.name} <em>{c.stage}</em>
                                    </summary>
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            save({
                                                contacts: contacts.map((item, j) =>
                                                    i === j ? { ...item, ...Object.fromEntries(new FormData(e.currentTarget)) } : item,
                                                ),
                                            });
                                        }}
                                    >
                                        <label>
                                            Stage
                                            <select name="stage" defaultValue={c.stage}>
                                                {stages.map((s) => (
                                                    <option key={s}>{s}</option>
                                                ))}
                                            </select>
                                        </label>
                                        <label>
                                            Notes
                                            <input name="note" defaultValue={c.note} />
                                        </label>
                                        <button className="action">Save contact</button>
                                    </form>
                                </details>
                            ))}
                        </section>
                    )}
                    {page === 3 && (
                        <div className="split">
                            <section className="panel">
                                <h2>Consultations · 30 min</h2>
                                {slots.length === 0 && 'No appointments'}
                                {slots.map((s) => (
                                    <article className="row" key={s.time}>
                                        <div>
                                            <b>{contacts[s.person].name}</b>
                                            <p>{s.time.replace('T', ' ')}</p>
                                        </div>
                                        <button className="soft" onClick={() => save({ slots: slots.filter((x) => x !== s) })}>
                                            Cancel
                                        </button>
                                    </article>
                                ))}
                            </section>
                            <form
                                className="panel"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const { person, time } = Object.fromEntries(new FormData(e.currentTarget));
                                    if (!contacts[person] || new Date(time) <= new Date()) return say('Choose a future time');
                                    if (slots.some((s) => Math.abs(new Date(time) - new Date(s.time)) < 1800000))
                                        return say('Time overlaps another consultation');
                                    save({
                                        slots: [...slots, { person: Number(person), time }].sort((a, b) => a.time.localeCompare(b.time)),
                                        contacts: contacts.map((c, i) => (i === Number(person) ? { ...c, stage: 'Booked' } : c)),
                                    });
                                }}
                            >
                                <h2>New appointment</h2>
                                <label>
                                    Contact
                                    <select name="person">
                                        {contacts.map((c, i) => (
                                            <option key={i} value={i}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Local time
                                    <input required type="datetime-local" name="time" min={day(0) + 'T00:00'} defaultValue={day(1) + 'T10:00'} />
                                </label>
                                <button className="action">Book consultation</button>
                            </form>
                        </div>
                    )}
                    {page === 4 && (
                        <form
                            className="panel"
                            onSubmit={(e) => {
                                e.preventDefault();
                                save(Object.fromEntries(new FormData(e.currentTarget)));
                            }}
                        >
                            <h2>Voice settings</h2>
                            <label>
                                Receptionist name
                                <input required maxLength={40} name="agent" defaultValue={data.agent} />
                            </label>
                            <label>
                                Greeting
                                <textarea required maxLength={250} name="greeting" defaultValue={data.greeting} />
                            </label>
                            <label>
                                Speaking pace
                                <select name="pace" defaultValue={data.pace}>
                                    <option>Natural</option>
                                    <option>Calm</option>
                                </select>
                            </label>
                            <button className="action">Save receptionist</button>
                        </form>
                    )}
                    {page === 5 && <Voice data={data} />}
                    {page === 6 && (
                        <section className="panel">
                            <h2>Monthly plan preview</h2>
                            <p>Sample pricing only. No charges or subscription changes.</p>
                            <select aria-label="Plan" value={plan} onChange={(e) => save({ plan: Number(e.target.value) })}>
                                <option value="0">Starter · $49/month</option>
                                <option value="1">Growth · $129/month</option>
                            </select>
                            <p>
                                {minutes(calls)} of {plan ? 1000 : 250} voice minutes used this cycle
                            </p>
                            <progress value={minutes(calls)} max={plan ? 1000 : 250} />
                            <h2>Estimated monthly total · ${plan ? 129 : 49}</h2>
                        </section>
                    )}
                </div>
            </main>
        </div>
    );
}
createRoot(document.getElementById('root')).render(<App />);
