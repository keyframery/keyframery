<!-- Support reply
Format text or choose Link without leaving the reply. -->
<script lang="ts">
  import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"
</script>

<div class="w-full max-w-[630px]">
  <RichTextEditor label="Reply to Morgan" subtitle="Order #4281" format="html"
    defaultValue="<p>Hi Morgan,</p><p>Your replacement is on its way. It should arrive by <strong>Friday, 4 December</strong>.</p><p>Thanks for your patience,<br>Mina</p>"
    placeholder="Write a reply…" counts="words" />
</div>
