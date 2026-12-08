<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import AttachmentAction from "./attachment-action.svelte"

  export type AttachmentRemoveProps = PartProps<ComponentProps<typeof AttachmentAction>>
</script>

<script lang="ts">
  /* The remove action: the attachment leaves, then calls its onRemove. An x unless you give it content. */

  let { children: content, ...rest }: AttachmentRemoveProps = $props()
</script>

<AttachmentAction data-action="remove" aria-label="Remove" {...rest}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m4.5 4.5 7 7m0-7-7 7"></path>
      </svg>
    {/if}
  {/snippet}
</AttachmentAction>
