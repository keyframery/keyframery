<script lang="ts">
import { Bubble, BubbleContent } from "$lib/components/keyframery/bubble"
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader } from "$lib/components/keyframery/message"
</script>

<MessageGroup class="w-full max-w-[360px]">
  <Message>
    <MessageAvatar>AC</MessageAvatar>
    <MessageContent>
      <MessageHeader>Ana · 7:08</MessageHeader>
      <Bubble variant="muted">
        <BubbleContent>The keys are in the lockbox.</BubbleContent>
      </Bubble>
      <MessageFooter>Delivered</MessageFooter>
    </MessageContent>
  </Message>
</MessageGroup>
