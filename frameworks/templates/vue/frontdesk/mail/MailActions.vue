<script setup lang="ts">
import { Archive, Ellipsis, Flag, Inbox, MailOpen, Tag, Trash2 } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/keyframery/menu"

import type { MailFolderId } from "../data"
import { translate, useLanguage, useT } from "../i18n"
import { icon } from "../kit"
import type { MailDestination, MailRemoval } from "../mail"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ ids: string[]; folder: MailFolderId; bulk?: boolean }>()
const emit = defineEmits<{ move: [ids: string[], target: MailDestination]; remove: [request: MailRemoval] }>()
const { state, actions } = useStore()
const t = useT()
const language = useLanguage()
const threads = computed(() => state.mailThreads.filter((thread) => props.ids.includes(thread.id)))
const read = computed(() => threads.value.some((thread) => thread.unread))
const removable = computed(() => state.mailLabels.filter((row) => threads.value.some((thread) => thread.labelIds.includes(row.id))))
</script>

<template>
  <Menu>
    <MenuTrigger :aria-label="t('Conversation actions')">
      <template #render="{ props }">
        <Button v-bind="props" variant="ghost" size="icon"><Ellipsis v-bind="icon" /></Button>
      </template>
    </MenuTrigger>
    <MenuContent align="end" class="max-h-[min(65svh,28rem)] w-52 overflow-y-auto">
      <MenuItem @click="actions.markMailRead(ids, read)"><MailOpen v-bind="icon" />{{ t(read ? "Mark as read" : "Mark as unread") }}</MenuItem>
      <MenuItem v-if="!bulk && folder !== 'archive' && folder !== 'trash' && folder !== 'drafts'" data-agent-confirm="Archives the conversation" @click="emit('move', ids, 'archive')"><Archive v-bind="icon" />{{ t("Archive") }}</MenuItem>
      <MenuItem v-if="folder !== 'inbox' && folder !== 'drafts'" data-agent-confirm="Moves mail to the Inbox" @click="emit('move', ids, 'inbox')"><Inbox v-bind="icon" />{{ t("Move to inbox") }}</MenuItem>
      <MenuItem v-if="folder !== 'spam' && folder !== 'trash' && folder !== 'drafts'" data-agent-confirm="Moves mail to Spam" @click="emit('move', ids, 'spam')"><Flag v-bind="icon" />{{ t("Move to spam") }}</MenuItem>
      <template v-if="state.mailLabels.length">
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel>{{ t("Add label") }}</MenuGroupLabel>
          <MenuItem
            v-for="row in state.mailLabels"
            :key="row.id"
            :value="`add-${row.id}`"
            :data-agent-confirm="`Adds the ${row.name} label to selected mail`"
            @click="actions.labelMail(ids, [row.id], 'add')"
          >
            <Tag v-bind="icon" class="text-muted-foreground" />{{ translate(language, row.name) }}
          </MenuItem>
        </MenuGroup>
        <MenuGroup v-if="removable.length">
          <MenuGroupLabel>{{ t("Remove label") }}</MenuGroupLabel>
          <MenuItem
            v-for="row in removable"
            :key="row.id"
            :value="`remove-${row.id}`"
            :data-agent-confirm="`Removes the ${row.name} label from selected mail`"
            @click="actions.labelMail(ids, [row.id], 'remove')"
          >
            <Tag v-bind="icon" class="text-muted-foreground" />{{ translate(language, row.name) }}
          </MenuItem>
        </MenuGroup>
      </template>
      <MenuSeparator />
      <MenuItem class="text-destructive" @click="emit('remove', { ids, permanent: folder === 'trash' })">
        <Trash2 v-bind="icon" />{{ t(folder === "trash" ? "Delete permanently" : "Move to trash") }}
      </MenuItem>
    </MenuContent>
  </Menu>
</template>
