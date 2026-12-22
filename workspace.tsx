import { useAppearance } from './local';
import { usePage } from './local';
import {
  ArrowUpRight,
  AudioLines,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CalendarDays,
  CalendarOff,
  ChartNoAxesCombined,
  ChevronDown,
  CreditCard,
  FileClock,
  History,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Moon,
  PanelLeft,
  Phone,
  PhoneCall,
  Receipt,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  UserRound,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
type Row = Record<string, string | number>;
const groups: Record<string, string[]> = {
  Workspace: ['overview', 'calls', 'reports', 'customers', 'appointments'],
  Reception: ['agents', 'knowledge', 'numbers', 'versions'],
  Operations: ['workflows', 'executions', 'locations', 'staff', 'services', 'holidays'],
  Administration: ['businesses', 'team', 'plans', 'billing', 'invoices', 'tickets', 'audits', 'settings'],
};
const icons: Record<string, typeof Phone> = {
  overview: LayoutDashboard,
  calls: PhoneCall,
  reports: ChartNoAxesCombined,
  customers: Users,
  appointments: CalendarDays,
  agents: Bot,
  knowledge: BookOpen,
  numbers: Phone,
  versions: History,
  workflows: Workflow,
  executions: FileClock,
  locations: MapPin,
  staff: UserRound,
  services: Briefcase,
  holidays: CalendarOff,
  businesses: Building2,
  team: ShieldCheck,
  plans: CreditCard,
  billing: Landmark,
  invoices: Receipt,
  tickets: LifeBuoy,
  audits: ScrollText,
  settings: Settings,
};
export const titles: Record<string, string> = {
  overview: 'Overview',
  calls: 'Call history',
  reports: 'Call analytics',
  customers: 'Sales pipeline',
  appointments: 'Calendar',
  agents: 'AI receptionists',
  knowledge: 'Knowledge base',
  numbers: 'Phone numbers',
  versions: 'Agent versions',
  workflows: 'Automations',
  executions: 'Activity log',
  locations: 'Locations',
  staff: 'Staff',
  services: 'Services',
  holidays: 'Closures',
  businesses: 'Businesses',
  team: 'Team & access',
  plans: 'Subscription plans',
  billing: 'Billing',
  invoices: 'Invoices',
  tickets: 'Support',
  audits: 'Audit trail',
  settings: 'Settings & integrations',
};
export const actions: Record<string, string> = {
  agents: 'Create agent',
  calls: 'Log call',
  numbers: 'Add demo number',
  team: 'Invite member',
  settings: 'Rename business',
  workflows: 'Create automation',
  executions: 'Add activity',
  tickets: 'Open ticket',
  locations: 'Add location',
  staff: 'Add staff member',
  services: 'Create service',
  holidays: 'Add closure',
};
export function Side({ tab, modules, go, admin }: { tab: string; modules: string[]; go: (s: string) => void; admin: boolean }) {
  const [compact, toggle] = useState(false);
  return (
    <aside className={'rail print:hidden ' + (compact ? 'compact' : '')}>
      <div className="brand">
        <AudioLines size={27} />
        <strong>Relay</strong>
        <button title="Toggle navigation" aria-expanded={!compact} onClick={() => toggle(!compact)}>
          <PanelLeft size={18} />
        </button>
      </div>
      <nav aria-label="Workspace">
        {Object.entries(groups).map(([group, list]) => {
          const links = list.filter((k) => modules.includes(k));
          return links.length ? (
            <section key={group}>
              <h2>{group}</h2>
              {links.map((k) => {
                const Icon = icons[k];
                return (
                  <button
                    key={k}
                    title={k}
                    aria-label={titles[k]}
                    aria-current={tab === k ? 'page' : undefined}
                    onClick={() => go(k)}
                  >
                    <Icon size={17} />
                    <span>{admin && k === 'billing' ? 'Finance' : titles[k]}</span>
                  </button>
                );
              })}
            </section>
          ) : null;
        })}
      </nav>
    </aside>
  );
}
export function Top({
  modules,
  records: r,
  go,
  business,
  role,
  scope,
  select,
  admin,
  live,
  warning,
}: {
  modules: string[];
  records: Record<string, Row[]>;
  go: (s: string, q?: string) => void;
  business?: Row;
  role: string;
  scope: string;
  select: (s: string) => void;
  admin: boolean;
  live: boolean;
  warning: boolean;
}) {
  const { auth } = usePage().props;
  const { updateAppearance } = useAppearance();
  const [panel, show] = useState(''),
    [term, search] = useState('');
  const box = useRef<HTMLDialogElement>(null);
  function open(key: string) {
    show(key);
    search('');
    box.current?.showModal();
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        open('Search');
      }
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);
  const normalized = term.trim().toLowerCase();
  const hits = modules.filter(
    (k) =>
      (admin && k === 'billing' && 'finance'.includes(normalized)) ||
      titles[k].toLowerCase().includes(normalized) ||
      k.includes(normalized),
  );
  const results = normalized
    ? [
        'customers',
        'knowledge',
        'agents',
        'team',
        'calls',
        'tickets',
        'workflows',
        'services',
        'staff',
        'locations',
        'businesses',
        'plans',
      ]
        .flatMap((k) =>
          (r[k] || [])
            .map((x) => ({ k, name: String(x.name || x.caller || x.email || '') }))
            .filter((x) => x.name.toLowerCase().includes(normalized))
            .slice(0, 4),
        )
        .slice(0, 12)
    : [];
  const notices: [string, string][] = [];
  for (const [key, desc] of Object.entries({
    calls: 'missed or failed calls',
    tickets: 'open tickets',
    executions: 'open activities',
    invoices: 'unpaid demo invoices',
    knowledge: 'failed sources',
  })) {
    const n = r[key]?.filter((x) => ['Missed', 'Failed', 'Open'].includes(String(x.outcome || x.status || x.state))).length;
    if (n) notices.push([key, n + ' ' + desc]);
  }
  if (warning) notices.push(['billing', 'Review voice allowance']);
  function visit(k: string, q = '') {
    box.current?.close();
    go(k, q);
  }
  return (
    <header className="topbar print:hidden">
      <button className="workspace-name" onClick={() => open('Workspace')}>
        <Building2 size={17} />
        <span className="truncate">
          {admin ? r.businesses.find((x) => String(x.id) === scope)?.name || 'All businesses' : business?.name}
        </span>
        <ChevronDown size={15} />
      </button>
      <button title="Search workspace" className="quick" onClick={() => open('Search')}>
        <Search size={17} />
        <span>Search workspace</span>
        <kbd>Ctrl K</kbd>
      </button>
      <span className="environment">{live ? 'Vapi configured' : 'Demo mode'}</span>
      <button
        title="Theme"
        onClick={() => updateAppearance(document.documentElement.classList.contains('dark') ? 'light' : 'dark')}
      >
        <Moon className="dark:hidden" size={17} />
        <Sun className="hidden dark:block" size={17} />
      </button>
      <button title="Notifications" className="relative" onClick={() => open('Notifications')}>
        <Bell size={17} />
        {!!notices.length && <i className="absolute top-1 right-1 size-2 rounded-full bg-emerald-500" />}
      </button>
      <button title="Profile" className="avatar" onClick={() => open('Profile')}>
        {auth.user.name.slice(0, 2).toUpperCase()}
      </button>
      <dialog ref={box} className="m-auto w-[min(94vw,460px)] space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2>{panel}</h2>
          <button aria-label="Close" onClick={() => box.current?.close()}>
            <X size={18} />
          </button>
        </div>
        {panel === 'Search' && (
          <>
            <input
              ref={(el) => {
                if (el && box.current?.open && !term) el.focus();
              }}
              placeholder="Find a module, caller or team member"
              aria-label="Search workspace"
              value={term}
              onChange={(e) => search(e.target.value)}
            />
            {!hits.length && !results.length && <p>No matches in this workspace.</p>}
            {results.map(({ k, name }, i) => (
              <button className="menu-row" key={i} onClick={() => visit(k, name)}>
                {name} · {titles[k]}
              </button>
            ))}
            {hits.map((k) => (
              <button className="menu-row" key={k} onClick={() => visit(k)}>
                {admin && k === 'billing' ? 'Finance' : titles[k]}
                <ArrowUpRight size={15} />
              </button>
            ))}
          </>
        )}
        {panel === 'Notifications' &&
          (notices.length ? (
            notices.map(([k, text]) => (
              <button key={k} className="menu-row" onClick={() => visit(k)}>
                {text}
                <ArrowUpRight size={16} />
              </button>
            ))
          ) : (
            <p>No outstanding items.</p>
          ))}
        {panel === 'Workspace' && (
          <>
            <strong>
              {business?.name || 'Platform administration'} · {role || 'Super admin'}
            </strong>
            {(admin || r.locations) && (
              <label className="block">
                {admin ? 'Filter operational records' : 'Calendar and staff location'}
                <select
                  value={scope}
                  onChange={(e) => {
                    select(e.target.value);
                    box.current?.close();
                  }}
                >
                  <option value="">{admin ? 'All businesses' : 'All locations'}</option>
                  {(admin ? r.businesses : r.locations).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <p>{admin ? 'Finance and plans remain platform-wide.' : 'Your account is linked to one business.'}</p>
          </>
        )}
        {panel === 'Profile' && (
          <>
            <p>
              {auth.user.name} · {role || 'Super admin'}
            </p>
            <a className="menu-row" href="#profile" onClick={() => box.current?.close()}>
              Account settings <Settings size={17} />
            </a>
            <button className="menu-row" onClick={() => (location.hash = 'tour')}>
              Exit workspace <LogOut size={17} />
            </button>
          </>
        )}
      </dialog>
    </header>
  );
}
