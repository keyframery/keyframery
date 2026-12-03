<!-- Read-only delivery note -->
<!-- A right-to-left document with links and tasks keeps its semantics in server HTML. -->
<script setup lang="ts">
import { RichTextEditor, type DocumentV1 } from "@/components/keyframery/rich-text-editor"

const note: DocumentV1 = {
  version: 1, type: "doc", blocks: [
    { type: "heading", level: 2, content: [{ type: "text", text: "تحديث الشحنة" }] },
    { type: "paragraph", content: [
      { type: "text", text: "سيصل الطلب يوم الجمعة. يمكنك " },
      { type: "text", text: "تتبّع الشحنة", marks: [{ type: "link", href: "https://example.com/tracking" }] },
      { type: "text", text: " من صفحة الطلب." },
    ] },
    { type: "list", kind: "task", items: [
      { id: "packed", checked: true, blocks: [{ type: "paragraph", content: [{ type: "text", text: "تجهيز الطلب" }] }] },
      { id: "delivery", checked: false, blocks: [{ type: "paragraph", content: [{ type: "text", text: "تأكيد التسليم" }] }] },
    ] },
  ],
}
</script>

<template>
  <div class="w-full max-w-[630px]">
    <RichTextEditor label="ملاحظات التوصيل" dir="rtl" locale="ar" layout="document" :read-only="true"
      :default-value="note" counts="none" />
  </div>
</template>
