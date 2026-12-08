<script lang="ts">
  import { ChevronDown, ChevronUp, Search, X } from "@lucide/svelte"
  import { Button as Key } from "@ui-sdk/svelte/button"
  import { Input } from "$lib/components/keyframery/input"
  import { cn } from "$lib/utils"
  import { RichTextEditorFindBar } from "./index"
  import { iconKey, key, panel, type LabelFor } from "./editor-ui"

  let { labelFor }: { labelFor: LabelFor } = $props()
</script>

<RichTextEditorFindBar class={cn(panel, "kf-editor-find")}>
  {#snippet children({ find })}
    {#if find}
      <div class="kf-editor-find-row">
        <Search size={16} strokeWidth={1.5} aria-hidden="true" />
        <Input name="find" aria-label={labelFor("find", "Find")} placeholder={labelFor("find", "Find")} defaultValue={find.query} />
        <output aria-live="polite" class="kf-editor-match-count">
          {find.query && (find.total
            ? labelFor("matchCount", "{index} of {total}").replace("{index}", String(find.index)).replace("{total}", String(find.total))
            : labelFor("noMatches", "No matches"))}
        </output>
        <Key type="button" class={iconKey} data-editor-action="find-previous" aria-label={labelFor("previousMatch", "Previous match")}>
          <ChevronUp size={16} strokeWidth={1.5} aria-hidden="true" />
        </Key>
        <Key type="button" class={iconKey} data-editor-action="find-next" aria-label={labelFor("nextMatch", "Next match")}>
          <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
        </Key>
        <Key type="button" class={iconKey} data-editor-action="cancel" aria-label={labelFor("closeFind", "Close find")}>
          <X size={16} strokeWidth={1.5} aria-hidden="true" />
        </Key>
      </div>
      <div class="kf-editor-find-row">
        <Input name="replace" aria-label={labelFor("replaceWith", "Replace with")} placeholder={labelFor("replaceWith", "Replace with")} />
        <Key type="button" class={key} data-editor-action="replace">{labelFor("replace", "Replace")}</Key>
        <Key type="button" class={key} data-editor-action="replace-all">{labelFor("replaceAll", "Replace all")}</Key>
      </div>
    {/if}
  {/snippet}
</RichTextEditorFindBar>
