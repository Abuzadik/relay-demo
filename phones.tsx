import { router } from './local';
import { ArrowRight, Clock3, KeyRound, Phone, PhoneIncoming, RefreshCw } from 'lucide-react';
import { useRef, useState } from 'react';
type Row = Record<string, string | number>;
export type Telephony = { twilio: boolean; lines: Row[]; incoming: Row[] };
type Choice = { id: string; provider: string; number: string };
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
async function api(path, data = {}) {
  return router.change('phones/' + path, data);
}
export default function Phones({
  data,
  agents,
  calls,
  owner,
  ready,
  transfers,
  settings,
}: {
  data: Telephony;
  agents: Row[];
  calls: Row[];
  owner: boolean;
  ready: boolean;
  transfers: boolean;
  settings: () => void;
}) {
  const { lines, incoming } = data;
  const dialog = useRef<HTMLDialogElement>(null),
    connectionDialog = useRef<HTMLDialogElement>(null);
  const [selected, choose] = useState<Choice>(),
    [origin, from] = useState('vapi'),
    [after, route] = useState('Voicemail'),
    [inventory, load] = useState<Choice[]>([]),
    [busy, wait] = useState(false),
    [message, say] = useState(''),
    [error, warn] = useState(''),
    [line, filter] = useState(''),
    [version, reset] = useState(0);
  const eligible = agents.filter((a) => a.status === 'Published');
  const current = lines.find((x) => x.remote_id === selected?.id);
  const history = calls.filter((c) => c.phone_line_id && (!line || String(c.phone_line_id) === line));
  const priced = history.filter((c) => c.cost_usd != null);
  const recent = incoming.filter((c) => !line || String(c.phone_line_id) === line);
  function reload() {
    router.reload();
  }
  function open(item: Choice, source: string) {
    const old = lines.find((x) => x.remote_id === item.id);
    reset((v) => v + 1);
    from(source);
    choose(item);
    route(String(old?.after_hours || 'Voicemail'));
    warn('');
    dialog.current?.showModal();
  }
  async function run(work: () => Promise<string>) {
    wait(true);
    warn('');
    say('');
    try {
      say(await work());
      reload();
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function sync(source: string) {
    load([]);
    from(source);
    run(async () => {
      const response = (await api('inventory', { provider: source })).inventory || [];
      load(response);
      return response.length
        ? 'Choose an existing number to review routing.'
        : 'Connection verified. No supported numbers returned.';
    });
  }
  const stats = [
    ['Connected lines', lines.filter((l) => !l.paused && l.health === 'Connected').length],
    ['Completed reports', history.length],
    ['Minutes', (history.reduce((s, c) => s + Number(c.duration_seconds ?? c.seconds), 0) / 60).toFixed(2)],
    ['Reported cost', priced.length ? '$' + priced.reduce((s, c) => s + Number(c.cost_usd), 0).toFixed(4) : '—'],
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(([name, value]) => (
          <div className="panel p-4" key={name}>
            <p className="text-muted-foreground">{name}</p>
            <strong className="mt-2 block text-2xl">{value}</strong>
          </div>
        ))}
      </div>
      {owner && (
        <section className="panel space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2>Simulated provider connections</h2>
            <button className="soft" onClick={settings}>
              Voice settings <ArrowRight size={15} />
            </button>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {['vapi', 'twilio'].map((source) => (
              <div key={source} className="rounded-xl border p-4">
                <div className="flex items-center gap-2 font-semibold">
                  <Phone size={16} />
                  {source === 'vapi' ? 'Vapi' : 'Twilio'}
                </div>
                <p className="text-muted-foreground my-3 text-sm">
                  {source === 'vapi'
                    ? ready
                      ? 'Check number assignments and webhook settings.'
                      : 'Enable simulated voice in Settings.'
                    : data.twilio
                      ? 'Simulated account · voice numbers only'
                      : 'Connect a Twilio account with an existing voice number.'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(source === 'vapi' || data.twilio) && (
                    <button className="soft" disabled={busy} onClick={() => sync(source)}>
                      <RefreshCw size={15} />
                      {source === 'vapi' ? 'Sync Vapi numbers' : 'Test and sync Twilio'}
                    </button>
                  )}
                  {source === 'twilio' && (
                    <button
                      className="soft"
                      onClick={() => {
                        warn('');
                        connectionDialog.current?.showModal();
                      }}
                    >
                      <KeyRound size={15} />
                      {data.twilio ? 'Reconnect demo' : 'Connect Twilio'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {inventory.length > 0 && (
            <div>
              <p className="mb-2">Existing numbers · first 100 results</p>
              {inventory.map((n) => (
                <div key={n.id} className="flex flex-wrap items-center justify-between border-t py-2">
                  <span>
                    {n.number} · {n.provider}
                  </span>
                  <button className="soft" disabled={!ready || busy} onClick={() => open(n, origin)}>
                    Review routing
                  </button>
                </div>
              ))}
            </div>
          )}
          <p className="text-muted-foreground text-xs">
            Sync reads inventory only. Connecting an existing number requires separate confirmation.
          </p>
        </section>
      )}
      {message && (
        <p role="status" className="rounded-lg border p-3">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <section className="panel">
        <div className="flex items-center justify-between border-b p-5">
          <h2>Inbound routing</h2>
          <button className="soft" onClick={reload}>
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
        {!lines.length && (
          <div className="space-y-2 p-8 text-center">
            <PhoneIncoming className="mx-auto text-emerald-600" />
            <strong className="block">No connected lines</strong>
            <p className="text-muted-foreground">
              {owner
                ? 'Sync an existing provider number or open Demo numbers to practice.'
                : 'Ask the owner to connect a number.'}
            </p>
          </div>
        )}
        {lines.map((l) => (
          <article key={l.id} className="space-y-3 border-b p-5 last:border-none">
            <div className="flex flex-wrap items-center gap-3">
              <strong className="text-lg">{l.number}</strong>
              <span className="capitalize">{l.provider}</span>
              <span className="badge" data-state={l.paused ? 'Paused' : l.health}>
                {l.paused ? 'Paused' : l.health}
              </span>
            </div>
            <p className="flex items-center gap-2">
              <Clock3 size={16} />
              {String(l.days)
                .split(',')
                .map((d) => days[+d - 1])
                .join(' ')}{' '}
              · {l.opens}–{l.closes} · {l.timezone}
            </p>
            <p>
              {agents.find((a) => a.id === l.agent_id)?.name} during hours · {l.after_hours} after hours · {l.fallback} if
              unavailable
            </p>
            <p className="text-muted-foreground text-xs">Checked {l.checked_at || 'Never'} UTC</p>
            {owner && (
              <div className="flex flex-wrap gap-2">
                <button
                  className="soft"
                  disabled={busy}
                  onClick={() =>
                    open({ id: String(l.remote_id), number: String(l.number), provider: String(l.provider) }, String(l.provider))
                  }
                >
                  Edit routing
                </button>
                <button className="soft" disabled={busy} onClick={() => run(async () => (await api('check/' + l.id)).status)}>
                  Test routing
                </button>
                <button
                  className="soft"
                  disabled={busy}
                  onClick={() =>
                    confirm(l.paused ? 'Resume simulated routing?' : 'Pause this simulated route?') &&
                    run(async () => {
                      await api('pause/' + l.id, { paused: !l.paused });
                      return 'Routing updated.';
                    })
                  }
                >
                  {l.paused ? 'Resume' : 'Pause'}
                </button>
              </div>
            )}
          </article>
        ))}
      </section>
      <section className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>Incoming calls</h2>
          <div>
            <select aria-label="Filter by line" value={line} onChange={(e) => filter(e.target.value)}>
              <option value="">All lines</option>
              {lines.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.number}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-muted-foreground my-3 text-xs">
          Latest 100 requests · usage above includes all matching Vapi reports. Simulated costs only.
        </p>
        {!recent.length && <p className="text-muted-foreground py-4">No incoming call activity yet.</p>}
        {recent.map((c) => {
          const record = history.find((h) => h.provider_call === c.call_uuid);
          return (
            <details key={c.id} className="border-t py-3">
              <summary className="cursor-pointer">
                {c.caller} → {lines.find((l) => l.id === c.phone_line_id)?.number} · {c.route} · {record?.outcome || c.status}
              </summary>
              <p className="py-2">
                {c.created_at} UTC ·{' '}
                {record
                  ? String(record.duration_seconds ?? record.seconds) +
                    's · ' +
                    (record.cost_usd != null ? '$' + record.cost_usd : 'Cost unavailable')
                  : 'Awaiting report'}
              </p>
              <p>{record?.summary}</p>
              <p className="mt-2 break-words whitespace-pre-wrap">{record?.transcript}</p>
            </details>
          );
        })}
      </section>
      <dialog
        ref={connectionDialog}
        className="bg-background text-foreground m-auto w-[min(94vw,480px)] rounded-xl p-6 backdrop:bg-black/40"
      >
        <form
          autoComplete="off"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget;
            run(async () => {
              await api('connect', Object.fromEntries(new FormData(f)));
              f.reset();
              connectionDialog.current?.close();
              return 'Simulated connection ready. Use Test and sync Twilio to list numbers.';
            });
          }}
        >
          <h2>Connect Twilio</h2>
          <p>Simulate connecting a fictional Twilio account. No external requests.</p>
          {error && <p role="alert">{error}</p>}
          <button
            type="button"
            className="soft"
            onClick={() => {
              connectionDialog.current?.close();
              connectionDialog.current?.querySelector('form')?.reset();
            }}
          >
            Cancel
          </button>{' '}
          <button disabled={busy} className="action">
            Test and save
          </button>
        </form>
      </dialog>
      <dialog
        ref={dialog}
        className="bg-background text-foreground m-auto max-h-[90svh] w-[min(94vw,580px)] rounded-xl p-6 backdrop:bg-black/40"
      >
        <form
          key={version}
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            run(async () => {
              const result = await api('assign', {
                ...Object.fromEntries(d),
                days: d.getAll('days'),
                origin,
                number: selected?.number,
                remote: selected?.id,
              });
              dialog.current?.close();
              return 'Provider response · ' + result.status;
            });
          }}
        >
          <h2>Route {selected?.number}</h2>
          <label className="block">
            Published demo receptionist
            <select required name="agent_id" defaultValue={current?.agent_id}>
              <option value="">Select agent</option>
              {eligible.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          {!eligible.length && <p>Publish a demo agent first.</p>}
          <label className="block">
            Time zone
            <input
              name="timezone"
              required
              defaultValue={current?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            {days.map((day, i) => (
              <label key={day}>
                <input
                  type="checkbox"
                  name="days"
                  value={i + 1}
                  defaultChecked={
                    current
                      ? String(current.days)
                          .split(',')
                          .includes(String(i + 1))
                      : i < 5
                  }
                  className="!w-auto"
                />{' '}
                {day}
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label>
              Opens
              <input type="time" required defaultValue={current?.opens || '09:00'} name="opens" />
            </label>
            <label>
              Closes
              <input type="time" required defaultValue={current?.closes || '17:00'} name="closes" />
            </label>
          </div>
          <p className="text-xs">Equal times mean all day. Holidays use the after-hours route.</p>
          <label className="block">
            After hours
            <select name="after_hours" value={after} onChange={(e) => route(e.target.value)}>
              <option>Assistant</option>
              <option>Voicemail</option>
              <option>Callback</option>
              <option disabled={!transfers}>Transfer</option>
            </select>
          </label>
          {after === 'Transfer' && (
            <label className="block">
              Verified staff phone
              <input name="destination" required placeholder="+12025550123" defaultValue={current?.destination} />
            </label>
          )}
          <label className="block">
            Unavailable agent or disabled transfer
            <select name="fallback" defaultValue={current?.fallback}>
              <option>Voicemail</option>
              <option>Callback</option>
            </select>
          </label>
          <p>Voicemail captures a transcript. Callback requests require staff review. Neither places an outbound call.</p>
          <label className="block">
            <input className="!w-auto" type="checkbox" name="confirm" required /> Confirm simulated routing changes. No real
            numbers or providers are affected.
          </label>
          {error && <p role="alert">{error}</p>}
          <button type="button" className="soft" onClick={() => dialog.current?.close()}>
            Cancel
          </button>{' '}
          <button className="action" disabled={!eligible.length || busy}>
            Apply demo routing
          </button>
        </form>
      </dialog>
    </div>
  );
}
