# Frontdesk Svelte phase (c)

Branch `feat/frontdesk-svelte`. The React reference was built from the worktree’s React tree, verified byte-for-byte against `feat/frontdesk` at `eb455c0`. The Svelte fixture uses Svelte 5.59.2 and `@ui-sdk/svelte@0.1.0-beta.24` from the phase (b) SvelteKit catch-all and the same UI SDK version as `frameworks/test/svelte`.

## Phase (b) review

| Finding | Verdict |
| --- | --- |
| 1. Generated Data Table and Event Calendar lacked Frontdesk APIs | Confirmed. Regenerated the two Svelte outputs and the Calendar core dependency files from the checked-in overrides and React core, using the Svelte-only generator entry point. The Svelte registry items contain `DataTableColumnLabels`, `columnLabels`, `DataTableBulkLabels`, `monthEventLimit` and `monthOverflow`. The override source already had the requested behavior. |
| 2. Valid approved OTP expired before the store write | Confirmed and fixed in `ce1c9eb`. The form holds the verified member and confirmation mark until the guarded write applies, then releases it. Offline Chrome passed approved sign-in and expiry recovery. SDK Field still reports `derived_inert` after the OTP control is removed. |
| 3. Active external query lacked cancellation during traversal | Confirmed and addressed in `d396801`. UI SDK beta.24 exposes a signal on public `act`, while public `query` offers no signal for restoring a temporarily opened section. The external WebMCP query reads the current view and reports a clear error for requests to traverse closed sections. The local SDK query retains that capability. Offline probe covered closure refusal without tab changes, cancellation, replacement-mount isolation, queue release and a subsequent approved write. |
| 4. Same-URL history visits shared their scroll cache key | Confirmed and fixed in `eaa8507`. Distinct keys in browser history state preserve host state and the agent marker. Verified repeated native and delayed-host entries, including the SvelteKit-shaped nested host, with Navigation API removed. |
| 5. Command Pages could open deferred screens | Confirmed and fixed in `c96fbdb`. The verified offline command menu excludes deferred page entries and preserves typed record grouping and its cap. |
| 6. Delayed filter writes used stale query state | Confirmed and fixed in `eaa8507`. Queued changes read the latest committed query for the originating visit and reconcile cancellation. Browser tests covered delayed search/sort, a cancelled write and navigation callbacks. |
| 7. File removal tore down its open SDK dialog | Confirmed and fixed in `521aaa4`. Delete keeps the dialog mounted through close and restores the folder and its grid query. Exact headless probes passed detail and list routes, including cancel and reopen, with zero errors. |
| 8. Calendar toolbar and editor English labels | Confirmed across both frameworks. Local git history on `feat/frontdesk-arsweep` contains the localized month overflow/accessibility change `cb861df`, already mirrored in the Svelte port. The shared toolbar and editor dictionaries were absent from that branch when checked. |
| Related dashboard data | Confirmed and fixed in `e424e15`. Projects requires `tasks:read` for related task metrics, lists and CSV rows. Files requires `projects:read` for named storage breakdown and export rows. Twelve report and ACL checks passed. |
| Projects deadline links | The reported failure to open a detail did not reproduce in Svelte because its old query route opened the sheet. Closing a task from another board returned to the default board. Deadline links now use the canonical task route and return to that task’s board. |
| Note deletion | Current React `notes.tsx` offers create, rename and edit, with no delete action. Svelte follows that behavior. |

## Business pages

