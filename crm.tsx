import { Clock3, Columns3, Download, List, Plus } from 'lucide-react';
import { useState } from 'react';
import { type Records, type Row, csv, form, Modal, options, useChanges } from './relations';

export type CRMData = { stages: string[]; history: Row[]; staff: Row[] };
const tags = (c: Row) =>
  String(c.tags || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
const stamp = (v: string | number) => String(v).replace('T', ' ').slice(0, 16);
export default function CRM({
  initialQuery,
  records: r,
  crm,
  role,
}: {
  initialQuery: string;
  records: Records;
  crm: CRMData;
  role: string;
}) {
  const { history, staff, stages } = crm,
    admin = ['Owner', 'Administrator'].includes(role);
  const [q, search] = useState(initialQuery),
    [tag, segment] = useState(''),
    [staffId, assign] = useState(''),
    [list, toggle] = useState(false),
    [mode, show] = useState(''),
    [id, select] = useState(''),
    [kind, setKind] = useState('Note'),
    [code, reveal] = useState(''),
    [tasksOnly, filterTasks] = useState(false);
  const { busy, post, status, clear } = useChanges();
  const customers = r.customers,
    person: Row = customers.find((c) => String(c.id) === id) ?? {};
  const tasks = history
    .filter((a) => a.kind === 'Task' && !a.done_at)
    .sort((a, b) => String(a.due_at).localeCompare(String(b.due_at)));
  const rows = customers.filter(
    (c) =>
      (!tag || tags(c).includes(tag)) &&
      (!staffId || staffId === String(c.staff_id)) &&
      (!tasksOnly || tasks.some((t) => t.customer_id === c.id)) &&
      Object.values(c).join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  const won = rows.filter((c) => c.stage === 'Won').length;
  const open = (view: string, c: Row = {}) => {
    clear();
    select(String(c.id ?? ''));
    reveal('');
    show(view);
  };
  const close = () => {
    show('');
    reveal('');
  };
  const move = (c: Row, stage: string) => {
    if (c.stage !== stage) post('crm/move', { customer_id: c.id, from: c.stage, stage });
  };
  const stageOptions = stages.map((s) => <option key={s}>{s}</option>);
  const related = (items: Row[] = []) => items.filter((a) => a.customer_id === person.id);
  const timeline: Row[] = [
    ...related(history),
    ...related(r.calls).map<Row>((c) => ({ ...c, kind: 'Transcript', body: c.summary, actor: c.caller })),
    ...related(r.appointments).map((a) => ({
      ...a,
      kind: 'Visit',
      created_at: a.starts,
      body: r.services.find((s) => s.id === a.service_id)?.name + ' · ' + a.status,
      actor: a.zone || 'Location time',
    })),
  ].sort((a, b) => stamp(b.created_at).localeCompare(stamp(a.created_at)));
  return (
    <section className="space-y-4 text-sm">
      <div className="panel grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
        {Object.entries({
          Customers: rows.length,
          Qualified: rows.filter((c) => c.stage === 'Qualified').length,
          Won: won,
          'Won / total': rows.length ? Math.round((100 * won) / rows.length) + '%' : '—',
        }).map(([label, count]) => (
          <div key={label} className="border-l-2 border-emerald-600/50 pl-3">
            <div className="text-muted-foreground">{label}</div>
            <b className="text-2xl">{count}</b>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="action" onClick={() => open('New customer')}>
          <Plus size={16} />
          New customer
        </button>
        <button className="soft" onClick={() => toggle(!list)}>
          {list ? <Columns3 size={15} /> : <List size={15} />}
          {list ? 'Board' : 'List'}
        </button>
        <button className={tasksOnly ? 'action' : 'soft'} aria-pressed={tasksOnly} onClick={() => filterTasks(!tasksOnly)}>
          <Clock3 size={15} />
          Open tasks · {tasks.length}
        </button>
        {admin && (
          <>
            <button className="soft" onClick={() => open('Pipeline')}>
              Pipeline
            </button>
            <button className="soft" onClick={() => open('Import customers')}>
              Import
            </button>
          </>
        )}
        <button
          className="soft"
          onClick={() =>
            csv(
              rows,
              ['name', 'phone', 'email', 'tags', 'score', 'source', 'stage', 'assigned', 'notes', 'follow_up'],
              'customers',
            )
          }
        >
          <Download size={15} />
          Export
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <input
          aria-label="Search customers"
          type="search"
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder="Search by name, phone, notes or source"
        />
        <select aria-label="Segment" value={tag} onChange={(e) => segment(e.target.value)}>
          <option value="">All tags</option>
          {Array.from(new Set(customers.flatMap(tags)))
            .sort()
            .map((t) => (
              <option key={t}>{t}</option>
            ))}
        </select>
        <select aria-label="Filter staff" value={staffId} onChange={(e) => assign(e.target.value)}>
          <option value="">All staff</option>
          {options(staff)}
        </select>
      </div>
      {!mode && status}
      {!rows.length && <p>No customers match this view.</p>}
      <div className={list ? 'space-y-2' : 'flex snap-x gap-3 overflow-x-auto pb-4'}>
        {(list ? ['All'] : stages).map((stage, i) => {
          const members = rows.filter((c) => list || c.stage === stage);
          return (
            <section
              key={stage}
              className={list ? 'space-y-2' : 'bg-muted/70 min-h-60 min-w-56 flex-1 snap-start space-y-3 rounded-xl p-3'}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const c = rows.find((c) => String(c.id) === e.dataTransfer.getData('text/relay'));
                if (c && !list) move(c, stage);
              }}
            >
              {!list && (
                <div className="flex items-center gap-2 font-semibold">
                  <span
                    className={'size-2 rounded-full ' + ['bg-slate-500', 'bg-teal-500', 'bg-emerald-600', 'bg-orange-400'][i % 4]}
                  />
                  {stage}
                  <span className="text-muted-foreground ml-auto">{members.length}</span>
                </div>
              )}
              {members.map((c) => {
                const task = tasks.find((t) => t.customer_id === c.id);
                return (
                  <article
                    key={c.id}
                    className={'panel space-y-2 p-3 ' + (list ? 'sm:grid sm:grid-cols-3 sm:items-center sm:gap-5' : '')}
                    draggable={!list}
                    onDragStart={(e) => e.dataTransfer.setData('text/relay', String(c.id))}
                  >
                    <button className="block w-full text-left break-words hover:underline" onClick={() => open('Profile', c)}>
                      <strong>{c.name}</strong>
                      <span className="text-muted-foreground block text-xs">{c.phone}</span>
                    </button>
                    <div className="space-y-2 text-xs break-words">
                      <div className="flex justify-between">
                        <span>{c.assigned}</span>
                        <b>Score {c.score}</b>
                      </div>
                      {tags(c).map((t, i) => (
                        <span key={i} className="mr-1 inline-block rounded-md bg-emerald-500/10 px-2 py-1">
                          {t}
                        </span>
                      ))}
                      {task && (
                        <p className="font-medium text-amber-700 dark:text-amber-400">
                          {stamp(task.due_at)} UTC · {task.body}
                        </p>
                      )}
                    </div>
                    <select
                      aria-label={'Move ' + c.name}
                      disabled={busy}
                      value={c.stage}
                      onChange={(e) => move(c, e.target.value)}
                    >
                      {stageOptions}
                    </select>
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>
      {mode && (
        <Modal title={mode === 'Profile' ? String(person.name) : mode} close={close}>
          {mode === 'Pipeline' ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                post('crm/pipeline', { stages: String(form(e.currentTarget).stages).trim().split('\n') }, close);
              }}
            >
              <label>
                One stage per line, in display order. Keep New, Qualified, Won and Lost.
                <textarea rows={8} name="stages" defaultValue={stages.join('\n')} />
              </label>
              <button className="action" disabled={busy}>
                Save stages
              </button>
            </form>
          ) : mode === 'Import customers' ? (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                post('crm/import', {}, close);
              }}
            >
              <p>Preview a CSV import with three built-in sample contacts. Duplicate numbers are skipped.</p>

              <button className="action" disabled={busy}>
                Import CSV
              </button>
            </form>
          ) : mode === 'Profile' ? (
            <>
              <p className="break-words">
                {person.phone} · {person.email || 'No email'} · {person.source} · {person.stage}
              </p>
              <p className="break-words whitespace-pre-wrap">{person.notes}</p>
              <p>Follow-up · {person.follow_up}</p>
              <div className="flex flex-wrap gap-2">
                <button className="soft" onClick={() => open('Edit customer', person)}>
                  Edit customer
                </button>
                <button
                  className="soft"
                  onClick={() =>
                    confirm('Remove this contact if it has no linked records?') && post('remove/customers/' + id, {}, close)
                  }
                >
                  Delete contact
                </button>
                {role !== 'Sales Manager' && (
                  <button
                    className="soft"
                    disabled={busy}
                    onClick={() => {
                      if (confirm('Preview a fictional verification code?'))
                        post('crm/code', { customer_id: id, verified: true }, (d) => reveal(d.code || ''));
                    }}
                  >
                    Issue voice code
                  </button>
                )}
              </div>
              {code && (
                <p role="status">
                  Simulated code · cannot verify identity · <strong>{code}</strong>
                </p>
              )}
              <form
                className="bg-muted space-y-2 rounded-xl p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  post('crm/activity', { customer_id: id, ...form(f) }, () => f.reset());
                }}
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <select aria-label="Activity type" name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
                    <option>Note</option>
                    <option>Task</option>
                  </select>
                  {kind === 'Task' && (
                    <>
                      <select name="staff_id" aria-label="Assign task" defaultValue={person.staff_id || ''}>
                        <option value="">Unassigned</option>
                        {options(staff)}
                      </select>
                      <label className="sm:col-span-2">
                        Due in UTC
                        <input type="datetime-local" name="due_at" required />
                      </label>
                    </>
                  )}
                </div>
                <textarea name="body" placeholder="Add an interaction or follow-up" maxLength={2000} required />
                <button className="action" disabled={busy}>
                  Add {kind.toLowerCase()}
                </button>
              </form>
              {r.calls.some((c) => !c.customer_id) && (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (confirm('Confirm this call belongs to this customer.'))
                      post('crm/link', { customer_id: id, ...form(e.currentTarget) });
                  }}
                >
                  <select className="min-w-0" name="call_id" required aria-label="Unlinked call">
                    <option value="">Select historical call</option>
                    {r.calls
                      .filter((c) => !c.customer_id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.caller} · {stamp(c.created_at)}
                        </option>
                      ))}
                  </select>
                  <button className="soft" disabled={busy}>
                    Link
                  </button>
                </form>
              )}
              <h2>Interaction history</h2>
              {!timeline.length && <p>No linked interactions yet.</p>}
              {timeline.map((t) => (
                <div className="space-y-1 border-l-2 pl-4 break-words" key={t.kind + '-' + t.id}>
                  <small>
                    {stamp(t.created_at)} · {t.actor}
                  </small>
                  <p className="whitespace-pre-wrap">
                    <b>{t.kind} · </b>
                    {t.body}
                  </p>
                  {t.kind === 'Task' && (
                    <div>
                      Due {stamp(t.due_at)} UTC · {staff.find((s) => s.id === t.staff_id)?.name || 'Unassigned'} ·{' '}
                      {t.done_at ? (
                        'Complete'
                      ) : (
                        <button className="underline" disabled={busy} onClick={() => post('crm/done', { id: t.id })}>
                          Mark complete
                        </button>
                      )}
                    </div>
                  )}
                  {t.transcript && (
                    <details>
                      <summary>Read transcript</summary>
                      <p className="whitespace-pre-wrap">{t.transcript}</p>
                    </details>
                  )}
                </div>
              ))}
            </>
          ) : (
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                const data = form(e.currentTarget);
                if (data.staff_id === 'legacy') delete data.staff_id;
                post(
                  'customers' + (id ? '/' + id : ''),
                  {
                    ...data,
                    assigned: data.staff_id === '' ? 'Unassigned' : person.assigned || 'Unassigned',
                    notes: data.notes || '—',
                    follow_up: data.follow_up || 'Pending',
                  },
                  close,
                );
              }}
            >
              <label>
                Name
                <input name="name" required defaultValue={person.name} />
              </label>
              <label>
                Phone
                <input name="phone" required type="tel" defaultValue={person.phone} />
              </label>
              <label>
                Email
                <input type="email" name="email" defaultValue={person.email || ''} />
              </label>
              <label>
                Source
                <input required name="source" defaultValue={person.source || 'Direct'} />
              </label>
              <label>
                Lead stage
                <select name="stage" defaultValue={person.stage || 'New'}>
                  {stageOptions}
                </select>
              </label>
              <label>
                Lead score · 0–100
                <input type="number" required name="score" min={0} max={100} defaultValue={person.score || 0} />
              </label>
              <label>
                Staff
                <select
                  name="staff_id"
                  defaultValue={person.staff_id || (person.assigned && person.assigned !== 'Unassigned' ? 'legacy' : '')}
                >
                  {!person.staff_id && person.assigned && person.assigned !== 'Unassigned' && (
                    <option value="legacy">{person.assigned} · existing label</option>
                  )}
                  <option value="">Unassigned</option>
                  {options(staff)}
                </select>
              </label>
              <label>
                Tags, comma separated
                <input name="tags" defaultValue={person.tags || ''} />
              </label>
              <label className="sm:col-span-2">
                Follow-up
                <input name="follow_up" defaultValue={person.follow_up} />
              </label>
              <label className="sm:col-span-2">
                Profile notes
                <textarea name="notes" defaultValue={person.notes} />
              </label>
              <button className="action" disabled={busy}>
                Save customer
              </button>
            </form>
          )}
          {status}
        </Modal>
      )}
    </section>
  );
}
