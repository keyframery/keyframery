<!-- Release note -->
<!-- Keep formatting above a reading column. Use Insert to add a block, or Table tools inside a cell. -->
<script setup lang="ts">
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"

const note = `<h1>December release</h1><p>Delivery updates are now visible from every order. Customers can see the next step without opening a support ticket.</p>
<h2>What changed</h2><ul><li><p>Show an arrival window next to the tracking link.</p></li><li><p>Keep the latest carrier scan on the order page.</p></li></ul>
<table><thead><tr><th>Milestone</th><th>Owner</th></tr></thead><tbody><tr><td>Carrier updates</td><td>Dispatch</td></tr><tr><td>Order email</td><td>Support</td></tr></tbody></table>`
</script>

<template>
  <div class="w-full max-w-[710px]">
    <RichTextEditor label="Release note" subtitle="December 2026" layout="document" toolbar="sticky"
      counts="words" format="html" :default-value="note" save-state="saved" />
  </div>
</template>
