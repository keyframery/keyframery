<script lang="ts">
  import { Columns2, Square } from "@lucide/svelte"
  import type { Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { cn } from "$lib/utils"

  import { useT } from "./i18n"
  import { fill } from "./format"
  import DayViewShot from "./day-view-shot.svelte"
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
  let variant = $derived(router.query.get("variant"))
  let split = $derived(layouts && (variant === "split" || (variant !== "centered" && router.path === "/sign-in")))
</script>

<div class={cn("grid min-h-svh bg-background", split && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]")} data-auth-variant={split ? "split" : "centered"}>
  <main class="flex min-w-0 flex-col px-6 py-8 sm:px-10">
    <header class="flex min-w-0 items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <WorkspaceMark size="md" />
        <span class="text-[14px] font-semibold tracking-tight">{store.state.settings.name}</span>
      </div>
      {#if layouts}
        <Button variant="ghost" size="sm" class="hidden lg:inline-flex" onclick={() => router.setQuery({ variant: split ? "centered" : "split" })}>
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
    <p class="text-[12px] text-muted-foreground"><bdi dir="ltr">{fill(t("© 2026 {company}"), { company: store.state.settings.legalName })}</bdi></p>
  </main>
  {#if split}
    <aside aria-label={t("Sample workspace")} class="hidden min-w-0 items-center justify-center border-s border-border bg-[color-mix(in_oklab,var(--fd-swatch,#187765)_7%,var(--background))] px-8 py-12 lg:flex xl:px-12 dark:bg-[color-mix(in_oklab,var(--fd-accent,#55bdab)_8%,var(--background))]">
      <div class="flex w-full max-w-[38rem] flex-col gap-8">
        <div class="flex max-w-[28rem] flex-col gap-2">
          <p class="text-[13px] font-medium text-muted-foreground">{t("Larkspur workspace preview")}</p>
          <p class="text-[clamp(1.75rem,2.7vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-balance">{t("Keep your clinic day on schedule.")}</p>
        </div>
        <DayViewShot />
      </div>
    </aside>
  {/if}
</div>
