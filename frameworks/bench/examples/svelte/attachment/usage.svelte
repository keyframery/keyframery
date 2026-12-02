<script lang="ts">
import { FileText } from "@lucide/svelte"
import { Attachment, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentGroup, AttachmentMedia, AttachmentRemove, AttachmentTitle } from "$lib/components/keyframery/attachment"
</script>

<AttachmentGroup>
  <Attachment value="lease" status="done">
    <AttachmentMedia variant="icon">
      <FileText />
    </AttachmentMedia>
    <AttachmentContent>
      <AttachmentTitle>Signed lease.pdf</AttachmentTitle>
      <AttachmentDescription>96 KB</AttachmentDescription>
    </AttachmentContent>
    <AttachmentActions>
      <AttachmentRemove aria-label="Remove signed lease" />
    </AttachmentActions>
  </Attachment>
</AttachmentGroup>
