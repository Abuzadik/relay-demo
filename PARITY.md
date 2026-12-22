# Relay feature parity

The demo reproduces the original workspace, including all 21 Owner destinations and all 10 Super admin destinations. It runs from static files and uses fictional data. This is an interface comparison. The browser cannot provide production authorization, shared records or background processing.

## Navigation and access

The original workspace rail, command search, scope selector, alerts, theme control, panels and dialogs are adapted for static hosting. Use Demo access to switch views. On mobile, scroll the rail or use the module selector. Choose a team member to try their restrictions. Changes stay in this browser until reset. The operator can always switch roles.

| View | Visible destinations and write access |
| --- | --- |
| Owner | 21 destinations. All business controls, including billing, integrations, invitations and permissions. |
| Administrator | 19 destinations. Operations, team roster and invoice history. Owner billing, settings, routing changes and invitations are excluded. |
| Receptionist | 10 destinations. Overview, call history and analytics, calendar, pipeline, staff, locations, agents, services and closures. Edits limited to customers and appointments. |
| Sales Manager | 5 destinations. Overview, calls, analytics, pipeline and activity log. |
| Accountant | 2 destinations. Overview and invoice history. |
| Support Agent | 2 destinations. Overview and support. |
| Super admin | 10 destinations. Overview, call history, analytics, agent status, businesses, plans, finance, invoices, support and audits. Operational scope filters by business. Financial totals are platform-wide. |

## Module comparison

| Original module | Interactive demo | Remaining difference |
| --- | --- | --- |
| Landing and pricing | Product tour, feature overview, speech sample and monthly/annual comparison | Entry opens a preloaded workspace |
| Registration, login and account recovery | Role and member switcher, exit to tour | No authentication, password, recovery, mail verification, two-factor or session handling |
| Profile and appearance | Change display name and light/dark appearance, reset workspace | No account deletion or password controls |
| Overview | Date and agent filters, metric cards, seven-day chart with drill-down, outcomes, record review and print | Local sample history with browser edits |
| Call history | Search, sort, paginate, CSV, transcript review, log and edit manual calls | No recordings, provider reports or live events |
| Call analytics | Individual receptionist or business performance and date filtering | No background ingestion |
| AI receptionists | Three-step builder, identity, model and voice choices, greeting, instructions, hours, transfers, status, edit and local sync | Provider options and synchronization are simulated |
| Voice test | Greeting, typed prompts, topic buttons, knowledge replies, suggested visit times, transfer preview, mute, restart, transcript and save to calls | Scripted responses and local English speech when supported. No microphone, model, actual scheduling or outbound action. Duration is estimated |
| Agent versions | Snapshot before editing and restore | Local history only |
| Sales pipeline | Board/list, drag or select stages, stage editor, filters, customer profiles, ownership, tags, scoring, notes, tasks, call links, follow-up, sample import and CSV export | CSV import uses three built-in rows. Identity code is illustrative. Duplicate checks run locally |
| Calendar | Day/week/month, search and filters, book, available slots, edit, cancel, statuses, working hours, closures, reminders, voice permission and CSV/ICS | Local wall times. No distributed locks, DST reconciliation, external calendar sync or reminder delivery |
| Knowledge base | Search, category and agent filters, text editing, source review, approval, delete, export and voice lookup | PDF and website import generate sample text. No uploads, parsing, crawling or semantic indexing |
| Phone numbers | Provider inventory, simulated connection, assignment, operating days, hours, fallback, transfer options, pause, resume, test, incoming details and separate demo number records | Fixture inventory only. No keys, number purchase, external routing or carrier traffic |
| Automations | Rule builder, triggers, wildcard or exact value, status and actions | Matching local writes create activity entries. No external notification service |
| Activity log | Generated and manual activities, search, edit and close | No queue or background jobs |
| Locations | Create, edit, filter by site and validate time zone | Sample sites, no geocoding |
| Staff | Assign locations, operating hours and weekly schedule | No staff accounts or payroll |
| Services | Create, update and delete unreferenced services, duration controls available slots | Changes apply to new or edited bookings |
| Closures | Manage holidays and exclude closed days from availability | No provider propagation |
| Team and access | Roster, invite an example.test address, change role, restrict writes and preview membership | No email delivery, invitation exchange, cross-tenant membership or secure authorization |
| Billing | Plan cards, monthly or annual changes, cap, usage, overage estimates, cancellation and invoice generation | No payment processor, trial clock, promo validation, automatic renewal or limit enforcement |
| Invoices | History, simulated settlement and browser print | No card entry, signed receipt or payment webhook |
| Support | Open, edit, resolve, search and inspect tickets | Local ticket history without messaging |
| Audit trail | Search and export simulated changes | Browser data can be reset. No immutable audit retention |
| Settings and integrations | Rename workspace, toggle simulated provider, knowledge tools and transfers, check connection and open linked modules | No credential collection, callbacks, remote configuration or real integrations |
| Platform businesses | Business list, plan association, suspend and restore, scope operational data | One editable business and four sample peers. Suspension blocks the linked business view |
| Platform agent and call oversight | Status, duration, outcomes and performance with business scope | Excludes customer details and transcripts in this view |
| Platform plans | Edit prices, annual rates, usage and capacity fields | Local catalog, no external products |
| Platform finance and invoices | MRR, ARR, balances, accounts, monthly margins and simulated paid/failed outcomes | Sample invoice and cost data. No reconciliation or money movement |
| Platform support and audits | Cross-business review, filters and export | Read-only portfolio oversight |

## Verification scope

Run `npm test` after building. Chromium exercises all role navigation entries at 375 and 1440 CSS pixels, checks document width and tests representative workflows across modules. These include call review, voice testing, agent creation and restoration, contact creation, qualification, notes, triggered activity, booking conflict rejection and rescheduling, ICS download, knowledge approval, phone routing, membership restrictions, service creation and deletion, automation and support forms, search, billing, settings, theme persistence, business scope, access restoration, plan editing, invoice status and the tour. The Pages workflow repeats the browser suite on the public URL.

These checks do not cover every form permutation, physical devices, speech output, print rendering, other browsers or provider behavior. Use fictional inputs only. All sample records and role data are visible to the browser.
