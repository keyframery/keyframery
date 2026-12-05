<script lang="ts">
import { defineComponent } from "vue"
import { type PartSlots, usePart } from "@ui-sdk/vue/primitive"

import { richTextEditor } from "@/components/keyframery/core/rich-text-editor-core"
import type { ElementProps } from "@/lib/keyframery"

export type RichTextEditorSlashItemProps = ElementProps<"div"> & { value: string; label?: string }

export default defineComponent({
  name: "RichTextEditorSlashItem",
  inheritAttrs: false,
  props: { value: { type: String, required: true }, label: String },
  slots: Object as PartSlots<typeof richTextEditor, "slash-item">,
  setup(props) {
    return usePart(
      richTextEditor,
      "slash-item",
      () => ({ value: props.value, label: props.label }),
      undefined,
      "div",
    )
  },
})
</script>
