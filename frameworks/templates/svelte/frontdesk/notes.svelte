<script lang="ts">
  import { FileText, Pin, Search } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Card } from "$lib/components/keyframery/card"
  import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { InputGroup, InputGroupAddon, InputGroupInput } from "$lib/components/keyframery/input-group"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import { iso, NOW } from "./data"
  import { date } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { mailText as plainText } from "./mail-data"
  import NoteTitleDialog from "./note-title-dialog.svelte"
  import { useRouter } from "./router.svelte"
  import { can, me, useStore } from "./store.svelte"

  const store = useStore()
  const router = useRouter()
  const language = useLanguage()
  const t = useT()
  const notePath = (id: string) => `/notes/${encodeURIComponent(id)}`
  let search = $state("")
  let person = $derived(me(store.state))
  let writable = $derived(can(store.state, "notes:write"))
  let query = $derived(search.trim().toLocaleLowerCase(language()))
  let rows = $derived(store.state.notes
    .map((note) => {
      const text = plainText(note.body)
      const firstParagraph = note.body.match(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/i)?.[1] ?? ""
      return { note, text, preview: plainText(firstParagraph) || text, author: store.state.team.find((member) => member.id === note.authorId) }
    })
    .filter(({ note, text, author }) => [note.title, text, author?.name ?? "", ...note.tags].some((item) => item.toLocaleLowerCase(language()).includes(query)))
    .sort((a, b) => Number(b.note.pinned) - Number(a.note.pinned) || b.note.updatedAt.localeCompare(a.note.updatedAt)))

  function create(title: string) {
    if (!person) return
    const at = iso(Math.max(Date.now(), NOW))
    const note = store.actions.createNote({ title, body: "<p></p>", authorId: person.id, createdAt: at, updatedAt: at, pinned: false, tags: [] })
    router.navigate(notePath(note.id))
  }
</script>

<div class={pageStack}>
  <PageHeader title={t("Notes")} description={t("Handoffs, checklists and working documents.")}>
    {#snippet actions()}{#if writable}<NoteTitleDialog onSave={create} />{/if}{/snippet}
  </PageHeader>
  <Card class="min-w-0 gap-0 py-0">
    <div class="border-b border-border px-3 py-3 sm:px-4">
      <InputGroup class="sm:max-w-72">
        <InputGroupAddon><Search {...icon} /></InputGroupAddon>
        <InputGroupInput aria-label={t("Search notes")} placeholder={t("Search notes")} value={search} onValueChange={(value) => { search = value }} />
      </InputGroup>
    </div>
    {#if rows.length === 0}
      <Empty class="min-h-52">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText {...icon} /></EmptyMedia>
          <EmptyTitle>{query ? t("No notes found") : t("No notes yet")}</EmptyTitle>
          <EmptyDescription>{query ? t("Try a title, word or tag.") : t("New documents appear here.")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    {:else}
      <Table aria-label={t("Notes")} class="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:.75rem] sm:[--table-padding:1rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{t("Document")}</TableHead>
            <TableHead class="hidden w-[22%] text-start md:table-cell">{t("Author")}</TableHead>
            <TableHead class="hidden w-[16%] text-start lg:table-cell">{t("Tags")}</TableHead>
            <TableHead class="w-[7rem] text-end sm:w-36">{t("Updated")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {#each rows as { note, preview, author } (note.id)}
            <TableRow>
              <TableCell class="py-2">
                <div class="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground" aria-hidden="true"><FileText {...icon} /></span>
                  <div class="min-w-0">
                    <div class="flex min-w-0 items-center gap-1.5">
                      <InlineLink to={notePath(note.id)} class="block min-w-0 max-w-full"><bdi class="block truncate">{note.title}</bdi></InlineLink>
                      {#if note.pinned}
                        <span title={t("Pinned")} class="shrink-0 text-muted-foreground"><Pin aria-hidden="true" size={12} strokeWidth={1.75} /><span class="sr-only">{t("Pinned")}</span></span>
                      {/if}
                    </div>
                    <p class="flex min-w-0 text-[12px] text-muted-foreground"><bdi class="min-w-0 truncate">{preview || t("Empty document")}</bdi></p>
                  </div>
                </div>
              </TableCell>
              <TableCell class="hidden md:table-cell">
                {#if author}<span class="flex min-w-0 items-center gap-2"><PersonAvatar person={author} /><bdi class="truncate">{author.name}</bdi></span>{/if}
              </TableCell>
              <TableCell class="hidden lg:table-cell">
                <div class="flex flex-wrap gap-1">{#each note.tags as tag (tag)}<Badge variant="outline">{tag}</Badge>{/each}</div>
              </TableCell>
              <TableCell class="text-end text-[12px] text-muted-foreground">
                <time datetime={note.updatedAt}>{date(note.updatedAt, language())}</time>
              </TableCell>
            </TableRow>
          {/each}
        </TableBody>
      </Table>
    {/if}
  </Card>
</div>
