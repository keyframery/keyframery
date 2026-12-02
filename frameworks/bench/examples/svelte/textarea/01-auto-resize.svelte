<script lang="ts">
// Grows as you type
// `autoResize` makes it as tall as its text. Cap it with a `max-h` class.

import { Textarea } from "$lib/components/keyframery/textarea"
</script>

<Textarea autoResize aria-label="Note" placeholder="Type a few lines…" class="w-full max-w-[320px] max-h-[200px]" />