| Page | Route below `/admin` | Workflow |
| --- | --- | --- |
| Contacts | `/crm/contacts` | List and detail, URL-backed filtering, create/edit, historic CRM activity, bulk export and status. |
| Companies | `/crm/companies` | List and detail, contact/deal/activity links, create/edit/delete. |
| Deals | `/crm/deals` | Kanban and table, deal detail, stage changes and terminal outcome confirmation. |
| Deal wizard | `/wizards/deal` | Company, deal and line items with validation and optional plans. |
| Leads | `/crm/leads` | List and detail, add, qualify, conversion and removal. |
| Activities | `/crm/activities` | List and detail, search, linked clinic/contact/deal, and activity logging. |
| Invoices | `/billing/invoices` | List, detail, editor, print preview and PDF, confirmed send/paid actions. |
| Subscriptions | `/billing/subscriptions` | List and detail, plan/cycle changes, pause, resume and cancel. |
| Tickets | `/support/tickets` | Queue and conversation, saved replies, macros, internal notes, status and merge. |
| Help center | `/help-center` | Topic and text search, articles, voting and support requests. |
| FAQ | `/faq` | Topic and text search, expandable answers and direct question links. |
| Users | `/team/users` | Table and cards, create/edit, profile tabs and confirmed removal. |
| Roles | `/team/roles` | Role details and permission matrix, assignment, duplicate and removal. |
| Hiring | `/team/hiring` | Job list/editor, candidate details, stage pipeline, notes and lifecycle actions. |
| Blog | `/team/blog` | List, preview, rich-text editing, scheduling and publishing. |
| Feed | `/team/feed` | Team posts, comments, reactions, editing and removal. |
| Profiles | `/profiles/user`, `/profiles/company`, `/profiles/team` | User and company details, workspace and team directories, links into projects and records. |
| Onboarding | `/wizards/onboarding` | Workspace, invites, integrations, contact CSV import and plan selection. |
| Pricing and checkout | `/pricing`, `/checkout` | Plan matrix, billing intervals, test card validation, confirmed plan change and receipt. |
| Public landing and support | `/front`, `/front/pricing`, `/front/help-center`, `/front/help-center/:id`, `/front/checkout` | Localized navigation, pricing and help content, and isolated public test checkout. |

Checklist covered by these routes includes CRM Contacts, Companies, Deals, Leads and Activities, invoice preview/edit/send/print/PDF/mark paid, Users, Roles & Permissions, Tickets, Hiring, Blog, the team feed and user public profile, all profile variants, Pricing, Checkout, FAQ and Help, both wizards, public landing and public page SEO. The business tables use the installed Data Table and the template’s localized controls. Existing store actions retain the original permission guards and confirmation marks. Contact Email history intersects the viewer’s actual mailbox records, closing a React read-visibility gap without exposing other mailbox threads.

## Foundation additions

Source changes are under `frameworks/templates/svelte/frontdesk/` except the regenerated installed components under `frameworks/svelte/`. `app-routes.ts` swaps each deferred route group to its live implementation. `pricing-strings.ts` includes the current React public-pricing copy. The template uses the original History API router, store, data, locale and SEO modules. The invoice PDF writer is byte-identical to React. Phase (d) registry packaging and fresh-install release verification are separate.

## Evidence

Scratch root `/private/tmp/claude-501/kf-frontdesk-scratch/svelte/phase-c/`. Verification artifacts include `bridge/probe.log`, `router/verify.log`, `router-links/`, `command/`, `dashboards/after.log`, `auth-files/{otp-final,otp-expiry-final,file-final,file-list-final}.log` and the strict Svelte logs. The working tree’s shared scopes can be reviewed with `git diff --name-only 75915e3..HEAD`.

### Checks completed so far

- `pnpm registry` and `node scripts/frameworks/build-registry-svelte.mjs` generated the updated component registry. `node scripts/check-registry.mjs` verified 99 Svelte components and the existing registry items. The root registry check also required ignored Vue JSON generated from the unchanged Vue sources.
- `svelte-check --incremental --tsgo --threshold error` checked 1,164 files with 0 errors and 0 warnings after route integration and the dashboard permission fixes. The native checker is scratch tooling only. The root check required `pnpm exec next typegen` to generate the worktree’s Next route types before retrying.
- SvelteKit’s `vite build` created the play-test artifact. Its server bundle rendered 186 English, Arabic and Spanish route cases with one heading and React-equivalent indexing policy. The checkout preview uses `noindex, follow`. The established Kit adapter alias and bundle-size warnings remain.
- The same Playwright workflows ran on React and SvelteKit for Contacts, Companies, deal movement and creation, Lead conversion, invoice management, subscriptions, tickets, Help, FAQ, role management, blog, feed, profiles and onboarding. Billing produced two identical 3,034-byte `INV-1090.pdf` downloads with SHA-256 `c3672b4d9ffb745d00363a02f816abcac06e050137d6455d6dcf8bc392ede0db`, and both previews printed one A4 page.
- The browser loaded Kit routes through intercepted requests to the compiled server in process. The branch’s ports 4791–4798 had no listeners during this proof. The owner’s port was left alone.

### Browser evidence in progress

The raw screenshot matrix and pairs are in `shots/business/`. The first inspected Arabic dark 390 px pairs include CRM, Billing, Users, Roles, Hiring, Blog, Feed, Profiles, Onboarding, Pricing, Checkout and all five public route variants. The remaining comparisons and the root check retry are still running.
