import { router } from './local';
import { X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
export type Row = Record<string, string | number>;
export type Records = Record<string, Row[]>;
export const options = (rows: Row[]) =>
  rows.map((r) => (
    <option key={r.id} value={r.id}>
      {r.name}
    </option>
  ));
export const form = (el: HTMLFormElement) => Object.fromEntries(new FormData(el));
export function download(name: string, data: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function csv(rows: Row[], keys: string[], name: string) {
  const encode = (v: string | number) =>
    '"' +
    String(v ?? '')
      .replace(/^(?=\s*[=+@-])/, "'")
      .replaceAll('"', '""') +
    '"';
  download(
    name + '.csv',
    [keys.join(','), ...rows.map((r) => keys.map((k) => encode(r[k])).join(','))].join('\r\n'),
    'text/csv;charset=utf-8',
  );
}
type ResponseData = { message?: string; code?: string; times?: string[] };
export function useChanges() {
  const [busy, setBusy] = useState(false),
    [message, say] = useState('');
  async function post(path: string, data: object, done?: (d: ResponseData) => void) {
    if (busy) return;
    setBusy(true);
    say('');
    try {
      const result = await router.change(path, data);
      say(result.message ?? (result.times || result.code ? '' : 'Saved'));
      done?.(result);
    } catch (e) {
      say((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const status = (busy || message) && (
    <p className="bg-muted rounded-lg p-3 text-sm" role="status">
      {busy ? 'Working…' : message}
    </p>
  );
  return { post, status, busy, clear: () => say('') };
}
export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      className="bg-background text-foreground m-auto w-[min(94vw,620px)] rounded-2xl shadow-xl backdrop:bg-slate-950/40"
    >
      <div className="bg-background sticky top-0 z-10 flex items-center justify-between border-b p-5">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <div className="space-y-4 p-5 text-sm [&_label]:block [&_label]:space-y-1">{children}</div>
    </dialog>
  );
}
