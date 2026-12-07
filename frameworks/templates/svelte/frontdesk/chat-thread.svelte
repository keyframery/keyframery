<script lang="ts">
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"

  import MessageComposer from "./chat-message-composer.svelte"
  import ChatMessages from "./chat-messages.svelte"
  import type { ChatMessage, Conversation } from "./data"
  import { useT } from "./i18n"
  import { useRouter } from "./router.svelte"

  let { conversation, root, label, target, canPost }: {
    conversation: Conversation
    root: ChatMessage
    label: string
    target: string | null
    canPost: boolean
  } = $props()

  const router = useRouter()
  const t = useT()
</script>

<Dialog open onOpenChange={(open) => { if (!open) router.setQuery({ thread: null, message: null }) }}>
  <DialogBackdrop />
  <DialogContent class="flex h-[min(580px,calc(100dvh-32px))] flex-col overflow-hidden [--dialog-padding:0px] [--dialog-width:560px]">
    <DialogHeader class="border-b border-border px-4 py-3 pe-12">
      <DialogTitle>{t("Thread")}</DialogTitle>
      <DialogDescription><bdi>{label}</bdi></DialogDescription>
    </DialogHeader>
    <DialogClose variant="icon" aria-label={t("Close")} class="rtl:right-auto rtl:left-3.5" />
    <ChatMessages {conversation} {root} {target} {canPost} />
    {#if canPost}<MessageComposer {conversation} {label} replyToId={root.id} />{/if}
  </DialogContent>
</Dialog>
