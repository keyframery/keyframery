<script lang="ts">
  import { Star } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"

  import type { MailThread } from "./data"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { useStore } from "./store.svelte"

  let { thread }: { thread: MailThread } = $props()
  const t = useT()
  const { actions } = useStore()
</script>

<Button size="icon" variant="ghost" class="shadow-none!" aria-label={t(thread.starred ? "Unstar" : "Star") + ": " + (thread.subject || t("Untitled draft"))} aria-pressed={thread.starred} onclick={() => actions.starMail(thread.id, !thread.starred)}>
  <Star {...icon} class={thread.starred ? "fill-amber-500 text-amber-600 dark:text-amber-400" : "text-muted-foreground"} />
</Button>
