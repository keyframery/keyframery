<script setup lang="ts">
import { Ellipsis, GripVertical } from "@lucide/vue"

import { Button } from "@/components/keyframery/button"
import { KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle } from "@/components/keyframery/kanban"
import { Menu, MenuContent, MenuTrigger } from "@/components/keyframery/menu"

import { detailPath, type DealRow, type MoveDeal } from "../crm-deal-stage"
import { fill } from "../crm-strings"
import type { DealStage } from "../data"
import { day, moneyWhole } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, InlineLink, PersonAvatar } from "../kit"
import DealStageMenuItems from "./DealStageMenuItems.vue"

defineProps<{ deal: DealRow; stages: DealStage[]; editable: boolean; move: MoveDeal }>()
const readerLanguage = useLanguage()
const t = useT()
</script>

<template>
  <KanbanCard :value="deal.id" class="gap-1.5">
      <div class="flex min-w-0 items-start gap-1">
        <KanbanCardTitle :value="deal.id" class="flex-1">
          <InlineLink :to="detailPath(deal.id)" class="text-start whitespace-normal">
            {{ deal.name }}
          </InlineLink>
        </KanbanCardTitle>
        <template v-if="editable"><KanbanCardHandle :value="deal.id" :aria-label='fill(t("Move {name}"), { name: deal.name })' class="-mt-0.5 -me-1 shrink-0">
            <GripVertical v-bind="icon" class="size-3.5" />
          </KanbanCardHandle></template>
      </div>
      <template v-if='deal.company && !deal.name.startsWith(`${deal.company.name.split(" ")[0]} · `)'><KanbanCardMeta :value="deal.id" class="-mt-0.5 truncate">{{ deal.company.name }}</KanbanCardMeta></template>
      <div class="flex items-center justify-between gap-1.5">
        <div class="min-w-0">
          <div class="text-[13px] font-semibold tabular-nums"><bdi>{{ moneyWhole(deal.value, readerLanguage) }}</bdi></div>
          <div class="text-xs tabular-nums text-muted-foreground"><bdi>{{ day(deal.expectedCloseAt, readerLanguage) }}</bdi></div>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <template v-if="deal.owner"><span :title="deal.owner.name"><PersonAvatar :person="deal.owner" /></span></template>
          <template v-if="editable"><Menu>
              <MenuTrigger :aria-label='fill(t("Stage actions for {deal}"), { deal: deal.name })'><template #render="{ props, children }"><Button v-bind="props" variant="ghost" size="icon-sm" class="-me-1 bg-none shadow-none hover:bg-muted"><component :is="children" /></Button></template>
                <Ellipsis v-bind="icon" />
              </MenuTrigger>
              <MenuContent>
                <DealStageMenuItems :deal="deal" :stages="stages" :move="move" />
              </MenuContent>
            </Menu></template>
        </div>
      </div>
    </KanbanCard>
</template>
