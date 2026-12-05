<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef } from "vue"
import { createAgent } from "@ui-sdk/vue/agent"
import { Button } from "@ui-sdk/vue/button"

import { RichTextEditor } from "@/components/keyframery/rich-text-editor"
import { createRichTextFixture, editorFixtureProps } from "../../../../scripts/tests/fixtures/rich-text-editor"

const fixture = createRichTextFixture()
const state = shallowRef(fixture.state())
const props = computed(() => {
  const { onValueChange: _onValueChange, ...options } = editorFixtureProps(fixture, state.value)
  return options
})
onBeforeUnmount(fixture.subscribe(() => { state.value = fixture.state() }))
Object.assign(window, { kfRichTextProof: {
  ...fixture, agent: createAgent(), approvedAgent: createAgent({ allow: () => true }),
} })
</script>

<template>
  <section class="w-full max-w-[680px]" data-rich-text-proof>
    <RichTextEditor :key="state.epoch" v-bind="props" :on-value-change="fixture.onValueChange" />
    <div class="mt-3 flex flex-wrap gap-3">
      <Button @click="fixture.save()">Save draft</Button>
      <Button @click="fixture.rollback">Rollback failed draft</Button>
      <Button data-agent-confirm="Send the reply to Morgan" @click="fixture.send()">Send reply</Button>
    </div>
    <output :data-proof-epoch="state.epoch" :data-proof-save="state.saveState" :data-proof-sent="state.sent"></output>
  </section>
</template>
