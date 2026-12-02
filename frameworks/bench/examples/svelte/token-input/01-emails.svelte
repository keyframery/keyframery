<!-- Emails as tokens. A typed address becomes a token when followed by a space or comma. -->
<script lang="ts">
  import { TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenRemove, type TokenInputValue } from "$lib/components/keyframery/token-input"

  type Segment = TokenInputValue[number]
  const email = (address: string): Segment => ({ type: "email", value: address, label: address })

  function tokenize(value: TokenInputValue): TokenInputValue {
    const out: Segment[] = []
    for (const segment of value) {
      if (typeof segment !== "string") {
        out.push(segment)
        continue
      }
      segment.split(/([^\s,;]+@[^\s,;]+\.[a-z]{2,})[\s,;]+/i).forEach((part, i) => {
        if (i % 2) out.push(email(part))
        else if (part) out.push(part)
      })
    }
    return out
  }

  let value = $state<TokenInputValue>([email("maya@example.com")])

  function updateValue(next: TokenInputValue) {
    // Apply the transformed value after the Svelte adapter commits this edit.
    queueMicrotask(() => { value = tokenize(next) })
  }
</script>

<div class="w-full max-w-[360px]">
  <TokenInput value={value} onValueChange={updateValue}>
    {#snippet token(token)}
      <TokenInputToken>
        {token.label}<TokenInputTokenRemove />
      </TokenInputToken>
    {/snippet}
    <TokenInputEditor aria-label="Invite" placeholder="Add emails, separated by commas" />
  </TokenInput>
</div>
