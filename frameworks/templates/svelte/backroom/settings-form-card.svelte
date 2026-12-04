<script lang="ts">
  import type { Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  let { title, description, dirty, onSave, onReset, children, saveLabel = "Save" }: {
    title: string
    description?: string
    dirty: boolean
    onSave: () => void
    onReset?: () => void
    children: Snippet
    saveLabel?: string
  } = $props()

  function submit(event: SubmitEvent) {
    event.preventDefault()
    onSave()
  }
</script>

<Card>
  <form novalidate onsubmit={submit} class="flex flex-col gap-[inherit]">
    <CardHeader>
      <CardTitle>{title}</CardTitle>
      {#if description}<CardDescription>{description}</CardDescription>{/if}
    </CardHeader>
    <CardContent class="flex flex-col gap-4">{@render children()}</CardContent>
    <CardFooter class="justify-end gap-2 border-t border-border pt-4">
      {#if onReset}<Button variant="ghost" disabled={!dirty} onclick={onReset}>Discard</Button>{/if}
      <Button variant="primary" type="submit" disabled={!dirty}>{saveLabel}</Button>
    </CardFooter>
  </form>
</Card>
