<script setup lang="ts">
import { Ellipsis, FolderInput, Pencil, Share2, Trash2 } from "@lucide/vue"

import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"

import type { WorkspaceFile } from "../data"
import type { FileOperation } from "../files-actions"
import { useFilesText } from "../files-strings"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ file: WorkspaceFile; includeShare?: boolean }>(), { includeShare: true })
const emit = defineEmits<{ action: [operation: FileOperation] }>()
const f = useFilesText()
</script>

<template>
  <Menu>
    <MenuTrigger :aria-label="`${f('File actions')} · ${file.name}`">
      <template #render="{ props }">
        <Button v-bind="props" variant="ghost" size="icon-sm"><Ellipsis v-bind="icon" /></Button>
      </template>
    </MenuTrigger>
    <MenuContent align="end">
      <MenuItem @click="emit('action', 'rename')"><Pencil v-bind="icon" />{{ f("Rename") }}</MenuItem>
      <MenuItem @click="emit('action', 'move')"><FolderInput v-bind="icon" />{{ f("Move") }}</MenuItem>
      <MenuItem v-if="includeShare" @click="emit('action', 'share')"><Share2 v-bind="icon" />{{ f("Share") }}</MenuItem>
      <MenuItem class="text-destructive" @click="emit('action', 'delete')"><Trash2 v-bind="icon" />{{ f("Delete") }}</MenuItem>
    </MenuContent>
  </Menu>
</template>
