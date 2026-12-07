<script lang="ts">
  /* Render the guide's headings, paragraphs and numbered steps as text. */
  let { body }: { body: string } = $props()
  const blocks = $derived(Array.from(body.matchAll(/<(h2|p|ol)>([\s\S]*?)<\/\1>/gi)))
  const text = (value: string) => value.replace(/<[^>]*>/g, "")
</script>

<div lang="en" dir="auto" class="max-w-[70ch] space-y-3 pt-5 text-[14px] leading-relaxed">
  {#each blocks as [, tag, value]}
    {#if tag === "h2"}
      <h2 class="pt-1 text-[16px] font-semibold tracking-tight">{text(value)}</h2>
    {:else if tag === "ol"}
      <ol class="list-decimal space-y-2 ps-5">
        {#each value.matchAll(/<li>([\s\S]*?)<\/li>/gi) as [, step]}<li>{text(step)}</li>{/each}
      </ol>
    {:else}
      <p>{text(value)}</p>
    {/if}
  {:else}
    <p>{text(body)}</p>
  {/each}
</div>
