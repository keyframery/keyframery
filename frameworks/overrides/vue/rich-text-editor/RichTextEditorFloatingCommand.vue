<script lang="ts">
import { defineComponent } from "vue"
import { type PartSlots, usePart } from "@ui-sdk/vue/primitive"

import { richTextEditor } from "@/components/keyframery/core/rich-text-editor-core"
import type { ElementProps } from "@/lib/keyframery"

export type RichTextEditorFloatingCommandProps = ElementProps<"button"> & { value: string }

export default defineComponent({
  name: "RichTextEditorFloatingCommand",
  inheritAttrs: false,
  props: { value: { type: String, required: true } },
  slots: Object as PartSlots<typeof richTextEditor, "floating-command">,
  setup(props) {
    return usePart(
      richTextEditor,
      "floating-command",
      () => ({ value: props.value }),
      undefined,
      "button",
    )
  },
})
</script>
