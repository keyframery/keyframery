<script lang="ts">
  import type { ShownMonth } from "./context"

  let { shown, month }: { shown: ShownMonth; month: string } = $props()
  $effect.pre(() => { shown.current = month })
</script>
