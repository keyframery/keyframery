<script lang="ts">
// Speed
// `speed` changes how fast it moves. Click each one and watch the label make way for the spinner.

import { Button } from "$lib/components/keyframery/button"

const wait = () => new Promise((resolve) => setTimeout(resolve, 1400))
</script>

<div class="flex flex-wrap items-center justify-center gap-2">
  <Button speed="fast" onclick={wait}>Fast</Button>
  <Button onclick={wait}>Normal</Button>
  <Button speed="slow" onclick={wait}>Slow</Button>
</div>
