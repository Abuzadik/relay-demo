import { useState } from 'react';
type Row = Record<string, string | number>;
export type Finance = {
  mrr: number;
  due: number | string;
  months: Row[];
  accounts: Row[];
  status: string;
  warning: boolean;
  blocked: boolean;
  seconds: number;
  extra: number;
  missing: number;
  cost: number;
  s?: Row;
};
const usd = (amount: number) => amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
export default function Billing({
  businesses,
  finance: f,
  plans,
  current,
  invoices,
  admin,
  owner,
  history,
  post,
  busy,
}: {
  businesses?: Row[];
  finance?: Finance;
  plans: Row[];
  current?: Row;
  invoices: Row[];
  admin: boolean;
  owner: boolean;
  history: boolean;
  post: (path: string, data: Row) => void;
  busy: boolean;
}) {
  const [cycle, setCycle] = useState('monthly'),
    [promo, code] = useState(''),
    [trial, toggle] = useState(false);
  function checkout(id) {
    post('/payments/' + id, { result: 'paid' });
  }
  const change = (data: Row) => post('/api/v1/billing', data);
  const hero = 'rounded-xl bg-[#10362d] p-6 text-white';
  return (
    <div className="space-y-6">
      <p className="text-sm font-semibold tracking-wide text-teal-600">DEMO BILLING · USD · No real payments</p>
      {!history &&
        f &&
        (admin ? (
          <>
            <section className={hero}>
              <p>Actual collections $0 · Live payments disabled</p>
              <div className="mt-6 grid gap-5 sm:grid-cols-3">
                {Object.entries({ 'Demo MRR': f.mrr, 'Demo ARR': 12 * f.mrr, 'Demo outstanding': Number(f.due) }).map(
                  ([label, n]) => (
                    <div key={label}>
                      {label}
                      <div className="text-3xl font-semibold">{usd(n)}</div>
                    </div>
                  ),
                )}
              </div>
            </section>
            <section className="panel space-y-4 p-6">
              <h2>Customer subscriptions</h2>
              {f.accounts.map((a, i) => (
                <div key={i} className="grid gap-2 border-t pt-3 sm:grid-cols-4">
                  <strong>{a.name}</strong>
                  <span>
                    {a.plan} {a.cycle}
                  </span>
                  {a.status}
                  <span>{usd(+a.mrr)} / mo</span>
                </div>
              ))}
            </section>
            <section className="panel overflow-auto p-6">
              <h2>Revenue & expenses</h2>
              <table className="records w-full text-left">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Demo paid</th>
                    <th>Simulated voice</th>
                    <th>Missing costs</th>
                    <th>Est. demo gross profit</th>
                    <th>Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {f.months.map((m) => (
                    <tr key={m.month}>
                      <td data-label="Month">{m.month}</td>
                      <td data-label="Demo paid">{usd(+m.demo)}</td>
                      <td data-label="Simulated voice">{usd(+m.cost)}</td>
                      <td data-label="Missing costs">{m.missing}</td>
                      <td data-label="Est. demo gross profit">{usd(+m.demo - +m.cost)}</td>
                      <td data-label="Margin">{+m.demo ? ((1 - +m.cost / +m.demo) * 100).toFixed(1) + '%' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        ) : (
          current && (
            <>
              <section className={hero}>
                <p>
                  {f.status} · {f.s?.cycle} {f.s && !f.s.cancelled && ' · Renews ' + f.s.renews}
                </p>
                <h2 className="my-4 text-3xl">
                  {current.name} · {(f.seconds / 60).toFixed(2)} / {current.minutes} min
                </h2>
                <progress className="w-full accent-emerald-400" value={f.seconds} max={+current.minutes * 60} />
                <p>
                  This month · {usd(f.extra / 100)} demo overage · Simulated voice ${Number(f.cost).toFixed(4)} · {f.missing}{' '}
                  costs pending
                </p>
                {f.due && (
                  <p className="mt-3 text-amber-200">
                    Unpaid since {f.due}. New resources and voice sessions pause after seven days.
                  </p>
                )}
              </section>
              {f.s && (
                <form
                  className="flex flex-wrap items-center gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    change({ action: 'cap', cap: String(new FormData(e.currentTarget).get('cap')) });
                  }}
                >
                  <label>
                    Monthly overage limit ${' '}
                    <input type="number" min="0" name="cap" placeholder="Unlimited" defaultValue={f.s.cap ?? ''} />
                  </label>
                  <button className="soft" disabled={busy}>
                    Save limit
                  </button>
                  {!f.s.cancelled && (
                    <button
                      type="button"
                      className="soft"
                      disabled={busy}
                      onClick={() => confirm('Cancel this demo subscription now?') && change({ action: 'cancel' })}
                    >
                      Cancel now
                    </button>
                  )}
                </form>
              )}
              <div className="flex flex-wrap items-center gap-3">
                {['monthly', 'annual'].map((c) => (
                  <button key={c} className={cycle === c ? 'action' : 'soft'} onClick={() => setCycle(c)}>
                    {c}
                  </button>
                ))}
                {!f.s && (
                  <>
                    <label>
                      <input type="checkbox" checked={trial} onChange={(e) => toggle(e.target.checked)} /> 14-day trial
                    </label>
                    <input
                      aria-label="Promo code"
                      placeholder="WELCOME20 · 20% off"
                      value={promo}
                      onChange={(e) => code(e.target.value)}
                    />
                  </>
                )}
              </div>
              <p className="text-sm">
                Switching starts a full cycle immediately without credit. Offers apply to the first base invoice. Usage resets
                each calendar month.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {plans.map((p) => {
                  const active = current.id === p.id && f.s?.cycle === cycle && !f.s.cancelled;
                  return (
                    <section className="panel space-y-3 p-6" key={p.id}>
                      <h2>{p.name}</h2>
                      <strong className="text-2xl">${cycle === 'monthly' ? p.price : p.annual}</strong> /{' '}
                      {cycle === 'monthly' ? 'month' : 'year'}
                      <p>
                        {p.minutes} min · {p.overage_cents}¢ per extra min
                      </p>
                      <p>
                        {p.agents} agents · {p.numbers} lines · {p.members} seats · {p.locations} locations
                      </p>
                      <button
                        className="action"
                        disabled={busy || active}
                        onClick={() => change({ plan_id: p.id, cycle, promo: f.s ? '' : promo, trial: !f.s && trial ? 1 : 0 })}
                      >
                        {active ? 'Current plan' : 'Simulate ' + p.name}
                      </button>
                    </section>
                  );
                })}
              </div>
            </>
          )
        ))}
      <section className="panel space-y-4 p-6">
        <h2>Invoices & payment history</h2>
        {!invoices.length && 'No invoices yet.'}
        {invoices.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div>
              {admin && businesses?.find((b) => b.id === i.business_id)?.name} {i.plan} · Invoice #{i.id}
              <p className="text-sm">
                {i.created_at} · {i.status} {i.paid_at}
              </p>
            </div>
            <strong>{usd(i.cents == null ? +i.amount_usd : +i.cents / 100)}</strong>
            {i.paid_at
              ? !admin && (
                  <button className="soft" onClick={() => window.print()}>
                    Print receipt
                  </button>
                )
              : ['Open', 'Failed'].includes(String(i.status)) &&
                (admin
                  ? !i.session &&
                    ['paid', 'failed'].map((result) => (
                      <button
                        key={result}
                        className="soft"
                        disabled={busy}
                        onClick={() => post('/payments/' + i.id, { business_id: i.business_id, result })}
                      >
                        Manual · {result}
                      </button>
                    ))
                  : owner && (
                      <button className="soft" onClick={() => checkout(i.id)}>
                        Simulate payment
                      </button>
                    ))}
          </div>
        ))}
      </section>
    </div>
  );
}
