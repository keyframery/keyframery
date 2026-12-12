<script setup lang="ts">
import { ref } from "vue"

import { Direction, DirectionToggle, type Dir } from "@/components/keyframery/direction"

const dir = ref<Dir>("ltr")
</script>

<template>
  <Direction
    v-model:dir="dir"
    :lang="dir === 'rtl' ? 'ar' : 'en'"
    class="flex w-full max-w-[320px] items-center justify-between gap-3"
  >
    <span>{{ dir === "rtl" ? "تفاصيل الرحلة" : "Trip details" }}</span>
    <DirectionToggle>{{ dir === "rtl" ? "English" : "العربية" }}</DirectionToggle>
  </Direction>
</template>
