<script setup lang="ts">
import { KbdCombo } from "@/components/keyframery/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/keyframery/tooltip"
import { cn } from "@/lib/utils"

defineProps<{ label: string; shortcut?: string; triggerClass?: string }>()
</script>

<template>
  <Tooltip :delay="420">
    <TooltipTrigger class="kf-editor-tooltip-trigger">
      <template #render="{ props }">
        <slot :trigger="{ ...props, class: cn(props.class as string, triggerClass) }" />
      </template>
    </TooltipTrigger>
    <TooltipContent class="kf-editor-tooltip" side="bottom">
      {{ label }}
      <KbdCombo v-if="shortcut" class="kf-editor-shortcut" :keys="shortcut.toLowerCase().split('+')" aria-hidden="true" />
    </TooltipContent>
  </Tooltip>
</template>
