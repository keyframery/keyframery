# Frontdesk Vue phase (b)

Branch `feat/frontdesk-vue`, starting at merge `be2bf72`. The reference is current React Frontdesk at `d5cd1c4` and the merged judge-fix commits.

## Phase (a) review

| Finding | Verdict |
|---|---|
| 1. Sign-up and reset reread mutable fields | Fixed. Both capture submitted values before awaiting the adapter. The inputs are disabled while pending. Reset uses the adapter's returned email. |
| 2. Sidebar links missing from Ask and WebMCP | Fixed. The UI SDK Button part and structural sidebar part share the same anchor. It retains its address, agent surface, mobile dismissal, and active key. |
| 3. Ask history reset on a public route | Fixed. Route visibility and the endpoint are independent. A host endpoint change aborts the old stream and resets both histories together. |
| 4. Missing `initialPath` caused SSR/client divergence | Fixed. Server and client start with the same fallback and the browser location takes over on mount. Nuxt supplies the route for a matching first paint. |
| 5. Exhausted verification challenge stayed visible | Fixed. Challenge changes invalidate the member lookup, and unsuccessful expired code/reset requests switch to the recovery screen. |
| 6. Temporary route locale persisted | Fixed. Pages use effective route appearance and storage keeps the reader's saved preference. |
| 7. Placeholder reports exported empty CSVs | Fixed. Export is gated on an implemented report. The report-enabled dashboards supply their data, and Support follows React's separate dashboard without Export. |
| Arabic Overview number separator | Fixed. Arabic stat text keeps the grouping mark in the same bidi run as the digits. Chrome displayed `٣٦٠٬٤٤٨`. |

## Mirrored judge fixes

- The signed-in page ends above the bottom-right Ask launcher. Both read the same visual viewport bounds and safe-area inset. Chrome reported a 4 px gap after Arabic pinch zoom and pan at 160%.
- The vertical sidebar uses an accordion, opens the current section on navigation and reveals the active row inside its scroller. Back and Forward restore scroll by history entry. The settings section strip appears on desktop.
- Sign-in defaults to split at desktop width. The explicit centered choice persists through auth links. Named avatars get stable colours and crowded stacks retain the ring and overflow count.
- Vue uses React's current contact, invoice, ticket and billing-receipt fixtures. The copied files and shared formatter match React byte for byte. Settings Billing displays a storage meter and aligned receipt rows.
- Overview uses the revised teal and amber palette and four due-date buckets for open tasks. Date, number, size and axis labels follow the reader's locale.
- The notifications list sizes within the popover at short heights. Chrome could scroll its final row fully into view at 250 px.

## Pages and routes

| Page | Route | Port |
|---|---|---|
| Analytics | `/dashboards/analytics` | Periods, traffic, activation, cohorts, funnels, source and device breakdowns, CSV. |
| CRM / Sales | `/dashboards/sales` | Pipeline and forecast, stage labels and counts, leaderboard, recent activities, CSV. |
| Revenue | `/dashboards/revenue` | Month windows, recurring revenue and churn, plan mix, invoices and cash flow, CSV. |
| Projects dashboard | `/dashboards/projects` | Status, burndown, deadlines and workload, CSV. |
| Support dashboard | `/dashboards/support` | Backlog, first response, SLA, satisfaction and channels. |
| Files dashboard | `/dashboards/files` | Storage breakdown, recent and shared files, CSV. |
| Mail | `/mail`, `/mail/:id` | Mailbox folders, labels, search, selection, drafts, threads, rich-text compose and attachments. |
| Chat | `/chat`, `/chat/channels/:id`, `/chat/dm/:id` | Channel and DM navigation, search, reactions, threads, composer and attachments. |
| Calendar | `/calendar`, `/calendar/calendars/:id`, `/calendar/:id` | Month, Week, Day and Agenda, event editor and moves, calendar filters and keyboard-accessible month overflow. |
| Tasks / Kanban | `/tasks`, `/tasks/boards/:id`, `/tasks/todo`, `/tasks/:id` | Board and Todo, task editing, drag, checklists, comments and attachments. |
| Projects app | `/projects`, `/projects/:id` | List, grid, creation, overview, tasks, files, team and activity. |
| Files | `/files`, `/files/folders/:id`, `/files/:id` | Folder and list/grid navigation, uploads, previews and share, rename, move and delete. |
| Notes | `/notes`, `/notes/:id` | Rich-text editing, create, rename, delete, and save on navigation. |

