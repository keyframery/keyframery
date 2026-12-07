<script lang="ts">
  import { Search } from "@lucide/svelte"
  import { InputGroup, InputGroupAddon, InputGroupInput } from "$lib/components/keyframery/input-group"
  import { icon } from "./kit"

  let { label, value, onChange }: { label: string; value: string; onChange: (value: string) => void } = $props()
</script>

<InputGroup class="max-w-xl bg-background [--input-group-height:2.75rem]">
  <InputGroupAddon><Search {...icon} /></InputGroupAddon>
  <InputGroupInput type="search" aria-label={label} placeholder={`${label}…`} {value} onValueChange={onChange} />
</InputGroup>
