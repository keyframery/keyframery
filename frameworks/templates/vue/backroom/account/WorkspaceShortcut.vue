<script setup lang="ts">
import { useShortcutHint } from "@ui-sdk/vue/shortcuts"

import { MenuShortcut } from "@/components/keyframery/menu"

defineOptions({ inheritAttrs: false })
const { keys } = defineProps<{ keys: string }>()
const { text } = useShortcutHint(() => keys)
</script>

<template>
  <MenuShortcut aria-hidden="true">{{ text }}</MenuShortcut>
</template>
