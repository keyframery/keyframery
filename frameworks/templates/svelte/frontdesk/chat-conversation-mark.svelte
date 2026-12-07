<script lang="ts">
  import { Hash, LockKeyhole } from "@lucide/svelte"
  import { cn } from "$lib/utils"

  import { isChannel } from "./chat-data"
  import type { Conversation } from "./data"
  import { useT } from "./i18n"
  import { icon, PersonAvatar } from "./kit"
  import { me, useStore } from "./store.svelte"

  let { conversation, large = false }: { conversation: Conversation; large?: boolean } = $props()
  const store = useStore()
  const t = useT()
  const memberId = $derived(me(store.state)?.id)
</script>

{#if isChannel(conversation)}
  {@const Glyph = conversation.private ? LockKeyhole : Hash}
  <span title={conversation.private ? t("Private channel") : undefined} class={cn("grid shrink-0 place-items-center text-muted-foreground", large ? "size-9 rounded-[10px] bg-accent text-foreground" : "size-5")}>
    <Glyph {...icon} />
  </span>
{:else}
  <PersonAvatar person={store.state.team.find((person) => person.id !== memberId && conversation.memberIds.includes(person.id))} size={large ? "md" : "sm"} />
{/if}
