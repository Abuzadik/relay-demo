export const fields = {
  agents: {
    name: 'text',
    industry: 'text',
    language: 'text',
    voice: 'text',
    model: 'text',
    greeting: 'long',
    instructions: 'long',
    hours: 'text',
    transfer: 'text',
    fallback: 'text',
    max_seconds: 'number',
    status: 'Draft|Testing|Published|Paused|Archived',
  },
  locations: { name: 'text', address: 'text', timezone: 'zone' },
  services: { name: 'text', minutes: 'number' },
  staff: { name: 'text', location_id: 'locations', opens: 'time', closes: 'time' },
  holidays: { name: 'text', day: 'date' },
  calls: {
    agent_id: 'agents',
    caller: 'text',
    seconds: 'number',
    outcome: 'Answered|Missed|Failed|Transferred',
    summary: 'long',
    transcript: 'long',
  },
  numbers: { phone: 'text', country: 'text', agent_id: 'agents', after_hours: 'Callback|Transfer', status: 'Simulated|Released' },
  workflows: {
    name: 'text',
    trigger_table: 'calls|appointments|customers',
    condition: 'text',
    action: 'Notify staff|Create task',
    status: 'Enabled|Disabled',
  },
  executions: { message: 'text', status: 'Open|Done' },
  tickets: { name: 'text', description: 'long', status: 'Open|Resolved' },
};
export const access = {
  Owner: null,
  Administrator: null,
  Receptionist: ['calls', 'appointments', 'staff', 'locations', 'customers', 'services', 'agents', 'holidays'],
  'Sales Manager': ['customers', 'calls', 'executions'],
  Accountant: ['invoices'],
  'Support Agent': ['tickets'],
  'Super admin': ['businesses', 'plans', 'agents', 'calls', 'tickets', 'audits', 'invoices'],
};
export const day = (n = 0) => new Date(Date.now() + 86400000 * n).toISOString().slice(0, 10);
const people = [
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
const names = [
  'Willow & Pine Landscaping',
  'Cedar House Hotel',
  'Atlas Cycle Studio',
  'Harbor Pet Care',
  'Fern & Finch Interiors',
];
const topics = ['Garden consultation', 'Opening hours', 'Seasonal care', 'Design quote', 'Reschedule visit'];
const answers = [
  'A first garden consultation costs $65 and lasts 45 minutes.',
  'We are open Monday to Saturday from nine to five.',
  'Seasonal plans include pruning, mulching and a soil check.',
  'A designer can prepare a quote after the initial site visit.',
  'Tell the front desk your preferred day and time.',
];
export const inventory = ['vapi', 'twilio'].flatMap((provider, i) =>
  [1, 2].map((j) => ({ id: provider + j, number: '+1 202 555 01' + (60 + i * 2 + j), provider })),
);
export function sample() {
  const stages = ['New', 'Qualified', 'Proposal', 'Won', 'Lost'];
  const plans = ['Starter', 'Growth', 'Scale', 'Enterprise'].map((name, i) => ({
    name,
    id: i + 1,
    price: [49, 129, 249, 499][i],
    annual: [490, 1290, 2490, 4990][i],
    minutes: [250, 1000, 2500, 6000][i],
    members: 5 * (i + 1),
    locations: i + 1,
    numbers: (i + 1) * 2,
    agents: 2 * (i + 1),
    overage_cents: 18 - i * 2,
  }));
  const businesses = names.map((name, i) => ({ name, id: i + 1, plan_id: [2, 3, 1, 4, 2][i], suspended: i === 4 }));
  const staff = ['Olive Reed', 'Noah Park', 'Iris Lowe', 'Sam Lake'].map((name, i) => ({
    id: i + 1,
    name,
    location_id: i < 2 ? 1 : 2,
    opens: '09:00',
    closes: '17:00',
    workdays: '1,2,3,4,5,6',
  }));
  const agents = ['Ivy', 'Sage', 'Rowan'].map((name, i) => ({
    id: i + 1,
    name,
    industry: 'Landscaping',
    language: 'en-US',
    voice: 'Clara',
    model: 'Studio',
    voice_mode: 'demo',
    greeting: 'Welcome to Willow & Pine. I’m ' + name + ', your AI receptionist. How can I help?',
    instructions: [
      'Answer service questions and offer a consultation.',
      'Help returning clients plan their next visit.',
      'Route commercial requests to our design team.',
    ][i],
    hours: i ? 'Mon–Sat · 9–5' : '24 hours',
    transfer: 'Design desk',
    fallback: 'Offer callback',
    max_seconds: 300,
    status: i === 2 ? 'Testing' : 'Published',
    synced_at: i ? null : day(-2),
  }));
  const customers = people.map((name, i) => ({
    id: i + 1,
    name,
    phone: '+120255501' + (10 + i),
    email: name.split(' ')[0].toLowerCase() + '@example.test',
    stage: stages[i % 5],
    assigned: staff[i % 4].name,
    staff_id: (i % 4) + 1,
    source: ['Referral', 'Voice', 'Website'][i % 3],
    score: 44 + i * 5,
    tags: ['Design,Residential', 'Maintenance', 'Commercial'][i % 3],
    notes: ['Prefers morning visits', 'Requested drought-tolerant planting', 'Interested in a quarterly plan'][i % 3],
    follow_up: day((i % 5) + 1),
  }));
  const calls = Array.from({ length: 118 }, (_, i) => {
    const c = customers[i % 12],
      k = i % 5,
      outcome = i % 13 === 5 ? 'Missed' : i % 17 === 3 ? 'Failed' : i % 7 === 1 ? 'Transferred' : 'Answered';
    const answered = ['Answered', 'Transferred'].includes(outcome);
    return {
      id: i + 1,
      customer_id: i % 9 ? c.id : null,
      caller: c.name,
      agent_id: i % 3 ? 1 : 2,
      phone_line_id: 1,
      provider_call: i < 8 ? 'sample-' + i : null,
      created_at: day(-Math.floor((i + (i % 8)) / 9)) + ' ' + (18 - (i % 9)) + ':' + (10 + ((i * 7) % 50)),
      seconds: answered ? 68 + ((i * 19) % 221) : 0,
      cost_usd: answered ? 0.32 : 0,
      outcome,
      summary: answered ? topics[k] : 'Callback needed',
      transcript: answered ? 'Caller · ' + topics[k] + '?\nReceptionist · ' + answers[k] : 'No conversation recorded.',
    };
  });
  const records = {
    calls,
    agents,
    customers,
    staff,
    locations: [
      { id: 1, name: 'Garden studio', address: '12 Orchard Walk', timezone: 'America/New_York' },
      { id: 2, name: 'West nursery', address: '40 Willow Place', timezone: 'America/Los_Angeles' },
    ],
    services: ['Design consultation', 'Site survey', 'Maintenance review'].map((name, i) => ({
      id: i + 1,
      name,
      minutes: [45, 60, 30][i],
    })),
    appointments: Array.from({ length: 14 }, (_, i) => ({
      id: i + 1,
      customer_id: (i % 12) + 1,
      service_id: 3,
      staff_id: (i % 4) + 1,
      starts: day(i - 4) + 'T' + (10 + (i % 6)) + ':00',
      ends: day(i - 4) + 'T' + (10 + (i % 6)) + ':30',
      status: i < 4 ? 'Completed' : i % 2 ? 'Confirmed' : 'Booked',
      reminder_minutes: 60,
    })),
    holidays: [{ id: 1, name: 'Staff retreat', day: day(16) }],
    numbers: [{ id: 1, phone: '+1 202 555 0182', country: 'US', agent_id: 1, after_hours: 'Callback', status: 'Simulated' }],
    knowledge: topics.map((name, i) => ({
      id: i + 1,
      name,
      content: answers[i],
      agent_id: i < 3 ? 1 : 2,
      category: ['Price', 'FAQ', 'Service', 'Service', 'Policy'][i],
      kind: 'manual',
      state: i === 4 ? 'Review' : 'Ready',
      created_at: day(-i),
    })),
    workflows: ['Missed call follow-up', 'Welcome qualified leads', 'Visit preparation'].map((name, i) => ({
      id: i + 1,
      name,
      trigger_table: ['calls', 'customers', 'appointments'][i],
      condition: ['Missed', 'Qualified', 'Booked'][i],
      action: i ? 'Notify staff' : 'Create task',
      status: 'Enabled',
    })),
    executions: [
      { id: 1, message: 'Call back Miles Lane about garden lighting', status: 'Open', created_at: day() },
      { id: 2, message: 'Prepare survey for Nora Wells', status: 'Done', created_at: day(-1) },
    ],
    tickets: [
      {
        id: 1,
        name: 'Check weekend routing',
        description: 'Review the Saturday voicemail schedule.',
        status: 'Open',
        created_at: day(-1),
      },
    ],
    team: ['Owner', 'Administrator', 'Receptionist', 'Sales Manager'].map((role, i) => ({
      id: i + 1,
      name: staff[i].name,
      email: 'member' + i + '@example.test',
      role,
    })),
    versions: agents.map((a) => ({
      id: a.id,
      agent_id: a.id,
      snapshot: JSON.stringify({ ...a, status: 'Draft' }),
      created_at: day(-6),
    })),
    invoices: [0, 1, 2].map((i) => ({
      id: i + 1,
      business_id: 1,
      plan: 'Growth',
      amount_usd: 129,
      created_at: day(-30 * i),
      paid_at: i ? day(-30 * i) : null,
      status: i ? 'Paid' : 'Open',
    })),
    audits: ['Published Ivy', 'Updated business hours', 'Approved seasonal care'].map((event, i) => ({
      id: i + 1,
      event,
      actor: staff[i].name,
      created_at: day(-i),
    })),
  };
  const external = { calls: [], tickets: [], audits: [], agents: [], invoices: [] };
  for (const b of businesses.slice(1)) {
    const business_id = b.id,
      id = 1000 + b.id;
    external.calls.push(
      ...calls
        .slice(0, 12 * b.id)
        .map(({ created_at, outcome, seconds }, i) => ({ business_id, id: id * 100 + i, created_at, outcome, seconds })),
    );
    external.agents.push({ id, business_id, status: b.suspended ? 'Paused' : 'Published' });
    external.tickets.push({
      id,
      business_id,
      name: 'Plan review',
      description: 'Review seat allowance',
      status: 'Open',
      created_at: day(-b.id),
    });
    external.audits.push({ id, business_id, actor: 'Workspace owner', event: 'Updated team', created_at: day(-b.id) });
    const plan = plans[b.plan_id - 1];
    external.invoices.push({
      id,
      business_id,
      plan: plan.name,
      amount_usd: plan.price,
      status: 'Paid',
      paid_at: day(-b.id),
      created_at: day(-b.id),
    });
  }
  return {
    records,
    plans,
    businesses,
    external,
    stages,
    history: [
      {
        id: 1,
        customer_id: 1,
        kind: 'Task',
        body: 'Send patio design options',
        created_at: day(),
        due_at: day(1),
        staff_id: 1,
        actor: staff[0].name,
      },
    ],
    subscription: { cycle: 'monthly', renews: day(28) },
    voice: { enabled: true, transfers: true, tools: true },
    telephony: {
      twilio: false,
      lines: [
        {
          id: 1,
          remote_id: 'vapi1',
          provider: 'vapi',
          number: inventory[0].number,
          agent_id: 1,
          days: '1,2,3,4,5,6',
          opens: '09:00',
          closes: '17:00',
          timezone: 'America/New_York',
          after_hours: 'Voicemail',
          fallback: 'Callback',
          health: 'Connected',
          checked_at: day(),
        },
      ],
      incoming: calls.slice(0, 8).map((c) => ({ ...c, route: 'Assistant', call_uuid: c.provider_call })),
    },
    profile: 'Olive Reed',
    role: 'Owner',
    theme: 'light',
  };
}
