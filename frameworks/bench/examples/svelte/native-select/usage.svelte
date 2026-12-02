<script lang="ts">
import { NativeSelect, NativeSelectOption } from "$lib/components/keyframery/native-select"
</script>

<NativeSelect aria-label="Status" defaultValue="todo">
  <NativeSelectOption value="todo">To do</NativeSelectOption>
  <NativeSelectOption value="doing">In progress</NativeSelectOption>
  <NativeSelectOption value="done">Done</NativeSelectOption>
</NativeSelect>
