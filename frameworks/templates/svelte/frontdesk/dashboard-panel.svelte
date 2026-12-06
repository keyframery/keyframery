<script lang="ts">
  import type { Snippet } from "svelte"

  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  let { title, description, action, children, class: className = "", contentClass }: {
    title: string
    description?: string
    action?: Snippet
    children: Snippet
    class?: string
    contentClass?: string
  } = $props()
</script>

<Card class={`min-w-0 ${className}`}>
  <CardHeader>
    <CardTitle>
      {#snippet render({ props })}<h2 {...props}>{title}</h2>{/snippet}
    </CardTitle>
    {#if description}<CardDescription>{description}</CardDescription>{/if}
    {#if action}<CardAction>{@render action()}</CardAction>{/if}
  </CardHeader>
  <CardContent class={contentClass}>{@render children()}</CardContent>
</Card>
