<script setup lang="ts">
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import { useT } from "../i18n"
import { useRouter } from "../router"

defineProps<{ interval: "monthly" | "yearly"; savings: boolean; publicPage?: boolean }>()
const router = useRouter()
const t = useT()
function change(value: unknown) {
  if (value === "monthly" || value === "yearly") router.setQuery({ interval: value }, { replace: false })
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 sm:gap-3">
    <SegmentedControl :aria-label="t('Billing cycle')" :class="publicPage && '[--segmented-control-height:2rem]'" :value="interval" @value-change="change">
      <SegmentedControlItem value="monthly">{{ t("Monthly") }}</SegmentedControlItem>
      <SegmentedControlItem value="yearly">{{ t("Yearly") }}</SegmentedControlItem>
    </SegmentedControl>
    <p v-if="savings" class="text-xs font-medium text-muted-foreground">{{ t("Save two months with yearly billing") }}</p>
  </div>
</template>
