<script lang="ts">
// With a button
// `InputGroupButton` is Keyframery's Button, sized to sit inside the field. Here it copies a link.

import { Check, Copy } from "@lucide/svelte"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "$lib/components/keyframery/input-group"

let copied = $state(false)

function setCopied(next: typeof copied | ((previous: typeof copied) => typeof copied)) {
  copied = typeof next === "function" ? next(copied) : next
}

const link = "https://cal.example/ines/30min"
</script>

<InputGroup class="max-w-[340px]">
  <InputGroupInput aria-label="Booking link" readOnly value={link} />
  <InputGroupAddon align="inline-end">
    <InputGroupButton size="icon-xs" aria-label={copied ? "Copied" : "Copy link"} onclick={() => {
            navigator.clipboard?.writeText(link)
            setCopied(true)
          }}>
      {#if copied}
        <Check />
      {:else}
        <Copy />
      {/if}
    </InputGroupButton>
  </InputGroupAddon>
</InputGroup>
