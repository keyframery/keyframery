<script lang="ts">
  import { CalendarDays } from "@lucide/svelte"
  import { isISODate } from "@ui-sdk/core/date"

  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { civilAt } from "$lib/components/keyframery/core/event-calendar-date-core"
  import { EventCalendar, type CalendarChange, type CalendarEvent, type View } from "$lib/components/keyframery/event-calendar"

  import { asCalendarEvent, calendarZone, isolateCalendarText, useCalendarCopy } from "./calendar-copy"
  import { iso, NOW, type Calendar, type CalendarEvent as EventRecord } from "./data"
  import { ErrorPage } from "./errors"
  import { count, fill, localeForLanguage } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, me, useStore } from "./store.svelte"

  let { calendarId, query }: { calendarId?: string; query: URLSearchParams } = $props()

  const store = useStore()
  const { actions } = store
  const workspace = $derived(store.state)
  const router = useRouter()
  const t = useT()
  const copy = useCalendarCopy()
  const language = useLanguage()
  const views: readonly View[] = ["month", "week", "day", "agenda"]
  const calendar = $derived(workspace.calendars.find((item) => item.id === calendarId))
  const calendars = $derived(calendar ? [calendar] : workspace.calendars)
  const zone = $derived(calendarZone(workspace.settings.timezone))
  const date = $derived(query.get("date") ?? "")
  const view = $derived(views.find((item) => item === query.get("view")) ?? "month")
  const anchor = $derived(isISODate(date) ? date : civilAt(NOW, zone))
  let calendarFilter: readonly string[] | null | undefined = $state.raw(undefined)
  const visibleCalendarIds = $derived(calendarFilter !== undefined ? calendarFilter : calendar ? null : calendars.filter((item) => item.visible).map((item) => item.id))
  const calendarChoices = $derived(calendars.map(({ id, name, color }) => ({ id, label: name, color })))
  const member = $derived(me(workspace))
  const people = $derived(new Map(workspace.team.map(({ id, name }) => [id, name])))
  const events = $derived(workspace.events
    .filter((item) => !calendarId || item.calendarId === calendarId)
    .map((item) => asCalendarEvent(item, people)))
  const upcoming = $derived(events.filter((item) => Date.parse(item.end) > NOW)
    .sort((left, right) => Date.parse(left.start) - Date.parse(right.start)).slice(0, 3))
  const locale = $derived(localeForLanguage(language()))
  const when = $derived(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: zone }))
  const time = $derived(new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: zone }))
  const allDayDate = $derived(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }))
  const dayLabel = $derived(new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }))
  let calendarRegion: HTMLDivElement | null = $state(null)
  let focusDay = false
  let removed: EventRecord | undefined

  $effect(() => {
    const region = calendarRegion
    if (view !== "day" || !focusDay || !region) return
    focusDay = false
    const frame = requestAnimationFrame(() => {
      const cell = region.querySelector('[data-view="day"] [role="gridcell"][tabindex="0"]')
      if (cell instanceof HTMLElement) cell.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  })

  const monthOverflow = {
    open(day: string) {
      focusDay = true
      router.setQuery({ date: day, view: "day" }, { replace: false })
    },
    format(total: number, day: string) {
      const amount = count(total, language())
      const label = fill(copy(total === 1 ? "Open day view for {date}, {count} more event" : "Open day view for {date}, {count} more events"), {
        date: isolateCalendarText(dayLabel.format(new Date(day))), count: isolateCalendarText(amount),
      })
      return { count: `+${amount}`, more: copy("more"), label }
    },
  }

  function saveEvent(_: readonly CalendarEvent[], details: CalendarChange) {
    const { mutation } = details
    try {
      if (mutation.kind === "remove") {
        const before = workspace.events.find((event) => event.id === mutation.id)
        actions.deleteEvent(mutation.id)
        removed = before
        return
      }
      const { id, after } = mutation
      const targetCalendar = after.calendarId || calendars[0]?.id
      if (!targetCalendar || !calendars.some((item) => item.id === targetCalendar)) throw new Error("Choose a calendar.")
      if ((mutation.kind === "move" || mutation.kind === "resize") && after.allDay === mutation.before.allDay) {
        actions.moveEvent(id, after.start, after.end, targetCalendar)
        return
      }
      const changes = {
        title: after.title, start: after.start, end: after.end, allDay: after.allDay,
        description: after.description ?? "", location: after.location, calendarId: targetCalendar,
      }
      if (mutation.kind === "create") {
        const restored = removed?.id === id ? removed : undefined
        actions.createEvent({ createdBy: member?.id ?? "", attendeeIds: member ? [member.id] : [], ...restored, ...changes, id })
        if (restored) removed = undefined
      } else {
        actions.updateEvent(id, changes)
      }
    } catch {
      details.cancel()
    }
  }

  /* The calendar's card palette follows categories. Frontdesk uses one color per calendar,
     so set the same card variables without adding a second calendar choice to the editor. */
  function eventColorStyles(calendars: readonly Calendar[], events: readonly CalendarEvent[]) {
    return calendars.map(({ id, color }) => {
      if (!/^var\(--chart-[1-5]\)$/.test(color)) return ""
      const keys = events.filter((event) => event.calendarId === id && /^[\w-]+$/.test(event.id))
        .map((event) => `[data-slot="event-calendar-event"][data-event-id="${event.id}"]`)
      if (!keys.length) return ""
      return `[data-fd-schedule] :is(${keys.join(",")}) {
        --ec-color: ${color};
        --ec-fill: color-mix(in oklab, var(--event-calendar-surface,var(--background)), var(--ec-color) var(--ec-mix));
      }`
    }).join("\n")
  }

  const eventStyles = $derived(`<style>${eventColorStyles(calendars, events)}</${"style"}>`)
</script>

{#if calendarId && !calendar}
  <ErrorPage code="404" />
{:else}
  <div class={pageStack}>
    {#snippet calendarTitle()}<bdi>{calendar?.name}</bdi>{/snippet}
    <PageHeader title={calendar ? calendarTitle : t("Calendar")}
      description={calendar ? undefined : copy("Schedule clinic calls and team events.")}
      back={calendar ? { to: "/calendar", label: t("Calendar") } : undefined} />
    <div class="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_12.5rem]">
      <Card class="min-w-0 [--card-padding:0.875rem] sm:[--card-padding:1rem]">
        <CardContent class="min-w-0 pt-0" data-fd-schedule="">
          {#snippet render({ props, children, state: contentState })}
            <div {...props} bind:this={calendarRegion}>{@render children?.(contentState)}</div>
          {/snippet}
          {@html eventStyles}
          {#key `${calendarId ?? "all"}/${anchor}/${view}`}
            <EventCalendar
              {events} calendars={calendarChoices} onEventsChange={saveEvent}
              {visibleCalendarIds} onVisibleCalendarIdsChange={(next) => calendarFilter = next}
              defaultDate={anchor} defaultView={view} initialNow={iso(NOW)} availableViews={views} fixedWeeks={false}
              monthEventLimit={2} {monthOverflow}
              {locale} timeZone={zone} initialScrollTime="08:00"
              density={workspace.appearance.density} editable={can(workspace, "calendar:write") && calendars.length > 0}
              getEventId={() => `event-${crypto.randomUUID()}`}
              class="rounded-lg [--event-calendar-accent:var(--fd-swatch,var(--primary))] [--event-calendar-surface:var(--card)] dark:[--event-calendar-accent:var(--fd-accent,var(--primary))]"
            />
          {/key}
        </CardContent>
      </Card>
      <aside class="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-1" aria-label={copy("Calendars")}>
        <Card class="[--card-gap:0.625rem] [--card-padding:0.875rem]">
          <CardHeader>
            <CardTitle>
              {#snippet render({ props, children, state: titleState })}<h2 {...props}>{@render children?.(titleState)}</h2>{/snippet}
              {copy("Calendars")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <nav aria-label={copy("Calendars")} class="flex flex-col gap-0.5">
              {#each [{ id: "", name: copy("All calendars"), color: "" }, ...workspace.calendars] as item (item.id)}
                {@const active = (calendarId ?? "") === item.id}
                {@const to = item.id ? `/calendar/calendars/${item.id}` : "/calendar"}
                <LinkButton link={linkProps(router, to)} variant={active ? "default" : "ghost"} size="sm" aria-current={active ? "page" : undefined}
                  class={active ? "justify-start" : "justify-start bg-none! shadow-none! dark:bg-none! dark:shadow-none!"}>
                  <span class="grid size-4 shrink-0 place-items-center">
                    {#if item.color}<span aria-hidden="true" class="size-2 rounded-full" style:background={item.color}></span>
                    {:else}<CalendarDays {...icon} />{/if}
                  </span>
                  <bdi class="truncate">{item.name}</bdi>
                </LinkButton>
              {/each}
            </nav>
          </CardContent>
        </Card>
        <Card class="[--card-gap:0.375rem] [--card-padding:0.875rem]">
          <CardHeader>
            <CardTitle>
              {#snippet render({ props, children, state: titleState })}<h2 {...props}>{@render children?.(titleState)}</h2>{/snippet}
              {copy("Upcoming")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {#if upcoming.length}
              <ul class="divide-y divide-border">
                {#each upcoming as item (item.id)}
                  <li class="grid min-w-0 py-2 first:pt-1 last:pb-0">
                    <InlineLink to={`/calendar/${item.id}`} class="block w-fit max-w-full whitespace-normal text-start">
                      <bdi>{item.title}</bdi>
                    </InlineLink>
                    <span class="text-xs text-muted-foreground" dir="auto">
                      {item.allDay ? allDayDate.format(new Date(item.start)) : `${when.format(new Date(item.start))}, ${time.format(new Date(item.start))}`}
                    </span>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="text-xs text-muted-foreground">{copy("No upcoming events.")}</p>
            {/if}
          </CardContent>
        </Card>
      </aside>
    </div>
  </div>
{/if}

<style>
  :global {
    /* Frontdesk's event record does not store the category or the URL. */
    body:has([data-fd-schedule]) [data-slot="event-calendar-editor"]
      :is(div:has(> [aria-label="Category"]), label:has(> input[name="url"])) { display: none }
    body:has([data-fd-schedule]) [data-slot="event-calendar-editor"]
      div:has(> [aria-label="Calendar"]) { grid-column: 1 / -1 }

    [data-fd-schedule] [data-view="month"] {
      [data-slot="event-calendar-cell"]:has(> [aria-current="date"]) {
        background: color-mix(in oklab, var(--ec-accent) 8%, var(--card));
      }
      [data-slot="event-calendar-row"]:not([data-grid-header]) {
        min-height: 5.875rem;
      }
      [data-slot="event-calendar-event"] {
        display: block;
        top: calc(1.75rem + var(--ec-card-lane) * 1.3rem);
        height: 1.15rem;
        padding-inline: 0.42rem 0.25rem;
        border-inline-start: 2px solid var(--ec-c);
        background: var(--ec-fill);
      }
      [data-slot="event-calendar-event"][aria-pressed="true"] {
        background: var(--ec-c);
      }
      [data-slot="event-calendar-event"] > :is([aria-hidden], [dir="auto"]) {
        display: none;
      }
      [data-slot="event-calendar-event"] > span:last-child {
        position: static;
        width: auto;
        height: auto;
        margin: 0;
        clip: auto;
        clip-path: none;
        line-height: 1.15rem;
      }
      [data-slot="event-calendar-more"] > bdi + span {
        margin-inline-start: 0.25em;
      }
    }
    @container (max-width: 660px) {
      [data-fd-schedule] [data-view="month"] [data-slot="event-calendar-event"] {
        padding-inline: 0.2rem 0.1rem;
      }
      [data-fd-schedule] [data-view="month"] [data-slot="event-calendar-event"] > span:last-child {
        font-size: 10px;
      }
    }
  }
</style>
