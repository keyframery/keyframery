<script lang="ts">
  import { CalendarDays, Columns2, Square } from "@lucide/svelte"
  import type { Snippet } from "svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { cn } from "$lib/utils"

  import { useT } from "./i18n"
  import { icon, WorkspaceMark } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { title, description, children, footer, layouts = false }: {
    title: string
    description: string | Snippet
    children: Snippet
    footer?: Snippet
    layouts?: boolean
  } = $props()

  const store = useStore()
  const router = useRouter()
  const t = useT()
  let split = $derived(layouts && router.query.get("variant") === "split")

  const sampleSchedule = [
    { time: "09:00", title: "Calendar setup", clinic: "Willowmead Health", status: "Confirmed" },
    { time: "10:15", title: "Team onboarding", clinic: "Briarstone Clinic", status: "Confirmed" },
    { time: "11:30", title: "Reminders review", clinic: "Pinewell Family Care", status: "Awaiting reply" },
  ] as const
</script>

<div class={cn("grid min-h-svh bg-background", split && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]")} data-auth-variant={split ? "split" : "centered"}>
  <main class="flex min-w-0 flex-col px-6 py-8 sm:px-10">
    <header class="flex min-w-0 items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <WorkspaceMark size="md" />
        <span class="text-[14px] font-semibold tracking-tight">{store.state.settings.name}</span>
      </div>
      {#if layouts}
        <Button variant="ghost" size="sm" class="hidden lg:inline-flex" onclick={() => router.setQuery({ variant: split ? null : "split" })}>
          {#if split}<Square {...icon} />{:else}<Columns2 {...icon} />{/if}
          {split ? t("Centered view") : t("Split view")}
        </Button>
      {/if}
    </header>
    <div class="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center gap-6 py-10 sm:gap-7 sm:py-12">
      <div class="flex flex-col gap-2">
        <h1 data-page-heading tabindex="-1" class="text-[26px] leading-tight font-semibold tracking-tight outline-none">{title}</h1>
        <div class="text-[14px] text-muted-foreground">
          {#if typeof description === "string"}{description}{:else}{@render description()}{/if}
        </div>
      </div>
      {@render children()}
      {#if footer}<div class="text-[13px] text-muted-foreground">{@render footer()}</div>{/if}
    </div>
    <p class="text-[12px] text-muted-foreground"><bdi dir="ltr">© 2026 {store.state.settings.legalName}</bdi></p>
  </main>
  {#if split}
    <aside aria-label={t("Sample workspace")} class="hidden items-center justify-center border-s border-border bg-muted/60 px-8 py-12 lg:flex xl:px-14 dark:bg-card">
      <div class="flex w-full max-w-[436px] flex-col gap-4">
        <p class="text-[12px] font-medium text-muted-foreground">{t("Larkspur workspace preview")}</p>
        <Card class="gap-0 [--card-face:var(--background)] [--card-padding:1.25rem]">
          <CardHeader class="flex items-center gap-3 pb-4">
            <span class="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_oklab,var(--chart-1)_12%,var(--background))] text-[color:var(--chart-1)]">
              <CalendarDays {...icon} />
            </span>
            <div class="min-w-0">
              <CardTitle>{t("Clinic onboarding")}</CardTitle>
              <CardDescription>{t("Monday, December 7")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul class="divide-y border-y">
              {#each sampleSchedule as event (event.time)}
                <li class="grid grid-cols-[3.15rem_minmax(0,1fr)_auto] items-center gap-2 py-3.5">
                  <span class="text-[12px] text-muted-foreground tabular-nums"><bdi>{event.time}</bdi></span>
                  <div class="flex min-w-0 flex-col gap-1">
                    <span class="truncate text-[13px] font-medium">{event.title}</span>
                    <span class="truncate text-[12px] text-muted-foreground">{event.clinic}</span>
                  </div>
                  <Badge variant={event.status === "Confirmed" ? "success" : "secondary"}>{t(event.status)}</Badge>
                </li>
              {/each}
            </ul>
            <p class="pt-4 text-[12px] text-muted-foreground">{t("Up next: December clinic rollouts")}</p>
          </CardContent>
        </Card>
      </div>
    </aside>
  {/if}
</div>
