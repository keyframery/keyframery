<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SidebarMenuBadgeProps = PartProps<ComponentProps<typeof parts.MenuBadge>> & { text?: string | number }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { badgeClass } from "./parts"
  let { text, class: className, children: content, ...rest }: SidebarMenuBadgeProps = $props()
</script>

<parts.MenuBadge {...rest} class={cn(badgeClass, className)}>
  {#snippet children(state)}
    {#key text}<span class="inline-block animate-[kf-sidebar-badge_calc(320ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-pop)] motion-reduce:animate-none">
      {#if content}{@render content(state)}{:else}{text}{/if}
    </span>{/key}
  {/snippet}
</parts.MenuBadge>
