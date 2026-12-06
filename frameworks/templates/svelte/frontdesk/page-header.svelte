<script lang="ts">
  /* A page's title row: an optional way back, the heading (focused after a navigation), a line under it and the page's actions. */
  import { ArrowLeft } from "@lucide/svelte"
  import type { Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"

  import { icon } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"

  let { title, description, actions, back, badges, lead }: {
    title: string | Snippet
    description?: string | Snippet
    actions?: Snippet
    back?: { to: string; label: string }
    badges?: Snippet
    /** Sits before the title, outside the heading: a customer's avatar. Its text would otherwise be read as part of the page's name. */
    lead?: Snippet
  } = $props()

  const router = useRouter()
</script>

<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
  <div class="flex min-w-0 items-start gap-3">
    {#if back && router.canOpen(back.to)}
      {@const link = linkProps(router, back.to)}
      <Button variant="ghost" size="icon" aria-label={back.label} class="mt-0.5 shrink-0 rtl:-scale-x-100" onclick={link.onclick}>
        {#snippet render({ props, state, children })}
          <a {...props} href={link.href}>{@render children?.(state)}</a>
        {/snippet}
        <ArrowLeft {...icon} />
      </Button>
    {/if}
    <div class="flex min-w-0 flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {@render lead?.()}
        <h1 data-page-heading tabindex="-1" class="text-[24px] leading-tight font-semibold tracking-tight outline-none">
          {#if typeof title === "function"}{@render title()}{:else}{title}{/if}
        </h1>
        {@render badges?.()}
      </div>
      {#if description}
        <p class="text-[13px] text-muted-foreground">
          {#if typeof description === "function"}{@render description()}{:else}{description}{/if}
        </p>
      {/if}
    </div>
  </div>
  {#if actions}
    <div class="flex flex-wrap items-center gap-2">{@render actions()}</div>
  {/if}
</div>
