<script setup lang="ts">
import { Button } from "@/components/keyframery/button"

import { useT } from "../i18n"
import { toaster } from "../store"

defineOptions({ inheritAttrs: false })
const t = useT()
const demoNotice = () => toaster.info(t("Use the sample email and password for this preview."))
</script>

<template>
  <div class="grid grid-cols-2 gap-2" role="group" :aria-label="t('Sign-in providers')">
    <Button :aria-label="t('Continue with Google')" @click="demoNotice">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.87h5.38a4.62 4.62 0 0 1-2 3.03v2.52h3.24c1.9-1.75 2.98-4.33 2.98-7.37ZM12 22c2.7 0 4.96-.9 6.62-2.4l-3.24-2.52A6.02 6.02 0 0 1 12 18.04a6 6 0 0 1-5.63-4.11H3.03v2.59A10 10 0 0 0 12 22ZM6.37 13.93a6 6 0 0 1 0-3.86V7.48H3.03a10 10 0 0 0 0 9.04l3.34-2.59ZM12 5.96c1.47 0 2.79.51 3.82 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.97 5.48l3.34 2.59A6 6 0 0 1 12 5.96Z" />
      </svg>
      Google
    </Button>
    <Button :aria-label="t('Continue with GitHub')" @click="demoNotice">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .75C5.79.75.75 5.79.75 12c0 5 3.23 9.24 7.7 10.73.56.1.76-.24.76-.54v-2.09c-3.13.68-3.8-1.35-3.8-1.35-.51-1.3-1.25-1.64-1.25-1.64-1.03-.7.08-.69.08-.69 1.14.08 1.73 1.17 1.73 1.17 1.01 1.72 2.64 1.22 3.28.93.1-.73.4-1.23.72-1.51-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.45-2.23 1.17-3.02-.11-.29-.5-1.43.11-2.98 0 0 .95-.3 3.09 1.15a10.73 10.73 0 0 1 5.63 0c2.14-1.45 3.08-1.15 3.08-1.15.62 1.55.23 2.69.11 2.98a4.35 4.35 0 0 1 1.16 3.02c0 4.32-2.63 5.27-5.15 5.55.41.35.77 1.03.77 2.08v3.11c0 .3.2.65.77.54A11.26 11.26 0 0 0 23.25 12C23.25 5.79 18.21.75 12 .75Z" />
      </svg>
      GitHub
    </Button>
  </div>
</template>
