<script lang="ts">
  import { date } from "./format"
  import { ErrorPage } from "./errors"
  import { useLanguage, useT } from "./i18n"
  import { PageHeader, pageStack } from "./kit"
  import NoteEditor from "./note-editor.svelte"
  import NoteTitleDialog from "./note-title-dialog.svelte"
  import { can, useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const t = useT()
  const language = useLanguage()
  let note = $derived(store.state.notes.find((row) => row.id === id))
  let author = $derived(store.state.team.find((member) => member.id === note?.authorId))
  let writable = $derived(can(store.state, "notes:write"))
</script>

{#if note}
  <div class={pageStack}>
    <PageHeader back={{ to: "/notes", label: t("Back to notes") }}>
      {#snippet title()}<bdi class="[overflow-wrap:anywhere]">{note.title}</bdi>{/snippet}
      {#snippet description()}
        <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
          {#if author}<bdi>{author.name}</bdi><span aria-hidden="true">·</span>{/if}
          <span>{t("Updated")} <time datetime={note.updatedAt}>{date(note.updatedAt, language())}</time></span>
        </span>
      {/snippet}
      {#snippet actions()}
        {#if writable}<NoteTitleDialog {note} onSave={(title) => store.actions.updateNote(id, { title })} />{/if}
      {/snippet}
    </PageHeader>
    <NoteEditor {note} {writable} />
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
