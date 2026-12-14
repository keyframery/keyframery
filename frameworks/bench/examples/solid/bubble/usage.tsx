import { Bubble, BubbleContent, BubbleGroup } from "@/components/keyframery/bubble"

export default function Usage() {
  return (
    <BubbleGroup class="w-full max-w-[340px]">
      <Bubble variant="muted"><BubbleContent>Shall we book a table for Saturday?</BubbleContent></Bubble>
      <Bubble align="end"><BubbleContent>Yes, seven works for me.</BubbleContent></Bubble>
    </BubbleGroup>
  )
}
