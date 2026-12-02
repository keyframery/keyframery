<script lang="ts">
import { Inbox } from "@lucide/svelte"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
</script>

<Empty>
  <EmptyHeader>
    <EmptyMedia variant="icon">
      <Inbox />
    </EmptyMedia>
    <EmptyTitle>No messages</EmptyTitle>
    <EmptyDescription>New messages will show up here.</EmptyDescription>
  </EmptyHeader>
</Empty>
