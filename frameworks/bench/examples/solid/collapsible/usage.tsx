import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/keyframery/collapsible"

export default function Usage() {
  return (
    <Collapsible>
      <CollapsibleTrigger>Show details</CollapsibleTrigger>
      <CollapsiblePanel>The details.</CollapsiblePanel>
    </Collapsible>
  )
}
