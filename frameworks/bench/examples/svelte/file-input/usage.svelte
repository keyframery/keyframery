<script lang="ts">
import { FileInput, FileInputDropzone, FileInputItem, FileInputList, FileInputTrigger } from "$lib/components/keyframery/file-input"
</script>

<FileInput multiple>
  <FileInputDropzone>
    <FileInputTrigger>Choose files</FileInputTrigger>
  </FileInputDropzone>
  <FileInputList>
    <FileInputItem />
  </FileInputList>
</FileInput>
