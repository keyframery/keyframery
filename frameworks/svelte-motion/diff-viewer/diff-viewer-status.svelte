<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { arrive, parts } from "./parts"

  type OwnProps = { value: string }

  export type DiffViewerStatusProps = Omit<PartProps<ComponentProps<typeof parts.Status>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* The decision, once taken: "Accepted" (its tick draws itself) or "Rejected". Rises in where the buttons were. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerStatusProps = $props()
</script>

<parts.Status {value} {...rest} class={cn(arrive, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        {#if state.decision === 'accepted'}
          <path
            d="M3.5 8.5 6.5 11.5 12.5 4.75"
            pathLength="1"
            class="[stroke-dasharray:1] animate-[kf-diff-tick_calc(320ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(120ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards] motion-reduce:animate-none"
          ></path>
        {:else}
          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7"></path>
        {/if}
      </svg>
      {state.decision === "accepted" ? "Accepted" : "Rejected"}
    {/if}
  {/snippet}
</parts.Status>
