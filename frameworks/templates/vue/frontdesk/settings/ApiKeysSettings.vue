<script setup lang="ts">
import { Copy, KeyRound, Plus } from "@lucide/vue"
import { computed, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"

import type { ApiKey } from "../data"
import { date } from "../format"
import { useT } from "../i18n"
import { icon } from "../kit"
import { copyText, RemovalDialog } from "../settings-kit"
import { can, toaster, useStore } from "../store"
import NewKeyDialog, { type IssuedApiKey } from "./NewKeyDialog.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const t = useT()
const language = computed(() => state.appearance.language)
const writable = computed(() => can(state, "settings:write"))
const creating = ref(false)
const revoking = ref<ApiKey | null>(null)
const issued = ref<IssuedApiKey | null>(null)
const copy = (key: IssuedApiKey) => copyText(key.token, () => toaster.success(t("API key copied")), () => toaster.error(t("Clipboard unavailable")))
const created = (key: IssuedApiKey) => {
  creating.value = false
  issued.value = key
}
const removal = computed(() => revoking.value && writable.value ? {
  title: t("Revoke {name}?").replace("{name}", revoking.value.name),
  description: t("Requests made with this key will stop working immediately."),
  label: t("Revoke"), confirm: `Removes API access for the key ${revoking.value.name}`,
  run: () => actions.revokeApiKey(revoking.value!.id),
} : null)
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t("Workspace API keys") }}</CardTitle>
      <CardDescription>{{ t("Give each integration only the scopes it needs.") }}</CardDescription>
      <CardAction>
        <Button variant="primary" :disabled="!writable" @click="creating = true">
          <Plus v-bind="icon" />
          {{ t("Create key") }}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent>
      <p v-if="state.apiKeys.length === 0" class="text-muted-foreground">{{ t("No API keys yet.") }}</p>
      <ul class="divide-y divide-border">
        <li v-for="key in state.apiKeys" :key="key.id" class="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
          <div class="flex min-w-0 items-start gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><KeyRound v-bind="icon" /></span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5 font-medium">
                <span class="break-all">{{ key.name }}</span>
                <Badge :variant="key.revokedAt ? 'outline' : 'success'">{{ key.revokedAt ? t("Revoked") : t("Active") }}</Badge>
              </div>
              <p class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <code dir="ltr">{{ key.prefix }}…</code>
                <span>{{ t("Created {date}").replace("{date}", date(key.createdAt, language)) }}</span>
                <span>{{ key.lastUsedAt ? t("Last used {date}").replace("{date}", date(key.lastUsedAt, language)) : t("Never used") }}</span>
              </p>
              <ul :aria-label="t('Scopes')" class="mt-2 flex flex-wrap gap-1">
                <li v-for="scope in key.scopes" :key="scope"><Badge variant="outline"><code dir="ltr">{{ scope }}</code></Badge></li>
              </ul>
            </div>
          </div>
          <Button v-if="writable && !key.revokedAt" size="sm" variant="ghost" @click="revoking = key">{{ t("Revoke") }}</Button>
        </li>
      </ul>
    </CardContent>
  </Card>
  <NewKeyDialog v-if="creating && writable" @close="creating = false" @create="created" />
  <Dialog :open="!!issued && writable" @open-change="(next: boolean) => !next && (issued = null)">
    <DialogBackdrop />
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{{ t("API key created") }}</DialogTitle>
        <DialogDescription>{{ t("Copy this key now and keep it private. It will only be shown once.") }}</DialogDescription>
      </DialogHeader>
      <div data-agent-hidden class="my-4 break-all rounded-[9px] bg-muted p-3 font-mono text-[12px]" dir="ltr">{{ issued?.token }}</div>
      <DialogFooter>
        <Button :data-agent-confirm="`Copies the API key ${issued?.name ?? 'just created'} to the clipboard`" @click="issued && void copy(issued)">
          <Copy v-bind="icon" />
          {{ t("Copy key") }}
        </Button>
        <DialogClose variant="primary">{{ t("Done") }}</DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
  <RemovalDialog :removal="removal" @close="revoking = null" />
</template>
