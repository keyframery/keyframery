<script lang="ts">
  import { RotateCcw } from "@lucide/svelte"
  import type { Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"

  import { useT, type Message } from "./i18n"

  let { title, hint, changed, onReset, children }: {
    title: Message
    hint: Message
    changed: boolean
    onReset: () => void
    children: Snippet
  } = $props()

  const id = $props.id()
  const t = useT()
</script>

<section aria-labelledby={id} class="flex flex-col gap-3 py-5 first:pt-4">
  <div class="flex min-h-7 items-start justify-between gap-3">
    <div class="flex flex-col gap-1">
      <h3 {id} class="text-[13px] leading-none font-semibold">{t(title)}</h3>
      <p class="text-[12px] leading-[1.4] text-muted-foreground">{t(hint)}</p>
    </div>
    <Button
      variant="ghost"
      size="sm"
      aria-label={`${t("Reset")} · ${t(title)}`}
      disabled={!changed}
      onclick={onReset}
      class="-me-1.5 shrink-0 text-muted-foreground transition-opacity data-disabled:opacity-0"
    >
      <RotateCcw />
      {t("Reset")}
    </Button>
  </div>
  {@render children()}
</section>
