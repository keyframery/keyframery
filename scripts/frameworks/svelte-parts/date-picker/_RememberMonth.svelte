<script lang="ts">
  import type { PickerContext } from "./context"

  let { shown, month }: { shown: PickerContext["shown"]; month: string } = $props()
  $effect.pre(() => { shown.current = month })
</script>
