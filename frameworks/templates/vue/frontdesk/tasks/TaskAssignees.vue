<script setup lang="ts">
import { computed } from "vue"

import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxContent, ComboboxControl,
  ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxItemIndicator, ComboboxItemText, ComboboxList, ComboboxTrigger,
} from "@/components/keyframery/combobox"

import { PersonAvatar } from "../kit"
import { useStore } from "../store"
import { useTaskText } from "../tasks-strings"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ ids: string[] }>()
const emit = defineEmits<{ change: [ids: string[]] }>()
const { state } = useStore()
const taskText = useTaskText()
const people = computed(() => state.team.filter((person) => person.status === "active"))
const picked = computed(() => props.ids.map((id) => ({
  id, name: state.team.find((person) => person.id === id)?.name ?? taskText("Former teammate"),
})))
</script>

<template>
  <Combobox multiple :value="ids" auto-highlight @value-change="(value: string[] | null) => emit('change', value ?? [])">
    <ComboboxControl>
      <ComboboxChips>
        <ComboboxChip v-for="{ id, name } in picked" :key="id" :value="id">
          <bdi>{{ name }}</bdi><ComboboxChipRemove :aria-label="taskText('Remove {name}', { name })" />
        </ComboboxChip>
        <ComboboxInput :aria-label="taskText('Assignees')" :placeholder="taskText(ids.length ? 'Add assignee' : 'Choose teammates')" />
      </ComboboxChips>
      <ComboboxTrigger :aria-label="taskText('Show teammates')" />
    </ComboboxControl>
    <ComboboxContent align="start">
      <ComboboxEmpty>{{ taskText("No teammates found") }}</ComboboxEmpty>
      <ComboboxList>
        <ComboboxItem v-for="person in people" :key="person.id" :value="person.id" :label="person.name" :keywords="[person.email]">
          <PersonAvatar :person="person" /><ComboboxItemText><bdi>{{ person.name }}</bdi></ComboboxItemText><ComboboxItemIndicator />
        </ComboboxItem>
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
</template>
