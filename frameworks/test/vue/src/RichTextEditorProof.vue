<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, shallowRef, useTemplateRef } from "vue"
import { createAgent } from "@ui-sdk/vue/agent"

import { Button } from "@/components/keyframery/button"
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"
import { createRichTextProof } from "../../../../scripts/tests/fixtures/rich-text-editor-proof"

const name = new URLSearchParams(location.search).get("example")
const examples = {
  document: () => import("./examples/rich-text-editor/01-document.vue"),
  comment: () => import("./examples/rich-text-editor/02-comment-composer.vue"),
}
const Example = name === "document" || name === "comment" ? defineAsyncComponent(examples[name]) : null
const fixture = createRichTextProof()
const state = shallowRef(fixture.state())
const editor = useTemplateRef<InstanceType<typeof RichTextEditor>>("editor")
const props = computed(() => {
  const { onValueChange: _onValueChange, onReady: _onReady, ...options } = fixture.editorProps(state.value)
  return options
})
const onReady = fixture.editorProps(state.value).onReady
if (!Example) {
  onBeforeUnmount(fixture.subscribe(() => { state.value = fixture.state() }))
  Object.assign(window, { kfRichTextProof: {
    ...fixture, agent: createAgent(), approvedAgent: createAgent({ allow: () => true }),
    instanceMatchesReady: () => fixture.matchesReady(editor.value?.editor),
  } })
}
</script>

<template>
  <main v-if="Example" class="mx-auto w-full max-w-5xl p-4">
    <Example />
  </main>
  <main v-else class="mx-auto w-full max-w-4xl p-4" data-rich-text-proof>
    <RichTextEditor ref="editor" :key="state.epoch" v-bind="props" @value-change="fixture.onValueChange" @ready="onReady" />
    <div class="mt-3 flex flex-wrap gap-3">
      <Button type="button" size="sm" @click="fixture.save()">Save draft</Button>
      <Button type="button" size="sm" variant="ghost" @click="fixture.rollback">Rollback failed draft</Button>
      <Button type="button" size="sm" variant="primary" data-agent-confirm="Send the reply to Morgan" @click="fixture.send()">Send reply</Button>
    </div>
    <output :data-proof-epoch="state.epoch" :data-proof-save="state.saveState" :data-proof-sent="state.sent"></output>
  </main>
</template>
