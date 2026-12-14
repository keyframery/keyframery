import { Radio, RadioGroup } from "@/components/keyframery/radio"

export default function Usage() {
  return (
    <RadioGroup aria-label="Size" defaultValue="m">
      <label>
        <Radio value="s" /> Small
      </label>
      <label>
        <Radio value="m" /> Medium
      </label>
    </RadioGroup>
  )
}
