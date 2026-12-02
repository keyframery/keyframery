<script lang="ts">
// Basic
// Buttons inside join into one strip, and one highlight glides between them under the pointer or keyboard focus.

import { Minus, Plus } from "@lucide/svelte"
import { Button } from "$lib/components/keyframery/button"
import { ButtonGroup, ButtonGroupText } from "$lib/components/keyframery/button-group"
</script>

<ButtonGroup aria-label="Guests">
  <Button size="icon" aria-label="One fewer guest">
    <Minus />
  </Button>
  <ButtonGroupText class="w-20 justify-center tabular-nums">2 guests</ButtonGroupText>
  <Button size="icon" aria-label="One more guest">
    <Plus />
  </Button>
</ButtonGroup>
