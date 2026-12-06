# Frontdesk judgefix

Branch `feat/frontdesk-judgefix` from `58b536d`.

| Fix | Commit | Result | Screenshot pairs |
|---|---|---|---|
| Ask launcher | `cbf2b34` | Gave signed-in pages a scroll region above the launcher. Chat sizes its composer to that region. RTL reserves the same physical corner and gives the account footer clearance. | [Contacts before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-before/L_crm_contacts.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-after/L_crm_contacts_bottom.png)<br>[Invoices before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-before/L_billing_invoices.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-after/L_billing_invoices_bottom.png)<br>[Chat before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-before/L_chat_chat.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-after/L_chat_chat.png)<br>[Sales before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-before/L_dashboards_sales.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/final-clearance/L_dashboards_sales_bottom.png)<br>[Billing before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-before/L_settings_billing.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/final-clearance/L_settings_billing_bottom.png)<br>[Judge RTL before](/private/tmp/claude-501/kf-frontdesk-scratch/judge/AR_crm_contacts.png) → [local RTL after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-after-rtl/A_crm_contacts_bottom.png) |
| Navigation and settings | `a909b23` | Opens the active group on navigation. Vertical groups collapse as an accordion. The active item scrolls into view and settings share one responsive section strip. | [Pricing before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-before/L_pricing_nav.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-after/L_pricing_nav.png)<br>[404 before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-before/L_errors_404_nav.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-after/L_errors_404_nav.png)<br>[Onboarding before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-before/L_wizards_onboarding_nav.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-after/L_wizards_onboarding_nav.png)<br>[Roles before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-before/L_team_roles_nav.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-after/L_team_roles_nav.png)<br>[Settings before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-before/L_settings_profile.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-after/L_settings_profile.png) |
| Calendar | `c58de2d` | Two title-first events per day, a calendar-colour stripe, a tint for today and a link from overflow to the day view. The rail gives space back to the month grid. Mobile follow-up `f207875`. | [Month before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/03-before/L_calendar.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/03-after/L_calendar.png)<br>[Phone before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/03-before/M_calendar.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/responsive-after/M_calendar.png)<br>[Overflow opens the day](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/03-after/L_calendar_more.png) |
| Landing and sign-in | `70e6569` | Set the landing headline beside the schedule preview and made split sign-in the desktop default. The centered toggle persists through authentication links. Mobile follow-up `f207875`. | [Landing before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L_front.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/04-after/L_front.png)<br>[Sign-in before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L_sign_in.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/04-after/L_sign_in.png)<br>[Phone before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/M_front.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/responsive-after/M_front.png)<br>[Centered option](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/04-after/L_sign_in_variant_centered.png) |
| Arabic | `f0a509b` | Localized contact taxonomy, table controls and pagination. Isolated counts for bidi and formatted chart ticks, dates and workspace totals in the reader’s locale. The follow-up `ffa5c21` extends the explicit locale to Chat, Mail, Calendar, Files and project and task dates. | [RTL contacts before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-before/A_crm_contacts_bottom.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-after/A_crm_contacts_bottom.png)<br>[RTL invoices before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-before/A_billing_invoices_bottom.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-after/A_billing_invoices_bottom.png)<br>[RTL chart ticks before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-before/A_dashboards_analytics.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-after/A_dashboards_analytics.png)<br>[RTL Chat before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/final-rtl/AM_chat_chat.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/rtl-locale/AM_chat_chat.png) |
| Avatar colours | `d0349e3` | Named records use six restrained colours derived from the person ID, with separate light and dark mixing. Existing upload support remains available and the preview uses initials. | [Light before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-after/L_crm_contacts_bottom.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/06-final/L_crm_contacts_bottom.png)<br>[Dark before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-after/D_crm_contacts_bottom.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/06-final/D_crm_contacts_bottom.png)<br>[RTL phone before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/05-after/AM_crm_contacts_bottom.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/06-final/AM_crm_contacts_bottom.png) |
| Data and contact detail | `459efcc` | Varied contact roles, activity and statuses. Invoice issue dates follow invoice numbers and collectible statuses follow Dec 6. The 36 support threads use 12 authored scenarios and have three or four messages each. Contact detail shows open deals, the latest completed call or meeting, paid invoice value, a deals preview and notes. | [Contacts before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/07-before/L_crm_contacts_bottom.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/07-final/L_crm_contacts_bottom.png)<br>[Alice Jain before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/07-before/L_crm_contacts_contact_029.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/07-final/L_crm_contacts_contact_029.png)<br>[Invoices before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/07-before/L_billing_invoices.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/07-final/L_billing_invoices.png)<br>[Ticket before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/07-before/L_support_tickets_ticket_005.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/07-final/L_support_tickets_ticket_005.png) |
| Charts | `b28b914` | Added direct stage values and a teal tint ramp with label space. Overview uses related teal tones for open and won, with warm amber for lost. Recurring revenue uses the available card height, and open tasks are plotted by due-date bucket. | [Sales before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/08-before/L_dashboards_sales_chart.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/08-final/L_dashboards_sales_chart.png)<br>[Overview before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/08-before/L__chart.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/08-final/L__chart.png)<br>[RTL stage labels before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/final-rtl/A_dashboards_sales_chart.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/rtl-locale/A_dashboards_sales_chart.png) |
| Detail polish | `130dcd3` | Unified avatar piles, made Topics a chip multiselect, aligned wizard steps and page headers, added the storage meter, aligned billing rules, moved file location into name metadata, reduced board card clutter, and finished the board and notifications scroll edges. Removed the raw URL from the error footer. | [Avatar stacks before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/02-before/L_team_roles_nav.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/09-after/L_team_roles.png)<br>[Topics before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L_team_blog_post_004_edit.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/09-after/L_team_blog_post_004_topics.png)<br>[Onboarding before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L_wizards_onboarding.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/09-after/L_wizards_onboarding.png)<br>[Billing before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L_settings_billing.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/09-after/L_settings_billing.png)<br>[Files before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L_files.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/09-after/L_files.png)<br>[Deals before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L_crm_deals.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/09-after/L_crm_deals.png)<br>[404 before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L_errors_404.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/09-after/L_errors_404.png)<br>[Notifications before](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L__notifs.png) → [after](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/09-after/L__notifs.png) |

