<script module lang="ts">
  import { CodeBlock, CodeBlockContent } from "$lib/components/keyframery/code-block"

  export type ToolCallValueProps = { value: unknown; class?: string }
</script>

<script lang="ts">
  /* A value as a small code block: objects as pretty JSON, strings as they are. */

  import { serialize } from "$lib/components/keyframery/core/tool-call-core"
  import { cn } from "$lib/utils"

  let { class: className, value }: ToolCallValueProps = $props()

  const code = $derived(serialize(value))
</script>

<CodeBlock
  {code}
  language={typeof value === 'string' ? 'text' : 'json'}
  wrap
  size="sm"
  class={cn('shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]', className)}
>
  <CodeBlockContent class="max-h-[var(--tool-call-code-height,220px)]" />
</CodeBlock>
