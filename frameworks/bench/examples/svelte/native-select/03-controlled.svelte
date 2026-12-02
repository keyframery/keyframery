<script lang="ts">
// Controlled and invalid
// Pass `value` and `onValueChange` to own the choice, and `invalid` to mark it wrong. A change from code moves like a pick.

import { Button } from "$lib/components/keyframery/button"
import { NativeSelect, NativeSelectOption } from "$lib/components/keyframery/native-select"

let seat = $state("aisle")

function setSeat(next: typeof seat | ((previous: typeof seat) => typeof seat)) {
  seat = typeof next === "function" ? next(seat) : next
}
</script>

<div class="flex flex-col items-start gap-3">
  <NativeSelect aria-label="Seat" value={seat} onValueChange={setSeat} invalid={seat === "exit"}>
    <NativeSelectOption value="window">Window</NativeSelectOption>
    <NativeSelectOption value="aisle">Aisle</NativeSelectOption>
    <NativeSelectOption value="exit">Exit row</NativeSelectOption>
  </NativeSelect>
  <Button size="sm" onclick={() => setSeat("window")}>Pick a window seat</Button>
</div>
