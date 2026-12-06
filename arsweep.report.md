# Frontdesk Arabic and Spanish sweep

The React template was swept in Arabic and Spanish at 390 and 1440 pixels, starting from the frozen `eb455c0` baseline. The harness checks that the router and SEO registries agree, then visits a seeded record for each parameterized route. It captured the English UI inventory before changes and repeated the same checks on the localized template.

| Measure | Before | After |
| --- | ---: | ---: |
| Registered route patterns | 108 | 108 |
| Reviewed English UI findings, deduplicated by route and rendered string | 633 | 0 |
| Browser captures, including targeted reruns, alternate views and open controls | 650 | 721 |
| Reported browser errors | 0 | 0 |

The raw inventory counts broad Latin-script candidates. It includes Spanish UI, sample content, and technical values. The reviewed count covers English interface strings in visible text and accessible names, placeholders, and tooltips or titles.

- [Before inventory](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/before-english-ui.tsv) · [After inventory](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/after-english-ui.tsv)
- [Before browser evidence](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/before-raw-combined.json) · [After browser evidence](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/after-raw-combined.json)

## What changed

| Pages | Routes and surfaces | Verified behavior |
| --- | --- | --- |
| Calendar | `/calendar`, individual calendars, events, editor, view and date menus, delete confirmation and Undo toast | The four reported labels and the remaining calendar UI use the selected locale. Create, delete, Undo, week, day, and empty agenda worked in both languages. |
| Shared workspace UI | Shell, command menu, search, data tables, filters, row actions, toasts and Ask | Frontdesk supplies localized labels and announcements to component props. Region, flow, field and filter labels use the reader’s language. |
| Workspace pages | Dashboards, mail, chat, tasks, project details, files, notes, CRM, billing, tickets, hiring, users, roles and profiles | Dates, chart labels, accessible descriptions, progress, stage names, and editor controls use the locale. Deal creation reached review and produced a localized success toast in both languages. |
| Settings and public pages | Settings, onboarding, auth, front pages, pricing, checkout, help, blog, utilities and errors | Arabic date fields show Arabic-Indic digits and readable weekday labels. Spanish uses its local date order and expiry hint. Both languages completed onboarding. Checkout, blog scheduling and editor labels passed dedicated browser probes. |

The existing checklist areas exercised here were **Calendar**, **i18n**, **RTL**, **Forms with validation, multi-step wizards, file upload dropzone, Rich Text Editor, drag and drop, toasts**, and **Tables**.

## Intentional text and values

- Seeded people, companies, calendar and event names, record titles, conversations, blog and help article content, addresses, and product or plan names such as Larkspur and Starter.
- Provider names, time zone IDs, currency and file format abbreviations, record and invoice IDs, demo card and verification values, and keyboard legends.
- Locale endonyms in language choices, and Spanish terms such as *Agenda*, *Plan*, and *Total*.

Gregorian date fields, counts, chart percentages, and step numbers were checked with Arabic-Indic digits. A visible numeric field carries the localized pristine value until a person types their own value. The 36 remaining numeric observations were phone numbers, ticket IDs, and demo payment or verification values.

## Screenshots reviewed

| Surface | Before | After |
| --- | --- | --- |
| Arabic Calendar, 1440 px | [Toolbar](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/calendar-base-ar-1440.png) | [Toolbar](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/calendar-smoke-ar-1440.png) |
| Arabic Calendar, 390 px | [Toolbar](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/calendar-base-ar-390.png) | [Toolbar](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/calendar-smoke-ar-390.png) |
| Arabic event editor, 390 px | [Editor](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/calendar-base-editor-ar-390.png) | [Editor](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/calendar-editor-ar-390.png) |
| Arabic CRM deals, 1440 px | [Board](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/before-ar-1440-crm-deals.png) | [Board](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/after-ar-1440-crm-deals.png) |
| Arabic mobile Blog schedule | [Calendar popover](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/before-ar-390-blog-schedule.png) | [Calendar popover](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/after-ar-390-blog-schedule.png) |

The Calendar toolbar and event editor retain their original layout when translated. The blog popover uses narrower Arabic weekday names so the full row fits on mobile. Additional checks covered Spanish Calendar at both widths and Arabic Calendar in dark mode. [Calendar smoke log](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/calendar-smoke.log) · [Workspace smoke log](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/people-after.log) · [Public smoke log](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/public-overlays-after.log)

## Files and commits

| Commit | Files |
| --- | --- |
| `700fcf6` Frontdesk: localize Calendar and shared interface controls | Calendar, shell, Ask, i18n, date picker, editor labels, tables and SEO titles |
| Frontdesk: finish workspace and public localization sweep | Dashboard, work, communications, CRM, billing, team, settings, public and auth pages, the sweep scripts, and this report |

The foundation commit updates Frontdesk’s language table, shell, command menu, Ask, tables, store messages, and SEO error titles. The shared date picker, editor label table, chart labels, and stepper list serve multiple Frontdesk pages. Where the stock controls provide no label prop, Frontdesk composes the public parts and supplies its copy there.

## Checks

- `pnpm exec tsc --noEmit -p tsconfig.json` with the incremental cache in scratch. Exit 0 for both commits. [Calendar and shared controls](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/foundation-types.log) · [Remaining pages](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/pages-types.log)
- `node --test scripts/tests/frontdesk-*.test.mjs` before each commit. Both runs reported 43 passing tests and zero failures. [Calendar and shared controls](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/foundation-tests.log) · [Remaining pages](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/pages-tests.log)
- `git diff --check` and syntax checks for both sweep scripts passed.
- The sweep used the one local Vite listener on 4761. The listener and Chromium were closed after verification.

The scripts are [frontdesk-sweep.mjs](scripts/tests/frontdesk-sweep.mjs) and [frontdesk-sweep-audit.mjs](scripts/tests/frontdesk-sweep-audit.mjs). Set `KF_SWEEP_OUTPUT` to a writable evidence directory, then run `node scripts/tests/frontdesk-sweep.mjs after`. Run `node scripts/tests/frontdesk-sweep-audit.mjs "$KF_SWEEP_OUTPUT/after-raw.json"` to produce the review list. The harness uses seeded demo state and a local unavailable response for the Ask service.

## Remaining limitations

The shared DataTable model still announces counts in English after a search. Type in Contacts search and pause to reproduce the result announcement. The inventory captured 95 route/string occurrences, including repeats when a live region carried over to the next screen. [Shared live announcements](/private/tmp/claude-501/kf-frontdesk-scratch/arsweep/after-raw-combined-shared-live.tsv)

The Calendar and Kanban models generate some English live announcements when a person uses the keyboard to move or resize an event or card. The shared rich-text editor supplies fixed table-region copy and some generated numerals in its table insertion and Find controls.

Status: DONE_WITH_CONCERNS

The reviewed route and overlay inventory contains zero English UI findings. The shared interaction text listed above still lacks localization props.
