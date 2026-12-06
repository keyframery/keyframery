<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage } from "@/components/keyframery/avatar"

import { initials } from "../format"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ person: { name: string; avatar?: string } | undefined; size?: "sm" | "md" | "lg" }>(), { size: "sm" })
</script>

<template>
  <Avatar :size="size">
    <AvatarImage v-if="person?.avatar" :src="person.avatar" alt="" />
    <AvatarFallback>{{ initials(person?.name ?? "") }}</AvatarFallback>
  </Avatar>
</template>
