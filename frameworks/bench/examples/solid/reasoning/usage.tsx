import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/keyframery/reasoning"

export default function Usage() {
  return (
    <Reasoning duration={4}>
      <ReasoningTrigger />
      <ReasoningContent>{"The 07:05 lands at 10:20, early enough to drop bags before lunch."}</ReasoningContent>
    </Reasoning>
  )
}
