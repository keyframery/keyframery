<script setup lang="ts">
import { mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import { authAddress } from "../auth"
import { useT } from "../i18n"
import { linkProps, useRouter } from "../router"
import AuthFrame from "./AuthFrame.vue"

defineOptions({ inheritAttrs: false })
const t = useT()
const router = useRouter()
</script>

<template>
  <AuthFrame layouts :title="t(`You're signed out`)" :description="t('Your workspace will be ready when you return.')">
    <Button size="lg" variant="primary">
      <template #render="{ props: part, children }">
        <a v-bind="mergeProps(part, linkProps(router, authAddress(router, '/sign-in')))"><component :is="children" /></a>
      </template>
      {{ t("Sign in again") }}
    </Button>
  </AuthFrame>
</template>
