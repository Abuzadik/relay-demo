import { sample, fields, access, day, inventory } from './sample';
const key = 'relay.enterprise.1';
function load() {
  try {
    return JSON.parse(localStorage.getItem(key)) || sample();
  } catch {
    return sample();
  }
}
export let db = load();
const notify = () => window.dispatchEvent(new Event('relay'));
export function commit(next) {
  db = next;
  document.documentElement.classList.toggle('dark', db.theme === 'dark');
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    document.body.dataset.temporary = 'true';
  }
  notify();
}
export const reset = () => commit(sample());
export const useAppearance = () => ({ updateAppearance: (theme) => commit({ ...db, theme }) });
export const usePage = () => ({ props: { auth: { user: { name: db.profile } } } });
export function Head({ title }) {
  document.title = title;
  return null;
}
function check(ok, message = 'Select an existing record.') {
  if (!ok) throw Error(message);
}
const find = (rows, id) => {
  const x = rows.find((r) => r.id === Number(id));
  check(x);
  return x;
};
const now = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
function add(rows, data) {
  const x = { created_at: now(), ...data, id: Math.max(0, ...rows.map((x) => x.id)) + 1 };
  rows.unshift(x);
  return x;
}
export function props() {
  const { role, records: r, businesses, plans, external, subscription: s, history, voice, telephony, stages } = db;
  const business = businesses[0],
    admin = role === 'Super admin';
  const records = {};
  for (const k of access[role] || Object.keys(r)) {
    if (!admin) records[k] = r[k];
    else if (k === 'plans' || k === 'businesses') records[k] = db[k];
    else
      records[k] = [...r[k].map((x) => ({ ...x, business_id: 1 })), ...external[k]].map((x) => {
        const { id, business_id, seconds, created_at, outcome, status } = x;
        return k === 'calls'
          ? { id, business_id, seconds, created_at, outcome }
          : k === 'agents'
            ? { id, business_id, status }
            : x;
      });
  }
  const accounts = businesses.map((b) => {
    const p = find(plans, b.plan_id),
      cycle = b.id === 1 ? s.cycle : 'monthly',
      paused = b.suspended || (b.id === 1 && s.cancelled);
    return {
      name: b.name,
      plan: p.name,
      cycle,
      status: paused ? 'Paused' : 'Active',
      mrr: paused ? 0 : cycle === 'annual' ? p.annual / 12 : +p.price,
    };
  });
  const invoices = records.invoices || [],
    open = invoices.filter((i) => !i.paid_at);
  const seconds = r.calls.reduce((n, c) => n + Number(c.seconds), 0),
    plan = find(plans, business.plan_id);
  const months = [2, 1, 0].map((i) => {
    const date = new Date();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() - i);
    const month = date.toISOString().slice(0, 7);
    return {
      month,
      demo: invoices.filter((x) => x.paid_at?.startsWith(month)).reduce((n, x) => n + Number(x.amount_usd), 0),
      cost: r.calls.filter((c) => c.created_at.startsWith(month)).reduce((n, c) => n + (c.cost_usd || 0), 0),
      missing: 0,
    };
  });
  const finance = {
    s,
    accounts,
    months,
    mrr: accounts.reduce((n, a) => n + a.mrr, 0),
    due: admin ? open.reduce((n, x) => n + Number(x.amount_usd), 0) : open.at(-1)?.created_at,
    status: s.cancelled ? 'Cancelled' : 'Active',
    seconds,
    extra: Math.max(0, Math.ceil(seconds / 60) - plan.minutes) * plan.overage_cents,
    missing: 0,
    cost: months[2].cost,
    warning: seconds > plan.minutes * 48,
  };
  return {
    records,
    business: admin ? undefined : business,
    admin,
    role: admin ? '' : role,
    plans,
    fields,
    finance: admin || role === 'Owner' ? finance : undefined,
    voice,
    telephony,
    voiceOptions: { models: ['Studio', 'Compact'], voices: ['Clara', 'Jamie', 'Alex'], callback: null },
    crm: { history, staff: r.staff, stages },
  };
}
function minute(t) {
  return +t.slice(0, 2) * 60 + +t.slice(3, 5);
}
const clock = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function availability(r, { staff_id, service_id, date, appointment_id }) {
  const person = find(r.staff, staff_id),
    duration = +find(r.services, service_id).minutes;
  if (
    r.holidays.some((x) => x.day === date) ||
    !person.workdays.split(',').includes(String(new Date(date + 'T12:00Z').getUTCDay() || 7))
  )
    return [];
  const times = [];
  for (let m = minute(person.opens); m + duration <= minute(person.closes); m += 15) {
    if (
      !r.appointments.some(
        (a) =>
          a.id !== +appointment_id &&
          a.staff_id === person.id &&
          a.status !== 'Cancelled' &&
          a.starts.startsWith(date) &&
          m < minute(a.ends.slice(11)) &&
          m + duration > minute(a.starts.slice(11)),
      )
    )
      times.push(clock(m));
  }
  return times;
}
export function denials() {
  return db.records.team.find((x) => x.id === db.member)?.restrictions || '';
}
/** @returns {{inventory?: typeof inventory, message?:string, state?:string, status?:string, times?:string[], code?:string}} */
function change(path, input = {}) {
  const state = structuredClone(db),
    { records: r, role, plans, businesses, subscription, telephony, history } = state,
    b = businesses[0];
  const [t, id, sub] = path
    .replace(/^\/(api\/v1|admin|)/, '')
    .replace(/^\//, '')
    .split('/');
  const denied = denials().split(', ');
  const module = t === 'remove' ? id : t;
  const group =
    t === 'crm' && ['hours', 'pipeline', 'permission'].includes(id)
      ? 'Configuration'
      : {
          customers: 'CRM',
          crm: 'CRM',
          appointments: 'Appointments',
          knowledge: 'Knowledge',
          tickets: 'Support',
          agents: 'Configuration',
          locations: 'Configuration',
          staff: 'Configuration',
          holidays: 'Configuration',
          numbers: 'Configuration',
          services: 'Configuration',
          workflows: 'Configuration',
        }[module];
  check(!denied.includes(group), 'This member cannot change ' + group + '.');
  const d = { ...input },
    admin = role === 'Super admin',
    owner = role === 'Owner',
    manager = owner || role === 'Administrator';
  const visible = access[role] || Object.keys(r);
  const allowed = (k) => visible.includes(k) && !admin && (role !== 'Receptionist' || ['customers', 'appointments'].includes(k));
  const refs = {
    customer_id: 'customers',
    staff_id: 'staff',
    agent_id: 'agents',
    location_id: 'locations',
    service_id: 'services',
    call_id: 'calls',
    appointment_id: 'appointments',
  };
  for (const [k, table] of Object.entries(refs)) if (d[k]) d[k] = find(r[table], d[k]).id;
  if (d.timezone) new Intl.DateTimeFormat('en', { timeZone: d.timezone });
  let result = {},
    trigger = t,
    row = d;
  if (t === 'suspend') {
    check(admin);
    const x = find(businesses, id);
    x.suspended = !x.suspended;
  } else if (t === 'plans') {
    check(admin && Object.entries(d).every(([k, v]) => k === 'name' || +v > 0), 'Use positive values.');
    Object.assign(find(plans, id), d);
  } else if (t === 'payments') {
    check(admin || owner);
    const rows = admin && +d.business_id !== 1 ? state.external.invoices : r.invoices;
    const x = find(rows, id);
    check(!admin || x.business_id === +d.business_id);
    x.paid_at = d.result === 'paid' ? day() : null;
    x.status = x.paid_at ? 'Paid' : 'Failed';
  } else if (t === 'billing') {
    check(owner);
    if (d.action === 'cap') subscription.cap = d.cap;
    else if (d.action === 'cancel') subscription.cancelled = true;
    else {
      const plan = find(plans, d.plan_id);
      b.plan_id = plan.id;
      Object.assign(subscription, { cycle: d.cycle, cancelled: false, renews: day(d.cycle === 'annual' ? 365 : 30) });
      add(r.invoices, {
        business_id: 1,
        plan: plan.name,
        amount_usd: d.cycle === 'annual' ? plan.annual : plan.price,
        status: 'Open',
      });
    }
  } else if (t === 'settings') {
    check(owner);
    b.name = d.name;
    r.agents.forEach((a) => (a.synced_at = null));
  } else if (t === 'voice') {
    check(owner);
    if (id === 'sync') find(r.agents, sub).synced_at = now();
    else Object.assign(state.voice, d);
  } else if (t === 'phones') {
    check(owner);
    if (id === 'inventory') return { inventory: inventory.filter((n) => n.provider === d.provider) };
    if (id === 'connect') telephony.twilio = true;
    else if (id === 'assign') {
      const item = inventory.find((x) => x.id === d.remote);
      check(
        item && d.days.length && find(r.agents, d.agent_id).status === 'Published',
        'Choose a published agent and at least one day.',
      );
      const old = telephony.lines.find((x) => x.remote_id === item.id);
      const line = {
        ...d,
        days: d.days.join(','),
        provider: item.provider,
        number: item.number,
        remote_id: item.id,
        health: 'Connected',
        checked_at: now(),
      };
      if (old) Object.assign(old, line);
      else add(telephony.lines, line);
    } else {
      const l = find(telephony.lines, sub);
      if (id === 'pause') l.paused = d.paused;
      l.checked_at = now();
    }
    result.status = 'Simulated · saved locally';
  } else if (t === 'crm') {
    check(allowed('customers'));
    if (id === 'availability') {
      check(role !== 'Sales Manager');
      return { times: availability(r, d) };
    }
    if (id === 'code') {
      check(role !== 'Sales Manager');
      return { code: 'DEMO-042' };
    }
    if (id === 'move') {
      check(state.stages.includes(d.stage));
      row = find(r.customers, d.customer_id);
      row.stage = d.stage;
      trigger = 'customers';
    } else if (id === 'pipeline') {
      check(
        manager &&
          new Set(d.stages).size === d.stages.length &&
          d.stages.every((x) => x.trim()) &&
          ['New', 'Qualified', 'Won', 'Lost', ...r.customers.map((c) => c.stage)].every((k) => d.stages.includes(k)),
        'Keep required and occupied stages. Use unique names.',
      );
      state.stages = d.stages;
    } else if (id === 'hours') {
      check(manager && d.days.length && d.opens < d.closes, 'Check working days and hours.');
      Object.assign(find(r.staff, d.staff_id), { opens: d.opens, closes: d.closes, workdays: d.days.join(',') });
    } else if (id === 'permission') {
      check(owner);
      find(r.agents, d.agent_id).manage_bookings = d.enabled;
    } else if (id === 'link') find(r.calls, d.call_id).customer_id = d.customer_id;
    else if (id === 'activity') add(history, { ...d, actor: state.profile });
    else if (id === 'done') find(history, d.id).done_at = now();
    else if (id === 'import') {
      check(manager);
      let n = 0;
      for (const [i, name] of ['Jane Stone', 'Tom Birch', 'Lily Frost'].entries()) {
        const phone = '+1202555019' + i;
        if (!r.customers.some((x) => x.phone === phone)) {
          add(r.customers, { name, phone, source: 'Sample CSV', stage: 'New', score: 20, assigned: 'Unassigned' });
          n++;
        }
      }
      result.message = n + ' contacts added';
    }
  } else if (t === 'remove') {
    check(allowed(id) && (id !== 'team' || owner) && !['invoices', 'audits', 'versions'].includes(id));
    const item = find(r[id], sub);
    check(item.role !== 'Owner' && !(id === 'locations' && r.locations.length === 1), 'Keep the owner and one location.');
    for (const [k, target] of Object.entries(refs))
      if (target === id)
        check(
          ![...Object.values(r).flat(), ...history, ...telephony.lines].some((x) => x[k] === item.id),
          'This record is linked to another item.',
        );
    r[id] = r[id].filter((x) => x !== item);
  } else {
    check(allowed(t) && !['invoices', 'audits', 'versions'].includes(t), 'Role cannot edit this module.');
    if (t === 'team') {
      delete d.deny;
      check(!r.team.some((x) => x.id !== +id && x.email === d.email), 'This email is already on the team.');
      check(owner && d.email.endsWith('@example.test'), 'Use a fictional @example.test address.');
      if (!id) d.name = d.email.split('@')[0] + ' · Invited';
    }
    if (t === 'services') check(+d.minutes > 0 && +d.minutes <= 480, 'Duration must be 1–480 minutes.');
    if (t === 'staff') {
      check(d.opens < d.closes, 'Check working hours.');
      if (!id) d.workdays = '1,2,3,4,5';
    }
    if (t === 'agents') {
      delete d.id;
      check(+d.max_seconds > 0, 'Call duration must be positive.');
    }
    if (t === 'calls') check(+d.seconds >= 0, 'Check duration.');
    if (t === 'agents' && id) {
      const old = find(r.agents, id);
      add(r.versions, { agent_id: old.id, snapshot: JSON.stringify(old) });
      d.synced_at = null;
    }
    if (t === 'knowledge') {
      if (d.kind !== 'manual') {
        d.content = 'Sample garden care plans include soil checks, spring planting and monthly visits.';
        delete d.url;
      }
      d.state = d.publish === '1' ? 'Ready' : 'Review';
      result.state = d.state;
    }
    if (t === 'customers') {
      const phone = (v) => v.replace(/[^0-9]/g, '');
      check(phone(d.phone).length >= 7 && phone(d.phone).length <= 15, 'Enter 7–15 digits.');
      check(
        !r.customers.some(
          (c) =>
            c.id !== +id && (phone(c.phone) === phone(d.phone) || (d.email && d.email.toLowerCase() === c.email?.toLowerCase())),
        ),
        'Phone or email already exists.',
      );
      if (d.staff_id) d.assigned = find(r.staff, d.staff_id).name;
    }
    if (t === 'appointments') {
      if (id) check(+d.revision === +(find(r.appointments, id).revision || 0), 'Reopen this booking to review recent changes.');
      const [date, time] = d.starts.split('T');
      check(
        d.status === 'Cancelled' || availability(r, { ...d, date, appointment_id: id }).includes(time),
        'Slot unavailable. Check conflicts, hours or closures.',
      );
      d.ends = date + 'T' + clock(minute(time) + Number(find(r.services, d.service_id).minutes));
      d.revision = Number(d.revision) + 1;
    }
    row = id ? Object.assign(find(r[t], id), d) : add(r[t], d);
  }
  for (const w of r.workflows)
    if (
      w.status === 'Enabled' &&
      w.trigger_table === trigger &&
      (w.condition === '*' || Object.values(row).map(String).includes(w.condition))
    )
      add(r.executions, {
        message: w.action + ' · ' + w.name + ' · ' + (row.name || row.caller || 'Visit #' + row.id),
        status: 'Open',
      });
  add(r.audits, {
    actor: admin ? 'Platform operator' : state.profile,
    event: path.replace('/api/v1/', '') + ' · ' + (row.name || 'Updated'),
  });
  commit(state);
  return result;
}
export const router = {
  change,
  reload: notify,
  post(path, data, callbacks) {
    try {
      change(path, data);
      callbacks.onSuccess();
    } catch (e) {
      callbacks.onError([e.message]);
    } finally {
      callbacks.onFinish();
    }
  },
  /** @param {(playing: boolean) => void} [set] */
  speak(text, set = () => {}) {
    const synth = window.speechSynthesis;
    synth?.cancel();
    const voice = synth?.getVoices().find((v) => v.localService && v.lang.startsWith('en'));
    if (!voice) return false;
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.onstart = () => set(true);
    line.onerror = line.onend = () => set(false);
    synth.speak(line);
    return true;
  },
};
