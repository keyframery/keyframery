<script setup lang="ts">
import { ArrowRight, Check, Ellipsis } from "@lucide/vue"
import { computed, onMounted, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/keyframery/menu"
import { cn } from "@/lib/utils"

import { useAsk } from "../ask"
import { askConfig, askPermissionModes, type AskPermissionMode } from "../ask-config"
import { ASK_MAX_MESSAGE_LENGTH } from "../ask-contract"
import { useAskPointer } from "../ask-pointer"
import { translate, useT } from "../i18n"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ enterFocus: boolean; compact: boolean }>()
const draft = defineModel<string>("draft", { required: true })
const ask = useAsk()
const pointer = useAskPointer()
const request = computed(() => pointer.value.request)
const t = useT()
const { state } = useStore()
const language = computed(() => state.appearance.language)
const thread = ref<HTMLDivElement | null>(null)
const form = ref<HTMLFormElement | null>(null)
const heading = ref<HTMLHeadingElement | null>(null)
let following = true

watch(() => [ask.turns, ask.notice, pointer.value.message, pointer.value.request] as const, () => {
  if (following && thread.value) thread.value.scrollTop = thread.value.scrollHeight
}, { flush: "post" })
onMounted(() => {
  if (thread.value) thread.value.scrollTop = thread.value.scrollHeight
  if (!props.enterFocus) return
  const field = form.value?.querySelector("input")
  const target = window.matchMedia("(max-width: 640px)").matches || !field || field.disabled ? heading.value : field
  target?.focus({ preventScroll: true })
  // Focus belongs to the opening interaction, even when a task finishes in the background.
})

