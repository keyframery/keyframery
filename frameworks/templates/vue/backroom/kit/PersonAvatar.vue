<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage } from "@/components/keyframery/avatar"
import { initials } from "../format"
import type { Customer } from "../data"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ person: Pick<Customer, "name" | "avatar"> | undefined; size?: "sm" | "md" | "lg" }>(), { size: "sm" })
</script>

<template>
  <Avatar :size="size">
    <AvatarImage v-if="person?.avatar" :src="person.avatar" alt="" />
    <AvatarFallback>{{ initials(person?.name ?? '') }}</AvatarFallback>
  </Avatar>
</template>
