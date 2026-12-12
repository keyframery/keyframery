<script setup lang="ts">
import { Bubble, BubbleContent } from "@/components/keyframery/bubble"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@/components/keyframery/message-scroller"
</script>

<template>
  <MessageScroller class="h-44 w-full max-w-[360px]">
    <MessageScrollerViewport aria-label="Conversation">
      <MessageScrollerContent>
        <MessageScrollerItem value="welcome">
          <Bubble variant="muted">
            <BubbleContent>Welcome to Sagres!</BubbleContent>
          </Bubble>
        </MessageScrollerItem>
        <MessageScrollerItem value="reply" follow>
          <Bubble align="end">
            <BubbleContent>We arrive after sunset.</BubbleContent>
          </Bubble>
        </MessageScrollerItem>
      </MessageScrollerContent>
    </MessageScrollerViewport>
    <MessageScrollerButton />
  </MessageScroller>
</template>
