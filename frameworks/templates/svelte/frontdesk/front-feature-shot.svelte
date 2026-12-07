<script lang="ts">
  import { Bell, CalendarCheck, Check, CircleCheck, ClipboardCheck, Clock3, MapPin } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { cn } from "$lib/utils"

  import { count, fill, time } from "./format"
  import { useT } from "./i18n"

  let { kind }: { kind: "booking" | "reminders" | "intake" | "locations" } = $props()
  const t = useT()
  const glyph = { size: 14, strokeWidth: 1.75, "aria-hidden": true } as const
  const panel = "rounded-[14px] border border-border bg-card p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-4"
  const caption = {
    booking: "Larkspur's booking page: a patient picks a visit type, a day and a time.",
    reminders: "An appointment's history in Larkspur: booked online, reminded a day before and confirmed by the patient.",
    intake: "A patient's intake checklist in Larkspur, three of four forms complete before the visit.",
    locations: "Today's bookings at three clinic locations, side by side in Larkspur.",
  } as const
  const services = [["New patient consult", 45, true], ["Follow-up", 20, false], ["Physio session", 60, false]] as const
  const days = [["Mon", 7], ["Tue", 8], ["Wed", 9], ["Thu", 10], ["Fri", 11]] as const
  const slots = [8 * 60 + 15, 9 * 60, 9 * 60 + 45, 10 * 60 + 30, 13 * 60 + 15, 14 * 60]
  /* A time of day in the reader's digits, without a leading zero. */
  const clock = (minutes: number) => time(Date.UTC(2026, 11, 8, 0, minutes), t.language).replace(/^[0٠]/, "")
  const steps = [
    { Icon: CalendarCheck, label: "Booked online", detail: "Dec 2 · 14:08", done: true },
    { Icon: Bell, label: "Reminder sent", detail: "Dec 7 · 9:00, a day before", done: true },
    { Icon: CircleCheck, label: "Confirmed by the patient", detail: "Dec 7 · 9:12, replied Yes", done: true },
    { Icon: Clock3, label: "Checked in", detail: "Expected at 8:55", done: false },
  ] as const
  const items = [["Contact details", true], ["Insurance card", true], ["Medical history", true], ["Consent form", false]] as const
  const sites = [["Northside Clinic", 22, 24], ["Riverside Clinic", 15, 20], ["Eastgate Clinic", 9, 16]] as const
</script>

