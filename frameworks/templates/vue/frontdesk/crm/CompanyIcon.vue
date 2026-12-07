<script setup lang="ts">
import { Building2 } from "@lucide/vue"

import { icon } from "../kit"
defineProps<{ large?: boolean }>()
</script>

<template>
  <span :class='large ? "grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted text-muted-foreground" : "grid size-8 shrink-0 place-items-center rounded-[8px] bg-muted text-muted-foreground"'>
      <Building2 v-bind="icon" />
    </span>
</template>
