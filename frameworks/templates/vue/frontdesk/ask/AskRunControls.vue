<script setup lang="ts">
/** The same controls work in the widget, in a modal scope, or for an external WebMCP call. */
import { Button } from "@/components/keyframery/button"

import { pointer } from "../agent"
import { useAsk } from "../ask"
import { useT } from "../i18n"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ includeStop?: boolean; held?: boolean }>(), { includeStop: false, held: false })
const ask = useAsk()
const t = useT()
const run = () => props.held ? pointer.resume() : ask.working ? ask.takeOver() : pointer.takeOver()
</script>

<template>
  <div class="flex shrink-0 items-center gap-1">
    <Button v-if="props.includeStop && ask.working" type="button" size="sm" variant="ghost" @click="ask.stop()">{{ t("Stop") }}</Button>
    <Button type="button" size="sm" variant="ghost" class="text-muted-foreground hover:text-foreground" @click="run">
      {{ props.held ? t("Let Ask Larkspur continue") : t("Take over") }}
    </Button>
  </div>
</template>
