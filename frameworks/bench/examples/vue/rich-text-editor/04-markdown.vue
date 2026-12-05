<!-- Markdown
Edit the controlled draft and see the saved Markdown update alongside it. -->
<script setup lang="ts">
import { ref, useId } from "vue"
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"

const initial = "# Route notes\n\nThe **last collection** leaves through the north gate.\n\n- Pack the manifest\n- Check the keys"
const value = ref(initial)
const outputLabel = useId()
</script>

<template>
  <div class="@container w-full max-w-5xl">
    <div class="grid items-start gap-3 @2xl:grid-cols-2">
      <RichTextEditor label="Route notes" format="markdown" :value="value" counts="none"
        @value-change="next => { if (typeof next === 'string') value = next }" />
      <div class="min-w-0 rounded-xl bg-muted px-4 py-3">
        <p :id="outputLabel" class="mb-2 text-xs font-medium text-muted-foreground">Markdown</p>
        <pre :aria-labelledby="outputLabel" class="whitespace-pre-wrap break-words text-xs leading-relaxed">{{ value }}</pre>
      </div>
    </div>
  </div>
</template>
