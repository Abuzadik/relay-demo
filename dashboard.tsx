import Billing, { type Finance } from './billing';
import CRM, { type CRMData } from './crm';
import { Knowledge } from './knowledge';
import Phones, { type Telephony } from './phones';
import Schedule from './schedule';
import Simulator from './simulator';
import { LiveVoice, VoiceSettings } from './voice';
import { Side, Top, actions, titles } from './workspace';
import { Head, router, denials } from './local';
import { ArrowUpRight, Bot, Download, Inbox, PhoneCall, PhoneMissed, Play, Plus, Timer } from 'lucide-react';
import { useRef, useState } from 'react';
type Row = Record<string, string | number>;
type Props = {
  finance?: Finance;
  crm?: CRMData;
  telephony?: Telephony;
  voice?: {enabled:boolean;transfers:boolean};
  voiceOptions?: { models: string[]; voices: string[]; callback: string | null };
  records: Record<string, Row[]>;
  fields: Record<string, Record<string, string>>;
  plans: Row[];
  business?: Row;
  admin: boolean;
  role: string;
};
const label = (k: string) => k.replace('_id', '').replaceAll('_', ' ');
export default function Desk({
  finance,
  records: all,
  fields,
  plans,
  business,
  admin,
  role,
  voice,
  voiceOptions,
  telephony,
  crm,
}: Props) {
  const [demoNumbers, demo] = useState(false);
  const [mode, selectMode] = useState('demo');
  const [step, move] = useState(0);
  const [tab, set] = useState('overview'),
    [search, query] = useState(''),
    [page, go] = useState(0),
    [scope, selectScope] = useState(''),
    [edit, change] = useState<Row>({}),
    [notice, say] = useState(''),
    [err, error] = useState(''),
    [busy, wait] = useState(false),
    [since, date] = useState(''),
    [agent, pick] = useState('');
  const preview = useRef<HTMLDialogElement>(null);
  const [test, start] = useState<Row>({});
  const dialog = useRef<HTMLDialogElement>(null);
  const r = Object.fromEntries(
    Object.entries(all).map(([key, list]) => [
      key,
      !scope
        ? list
        : admin && ['agents', 'calls', 'audits', 'tickets'].includes(key)
          ? list.filter((x) => String(x.business_id) === scope)
          : !admin && key === 'staff'
            ? list.filter((x) => String(x.location_id) === scope)
            : list,
    ]),
  );
  const [order, sort] = useState({ field: '', ascending: true });
  const [detail, inspect] = useState<Row>({});
  const transcript = useRef<HTMLDialogElement>(null);
  function visit(k: string, q = '') {
    sort({ field: '', ascending: true });
    set(k);
    query(q);
    go(0);
    say('');
    if (k === 'calls' && q) {
      pick('');
      date('');
    }
    window.scrollTo(0, 0);
  }
  const modules = [
    'overview',
    ...Object.keys(r),
    ...(r.calls ? ['reports'] : []),
    ...(admin || role === 'Owner' ? ['billing'] : []),
    ...(role === 'Owner' ? ['settings'] : []),
  ];

  const owner = role === 'Owner',
    overview = ['overview', 'reports'].includes(tab),
    table = overview ? (r.calls ? 'calls' : Object.keys(r)[0]) : tab;
  const schema: Record<string, string> =
    tab === 'plans'
      ? {
          name: 'text',
          price: 'number',
          annual: 'number',
          overage_cents: 'number',
          locations: 'number',
          minutes: 'number',
          agents: 'number',
          numbers: 'number',
          members: 'number',
        }
      : tab === 'team'
        ? { email: 'email', role: 'Administrator|Receptionist|Sales Manager|Accountant|Support Agent' }
        : tab === 'settings'
          ? { name: 'text' }
          : fields[table] || {};
  const writable =
    !overview &&
    !admin &&
    !['billing', 'audits', 'invoices', 'versions'].includes(tab) &&
    (tab !== 'team' || owner) &&
    (role !== 'Receptionist' || ['appointments', 'customers'].includes(tab));
  const calls = (r.calls || []).filter(
    (x) => (!since || String(x.created_at) >= since) && (!agent || String(x.agent_id) === agent),
  );
  const hasActions =
    (tab === 'team' && owner) ||
    (table === 'calls' && !admin) ||
    ['plans', 'businesses', 'versions'].includes(tab) ||
    (writable && tab !== 'team');
  const rows = (table === 'calls' ? calls : r[table] || []).filter(
    (x) => !search || Object.keys(x).some((k) => String(display(k, x)).toLowerCase().includes(search.toLowerCase())),
  );
  if (order.field)
    rows.sort(
      (a, b) =>
        (order.ascending ? 1 : -1) *
        String(display(order.field, a)).localeCompare(String(display(order.field, b)), undefined, { numeric: true }),
    );
  const heading = (k: string) =>
    (
      ({
        seconds: 'Duration',
        synced_at: 'Connection',
        suspended: 'Access',
        created_at: 'Created',
        price: 'Monthly USD',
        annual: 'Annual USD',
        overage_cents: 'Extra ¢ / min',
      }) as Record<string, string>
    )[k] || label(k);

  const columns: Record<string, string[]> = {
    locations: ['name', 'address', 'timezone'],
    services: ['name', 'minutes'],
    audits: [...(admin ? ['business_id'] : []), 'actor', 'event', 'created_at'],
    workflows: ['name', 'trigger_table', 'condition', 'action', 'status'],
    tickets: [...(admin ? ['business_id'] : []), 'name', 'status', 'description', 'created_at'],
    executions: ['message', 'status', 'created_at'],
    numbers: ['phone', 'country', 'agent_id', 'after_hours', 'status'],
    holidays: ['name', 'day'],
    calls: admin
      ? ['business_id', 'outcome', 'seconds', 'created_at']
      : ['caller', 'agent_id', 'outcome', 'seconds', 'created_at', 'summary'],
    agents: admin ? ['business_id', 'status'] : ['name', 'industry', 'language', 'voice_mode', 'status', 'synced_at'],
    versions: ['agent_id', 'created_at'],
    staff: ['name', 'location_id', 'opens', 'closes'],
    team: ['name', 'email', 'role', 'restrictions'],
    businesses: ['name', 'plan_id', 'suspended'],
  };
  const exportKeys = Object.keys(rows[0] || {}).filter(
    (k) => !['updated_at', 'id', ...(admin ? [] : ['business_id'])].includes(k),
  );
  const keys = columns[table] || exportKeys;
  function display(k: string, x: Row) {
    const v = x[k];
    if (k === 'restrictions') return v || 'None';
    if (k === 'seconds') return Math.floor(+v / 60) + ':' + String(+v % 60).padStart(2, '0');
    if (k === 'suspended') return v ? 'Suspended' : 'Active';
    if (k === 'synced_at') return v ? 'Synced' : x.voice_mode === 'live' ? 'Sync required' : 'Demo';
    if (k.endsWith('_id'))
      return (
        (k === 'plan_id'
          ? plans
          : r[{ business_id: 'businesses', agent_id: 'agents', location_id: 'locations' }[k] || schema[k]]
        )?.find((y) => y.id === v)?.name || 'Unavailable'
      );
    return v ?? '—';
  }
  function open(row: Row = {}) {
    selectMode(String(row.voice_mode || 'demo'));
    move(0);
    error('');
    change(row);
    dialog.current?.querySelector('form')?.reset();
    dialog.current?.showModal();
  }
  function post(path: string, data: Row) {
    wait(true);
    router.post(path, data, {
      preserveScroll: true,
      onError: (e) => {
        error(Object.values(e).join(' '));
        say(Object.values(e).join(' '));
      },
      onSuccess: () => {
        dialog.current?.close();
        say('Changes saved');
      },
      onFinish: () => wait(false),
    });
  }
  function csv() {
    const url = URL.createObjectURL(
      new Blob(
        [
          [exportKeys, ...rows.map((x) => exportKeys.map((k) => x[k]))]
            .map((line) =>
              line
                .map(
                  (v) =>
                    '"' +
                    String(v ?? '')
                      .replace(/^([\s=+@-])/, "'$1")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(','),
            )
            .join('\r\n'),
        ],
        { type: 'text/csv' },
      ),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = table + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000);
    return {
      day: d.toISOString().slice(0, 10),
      count: calls.filter((x) => String(x.created_at).startsWith(d.toISOString().slice(0, 10))).length,
    };
  });
  const metrics: Record<string, number> = {
    'Total calls': calls.length,
    'Voice minutes': Math.ceil(calls.reduce((n, x) => n + Number(x.duration_seconds ?? x.seconds), 0) / 60),
    'Failed or missed': calls.filter((x) => ['Failed', 'Missed'].includes(String(x.outcome))).length,
    Transfers: calls.filter((x) => x.outcome === 'Transferred').length,
    ...(admin && !scope
      ? {
          Businesses: r.businesses.length,
          Suspended: r.businesses.filter((x) => x.suspended).length,
          'Published agents': r.agents.filter((x) => x.status === 'Published').length,
          'Demo invoices ($)': r.invoices.reduce(
            (s, x) => s + (x.cents == null ? Number(x.amount_usd) : Number(x.cents) / 100),
            0,
          ),
        }
      : {}),
  };
  return (
    <div className="relay desk min-h-screen bg-[#f6f8f8] text-sm md:flex dark:bg-zinc-950">
      <Head title={titles[tab] + ' · Relay'} />
      <Side tab={tab} modules={modules} go={visit} admin={admin} />
      <main className="min-w-0 flex-1">
        <select className="mobile-module" aria-label="Jump to module" value={tab} onChange={(e) => visit(e.target.value)}>
          {modules.map((m) => (
            <option key={m} value={m}>
              {titles[m]}
            </option>
          ))}
        </select>
        <Top
          modules={modules}
          records={r}
          go={visit}
          business={business}
          role={role}
          admin={admin}
          live={false}
          warning={!!finance?.warning}
          scope={scope}
          select={(v) => {
            selectScope(v);
            go(0);
            query('');
          }}
        />
        {busy && (
          <div role="status" className="bg-emerald-700 p-1 text-center text-white">
            Saving changes…
          </div>
        )}
        <div className="mx-auto max-w-7xl space-y-5 p-4 lg:px-8 lg:py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl">{admin && tab === 'billing' ? 'Financial overview' : titles[tab]}</h1>
              <p className="text-muted-foreground mt-1 text-xs">
                {admin
                  ? scope && ['overview', 'reports', 'agents', 'calls', 'tickets', 'audits'].includes(tab)
                    ? r.businesses.find((x) => String(x.id) === scope)?.name
                    : 'Platform-wide'
                  : business?.name}{' '}
                · {role || 'Super admin'}
                {!admin && scope && ['appointments', 'staff'].includes(tab)
                  ? ' · ' + r.locations.find((x) => String(x.id) === scope)?.name
                  : ''}
              </p>
            </div>
            {tab === 'overview' && !admin && r.agents?.length > 0 && (
              <button
                className="action"
                onClick={() => {
                  start({ ...r.agents[0] });
                  preview.current?.showModal();
                }}
              >
                <Play size={15} />
                Test voice
              </button>
            )}
            {writable && (tab !== 'numbers' || demoNumbers) && !['knowledge', 'appointments', 'customers'].includes(tab) && (
              <button className="action" onClick={() => open(tab === 'settings' ? { name: business!.name } : {})}>
                <Plus size={16} />
                {actions[tab]}
              </button>
            )}
          </div>
          {owner && finance && (finance.warning || finance.blocked) && (
            <button className="soft" onClick={() => set('billing')}>
              {finance.blocked ? 'Voice spending limit reached' : 'At least 80% of voice minutes used'} · View billing
            </button>
          )}
          {denials() && <p className="panel p-3">Restricted writes · {denials()}</p>}
          {notice && (
            <button role="status" className="soft" onClick={() => say('')}>
              {notice} ×
            </button>
          )}
          {table === 'calls' && (
            <div className="filters flex flex-wrap items-end gap-3">
              <label>
                From
                <input
                  type="date"
                  value={since}
                  onChange={(e) => {
                    date(e.target.value);
                    go(0);
                  }}
                />
              </label>
              {!admin && (
                <label>
                  Receptionist
                  <select
                    value={agent}
                    onChange={(e) => {
                      pick(e.target.value);
                      go(0);
                    }}
                  >
                    <option value="">All agents</option>
                    {r.agents?.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button className="soft print:hidden" onClick={() => window.print()}>
                Print / PDF
              </button>
            </div>
          )}
          {overview && r.calls && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {Object.entries(metrics).map(([k, v], i) => {
                  const Icon = [PhoneCall, Timer, PhoneMissed, ArrowUpRight][i % 4];
                  return (
                    <div className="panel metric p-4" key={k}>
                      <Icon size={17} />
                      <div className="text-muted-foreground">{k}</div>
                      <strong className="mt-3 block text-3xl">{v}</strong>
                    </div>
                  );
                })}
              </div>
              <div className="grid gap-4 xl:grid-cols-[1.8fr_1fr]">
                <section className="panel p-5">
                  <h2>Call activity · last 7 days</h2>
                  <div className="activity mt-4 flex h-44 items-end justify-around">
                    {days.map((d) => (
                      <button
                        key={d.day}
                        title={d.day}
                        onClick={() => {
                          sort({ field: '', ascending: true });
                          set('calls');
                          query(d.day);
                          go(0);
                        }}
                        className="flex h-full w-[10%] flex-col justify-end gap-2 text-xs"
                      >
                        {d.count}
                        <div
                          className="rounded-t-md bg-[#098564] hover:bg-emerald-400"
                          style={{ height: 1 + (115 * d.count) / Math.max(1, ...days.map((x) => x.count)) }}
                        />
                        {new Date(d.day).toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' })}
                      </button>
                    ))}
                  </div>
                </section>
                <section className="panel space-y-3 p-5">
                  <h2>Call outcomes</h2>
                  {!calls.length && <p>No calls in this period.</p>}
                  {[...new Set(calls.map((x) => x.outcome))].map((o) => {
                    const n = calls.filter((x) => x.outcome === o).length;
                    return (
                      <div key={o}>
                        <div className="flex justify-between text-xs">
                          <span>{o}</span>
                          <strong>
                            {n} · {Math.round((n * 100) / calls.length)}%
                          </strong>
                        </div>
                        <div className="bg-muted mt-2 h-1.5 rounded">
                          <div
                            className="h-full rounded"
                            style={{
                              width: (n * 100) / calls.length + '%',
                              background: ['Failed', 'Missed'].includes(String(o)) ? '#d97743' : '#0b9974',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </section>
              </div>
            </>
          )}
          {tab === 'reports' && (
            <section className="panel p-5">
              <h2>{admin ? 'Business' : 'Receptionist'} performance</h2>
              <p className="text-muted-foreground mb-4 text-xs">
                Volume, average duration and missed or failed calls for the selected period
              </p>
              {(admin ? r.businesses : r.agents || [])
                .filter((x) => !admin || !scope || String(x.id) === scope)
                .map((a) => {
                  const sample = calls.filter((c) => c[admin ? 'business_id' : 'agent_id'] === a.id);
                  return (
                    <div key={a.id} className="grid grid-cols-2 gap-2 border-t py-3 sm:grid-cols-4">
                      <strong>{a.name}</strong>
                      <span>{sample.length} calls</span>
                      <span>
                        {sample.length
                          ? Math.round(sample.reduce((n, c) => n + Number(c.duration_seconds ?? c.seconds), 0) / sample.length) +
                            's average'
                          : '—'}
                      </span>
                      <span>
                        {sample.filter((c) => ['Missed', 'Failed'].includes(String(c.outcome))).length} missed or failed
                      </span>
                    </div>
                  );
                })}
              {!admin && !r.agents && <p>Individual receptionist data requires access to agents.</p>}
            </section>
          )}

          {tab === 'numbers' && (
            <div className="flex gap-2">
              <button className={demoNumbers ? 'soft' : 'action'} onClick={() => demo(false)}>
                Telephone lines
              </button>
              <button className={demoNumbers ? 'action' : 'soft'} onClick={() => demo(true)}>
                Demo numbers
              </button>
            </div>
          )}
          {tab === 'customers' && crm ? (
            <CRM initialQuery={search} key={search} records={all} crm={crm} role={role} />
          ) : tab === 'appointments' ? (
            <Schedule
              records={all}
              locationId={scope}
              place={selectScope}
              key={scope}
              role={role}
              navigate={(t) => {
                set(t);
                go(0);
                query('');
              }}
            />
          ) : tab === 'numbers' && !demoNumbers && telephony ? (
            <Phones
              data={telephony}
              owner={owner}
              agents={r.agents}
              calls={r.calls}
              ready={!!voice?.enabled}
              transfers={!!voice?.transfers}
              settings={() => set('settings')}
            />
          ) : tab === 'knowledge' ? (
            <Knowledge
              key={search}
              initialQuery={search}
              entries={r.knowledge}
              agents={r.agents}
              onAgents={() => {
                set('agents');
                go(0);
                query('');
              }}
            />
          ) : tab === 'billing' || table === 'invoices' ? (
            <Billing
              businesses={r.businesses}
              finance={finance}
              plans={plans}
              current={plans.find((p) => p.id === business?.plan_id)}
              admin={admin}
              owner={owner}
              history={table === 'invoices'}
              invoices={r.invoices}
              busy={busy}
              post={post}
            />
          ) : tab === 'settings' ? (
            <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
              <VoiceSettings connection={voice} />
              <div className="space-y-4">
                <section className="panel space-y-3 p-5">
                  <h2>Workspace connections</h2>
                  <button className="menu-row" onClick={() => visit('numbers')}>
                    Telephone routing <ArrowUpRight size={16} />
                  </button>
                  <button className="menu-row" onClick={() => visit('appointments')}>
                    Calendar & ICS export <ArrowUpRight size={16} />
                  </button>
                  <button className="menu-row" onClick={() => visit('team')}>
                    Team permissions <ArrowUpRight size={16} />
                  </button>
                </section>
                <section className="panel p-5">
                  <h2>Local workspace</h2>
                  <p>Use Team & access to simulate invitations. No messages are sent.</p>
                </section>
              </div>
            </div>
          ) : (
            <section className="panel overflow-hidden">
              {tab === 'team' && (
                <p className="bg-muted p-4 text-sm">
                  Owners manage billing, invitations and connections. Administrators manage operations. Specialist roles access
                  their assigned tools.
                </p>
              )}
              {tab === 'workflows' && (
                <p className="bg-muted p-4 text-sm">
                  Rules create internal activities when a matching call, appointment or customer changes. No external messages are
                  sent.
                </p>
              )}
              <div className="table-tools flex flex-wrap items-center gap-3 p-5">
                <h2 className="mr-auto capitalize">
                  {titles[table]} · {rows.length}
                </h2>
                <div>
                  <input
                    aria-label="Search records"
                    placeholder={'Search ' + titles[table].toLowerCase()}
                    value={search}
                    onChange={(e) => {
                      query(e.target.value);
                      go(0);
                    }}
                  />
                </div>
                <button className="soft" disabled={!rows.length} onClick={csv}>
                  <Download size={16} /> CSV
                </button>
              </div>
              {table === 'agents' && !admin ? (
                <div className="agent-grid">
                  {rows.slice(page * 10, page * 10 + 10).map((x) => (
                    <article key={x.id}>
                      <div className="flex items-center gap-3">
                        <Bot className="text-emerald-600" size={24} />
                        <h2 className="mr-auto">{x.name}</h2>
                        <span className="badge" data-state={x.status}>
                          {x.status}
                        </span>
                      </div>
                      <p className="text-muted-foreground my-3">
                        {x.industry} · {x.language} · {x.hours}
                      </p>
                      <p className="mb-4 line-clamp-2">{x.greeting}</p>
                      <div className="flex flex-wrap gap-2">
                        {writable && (
                          <button className="soft" onClick={() => open(x)}>
                            Edit
                          </button>
                        )}
                        <button
                          className="soft"
                          onClick={() => {
                            start({ ...x });
                            preview.current?.showModal();
                          }}
                        >
                          <Play size={14} /> Demo Preview
                        </button>
                      </div>
                      {owner ? (
                        <LiveVoice agent={x} enabled={!!voice?.enabled} />
                      ) : (
                        <span className="badge" data-state={x.voice_mode}>
                          {x.voice_mode || 'Demo'}
                        </span>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="overflow-auto">
                  <table className="records w-full">
                    <thead>
                      <tr>
                        {hasActions && <th>Actions</th>}
                        {keys.map((k) => (
                          <th key={k} aria-sort={order.field !== k ? 'none' : order.ascending ? 'ascending' : 'descending'}>
                            <button
                              className="capitalize"
                              onClick={() => {
                                sort({ field: k, ascending: order.field !== k || !order.ascending });
                                go(0);
                              }}
                            >
                              {heading(k)} {order.field === k ? (order.ascending ? '↑' : '↓') : '↕'}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(page * 10, page * 10 + 10).map((x, i) => (
                        <tr key={x.id ?? i}>
                          {hasActions && (
                            <td className="row-actions">
                              {writable && !['calls', 'executions'].includes(tab) && (tab !== 'team' || x.role !== 'Owner') && (
                                <button
                                  className="soft"
                                  onClick={() => confirm('Remove this demo record?') && post('remove/' + tab + '/' + x.id, {})}
                                >
                                  Delete
                                </button>
                              )}
                              {tab === 'team' && owner && x.role !== 'Owner' && (
                                <button className="soft" onClick={() => open(x)}>
                                  Edit role
                                </button>
                              )}
                              {table === 'calls' && !admin && (
                                <button
                                  className="soft"
                                  onClick={() => {
                                    inspect(x);
                                    transcript.current?.showModal();
                                  }}
                                >
                                  Review
                                </button>
                              )}
                              {tab === 'plans' || (writable && tab !== 'team' && !x.provider_call) ? (
                                <button className="soft" onClick={() => open(x)}>
                                  Edit
                                </button>
                              ) : tab === 'businesses' ? (
                                <button
                                  className="soft"
                                  onClick={() => confirm('Change access?') && post('/admin/suspend/' + x.id, {})}
                                >
                                  {x.suspended ? 'Restore' : 'Suspend'}
                                </button>
                              ) : tab === 'versions' ? (
                                <button
                                  className="soft"
                                  onClick={() =>
                                    confirm('Restore this version?') &&
                                    post('/api/v1/agents/' + x.agent_id, JSON.parse(String(x.snapshot)))
                                  }
                                >
                                  Restore
                                </button>
                              ) : null}
                            </td>
                          )}
                          {keys.map((k) => (
                            <td data-label={heading(k)} title={String(display(k, x))} key={k}>
                              {['outcome', 'status', 'suspended', 'synced_at', 'voice_mode', 'role'].includes(k) ? (
                                <span className="badge" data-state={display(k, x)}>
                                  {display(k, x)}
                                </span>
                              ) : (
                                display(k, x)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {!rows.length && (
                <div className="p-9 text-center">
                  <Inbox className="mx-auto mb-3 text-emerald-600" />
                  <strong>{search ? 'No matches' : 'No ' + titles[table].toLowerCase() + ' yet'}</strong>
                  {search && (
                    <button className="soft ml-3" onClick={() => query('')}>
                      Clear search
                    </button>
                  )}
                </div>
              )}
              <div className="flex justify-end gap-4 p-4">
                <button disabled={!page} onClick={() => go(page - 1)}>
                  Previous
                </button>
                Page {page + 1} of {Math.max(1, Math.ceil(rows.length / 10))}
                <button disabled={rows.length <= (page + 1) * 10} onClick={() => go(page + 1)}>
                  Next
                </button>
              </div>
            </section>
          )}
        </div>
      </main>
      <dialog ref={transcript} className="m-auto w-[min(94vw,610px)] space-y-4 p-6">
        <h2>{detail.caller}</h2>
        <p>
          {detail.created_at} · {detail.outcome} · {detail.provider_call ? 'Vapi' : 'Demo / manual'} ·{' '}
          {detail.duration_seconds ?? detail.seconds}s {detail.cost_usd != null ? ' · USD ' + detail.cost_usd : ''}
        </p>
        <strong>Summary</strong>
        <p>{detail.summary}</p>
        <strong>Transcript</strong>
        <p className="bg-muted rounded-xl p-4 whitespace-pre-wrap">{detail.transcript || 'No transcript available.'}</p>
        <button className="soft" onClick={() => transcript.current?.close()}>
          Close
        </button>
      </dialog>
      <dialog
        onClose={() => {
          window.speechSynthesis?.cancel();
          start({});
        }}
        ref={preview}
        className="bg-background text-foreground m-auto w-[min(92vw,480px)] rounded-xl p-6 backdrop:bg-black/40"
      >
        <Simulator key={test.id} agent={test} sources={(r.knowledge || []).filter((x) => x.state === 'Ready')} />
        <button
          className="soft mt-5"
          onClick={() => {
            window.speechSynthesis?.cancel();
            preview.current?.close();
          }}
        >
          Close
        </button>
      </dialog>
      <dialog
        ref={dialog}
        className="bg-background text-foreground m-auto max-h-[88vh] w-[min(92vw,580px)] rounded-xl p-6 backdrop:bg-black/40"
      >
        <form
          key={tab + JSON.stringify(edit)}
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (tab === 'agents' && step < 2) {
              move(step + 1);
              return;
            }
            post((tab === 'plans' ? '/admin/' : '/api/v1/') + tab + (edit.id ? '/' + edit.id : ''), {
              ...Object.fromEntries(new FormData(e.currentTarget)),
              ...(tab === 'team' ? { restrictions: new FormData(e.currentTarget).getAll('deny').join(', ') } : {}),
            } as Row);
          }}
        >
          <h2 className="flex items-center gap-2">
            {tab === 'agents' ? (
              <>
                <Bot size={21} /> Agent builder
              </>
            ) : edit.id ? (
              'Edit · ' + titles[tab]
            ) : (
              actions[tab]
            )}
          </h2>
          {tab === 'agents' && (
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className={'h-1 flex-1 rounded ' + (step >= i ? 'bg-emerald-600' : 'bg-muted')} />
              ))}
            </div>
          )}
          {tab === 'agents' && (
            <p>
              Step {step + 1} of 3 · {['Identity and voice', 'Conversation and hours', 'Routing and publication'][step]}
            </p>
          )}
          {tab === 'agents' && (
            <div className={step === 0 ? 'space-y-3' : 'hidden'}>
              <label className="block">
                Voice mode
                <select name="voice_mode" value={mode} onChange={(e) => selectMode(e.target.value)}>
                  <option value="demo">Demo</option>
                  <option value="live">Provider preview (simulated)</option>
                </select>
              </label>
              {mode === 'live' ? (
                <>
                  <label className="block">
                    AI model
                    <select
                      name="model"
                      defaultValue={voiceOptions?.models.includes(String(edit.model)) ? edit.model : 'gpt-4o-mini'}
                    >
                      {voiceOptions?.models.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    Vapi voice
                    <select name="voice" defaultValue={voiceOptions?.voices.includes(String(edit.voice)) ? edit.voice : 'Clara'}>
                      {voiceOptions?.voices.map((v) => <option key={v}>{v}</option>)}
                    </select>
                  </label>
                  <p>Save as Testing or Published. Sync updates only this browser.</p>
                </>
              ) : (
                <>
                  <input type="hidden" name="model" value="Simulator" />
                  <input type="hidden" name="voice" value="Browser default" />
                  <p>Browser speech simulation only. No calls or remote routing.</p>
                </>
              )}
            </div>
          )}
          {tab === 'workflows' && 'Use * for any change or an exact field value.'}
          {Object.entries(schema).map(([k, t], idx) => {
            if (tab === 'agents' && ['voice', 'model'].includes(k)) return null;
            const attrs = {
              name: k,
              required: tab !== 'agents' || Math.floor(idx / 4) === step,
              defaultValue: edit[k] ?? (k === 'location_id' ? scope : ''),
            };
            return (
              <label className={tab === 'agents' && Math.floor(idx / 4) !== step ? 'hidden' : 'block capitalize'} key={k}>
                {label(k)}
                {t === 'long' ? (
                  <textarea {...attrs} />
                ) : t.includes('|') || r[t] ? (
                  <select {...attrs}>
                    <option value="">Select…</option>
                    {r[t]
                      ? r[t].map((y) => (
                          <option key={y.id} value={y.id}>
                            {y.name}
                          </option>
                        ))
                      : t.split('|').map((v) => <option key={v}>{v}</option>)}
                  </select>
                ) : (
                  <input
                    {...attrs}
                    type={t === 'zone' ? 'text' : t}
                    placeholder={t === 'zone' ? 'Europe/London' : t === 'email' ? 'alex@example.test' : ''}
                  />
                )}
              </label>
            );
          })}
          {tab === 'team' && (
            <fieldset className="space-y-2">
              <legend>Restrict writes for this member</legend>
              <p>
                Use @example.test addresses. Select the member in Demo access to preview restrictions. Invitations are local only.
              </p>
              {['CRM', 'Appointments', 'Knowledge', 'Support', 'Configuration'].map((k) => (
                <label key={k} className="flex items-center gap-3">
                  <input
                    className="!w-auto"
                    type="checkbox"
                    name="deny"
                    value={k}
                    defaultChecked={String(edit.restrictions || '').includes(k)}
                  />
                  {k}
                </label>
              ))}
            </fieldset>
          )}
          <p role="alert">{err}</p>
          <div className="flex justify-end gap-3">
            <button type="button" className="soft" onClick={() => dialog.current?.close()}>
              Cancel
            </button>{' '}
            {tab === 'agents' && step > 0 && (
              <button type="button" className="soft" onClick={() => move(step - 1)}>
                Back
              </button>
            )}
            <button className="action" disabled={busy}>
              {tab === 'agents' && step < 2 ? 'Continue' : 'Save'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
