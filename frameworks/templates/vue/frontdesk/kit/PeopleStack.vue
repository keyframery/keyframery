<script setup lang="ts">
import { computed } from "vue"

import { AvatarGroup, AvatarGroupCount } from "@/components/keyframery/avatar"
import { cn } from "@/lib/utils"

import type { Member } from "../data"
import { count } from "../format"
import { useLanguage } from "../i18n"
import PersonAvatar from "./PersonAvatar.vue"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ people: readonly (Pick<Member, "id" | "name" | "avatar"> | undefined)[]; limit?: number }>(), { limit: 3 })
const language = useLanguage()
const members = computed(() => props.people.filter((person) => person !== undefined))
const names = computed(() => members.value.map(({ name }) => name).join(", "))
const extra = computed(() => members.value.length - props.limit)
</script>

<template>
  <AvatarGroup v-if="members.length" role="img" :aria-label="names" :title="names"
    :class="cn('shrink-0 [--avatar-ring:var(--card)] [--avatar-overlap:-0.25rem] rtl:[&>*:not(:first-child)]:ml-0 rtl:[&>*:not(:first-child)]:-mr-1', $attrs.class as string | undefined)">
    <PersonAvatar v-for="member in members.slice(0, limit)" :key="member.id" :person="member" />
    <AvatarGroupCount v-if="extra > 0" size="sm"><bdi>+{{ count(extra, language) }}</bdi></AvatarGroupCount>
  </AvatarGroup>
</template>
