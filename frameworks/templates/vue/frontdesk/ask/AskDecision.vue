<script setup lang="ts">
import { computed } from "vue"

import { ApprovalDescription, ApprovalRoot, ApprovalTitle, type ApprovalRequest } from "@/components/keyframery/approval"

import { approveAskTask, isRiskyChange, taskCanApproveAll } from "../agent"
import { approvalVerb } from "../ask-pointer"
import { translate, useT } from "../i18n"
import DecisionActions from "./DecisionActions.vue"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ request: ApprovalRequest; closeOnEscape?: boolean }>(), { closeOnEscape: true })
const t = useT()
const destructive = computed(() => isRiskyChange(props.request.step) || /^Archives\b/.test(props.request.title))
const approveAll = computed(() => taskCanApproveAll(props.request) ? () => approveAskTask(props.request) : undefined)
</script>

<template>
  <ApprovalRoot
    data-agent-hidden=""
    data-ask-decision=""
    :status="props.request.status"
    :risk="destructive ? 'high' : 'medium'"
    class="pointer-events-auto w-full min-w-0 overflow-hidden rounded-[10px] border border-border bg-popover text-start text-popover-foreground shadow-sm"
    @approve="props.request.approve()"
    @deny="(reason: string | undefined) => props.request.deny(reason)"
  >
    <div class="space-y-1 px-3 py-2.5">
      <ApprovalTitle class="whitespace-normal">{{ t("Needs your OK") }}</ApprovalTitle>
      <ApprovalDescription class="max-h-[25dvh] overflow-y-auto whitespace-pre-wrap wrap-anywhere leading-5">
        {{ props.request.title }}
      </ApprovalDescription>
    </div>
    <DecisionActions
      :label="translate(t.language, approvalVerb(props.request))"
      :destructive="destructive"
      :on-escape="props.closeOnEscape ? () => props.request.deny() : undefined"
      :approve-all="approveAll"
    />
  </ApprovalRoot>
</template>