const send = (text: string) => {
  if (!text.trim() || !ask.canSend) return
  following = true
  draft.value = ""
  ask.send(text.trim())
}
const onScroll = (event: Event) => {
  const { scrollTop, scrollHeight, clientHeight } = event.currentTarget as HTMLDivElement
  following = scrollHeight - scrollTop - clientHeight < 48
}
const submit = () => {
  if (ask.working) ask.stop()
  else send(draft.value)
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <header v-if="!props.compact || !request" class="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-1.5">
      <h2 ref="heading" tabindex="-1" class="ms-1 text-[14px] leading-5 font-semibold tracking-tight outline-none">{{ t("Ask Larkspur") }}</h2>
      <div class="flex items-center gap-1">
        <Menu :modal="false">
          <MenuTrigger :aria-label="t('Ask settings')" :disabled="ask.working || !!request">
            <template #render="{ props: trigger }">
              <Button v-bind="trigger" type="button" size="icon-sm" variant="ghost" class="bg-none">
                <Ellipsis aria-hidden="true" />
              </Button>
            </template>
          </MenuTrigger>
          <MenuContent align="end" data-agent-hidden="" class="min-w-48">
            <MenuGroup>
              <MenuGroupLabel>{{ t("Ask before changes") }}</MenuGroupLabel>
              <MenuRadioGroup :value="ask.permissionMode" @value-change="(value: unknown) => ask.setPermissionMode(value as AskPermissionMode)">
                <MenuRadioItem
                  v-for="mode in askConfig.modes"
                  :key="mode"
                  close-on-select
                  :value="mode"
                  :label="translate(language, askPermissionModes[mode])"
                >
                  <span>{{ translate(language, askPermissionModes[mode]) }}</span>
                  <MenuItemIndicator class="ms-auto" />
                </MenuRadioItem>
              </MenuRadioGroup>
            </MenuGroup>
          </MenuContent>
        </Menu>
      </div>
    </header>
    <div v-if="props.compact" class="overflow-y-auto px-3 py-2"><slot name="current" /></div>
    <template v-else>
      <div ref="thread" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 text-[13px] leading-5" @scroll="onScroll">
        <ol v-if="ask.turns.length" class="space-y-4">
          <li v-for="(turn, index) in ask.turns" :key="turn.id" data-ask-turn="" class="space-y-2">
            <p class="ms-auto w-fit max-w-[90%] rounded-[10px] bg-muted px-2.5 py-1.5 whitespace-pre-wrap wrap-anywhere" dir="auto">{{ turn.request }}</p>
            <slot v-if="index === ask.turns.length - 1" name="current" />
            <ul v-if="turn.changes.length" :aria-label="t('Completed changes')" class="space-y-0.5 border-s border-border ps-2.5">
              <li v-for="(change, changeIndex) in turn.changes" :key="changeIndex" class="flex min-w-0 items-start gap-2 text-muted-foreground">
                <Check class="mt-[3px] size-3.5 shrink-0 text-foreground" aria-hidden="true" />
                <span class="min-w-0 wrap-anywhere">{{ change }}</span>
              </li>
            </ul>
            <p v-if="turn.answer" data-ask-answer="" dir="auto" class="whitespace-pre-wrap wrap-anywhere">{{ turn.answer }}</p>
            <p v-if="turn.undone" class="text-[12px] text-muted-foreground">{{ t("Undone") }}</p>
            <Button v-else-if="turn.undoLabel" type="button" size="sm" variant="ghost" class="border border-border bg-none" @click="ask.undo(turn.id)">
              {{ t("Undo changes") }}
            </Button>
            <ul v-if="turn.refused && index === ask.turns.length - 1" class="flex flex-wrap gap-1.5">
              <li v-for="{ id, text } in ask.suggestions.slice(0, 3)" :key="id">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  :disabled="!ask.canSend"
                  class="h-auto min-h-8 max-w-full border border-border bg-none py-1.5 text-start leading-tight whitespace-normal"
                  @click="send(translate(language, text))"
                >
                  <span class="min-w-0">{{ translate(language, text) }}</span>
                </Button>
              </li>
            </ul>
          </li>
        </ol>
        <div v-else class="space-y-3">
          <p class="text-muted-foreground">{{ t("Find records or make changes in Larkspur.") }}</p>
          <ul class="grid gap-1">
            <li v-for="{ id, text } in ask.suggestions" :key="id">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                :disabled="!ask.canSend"
                :class="cn('h-auto min-h-8 whitespace-normal bg-none py-1.5 text-start leading-tight', 'w-full justify-between gap-3 bg-muted/55 text-[13px] hover:bg-muted')"
                @click="send(translate(language, text))"
              >
                <span class="min-w-0">{{ translate(language, text) }}</span>
                <ArrowRight class="text-muted-foreground rtl:rotate-180" aria-hidden="true" />
              </Button>
            </li>
          </ul>
          <slot name="current" />
        </div>
        <div v-if="ask.notice" class="mt-3 space-y-2 border-t border-border pt-3">
          <p role="status" class="text-muted-foreground">{{ ask.notice }}</p>
          <Button
            v-if="ask.fallbackAction"
            type="button"
            size="sm"
            variant="ghost"
            :disabled="ask.working"
            class="border border-border bg-none"
            @click="ask.fallbackAction?.run()"
          >
            {{ ask.fallbackAction.label }}
          </Button>
        </div>
      </div>
      <div class="shrink-0 space-y-2 border-t border-border p-3">
        <component :is="ask.accessControls" v-if="ask.accessControls" />
        <component :is="ask.footer" v-if="ask.footer" />
        <form ref="form" class="flex items-center gap-2" @submit.prevent="submit">
          <Input
            :value="draft"
            :aria-label="t('Ask about Larkspur')"
            :placeholder="`${t('Ask about Larkspur')}…`"
            :maxlength="ASK_MAX_MESSAGE_LENGTH"
            :disabled="!ask.canSend"
            class="min-w-0 flex-1 text-[16px] min-[769px]:text-[13px]"
            @value-change="(value: string) => draft = value"
          />
          <Button :variant="ask.working ? 'default' : 'primary'" type="submit" :disabled="!ask.working && (!ask.canSend || !draft.trim())">
            {{ ask.working ? t("Stop") : t("Send") }}
          </Button>
        </form>
      </div>
    </template>
  </div>
</template>