## Foundation additions

All template code sits under `frameworks/templates/vue/frontdesk/`. Shared template changes include the router and shell, `app-routes.ts`, the dashboard header/charts, formatting and translation helpers, and the avatar and table parts. The Vue component generation also picks up the merged Keyframery Calendar overflow/month-limit and Data Table localization changes. Their override source was already present in the merge. Generation ran in scratch and only the intended Vue outputs were copied into the worktree.

## Browser proof

- Headless Chrome captured 41 states in both frameworks at 1440 × 900 and 390 × 844, in light and dark and in English and Arabic. The 328 pairs are available at full resolution and in 82 contact sheets. We inspected the comparisons, including the targeted recaptures. Of the 328 pairs, 206 had zero pixels above the summed RGB threshold of 30. The median was 0.00%, and the largest difference was 3.16% on the English phone Calendar month view. [Screenshot index](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-proof/parity-index.md) · [Visual verdict](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-proof/final-visual-verdict.json)
- Final split sign-in matches the desktop schedule preview and mobile form. The Arabic Calendar day toolbar stays on one line at 390px, including with the Vue scratch host’s Inter font. Those two Calendar retakes applied the exact final scoped CSS to the production assets in Chrome. [Split sign-in](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-proof/contact-sheets/sign-in-desktop.png) · [Arabic Calendar drill-down](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-proof/contact-sheets/calendar-overflow-phone.png)
- Six review flow replays passed without page errors. They covered the pending credential changes, five failed codes and a fresh challenge, the temporary locale, the recorded Ask run from Profile with approval and Undo, and a live chat history replay against an intercepted SSE endpoint. Chrome also verified the Workspace and sidebar toggle Button actions. [Review results](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-proof/vue/review-flows/verified-results.json) · [Router hydration](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-proof/vue/router-hydration.json)
- The final dock replay passed English and Arabic at 160% zoom with pan, Back and Forward navigation, the desktop settings strip, the Arabic grouping separator, and scrolling to the last notification in a 250px viewport. A simulated mobile keyboard left Chat’s composer and Send reachable, and Send posted a message. [Foundation replay](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-vue-foundation-final.log) · [Chat keyboard](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-proof/vue/foundation-flows/mobile-keyboard-chat.png)
- All six dashboards passed period and history replays. The five available CSVs matched React byte for byte. The Arabic Sales stage labels and Support figures passed the final RTL replay. [Dashboard interactions](/private/tmp/claude-501/kf-frontdesk-scratch/vue/dashboard-port/vue-flow-final.log) · [Dashboard comparisons](/private/tmp/claude-501/kf-frontdesk-scratch/vue/dashboard-port/contact-sheets)
- The Mail and Chat flows passed unchanged in both frameworks, including rich-text drafts, Bcc, send, bulk archive, threads, reactions, search and attachments. [Comms report and proof](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-comms-report.md)
- Calendar passed the two-lane cap, today tint, overflow focus, calendar filters across Back and Forward, and event creation. Tasks passed keyboard and pointer dragging, checklist and comment writes, attachments and Todo filters. Projects passed creation, the linked board and folder, search, grid and detail tabs. Files and Notes passed upload, preview, download, share, move, delete and autosave on navigation. [Calendar replay](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-vue-calendar-filters-retry.log) · [Tasks proof](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-tasks-report.md) · [Projects proof](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-projects-report.md) · [Files and Notes follow-up](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-vue-files-notes-final-flows.log)

## Checks

