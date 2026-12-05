<script lang="ts">
import { defineComponent } from "vue"
import { type PartSlots, usePart } from "@ui-sdk/vue/primitive"

import { richTextEditor } from "@/components/keyframery/core/rich-text-editor-core"
import type { ElementProps } from "@/lib/keyframery"

export type RichTextEditorMentionOptionProps = ElementProps<"div"> & { value: string; label?: string }

export default defineComponent({
  name: "RichTextEditorMentionOption",
  inheritAttrs: false,
  props: { value: { type: String, required: true }, label: String },
  slots: Object as PartSlots<typeof richTextEditor, "mention-option">,
  setup(props) {
    return usePart(
      richTextEditor,
      "mention-option",
      () => ({ value: props.value, label: props.label }),
      undefined,
      "div",
    )
  },
})
</script>
