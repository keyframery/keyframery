<script lang="ts">
  import { CalendarDays, Clock3, MapPin, UsersRound } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { eventCivilRange } from "$lib/components/keyframery/core/event-calendar-layout-core"

  import { asCalendarEvent, calendarZone, useCalendarCopy } from "./calendar-copy"
  import { ErrorPage } from "./errors"
  import { localeForLanguage } from "./format"
  import { calendarName } from "./calendar-strings"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { id }: { id: string } = $props()

  const store = useStore()
  const state = $derived(store.state)
  const router = useRouter()
  const t = useT()
  const copy = useCalendarCopy()
  const language = useLanguage()
  const event = $derived(state.events.find((item) => item.id === id))
  const calendar = $derived(state.calendars.find((item) => item.id === event?.calendarId))
  const zone = $derived(calendarZone(state.settings.timezone))
  const attendees = $derived(state.team.filter((person) => event?.attendeeIds.includes(person.id)))
  const schedule = $derived(event && `/calendar?view=day&date=${eventCivilRange(asCalendarEvent(event, new Map()), zone).start}`)
  const dateLabel = $derived.by(() => {
    if (!event) return ""
    const locale = localeForLanguage(language())
    const format = event.allDay
      ? new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" })
      : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: zone })
    return format.formatRange(new Date(event.start), new Date(Date.parse(event.end) - (event.allDay ? 1 : 0)))
  })
</script>

{#if event && schedule}
  {@const calendarLink = linkProps(router, schedule)}
  <div class={pageStack}>
    {#snippet title()}<bdi>{event?.title}</bdi>{/snippet}
    <PageHeader {title} back={{ to: "/calendar", label: t("Calendar") }}>
      {#snippet actions()}
        <LinkButton link={calendarLink}>
          <CalendarDays {...icon} />{copy("Show in calendar")}
        </LinkButton>
      {/snippet}
    </PageHeader>
    <div class="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.52fr)]">
      <Card>
        <CardHeader>
          <CardTitle>
            {#snippet render({ props, children, state: titleState })}<h2 {...props}>{@render children?.(titleState)}</h2>{/snippet}
            {copy("Details")}
          </CardTitle>
        </CardHeader>
        <CardContent class="grid min-w-0 gap-4 text-[13px]">
          <div class="flex items-start gap-2.5">
            <Clock3 {...icon} class="mt-0.5 shrink-0 text-muted-foreground" />
            <div class="grid gap-0.5">
              <span class="font-medium" dir="auto">{dateLabel}</span>
              <span class="text-xs text-muted-foreground" dir="auto">{event.allDay ? copy("All day") : zone.replaceAll("_", " ")}</span>
            </div>
          </div>
          {#if calendar}
            <div class="flex items-center gap-2.5">
              <CalendarDays {...icon} class="shrink-0 text-muted-foreground" />
              <InlineLink to={`/calendar/calendars/${calendar.id}`}>
                <Badge variant="secondary" class="gap-1.5">
                  <span aria-hidden="true" class="size-1.5 rounded-full" style:background={calendar.color}></span><bdi>{calendarName(calendar, language())}</bdi>
                </Badge>
              </InlineLink>
            </div>
          {/if}
          {#if event.location}
            <div class="flex items-start gap-2.5">
              <MapPin {...icon} class="mt-0.5 shrink-0 text-muted-foreground" /><bdi>{event.location}</bdi>
            </div>
          {/if}
          {#if event.description}
            <p class="wrap-anywhere whitespace-pre-wrap border-t border-border pt-4 text-muted-foreground" dir="auto">{event.description}</p>
          {/if}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            {#snippet render({ props, children, state: titleState })}<h2 {...props}>{@render children?.(titleState)}</h2>{/snippet}
            <UsersRound {...icon} class="text-muted-foreground" />{copy("Attendees")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {#if attendees.length > 0}
            <ul class="grid gap-3">
              {#each attendees as person (person.id)}
                <li class="flex min-w-0 items-center gap-2.5">
                  <PersonAvatar {person} />
                  <div class="grid min-w-0">
                    <bdi class="truncate text-[13px] font-medium">{person.name}</bdi>
                    <bdi class="truncate text-xs text-muted-foreground">{person.title}</bdi>
                  </div>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="text-[13px] text-muted-foreground">{copy("No attendees.")}</p>
          {/if}
        </CardContent>
      </Card>
    </div>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
