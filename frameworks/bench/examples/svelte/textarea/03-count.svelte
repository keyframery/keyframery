<script lang="ts">
// With a character count
// Pair `maxLength` with a count so people see how much room is left.

import { Textarea } from "$lib/components/keyframery/textarea"

const limit = 160

let bio = $state("")

function setBio(next: typeof bio | ((previous: typeof bio) => typeof bio)) {
  bio = typeof next === "function" ? next(bio) : next
}
</script>

<div class="flex w-full max-w-[320px] flex-col gap-1.5">
  <Textarea aria-label="Bio" value={bio} onValueChange={setBio} maxlength={limit} placeholder="A line or two about you" />
  <span class="self-end text-[12px] text-muted-foreground tabular-nums">{bio.length} / {limit}</span>
</div>
