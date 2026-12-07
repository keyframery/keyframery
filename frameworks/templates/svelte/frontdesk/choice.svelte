<script lang="ts">
  /* A select whose options come from data. `label` names the trigger for people and for agents. */
  import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectItems, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { cn } from "$lib/utils"

  import { useListAnnouncement } from "./i18n"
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
  const announcement = useListAnnouncement()
</script>

<Select announcement={announcement()} items={options} {value} {disabled} onValueChange={(next) => typeof next === "string" && onChange(next)}>
  <SelectTrigger aria-label={label} class={cn("w-full", className)}>
    <SelectValue {placeholder} />
  </SelectTrigger>
  <SelectContent>
    {#if options.some((option) => option.confirm)}
      {#each options as option (option.value)}
        <SelectItem value={option.value} label={option.label} disabled={option.disabled} data-agent-confirm={option.confirm}>
          <SelectItemText>{option.label}</SelectItemText>
          <SelectItemIndicator />
        </SelectItem>
      {/each}
    {:else}
      <SelectItems items={options} />
    {/if}
  </SelectContent>
</Select>
