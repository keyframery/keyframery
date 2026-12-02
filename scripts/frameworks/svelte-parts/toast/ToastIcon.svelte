<script module lang="ts">
  import type { ToastType } from "@ui-sdk/svelte/toast"
  import type { SvelteHTMLElements } from "svelte/elements"

  export type ToastIconProps = Omit<SvelteHTMLElements["span"], "children"> & { type?: ToastType }
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"

  let { class: className, type = "default", ...rest }: ToastIconProps = $props()
  const root = @@CLASS(ToastIcon,0,v=success)
  const tile = @@CLASS(ToastIcon,1,v=success)
  const draw = @@CLASS(ToastIcon,2,v=success)
  const spin = @@CLASS(ToastIcon,2,v=loading)
</script>

{#if type !== "default"}
  <span data-slot="toast-icon" data-type={type} {...rest} class={cn(root, className)}>
    <span class={tile}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor"
        stroke-width={type === "loading" ? 1.5 : 2} stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true" class={type === "loading" ? spin : undefined}>
        {#if type === "success"}
          <path d="m4.5 8.25 2.25 2.25 4.75-5" pathLength="1" class={draw}></path>
        {:else if type === "error" || type === "warning"}
          <path d="M8 4.75v3.75" pathLength="1" class={draw}></path>
          <path d="M8 11.25v.01"></path>
        {:else if type === "info"}
          <path d="M8 7.5v3.75" pathLength="1" class={draw}></path>
          <path d="M8 4.75v.01"></path>
        {:else if type === "loading"}
          <path d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5"></path>
        {/if}
      </svg>
    </span>
  </span>
{/if}
