<script lang="ts">
  import { Download, Paperclip } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"

  import type { Attachment } from "./data"
  import { useFileSize } from "./files-strings"
  import { useT } from "./i18n"
  import { icon } from "./kit"

  let { files }: { files: Attachment[] } = $props()
  const t = useT()
  const formatFileSize = useFileSize()
</script>

{#if files.length}
  <ul class="flex flex-wrap gap-2">
    {#each files as file (file.id)}
      {@const url = file.url && /^(data:|blob:)/i.test(file.url) ? file.url : undefined}
      <li class="min-w-0 max-w-full">
        {#if url}
          <Button size="sm" class="max-w-full gap-2 px-2.5" aria-label={t("Download file") + ": " + file.name}>
            {#snippet render({ props, children, state })}
              <a {...props} href={url} download={file.name}>{@render children?.(state)}</a>
            {/snippet}
            <Download {...icon} />
            <span class="truncate" dir="auto">{file.name}</span>
            <bdi class="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</bdi>
          </Button>
        {:else}
          <span class="inline-flex max-w-full items-center gap-2 text-xs text-muted-foreground">
            <Paperclip {...icon} /><span class="truncate" dir="auto">{file.name}</span><bdi>{formatFileSize(file.size)}</bdi>
          </span>
        {/if}
      </li>
    {/each}
  </ul>
{/if}
