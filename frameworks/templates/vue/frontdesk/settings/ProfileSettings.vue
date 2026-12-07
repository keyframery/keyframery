<script setup lang="ts">
import { computed } from "vue"

import { me, useStore } from "../store"
import ProfileForm from "./ProfileForm.vue"

defineOptions({ inheritAttrs: false })
const { state } = useStore()
const person = computed(() => me(state))
</script>

<template>
  <ProfileForm v-if="person" :key="person.id" :person="person" />
</template>