| Command | Result |
|---|---|
| `pnpm exec vue-tsc --noEmit -p tsconfig.json --incremental --tsBuildInfoFile <scratch>/phase-b-reused.tsbuildinfo` in the Vue scratch app | Exit 0 with no diagnostics. Vue 3.5.46 and UI SDK 0.1.0-beta.24 match `frameworks/test/vue`. |
| `pnpm check` before the shared Vue component commit | Exit 0. 263 tests, 224 SDK checks, 99 customization checks and all registry checks passed. |
| `node --test scripts/tests/frontdesk-*.test.mjs` and `node --test scripts/tests/event-calendar-core.test.mjs` | 43 Frontdesk and 17 Calendar tests passed. |
| `node <scratch>/phase-b-build-vue.mjs <scratch>/phase-b-vue-verified/dist` | Vite production build exited 0. |
| `node <scratch>/phase-b-nuxt-smoke.mjs` | Ten cases passed on the Nuxt `app/pages/admin/[...path].vue` catch-all, including direct record routes and an omitted `initialPath`. Each route returned 200 and `noindex, nofollow`. Chrome reported zero hydration warnings or page errors. |
| `git diff --check be2bf72` | Exit 0. |

[Shared check](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-shared-check.log) · [Vite build](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-vue-build-verified.log) · [Nuxt smoke test](/private/tmp/claude-501/kf-frontdesk-scratch/vue/phase-b-nuxt-smoke-clean.log)

## Remaining differences

- Calendar toolbar and chip geometry varies slightly with installed fonts and adapter sizing. Both current templates still show some Keyframery Calendar-owned control and editor copy in English.
- Vue displays Arabic-Indic digits for some storage and count labels that still use Latin digits in the React reference. Some agent snapshot metadata also differs in CSS-hidden mobile date text and offscreen registrations. The tested page actions worked in both frameworks.
- Vite reports a roughly 3.1 MB minified entry chunk. The proof used local browser fixtures for Ask streaming and the mobile visual viewport. Live Ask, Turnstile and a physical keyboard or safe area were outside these checks.

## Commits

- `bb7c285` Frontdesk Vue: keep validated credentials and challenge state in sync
- `580ffcf` Frontdesk Vue: preserve routed appearance and Ask sessions
- `8a84a5c` Frontdesk Vue: clear the Ask dock and keep active navigation visible
- `74c6842` Frontdesk Vue: default sign-in to the desktop split layout
- `c3ad843` Frontdesk Vue: align seed records, avatars and workspace formats
- `0efc044` Frontdesk Vue: clarify the Overview chart palette and task counts
- `5c59746` Frontdesk Vue: keep the final notification fully reachable
- `b75245f` Frontdesk Vue: keep avatar groups readable when they overlap
- `628a406` Frontdesk Vue: add the Analytics dashboard
- `3e4d137` Frontdesk Vue: add the CRM and Sales dashboard
- `5be49f8` Frontdesk Vue: add the Revenue dashboard
- `504922e` Frontdesk Vue: add the Projects dashboard
- `23eb5d1` Frontdesk Vue: add the Support dashboard
- `10dd5ae` Frontdesk Vue: add the Files dashboard
- `61776c0` Frontdesk Vue: add the Notes workspace and rich text editor
- `104eccf` Frontdesk Vue: add the Files workspace
- `7edcf82` Frontdesk Vue: preserve Arabic chart labels and metric order
- `c3b04af` Frontdesk Vue: add Projects and linked workspaces
- `110c24f` Frontdesk Vue: mirror the split sign-in schedule preview
- `3bfbf67` Frontdesk Vue: expose workspace and sidebar controls to the agent
- `17aeb52` Frontdesk Vue: add Mail and rich text compose
- `9a5116f` Frontdesk Vue: add Chat, direct messages and threads
- `bb5bed6` Vue: publish the merged Calendar and Data Table part updates
- `36a57e8` Frontdesk Vue: add the calendar and accessible month drill-down
- `001ef5e` Frontdesk Vue: add Tasks, Kanban and Todo

**Status: PHASE_DONE**

Phase (b) is complete. The preview servers on 4771, 4777 and 4778 were stopped.
