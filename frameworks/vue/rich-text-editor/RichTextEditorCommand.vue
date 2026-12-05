<script lang="ts">
import { defineComponent } from "vue"
import { type PartSlots, usePart } from "@ui-sdk/vue/primitive"

import { richTextEditor } from "@/components/keyframery/core/rich-text-editor-core"
import type { ElementProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"
import { editorKey } from "./parts"

export type RichTextEditorCommandProps = ElementProps<"button"> & { value: string }

export default defineComponent({
  name: "RichTextEditorCommand",
  inheritAttrs: false,
  props: { value: { type: String, required: true } },
  slots: Object as PartSlots<typeof richTextEditor, "command">,
  setup(props, { attrs }) {
    return usePart(
      richTextEditor,
      "command",
      () => ({ value: props.value }),
      () => ({ ...attrs, class: cn(editorKey, attrs.class as string) }),
      "button",
    )
  },
})
</script>
