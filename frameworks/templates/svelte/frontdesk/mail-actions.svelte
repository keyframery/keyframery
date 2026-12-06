<script lang="ts">
  import { Archive, Ellipsis, Flag, Inbox, MailOpen, Tag, Trash2 } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "$lib/components/keyframery/menu"

  import type { MailFolderId } from "./data"
  import { translate, useLanguage, useT } from "./i18n"
  import { icon } from "./kit"
  import type { MailOperations } from "./mail-helpers"
  import { useStore } from "./store.svelte"

  let { ids, folder, onMove, onDelete, bulk = false }: MailOperations & { ids: string[]; folder: MailFolderId; bulk?: boolean } = $props()
  const store = useStore()
  const t = useT()
  const language = useLanguage()
  const read = $derived(ids.some((id) => store.state.mailThreads.find((thread) => thread.id === id)?.unread))
  const applied = $derived(store.state.mailLabels.filter((row) =>
    store.state.mailThreads.some((thread) => ids.includes(thread.id) && thread.labelIds.includes(row.id))))
</script>

<Menu>
  <MenuTrigger aria-label={t("Conversation actions")}>
    {#snippet render({ props })}
      <Button {...props} variant="ghost" size="icon"><Ellipsis {...icon} /></Button>
    {/snippet}
  </MenuTrigger>
  <MenuContent align="end" class="max-h-[min(65svh,28rem)] w-52 overflow-y-auto">
    <MenuItem onSelect={() => store.actions.markMailRead(ids, read)}><MailOpen {...icon} />{t(read ? "Mark as read" : "Mark as unread")}</MenuItem>
    {#if !bulk && folder !== "archive" && folder !== "trash" && folder !== "drafts"}
      <MenuItem data-agent-confirm="Archives the conversation" onSelect={() => onMove(ids, "archive")}><Archive {...icon} />{t("Archive")}</MenuItem>
    {/if}
    {#if folder !== "inbox" && folder !== "drafts"}
      <MenuItem data-agent-confirm="Moves mail to the Inbox" onSelect={() => onMove(ids, "inbox")}><Inbox {...icon} />{t("Move to inbox")}</MenuItem>
    {/if}
    {#if folder !== "spam" && folder !== "trash" && folder !== "drafts"}
      <MenuItem data-agent-confirm="Moves mail to Spam" onSelect={() => onMove(ids, "spam")}><Flag {...icon} />{t("Move to spam")}</MenuItem>
    {/if}
    {#if store.state.mailLabels.length}
      <MenuSeparator />
      <MenuGroup>
        <MenuGroupLabel>{t("Add label")}</MenuGroupLabel>
        {#each store.state.mailLabels as row (row.id)}
          <MenuItem value={"add-" + row.id} data-agent-confirm={"Adds the " + row.name + " label to selected mail"} onSelect={() => store.actions.labelMail(ids, [row.id], "add")}>
            <Tag {...icon} class="text-muted-foreground" />{translate(language(), row.name)}
          </MenuItem>
        {/each}
      </MenuGroup>
      {#if applied.length}
        <MenuGroup>
          <MenuGroupLabel>{t("Remove label")}</MenuGroupLabel>
          {#each applied as row (row.id)}
            <MenuItem value={"remove-" + row.id} data-agent-confirm={"Removes the " + row.name + " label from selected mail"} onSelect={() => store.actions.labelMail(ids, [row.id], "remove")}>
              <Tag {...icon} class="text-muted-foreground" />{translate(language(), row.name)}
            </MenuItem>
          {/each}
        </MenuGroup>
      {/if}
    {/if}
    <MenuSeparator />
    <MenuItem class="text-destructive" onSelect={() => onDelete({ ids, permanent: folder === "trash" })}>
      <Trash2 {...icon} />{t(folder === "trash" ? "Delete permanently" : "Move to trash")}
    </MenuItem>
  </MenuContent>
</Menu>
