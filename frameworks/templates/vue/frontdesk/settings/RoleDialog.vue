<script setup lang="ts">
import { computed, ref } from "vue"

import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"

import type { Member, RoleId } from "../data"
import { useT } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { useStore } from "../store"
import { roleOptions } from "./team"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ member: Member }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = useT()
const options = computed(() => roleOptions(state))
const role = ref<RoleId>(props.member.role)
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <div class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>{{ t("Change role") }}</DialogTitle>
          <DialogDescription>{{ t("Choose workspace access for {name}.").replace("{name}", member.name) }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('Role')">
          <Choice :label="t('Role')" :value="role" :options="options" @change="role = $event as RoleId" />
        </LabelledField>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <DialogClose
            variant="primary"
            :disabled="role === member.role || !options.some(({ value }) => value === role)"
            :data-agent-confirm="`Changes ${member.name}’s role to ${options.find(({ value }) => value === role)?.label ?? role}`"
            @click="actions.changeRole(member.id, role)"
          >{{ t("Save role") }}</DialogClose>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
</template>
