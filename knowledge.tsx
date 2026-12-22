import { router } from './local';
import { ArrowUpRight, BookOpen, Download, FileText, Globe, Plus, Search } from 'lucide-react';
import { useRef, useState } from 'react';
type Row = Record<string, string | number>;
const categories = ['FAQ', 'Service', 'Price', 'Policy', 'Description', 'General'];
const types = { manual: 'Write text', pdf: 'Sample PDF', website: 'Import website' };
type Kind = keyof typeof types;
export function Knowledge({
  initialQuery,
  entries,
  agents,
  onAgents,
}: {
  initialQuery: string;
  entries: Row[];
  agents: Row[];
  onAgents: () => void;
}) {
  const [q, find] = useState(initialQuery),
    [category, filter] = useState(''),
    [agent, assign] = useState(''),
    [state, show] = useState(''),
    [limit, more] = useState(12);
  const [entry, edit] = useState<Row>({}),
    [kind, select] = useState<Kind>('manual'),
    [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [note, say] = useState(''),
    [version, reset] = useState(0);
  const box = useRef<HTMLDialogElement>(null);
  const results = entries.filter(
    (x) =>
      (!category || x.category === category) &&
      (!agent || String(x.agent_id) === agent) &&
      (!state || x.state === state) &&
      [x.name, x.content, x.source].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  );
  function open(x: Row = {}) {
    edit(x);
    select(x.state === 'Failed' ? (x.kind as Kind) : 'manual');
    warn('');
    reset((v) => v + 1);
    box.current?.showModal();
  }
  function download() {
    const lines = [
      ['Title', 'Category', 'Agent', 'State', 'Text'],
      ...results.map((x) => [x.name, x.category, x.agent_id, x.state, x.content]),
    ];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(
        [
          lines
            .map((row) =>
              row
                .map(
                  (v) =>
                    '"' +
                    String(v)
                      .replace(/^[\s=+@-]/, "'$&")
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
    a.download = 'knowledge.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }
  async function save(form: HTMLFormElement, submitter: HTMLElement | null) {
    wait(true);
    warn('');
    const data = new FormData(form);
    data.set('kind', kind);
    data.set('publish', submitter?.dataset.publish ?? '0');
    try {
      const result = await router.change('knowledge' + (entry.id ? '/' + entry.id : ''), Object.fromEntries(data));
      box.current?.close();
      say(
        result.state === 'Failed'
          ? 'Import failed. Open the source to retry.'
          : result.state === 'Review'
            ? 'Saved for review. Open the source to verify and approve it.'
            : 'Approved for the assigned receptionist.',
      );
      filter('');
      find('');
      assign('');
      show('');
      more(12);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="space-y-5">
      <section className="panel flex flex-wrap items-center gap-4 p-5">
        <BookOpen className="text-emerald-600" />
        <div className="min-w-0 flex-1">
          <h2>Source library</h2>
          <p className="text-muted-foreground">
            {entries.filter((e) => e.state === 'Ready').length} ready · {entries.filter((e) => e.state === 'Review').length} in
            review · {entries.filter((e) => e.state === 'Failed').length} failed
          </p>
        </div>
        <button className="action" disabled={!agents.length} onClick={() => open()}>
          <Plus size={17} />
          Add source
        </button>
      </section>
      {!agents.length && <p>Create an agent first to assign a source.</p>}
      {note && <p role="status">{note}</p>}
      <section className="panel overflow-hidden">
        <div className="grid gap-3 border-b p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <label className="relative">
            <Search className="text-muted-foreground absolute top-3 left-3" size={16} />
            <input
              className="!pl-9"
              placeholder="Search titles and content"
              aria-label="Search knowledge"
              value={q}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <select aria-label="Filter category" value={category} onChange={(e) => filter(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select aria-label="Filter agent" value={agent} onChange={(e) => assign(e.target.value)}>
            <option value="">All agents</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select aria-label="Filter status" value={state} onChange={(e) => show(e.target.value)}>
            <option value="">All statuses</option>
            {['Ready', 'Review', 'Failed'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button className="soft" onClick={download} disabled={!results.length}>
            <Download size={15} />
            CSV
          </button>
        </div>
        {results.slice(0, limit).map((x) => {
          const a = agents.find((v) => v.id === x.agent_id);
          const Icon = x.kind === 'website' ? Globe : FileText;
          return (
            <article key={x.id} className="flex flex-wrap items-center gap-4 border-b px-5 py-5 last:border-none">
              <Icon size={20} className="text-muted-foreground" />
              <div className="min-w-0 flex-1 basis-48">
                <strong className="block truncate">{x.name}</strong>
                <p className="text-muted-foreground mt-1 text-xs">
                  {x.category} · {x.kind} · {a?.name}
                </p>
                <p className="mt-1 truncate text-sm">{x.problem || x.content}</p>
              </div>
              <span className="badge" data-state={x.state}>
                {x.state}
              </span>
              <button className="soft" onClick={() => open(x)}>
                {x.state === 'Failed' ? 'Retry' : x.state === 'Review' ? 'Review source' : 'Edit source'}
              </button>
              <button
                className="soft"
                onClick={() => {
                  if (confirm('Delete this demo source?')) {
                    try {
                      router.change('remove/knowledge/' + x.id);
                      say('Source deleted');
                    } catch (e) {
                      say(e.message);
                    }
                  }
                }}
              >
                Delete
              </button>
            </article>
          );
        })}
        {!results.length && (
          <p className="text-muted-foreground p-12 text-center">No matching sources. Add a source or adjust the filters.</p>
        )}
        {limit < results.length && (
          <button className="soft m-4" onClick={() => more(limit + 12)}>
            Show more
          </button>
        )}
      </section>
      <section className="panel space-y-3 p-5">
        <h2>Vapi knowledge access</h2>
        <p>Only approved sources are searchable in the simulator. Approved changes are available on the next lookup.</p>
        {agents.map((a) => (
          <p key={a.id}>
            {a.name} · {a.voice_mode !== 'live' ? 'Demo' : a.synced_at ? 'Search tool synced' : 'Sync required'}
          </p>
        ))}
        <button className="soft" onClick={onAgents}>
          Open agents <ArrowUpRight size={16} />
        </button>
      </section>
      <dialog
        ref={box}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        className="bg-background text-foreground m-auto max-h-[92svh] w-[min(94vw,620px)] rounded-2xl p-6 backdrop:bg-black/45"
      >
        <form
          key={version}
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          }}
        >
          <h2>{entry.id ? 'Manage source' : 'Add source'}</h2>
          {entry.problem && <p role="alert">{entry.problem}</p>}
          {entry.source && <p className="text-xs break-all">{entry.source}</p>}
          {(!entry.id || entry.state === 'Failed') && (
            <div className="flex flex-wrap gap-2">
              {(Object.keys(types) as Kind[]).map((k) => (
                <button type="button" key={k} className={kind === k ? 'action' : 'soft'} onClick={() => select(k)}>
                  {types[k]}
                </button>
              ))}
            </div>
          )}
          <label className="block">
            Title or FAQ question
            <input required name="name" maxLength={150} defaultValue={entry.name} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              Category
              <select name="category" defaultValue={entry.category || category || 'FAQ'}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Assigned agent
              <select required name="agent_id" defaultValue={entry.agent_id || agent || agents[0]?.id}>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {kind === 'manual' ? (
            <>
              <label className="block">
                Answer or reference text
                <textarea rows={8} name="content" required maxLength={15000} defaultValue={entry.content} />
              </label>
              <p>Verify the facts before approval. Save for review to withhold this source from future lookups.</p>
            </>
          ) : kind === 'pdf' ? (
            <label className="block">
              Sample service brochure
              <p>Garden services.pdf · fictional source</p>
            </label>
          ) : (
            <>
              <label className="block">
                Direct HTTPS page
                <input required type="url" name="url" placeholder="https://example.com/services" />
              </label>
              <label>
                <input required name="authorized" type="checkbox" className="!w-auto" /> I have permission to import this page.
              </label>
            </>
          )}
          {kind !== 'manual' && <p>Simulated import uses sample text. No file is read and no site is fetched.</p>}
          {error && (
            <p role="alert" className="text-red-600">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button className="soft" type="button" disabled={busy} onClick={() => box.current?.close()}>
              Cancel
            </button>
            <button disabled={busy} className={kind === 'manual' ? 'soft' : 'action'}>
              {busy ? 'Processing…' : kind === 'manual' ? 'Save for review' : 'Import source'}
            </button>
            {kind === 'manual' && (
              <button disabled={busy} data-publish="1" className="action">
                Approve source
              </button>
            )}
          </div>
        </form>
      </dialog>
    </div>
  );
}
