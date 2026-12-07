<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { feedKinds, type FeedEntry } from "./data"
  import { kindName } from "./feed-kit"
  import { useT } from "./i18n"
  import { Choice, LabelledField, PersonAvatar } from "./kit"
  import { me, toaster, useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  let author = $derived(me(store.state))
  let open = $state(false)
  let title = $state("")
  let body = $state("")
  let kind = $state<FeedEntry["kind"]>("update")
  let errors = $state<{ title?: string; body?: string }>({})
  let form = $state<HTMLFormElement>()

  function reset() {
    title = ""
    body = ""
    kind = "update"
    errors = {}
    open = false
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    errors = { title: title.trim() ? undefined : t("Add a headline."), body: body.trim() ? undefined : t("Say a little more.") }
    if (errors.title || errors.body) {
      requestAnimationFrame(() => form?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
      return
    }
    try {
      store.actions.createFeedEntry({ title: title.trim(), body: body.trim(), kind, to: undefined })
      reset()
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not post this update."))
    }
  }
</script>

<Card>
  <CardContent>
    <form bind:this={form} novalidate onsubmit={submit} class="flex items-start gap-3" aria-label={t("Share an update")}>
      <PersonAvatar person={author ?? undefined} size="md" />
      <div class="flex min-w-0 flex-1 flex-col gap-3">
        <LabelledField error={errors.title} class="gap-0">
          {#snippet label()}<span class="sr-only">{t("Headline")}</span>{/snippet}
          <Input name="title" value={title} placeholder={t("Share an update with the team")} dir="auto" onfocus={() => { open = true }}
            oninput={(event) => { title = event.currentTarget.value; errors.title = undefined }} />
        </LabelledField>
        {#if open}
          <LabelledField error={errors.body} class="gap-0">
            {#snippet label()}<span class="sr-only">{t("Details")}</span>{/snippet}
            <Textarea name="body" rows={3} value={body} placeholder={t("What happened, and what comes next?")} dir="auto"
              oninput={(event) => { body = event.currentTarget.value; errors.body = undefined }} />
          </LabelledField>
          <div class="flex flex-wrap items-center gap-2">
            <div class="w-40"><Choice label={t("Kind of post")} value={kind} onChange={(value) => { kind = value as FeedEntry["kind"] }}
              options={feedKinds.map((value) => ({ value, label: t(kindName[value]) }))} /></div>
            <div class="ms-auto flex gap-2">
              <Button type="button" variant="ghost" onclick={reset}>{t("Cancel")}</Button>
              <Button type="submit" variant="primary">{t("Post")}</Button>
            </div>
          </div>
        {/if}
      </div>
    </form>
  </CardContent>
</Card>
