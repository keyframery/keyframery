<script setup lang="ts">
import { type Customer } from "../data"
import { PersonAvatar } from "../kit"

defineOptions({ inheritAttrs: false })

const { customer } = defineProps<{ customer: Customer }>()
</script>

<template>
  <div class="flex items-center gap-3 rounded-[12px] bg-muted/60 p-3">
    <PersonAvatar :person="customer" size="lg" />
    <div class="flex min-w-0 flex-col gap-0.5 text-[13px]">
      <span class="font-medium">{{ customer.name }}</span><span class="truncate text-muted-foreground">{{ customer.email }} · {{ customer.address.city }}, {{ customer.address.country }}</span>
    </div>
  </div>
</template>
