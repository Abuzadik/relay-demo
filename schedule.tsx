import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Plus } from 'lucide-react';
import { useState } from 'react';
import { csv, download, form, Modal, options, type Records, type Row, useChanges } from './relations';
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const iso = (date: Date) => date.toISOString().slice(0, 10);
const dateAt = (day: string) => new Date(day + 'T12:00Z');
const localDay = (zone: string) => new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(new Date());
const find = (rows: Row[], id: string | number) => rows.find((x) => String(x.id) === String(id));
function calendarFile(rows: Row[]) {
  const utc = (time: string | number) => String(time).replace(' ', 'T').replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Relay//Bookings//EN', 'CALSCALE:GREGORIAN'];
  for (const a of rows) {
    const when = (key: string, instant: string | number, local: string | number) =>
      instant
        ? key + ':' + utc(instant)
        : key + ';TZID=' + a.locationZone + ':' + String(local).replace(' ', 'T').replace(/[-:]/g, '').padEnd(15, '0');
    lines.push(
      'BEGIN:VEVENT',
      'UID:booking-' + a.business_id + '-' + a.id + '@' + location.hostname,
      'DTSTAMP:' + utc(new Date().toISOString()),
      'SEQUENCE:' + a.revision,
      'SUMMARY:Relay appointment #' + a.id,
      when('DTSTART', a.starts_utc, a.starts),
      when('DTEND', a.ends_utc, a.ends),
      'END:VEVENT',
    );
  }
  download('relay.ics', [...lines, 'END:VCALENDAR', ''].join('\r\n'), 'text/calendar');
}
export default function Schedule({
  records: r,
  role,
  navigate,
  locationId,
  place,
}: {
  locationId: string;
  place: (id: string) => void;
  records: Records;
  role: string;
  navigate: (tab: string) => void;
}) {
  const { post, status, busy, clear } = useChanges();
  const [expanded, setExpanded] = useState(false);
  const [view, setView] = useState('Week'),
    [staffId, choose] = useState(''),
    [service, filter] = useState(''),
    [q, search] = useState(''),
    [mode, show] = useState(''),
    [visit, edit] = useState<Row>({}),
    [worker, select] = useState(''),
    [svc, setService] = useState(''),
    [date, pick] = useState(''),
    [time, at] = useState(''),
    [times, slots] = useState<string[] | undefined>();
  const loc = (staff?: Row) => find(r.locations, staff?.location_id ?? '');
  const staff = r.staff.filter((s) => !locationId || String(s.location_id) === locationId);
  const zone = String(loc(find(staff, staffId) ?? staff[0])?.timezone || 'UTC');
  const today = localDay(zone);
  const [day, setDay] = useState(today);
  const start = dateAt(day),
    month = start.getUTCMonth();
  if (view === 'Month') start.setUTCDate(1);
  if (view !== 'Day') start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  const days = Array.from({ length: view === 'Month' ? 42 : view === 'Week' ? 7 : 1 }, (_, i) =>
    iso(new Date(start.getTime() + 86400000 * i)),
  );
  function step(n: number) {
    const d = dateAt(day);
    if (view === 'Month') d.setUTCMonth(month + n, 1);
    else d.setUTCDate(d.getUTCDate() + (view === 'Week' ? 7 : 1) * n);
    setDay(iso(d));
  }
  const visits: Row[] = r.appointments.map((a) => ({
    ...a,
    customer: find(r.customers, a.customer_id)?.name || '',
    staff: find(r.staff, a.staff_id)?.name || '',
    service: find(r.services, a.service_id)?.name || '',
    locationZone: a.zone || loc(find(r.staff, a.staff_id))?.timezone || 'UTC',
  }));
  const results = visits
    .filter(
      (a) =>
        (!staffId || String(a.staff_id) === staffId) &&
        (!service || String(a.service_id) === service) &&
        find(staff, a.staff_id) &&
        Object.values(a).join(' ').toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => String(a.starts).localeCompare(String(b.starts)));
  const active = results.filter((a) => days.includes(String(a.starts).slice(0, 10)) && a.status !== 'Cancelled');
  const current = find(r.staff, worker);
  function open(title: string, d = day, a: Row = {}) {
    clear();
    edit(a);
    show(title);
    select(String(a.staff_id || staffId || staff[0]?.id || r.staff[0]?.id || ''));
    setService(String(a.service_id || service || r.services[0]?.id || ''));
    pick(d);
    at(String(a.starts || '').slice(11, 16));
    slots(undefined);
  }
  const close = () => show('');
  const missing = !r.staff.length || !r.services.length || !r.customers.length;
  const workerField = (
    <label>
      Staff and location
      <select
        required
        disabled={busy}
        value={worker}
        onChange={(e) => {
          select(e.target.value);
          slots(undefined);
        }}
      >
        {r.staff.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} · {loc(s)?.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <section className="space-y-4 text-sm">
      <div className="flex flex-wrap gap-2">
        <button disabled={missing} className="action" onClick={() => open('New booking')}>
          <Plus size={16} />
          New booking
        </button>
        <button className="soft md:!hidden" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          Filters & tools
        </button>
        <div className={expanded ? 'contents' : 'hidden md:contents'}>
          {['Owner', 'Administrator'].includes(role) && (
            <button className="soft" disabled={!r.staff.length} onClick={() => open('Working hours')}>
              <Clock3 size={16} />
              Working hours
            </button>
          )}
          {role === 'Owner' && (
            <button className="soft" onClick={() => open('Voice permissions')}>
              Voice permissions
            </button>
          )}
          <button className="soft" disabled={!active.length} onClick={() => calendarFile(active)}>
            <CalendarDays size={16} />
            Export view · ICS
          </button>
          <button
            className="soft"
            onClick={() =>
              csv(results, ['id', 'customer', 'service', 'staff', 'starts', 'ends', 'locationZone', 'status'], 'appointments')
            }
          >
            Export CSV
          </button>
        </div>
      </div>
      {missing && <p>Create a location, staff member, service and customer before booking.</p>}
      <div className={(expanded ? 'grid ' : 'hidden md:grid ') + 'gap-2 sm:grid-cols-2 lg:grid-cols-4'}>
        <input
          type="search"
          aria-label="Search appointments"
          placeholder="Search all bookings"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Location"
          value={locationId}
          onChange={(e) => {
            place(e.target.value);
            choose('');
          }}
        >
          <option value="">All locations</option>
          {options(r.locations)}
        </select>
        <select aria-label="Staff member" value={staffId} onChange={(e) => choose(e.target.value)}>
          <option value="">All staff</option>
          {options(staff)}
        </select>
        <select aria-label="Service filter" value={service} onChange={(e) => filter(e.target.value)}>
          <option value="">All services</option>
          {options(r.services)}
        </select>
      </div>
      {!mode && status}
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-4">
          <button className="soft" aria-label="Previous period" onClick={() => step(-1)}>
            <ChevronLeft size={16} />
          </button>
          <button className="soft" onClick={() => setDay(today)}>
            Today
          </button>
          <button className="soft" aria-label="Next period" onClick={() => step(1)}>
            <ChevronRight size={16} />
          </button>
          <div className="mr-auto">
            <input
              aria-label="Calendar date"
              type="date"
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {['Day', 'Week', 'Month'].map((v) => (
              <button key={v} aria-pressed={v === view} className={v === view ? 'action' : 'soft'} onClick={() => setView(v)}>
                {v}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-2 px-4 pb-4">
          <b>
            {dateAt(day).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })} · {active.length}{' '}
            scheduled
          </b>
          <span className="text-muted-foreground">Times at each location · Today in {zone}</span>
        </div>
        <div
          className={
            'bg-border grid gap-px border-t ' + (view === 'Day' ? '' : view === 'Month' ? 'grid-cols-7' : 'md:grid-cols-7')
          }
        >
          {view === 'Month' &&
            weekdays.map((w) => (
              <div key={w} className="bg-muted py-2 text-center text-xs md:hidden">
                {w}
              </div>
            ))}
          {days.map((d) => {
            const holiday = r.holidays?.find((h) => h.day === d),
              items = results.filter((a) => String(a.starts).startsWith(d));
            return (
              <section
                key={d}
                className={
                  'bg-background min-w-0 space-y-2 p-2 ' +
                  (view === 'Week' ? 'md:min-h-72' : 'md:min-h-28') +
                  (d === today ? 'ring-2 ring-emerald-600 ring-inset' : '') +
                  (view === 'Month' && dateAt(d).getUTCMonth() !== month ? 'text-muted-foreground' : '')
                }
              >
                {view === 'Month' && (
                  <button
                    className="block w-full text-center md:hidden"
                    aria-label={'View ' + d}
                    onClick={() => {
                      setDay(d);
                      setView('Day');
                    }}
                  >
                    {dateAt(d).getUTCDate()}
                    <span
                      className={
                        'mx-auto mt-1 block size-1.5 rounded-full ' +
                        (holiday ? 'bg-orange-400' : items.length ? 'bg-emerald-600' : '')
                      }
                    />
                  </button>
                )}
                <div className={view === 'Month' ? 'hidden space-y-1 md:block' : 'space-y-2'}>
                  <div className="flex items-center justify-between">
                    <button
                      className="text-xs font-semibold hover:underline"
                      onClick={() => {
                        setDay(d);
                        setView('Day');
                      }}
                    >
                      {dateAt(d).toLocaleDateString('en', { weekday: 'short', day: 'numeric', timeZone: 'UTC' })}
                    </button>
                    {!holiday && !missing && (
                      <button
                        className="hover:bg-muted rounded p-1"
                        aria-label={'Book ' + d}
                        onClick={() => open('New booking', d)}
                      >
                        <Plus size={15} />
                      </button>
                    )}
                  </div>
                  {holiday && <p className="text-amber-700 dark:text-amber-400">{holiday.name}</p>}
                  {items.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => open('Manage booking', d, a)}
                      className={
                        'block w-full space-y-1 rounded-lg border-l-2 p-2 text-left text-xs break-words hover:underline ' +
                        (a.status === 'Cancelled'
                          ? 'bg-muted line-through'
                          : a.status === 'Confirmed'
                            ? 'border-indigo-500 bg-indigo-500/10'
                            : 'border-emerald-600 bg-emerald-500/10')
                      }
                    >
                      <b>
                        {String(a.starts).slice(11)} · {a.customer}
                      </b>
                      <span className="block">
                        {a.service} · {a.staff}
                      </span>
                      <span className="block">
                        {a.status} · {a.locationZone}
                        {a.reminded_at && a.remind_at ? ' · Reminded' : ''}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      <div className="text-muted-foreground flex flex-wrap gap-4">
        {['locations', 'staff', 'services', 'holidays', 'customers']
          .filter((t) => r[t])
          .map((t) => (
            <button key={t} className="capitalize underline underline-offset-4" onClick={() => navigate(t)}>
              {t}
            </button>
          ))}
      </div>
      <details open={!!q}>
        <summary className="cursor-pointer font-semibold">All matching appointments · {results.length}</summary>
        {results.map((a) => (
          <button
            key={a.id}
            className="block w-full border-b py-3 text-left hover:underline"
            onClick={() => open('Manage booking', String(a.starts).slice(0, 10), a)}
          >
            {String(a.starts).replace('T', ' ')} {a.locationZone} · {a.customer} · {a.service} · {a.staff} · {a.status}
          </button>
        ))}
      </details>
      {mode && (
        <Modal title={mode} close={close}>
          {mode === 'Voice permissions' ? (
            <>
              <p>
                Enable booking management only for trusted assistants. Voice tools must also be enabled in settings. Sync the
                assistant after changing permissions. Callers need a one-time code from their customer profile.
              </p>
              {!r.agents.length && <p>Create an assistant first.</p>}
              {r.agents.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2">
                  <b>{a.name}</b>
                  <button
                    className="soft"
                    disabled={busy}
                    onClick={() => {
                      if (confirm('Change access and require a new Vapi sync?'))
                        post('crm/permission', { agent_id: a.id, enabled: !a.manage_bookings });
                    }}
                  >
                    {a.manage_bookings ? 'Disable' : 'Enable'} booking access
                  </button>
                </div>
              ))}
            </>
          ) : mode === 'Working hours' && current ? (
            <form
              key={worker}
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                post(
                  'crm/hours',
                  { ...form(e.currentTarget), staff_id: worker, days: new FormData(e.currentTarget).getAll('days') },
                  close,
                );
              }}
            >
              {workerField}
              <p>{loc(current)?.timezone} · Business holidays override weekly hours.</p>
              <div className="flex flex-wrap gap-3">
                {weekdays.map((name, i) => (
                  <label key={name}>
                    {name}
                    <input
                      type="checkbox"
                      name="days"
                      className="block"
                      value={i + 1}
                      defaultChecked={String(current.workdays)
                        .split(',')
                        .includes(String(i + 1))}
                    />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  Opens
                  <input type="time" name="opens" required defaultValue={current.opens} />
                </label>
                <label>
                  Closes
                  <input type="time" name="closes" required defaultValue={current.closes} />
                </label>
              </div>
              <button className="action" disabled={busy}>
                Save hours
              </button>
            </form>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const data = form(e.currentTarget);
                if (data.status === 'Cancelled' && !confirm('Cancel this appointment?')) return;
                post(
                  'appointments' + (visit.id ? '/' + visit.id : ''),
                  {
                    ...data,
                    customer_id: visit.customer_id || data.customer_id,
                    revision: visit.revision || 0,
                    starts: date + 'T' + time,
                    staff_id: worker,
                    service_id: svc,
                  },
                  () => {
                    setDay(date);
                    close();
                  },
                );
              }}
            >
              <label>
                Customer
                <select name="customer_id" required disabled={!!visit.id} defaultValue={visit.customer_id || ''}>
                  <option value="">Choose customer</option>
                  {options(r.customers)}
                </select>
              </label>
              {workerField}
              <label>
                Service
                <select
                  required
                  disabled={busy}
                  value={svc}
                  onChange={(e) => {
                    setService(e.target.value);
                    slots(undefined);
                  }}
                >
                  {r.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {s.minutes} min
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {loc(current)?.timezone} · {current?.opens} – {current?.closes}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <label>
                  Date
                  <input
                    type="date"
                    required
                    disabled={busy}
                    value={date}
                    onChange={(e) => {
                      pick(e.target.value);
                      slots(undefined);
                    }}
                  />
                </label>
                <label>
                  Start time
                  <input type="time" required value={time} onChange={(e) => at(e.target.value)} />
                </label>
              </div>
              <button
                type="button"
                className="soft"
                disabled={!date || busy}
                onClick={() =>
                  post('crm/availability', { staff_id: worker, service_id: svc, date, appointment_id: visit.id }, (d) =>
                    slots(d.times),
                  )
                }
              >
                Find available times
              </button>
              {times && (
                <div className="flex max-h-36 flex-wrap gap-2 overflow-auto">
                  {!times.length && 'No available staff times on this date.'}
                  {times.map((t) => (
                    <button type="button" key={t} className={time === t ? 'action' : 'soft'} onClick={() => at(t)}>
                      {t}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                <label>
                  Status
                  <select name="status" defaultValue={visit.status || 'Booked'}>
                    {['Booked', 'Confirmed', 'Completed', 'No-show', 'Cancelled'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Staff reminder · minutes before
                  <input
                    type="number"
                    name="reminder_minutes"
                    min={1}
                    max={43200}
                    placeholder="Off"
                    defaultValue={visit.id ? visit.reminder_minutes || '' : 60}
                  />
                </label>
              </div>
              <button className="action" disabled={busy}>
                Save booking
              </button>
            </form>
          )}
          {status}
        </Modal>
      )}
    </section>
  );
}
