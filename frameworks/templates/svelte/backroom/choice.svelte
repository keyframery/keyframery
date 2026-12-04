<script lang="ts">
  import { Select, SelectContent, SelectItems, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { cn } from "$lib/utils"
  import type { Option } from "./kit"

  let { label, value, onChange, options, class: className, disabled, placeholder }: {
    label: string
    value: string | null
    onChange: (value: string) => void
    options: Option[]
    class?: string
    disabled?: boolean
    placeholder?: string
  } = $props()
</script>

<Select items={options} {value} {disabled} onValueChange={(next) => typeof next === "string" && onChange(next)}>
  <SelectTrigger aria-label={label} class={cn("w-full", className)}>
    <SelectValue {placeholder} />
  </SelectTrigger>
  <SelectContent>
    <SelectItems items={options} />
  </SelectContent>
</Select>
