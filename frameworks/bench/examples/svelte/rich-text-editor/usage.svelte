<script lang="ts">
import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"
</script>

<RichTextEditor label="Release notes" class="self-start" defaultValue={{
  version: 1,
  type: "doc",
  blocks: [{ type: "paragraph", content: [{ type: "text", text: "The new route opens on Monday." }] }],
}} />
