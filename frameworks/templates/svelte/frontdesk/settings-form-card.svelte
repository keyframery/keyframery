<script lang="ts">
  /* A settings form saves one draft through one store action. */
  import type { Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import { useT } from "./i18n"

  let { title, description, dirty, confirm, onSave, onReset, children, saveLabel }: {
    title: string
    description?: string
    dirty: boolean
    confirm: string
    onSave: () => void
    onReset?: () => void
    children: Snippet
    saveLabel?: string
  } = $props()
  const t = useT()

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (dirty) onSave()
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
      {#if onReset}<Button type="button" variant="ghost" disabled={!dirty} onclick={onReset}>{t("Discard")}</Button>{/if}
      <Button variant="primary" type="submit" disabled={!dirty} data-agent-confirm={confirm}>{saveLabel ?? t("Save")}</Button>
    </CardFooter>
  </form>
</Card>
