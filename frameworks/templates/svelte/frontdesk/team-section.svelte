<script lang="ts">
  import type { Snippet } from "svelte"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { cn } from "$lib/utils"

  let { title, description, action, children, class: classes, contentClass, level = 2 }: {
    title: string | Snippet
    description?: string | Snippet
    action?: Snippet
    children: Snippet
    class?: string
    contentClass?: string
    level?: 2 | 3
  } = $props()
</script>

<Card class={cn("min-w-0", classes)}>
  <CardHeader>
    <CardTitle>
      {#snippet render({ props })}
        <svelte:element this={level === 2 ? "h2" : "h3"} {...props}>
          {#if typeof title === "function"}{@render title()}{:else}{title}{/if}
        </svelte:element>
      {/snippet}
    </CardTitle>
    {#if description}
      <CardDescription>{#if typeof description === "function"}{@render description()}{:else}{description}{/if}</CardDescription>
    {/if}
    {#if action}<CardAction>{@render action()}</CardAction>{/if}
  </CardHeader>
  <CardContent class={contentClass}>{@render children()}</CardContent>
</Card>
