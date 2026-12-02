<script lang="ts">
import { PromptComposer } from "$lib/components/keyframery/prompt-composer"
</script>

<PromptComposer placeholder="Ask anything…" onSubmit={({ text, attachments }) => console.log(text, attachments)} />
