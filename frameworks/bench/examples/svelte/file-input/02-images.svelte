<script lang="ts">
// Images only, with limits
// `accept`, `maxSize` and `maxFiles` turn files away before they're added. `onReject` says why.

import { FileInput, FileInputDropzone, FileInputItem, FileInputList, FileInputTrigger } from "$lib/components/keyframery/file-input"

let error = $state<string | null>(null)

function setError(next: typeof error | ((previous: typeof error) => typeof error)) {
  error = typeof next === "function" ? next(error) : next
}
</script>

<FileInput accept="image/*" maxSize={2_000_000} maxFiles={3} multiple onValueChange={() => setError(null)} onReject={(rejected) => setError(`${rejected.length} file${rejected.length === 1 ? " was" : "s were"} turned away: images up to 2 MB only.`)} class="w-full max-w-[360px]">
  <FileInputDropzone>
    <p class="mb-3 text-[13px] text-muted-foreground">PNG or JPEG, up to 2 MB each</p>
    <FileInputTrigger>Choose images</FileInputTrigger>
  </FileInputDropzone>
  {#if error}
    <p class="text-[12px] text-destructive">{error}</p>
  {/if}
  <FileInputList aria-label="Images">
    <FileInputItem />
  </FileInputList>
</FileInput>