<figure class="relative m-0 min-w-0">
  <figcaption class="sr-only">{t(caption[kind])}</figcaption>
  <div inert aria-hidden="true" class="select-none">
    {#if kind === "booking"}
      <div class={cn(panel, "flex flex-col gap-3.5")}>
        <div class="grid gap-1.5">
          {#each services as [name, minutes, selected] (name)}
            <span class={cn("flex items-center justify-between gap-3 rounded-[10px] border px-3 py-2 text-[13px]", selected
              ? "border-foreground/70 bg-background font-medium" : "border-border text-muted-foreground")}>
              <span class="flex items-center gap-2 truncate">
                <span class={cn("grid size-4 shrink-0 place-items-center rounded-full border", selected ? "border-foreground bg-foreground text-background" : "border-border")}>
                  {#if selected}<Check size={10} strokeWidth={3} aria-hidden="true" />{/if}
                </span>
                {t(name)}
              </span>
              <span class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{fill(t("{count} min"), { count: count(minutes, t.language) })}</span>
            </span>
          {/each}
        </div>
        <div class="grid grid-cols-5 gap-1.5">
          {#each days as [name, day] (day)}
            <span class={cn("flex flex-col items-center rounded-[10px] py-1.5", day === 8 ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
              <span class={cn("text-[11px]", day === 8 ? "opacity-80" : "text-muted-foreground")}>{t(name)}</span>
              <span class="text-[14px] font-semibold tabular-nums">{count(day, t.language)}</span>
            </span>
          {/each}
        </div>
        <div class="grid grid-cols-3 gap-1.5">
          {#each slots as slot (slot)}
            <span dir="ltr" class={cn("rounded-[9px] border py-1.5 text-center text-[12px] font-medium tabular-nums", slot === 9 * 60
              ? "border-[color:var(--fd-swatch,oklch(.56_.11_177))] bg-[color-mix(in_oklab,var(--fd-swatch,oklch(.56_.11_177))_12%,var(--card))] text-foreground" : "border-border")}>{clock(slot)}</span>
          {/each}
        </div>
      </div>
    {:else if kind === "reminders"}
      <div class={cn(panel, "flex flex-col gap-3")}>
        <div class="flex items-center justify-between gap-3 border-b border-border pb-3">
          <span class="min-w-0">
            <span class="block truncate text-[13px] font-semibold">Tomás Vidal</span>
            <span class="block truncate text-[12px] text-muted-foreground">{t("New patient consult")} · <bdi dir="ltr">{clock(9 * 60)}</bdi></span>
          </span>
          <Badge variant="success" class="shrink-0">{t("Confirmed")}</Badge>
        </div>
        <ol class="flex flex-col">
          {#each steps as { Icon, label, detail, done }, index (label)}
            <li class="relative flex gap-3 pb-3 last:pb-0">
              {#if index < steps.length - 1}<span class="absolute start-[13px] top-7 bottom-1 w-px bg-border"></span>{/if}
              <span class={cn("grid size-7 shrink-0 place-items-center rounded-full border", done ? "border-transparent bg-muted text-foreground" : "border-dashed border-border text-muted-foreground")}>
                <Icon {...glyph} />
              </span>
              <span class="min-w-0 pt-0.5">
                <span class={cn("block text-[13px] font-medium", !done && "text-muted-foreground")}>{t(label)}</span>
                <span class="block text-[12px] text-muted-foreground">{t(detail)}</span>
              </span>
            </li>
          {/each}
        </ol>
      </div>
    {:else if kind === "intake"}
      <div class={cn(panel, "flex flex-col gap-3")}>
        <div class="flex items-center justify-between gap-3">
          <span class="flex min-w-0 items-center gap-2 text-[13px] font-semibold"><ClipboardCheck {...glyph} class="shrink-0 text-muted-foreground" />{t("Intake before the visit")}</span>
          <span class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{fill(t("{done} of {total}"), { done: count(3, t.language), total: count(items.length, t.language) })}</span>
        </div>
        <span class="h-1.5 overflow-hidden rounded-full bg-muted"><span class="block h-full w-3/4 rounded-full bg-[color:var(--fd-swatch,oklch(.56_.11_177))]"></span></span>
        <ul class="grid gap-1.5">
          {#each items as [label, done] (label)}
            <li class="flex items-center justify-between gap-3 rounded-[10px] bg-muted/60 px-3 py-2 text-[13px]">
              <span class="flex items-center gap-2">
                {#if done}<CircleCheck {...glyph} class="text-[color:var(--fd-swatch,oklch(.56_.11_177))]" />
                {:else}<span class="size-3.5 rounded-full border border-dashed border-muted-foreground/60"></span>{/if}
                {t(label)}
              </span>
              {#if !done}<Badge variant="outline">{t("Waiting")}</Badge>{/if}
            </li>
          {/each}
        </ul>
      </div>
    {:else}
      <div class={cn(panel, "flex flex-col gap-3")}>
        <span class="flex items-center justify-between gap-3 text-[13px] font-semibold">
          {t("Today across locations")}<span class="text-[12px] font-normal text-muted-foreground">{t("Booked")}</span>
        </span>
        <ul class="grid gap-3">
          {#each sites as [name, booked, total] (name)}
            <li class="grid gap-1.5">
              <span class="flex items-baseline justify-between gap-3 text-[13px]">
                <span class="flex items-center gap-2"><MapPin {...glyph} class="text-muted-foreground" />{t(name)}</span>
                <span class="text-[12px] text-muted-foreground tabular-nums" dir="ltr">{count(booked, t.language)} / {count(total, t.language)}</span>
              </span>
              <span class="h-1.5 overflow-hidden rounded-full bg-muted">
                <span class="block h-full rounded-full bg-foreground/75" style:width={`${(booked / total) * 100}%`}></span>
              </span>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
</figure>
