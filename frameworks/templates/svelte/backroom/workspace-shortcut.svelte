<script lang="ts">
  import { useShortcutHint } from "@ui-sdk/svelte/shortcuts"

  import { MenuShortcut } from "$lib/components/keyframery/menu"

  /* Radio items take no shortcut, so the switcher shows its hint. */
  let { keys }: { keys: string } = $props()
  const hint = useShortcutHint(() => keys)
</script>

<MenuShortcut aria-hidden="true">{hint.text}</MenuShortcut>