## Skips and notes

- The command menu’s headings already render through the same `CommandGroupLabel`. The existing treatment reproduced consistently, so the heading code was skipped. [Command menu](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/later-before/L__cmd.png).
- The original Billing history amount column cleared Ask at desktop width. Its download action entered the launcher’s footprint. The reserved strip clears the full table.
- Screenshot sets include 1440 × 900 and 390 × 844 in light and dark, plus relevant Arabic views. File prefixes `L`, `D`, `M`, `MD`, `A` and `AM` identify those captures. The draft captures with wrong routes or stale hot reloads are outside the linked evidence.
- Existing calendar editor copy and record identifiers were outside the targeted table and chart localization. Arabic date, number and currency formatting use Arabic-Indic digits. Identifiers such as invoice references retain their source spelling.

## Verification

- Per code commit, `pnpm exec tsc --noEmit -p tsconfig.json --incremental --tsBuildInfoFile <scratch>/frontdesk.tsbuildinfo` exited 0 and `node --test scripts/tests/frontdesk-*.test.mjs` passed 41 tests.
- Tests for the untouched Ask placement helper also passed. [Placement and store test log](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-independent-tests.log).
- Browser captures used headless Chrome with Frontdesk’s React entry point and site styles on port 4761. The temporary Next.js process used 4766. The owner’s 4750 was left alone.
- [Browser verification](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/verify.log), [polish interactions](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/verify-polish.log) and [fixture validation](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/fixtures.log).
- Design references included Backroom’s chart palette and control styling. [Local Backroom preview](/private/tmp/claude-501/kf-frontdesk-scratch/judgefix/01-before/Lbackroom.png).
- Side navigation and calendar behavior were checked against platform documentation. [Atlassian navigation layout](https://atlassian.design/components/navigation-system/layout), [Google Calendar views](https://support.google.com/calendar/answer/6110849?hl=en), [Linear board layout](https://linear.app/docs/board-layout).

## Changed files

All code files are below `src/templates/frontdesk/`. This job stayed within the React template.

- `src/templates/frontdesk/ask-panel.tsx`
- `src/templates/frontdesk/auth.tsx`
- `src/templates/frontdesk/blog-post.tsx`
- `src/templates/frontdesk/blog.tsx`
- `src/templates/frontdesk/calendar.tsx`
- `src/templates/frontdesk/chat-messages.tsx`
- `src/templates/frontdesk/chat.tsx`
- `src/templates/frontdesk/checkout.tsx`
- `src/templates/frontdesk/comms-attachments.tsx`
- `src/templates/frontdesk/crm-activities.tsx`
- `src/templates/frontdesk/crm-companies.tsx`
- `src/templates/frontdesk/crm-contact-detail.tsx`
- `src/templates/frontdesk/crm-contacts.tsx`
- `src/templates/frontdesk/crm-deal-detail.tsx`
- `src/templates/frontdesk/crm-deals.tsx`
- `src/templates/frontdesk/crm-leads.tsx`
- `src/templates/frontdesk/crm-strings.ts`
- `src/templates/frontdesk/dashboard-files.tsx`
- `src/templates/frontdesk/dashboard-overview.tsx`
- `src/templates/frontdesk/dashboard-projects.tsx`
- `src/templates/frontdesk/dashboard-sales.tsx`
- `src/templates/frontdesk/dashboard-strings.ts`
- `src/templates/frontdesk/dashboard-support.tsx`
- `src/templates/frontdesk/dashboard-widgets.tsx`
- `src/templates/frontdesk/data/billing.ts`
- `src/templates/frontdesk/data/crm.ts`
- `src/templates/frontdesk/data/support.ts`
- `src/templates/frontdesk/deal-wizard.tsx`
- `src/templates/frontdesk/errors.tsx`
- `src/templates/frontdesk/files-strings.ts`
- `src/templates/frontdesk/files.tsx`
- `src/templates/frontdesk/format.ts`
- `src/templates/frontdesk/front-landing.tsx`
- `src/templates/frontdesk/front-shots.tsx`
- `src/templates/frontdesk/help-center.tsx`
- `src/templates/frontdesk/hiring.tsx`
- `src/templates/frontdesk/i18n.ts`
- `src/templates/frontdesk/invoice-editor.tsx`
- `src/templates/frontdesk/invoice-preview.tsx`
- `src/templates/frontdesk/invoices.tsx`
- `src/templates/frontdesk/kit.tsx`
- `src/templates/frontdesk/mail.tsx`
- `src/templates/frontdesk/notes.tsx`
- `src/templates/frontdesk/notifications.tsx`
- `src/templates/frontdesk/onboarding-wizard.tsx`
- `src/templates/frontdesk/pricing.tsx`
- `src/templates/frontdesk/projects-detail.tsx`
- `src/templates/frontdesk/projects-kit.tsx`
- `src/templates/frontdesk/roles.tsx`
- `src/templates/frontdesk/settings-billing.tsx`
- `src/templates/frontdesk/settings.tsx`
- `src/templates/frontdesk/shell.tsx`
- `src/templates/frontdesk/subscriptions.tsx`
- `src/templates/frontdesk/table.tsx`
- `src/templates/frontdesk/tasks-sheet.tsx`
- `src/templates/frontdesk/tasks.tsx`
- `src/templates/frontdesk/team-strings.ts`
- `src/templates/frontdesk/tickets.tsx`
- `src/templates/frontdesk/users.tsx`

**Status: DONE**

The supplied findings that reproduced were addressed. An independent rescore is pending.
