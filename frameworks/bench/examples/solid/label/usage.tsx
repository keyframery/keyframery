import { Input } from "@/components/keyframery/input"
import { Label, LabelMarker } from "@/components/keyframery/label"

export default function Usage() {
  return (
    <>
      <Label for="name">
        Name <LabelMarker>Required</LabelMarker>
      </Label>
      <Input id="name" required />
    </>
  )
}
