<script lang="ts">
import { Bubble, BubbleContent, BubbleGroup } from "$lib/components/keyframery/bubble"
</script>

<BubbleGroup class="w-full max-w-[340px]">
  <Bubble variant="muted">
    <BubbleContent>Shall we book a table for Saturday?</BubbleContent>
  </Bubble>
  <Bubble align="end">
    <BubbleContent>Yes, seven works for me.</BubbleContent>
  </Bubble>
</BubbleGroup>
