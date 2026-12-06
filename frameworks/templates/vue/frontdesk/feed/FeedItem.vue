<script setup lang="ts">
import { ArrowUpRight, Ellipsis, MessageSquare, Pencil, SmilePlus, Trash2 } from "@lucide/vue"
import { computed, ref } from "vue"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/keyframery/alert-dialog"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent } from "@/components/keyframery/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"

import { feedReactions, type FeedEntry } from "../data"
import { useDashboardFormat } from "../dashboard-widgets"
import { ago, counted, fill } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, InlineLink, PersonAvatar } from "../kit"
import { userProfilePath } from "../profiles/profile-links"
import { linkProps, useRouter } from "../router"
import { can, me, toaster, useStore } from "../store"
import { canManage, feedEntryPath, feedPath, kindName, relatedLabel } from "./feed-model"
import FeedComment from "./FeedComment.vue"
import FeedComposer from "./FeedComposer.vue"

const props = defineProps<{ entry: FeedEntry; expanded?: boolean }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const { number } = useDashboardFormat()
const language = useLanguage()
const member = (id: string) => state.team.find((row) => row.id === id)
const author = computed(() => member(props.entry.authorId))
const actor = computed(() => me(state))
const writable = computed(() => can(state, "feed:write"))
const manageable = computed(() => canManage(state, props.entry))
const editing = ref(false)
const deleting = ref(false)
const commenting = ref(false)
const comments = computed(() => (props.expanded ? props.entry.comments : props.entry.comments.slice(-2)).map((comment) => ({ comment, who: member(comment.authorId) })))
const hidden = computed(() => props.entry.comments.length - comments.value.length)
const reactions = computed(() => props.entry.reactions.map((reaction) => ({
  ...reaction,
  mine: !!actor.value && reaction.memberIds.includes(actor.value.id),
  names: reaction.memberIds.map((id) => member(id)?.name).filter(Boolean).join(", "),
})))
const entryLink = computed(() => feedEntryPath(props.entry.id))
function react(emoji: string) {
  try { actions.reactToFeed(props.entry.id, emoji) }
  catch (error) { toaster.error(error instanceof Error ? error.message : t("Could not react to this post.")) }
}
function remove() {
  try {
    actions.deleteFeedEntry(props.entry.id)
    if (props.expanded) router.navigate(feedPath)
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Could not delete this post."))
  }
}
</script>

<template>
  <Card>
    <template #render="{ props: card, children }">
      <article v-bind="card" :aria-label="expanded ? entry.title : undefined" :aria-labelledby="expanded ? undefined : `feed-${entry.id}-title`"><component :is="children" /></article>
    </template>
    <CardContent class="flex flex-col gap-3">
      <header class="flex min-w-0 items-start gap-3">
        <PersonAvatar :person="author" size="md" />
        <div class="flex min-w-0 flex-1 flex-col">
          <p class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
            <InlineLink v-if="author" :to="userProfilePath(author.id)">{{ author.name }}</InlineLink>
            <span v-else class="font-semibold">{{ t("Former teammate") }}</span>
            <span class="text-muted-foreground">{{ author?.title }}</span>
          </p>
          <p class="flex items-center gap-2 text-[12px] text-muted-foreground">
            <time :datetime="entry.at">{{ ago(entry.at, language) }}</time>
            <Badge variant="outline" class="h-5 px-1.5 text-[11px]">{{ t(kindName[entry.kind]) }}</Badge>
          </p>
        </div>
        <Menu v-if="manageable">
          <MenuTrigger :aria-label="t('Post actions')">
            <template #render="{ props }"><Button v-bind="props" size="icon-sm" variant="ghost"><Ellipsis v-bind="icon" /></Button></template>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem value="edit" @click="editing = true"><Pencil v-bind="icon" />{{ t("Edit post") }}</MenuItem>
            <MenuItem value="delete" destructive @click="deleting = true"><Trash2 v-bind="icon" />{{ t("Delete post") }}</MenuItem>
          </MenuContent>
        </Menu>
      </header>
      <div class="flex min-w-0 flex-col gap-1">
        <h3 v-if="!expanded" :id="`feed-${entry.id}-title`" class="text-[15px] leading-snug font-semibold text-pretty" dir="auto">
          <a v-bind="linkProps(router, entryLink)" class="hover:underline underline-offset-4 decoration-foreground/30">{{ entry.title }}</a>
        </h3>
        <p class="max-w-[68ch] text-[14px] leading-relaxed whitespace-pre-line text-pretty" dir="auto">{{ entry.body }}</p>
        <a v-if="entry.to && router.canOpen(entry.to)" v-bind="linkProps(router, entry.to)" class="mt-1 inline-flex w-fit items-center gap-1 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
          {{ t(relatedLabel(entry.to)) }}<ArrowUpRight v-bind="icon" class="size-3.5 rtl:-scale-x-100" />
        </a>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <Button v-for="reaction in reactions" :key="reaction.emoji" size="sm" variant="ghost" :disabled="!writable"
          :aria-pressed="reaction.mine" :title="reaction.names"
          :aria-label="fill(t('{emoji} reactions: {count}'), { emoji: reaction.emoji, count: number(reaction.memberIds.length) })"
          class="h-7 gap-1 rounded-full px-2.5 tabular-nums shadow-[0_0_0_1px_var(--border)]"
          :class="reaction.mine && 'bg-[color-mix(in_oklab,var(--chart-1)_14%,transparent)] shadow-[0_0_0_1px_color-mix(in_oklab,var(--chart-1)_45%,transparent)]'"
          @click="react(reaction.emoji)">
          <span aria-hidden="true">{{ reaction.emoji }}</span>{{ number(reaction.memberIds.length) }}
        </Button>
        <Menu v-if="writable">
          <MenuTrigger :aria-label="t('Add a reaction')">
            <template #render="{ props }"><Button v-bind="props" variant="ghost" size="icon-sm" class="size-7 rounded-full"><SmilePlus v-bind="icon" /></Button></template>
          </MenuTrigger>
          <MenuContent align="start" class="min-w-0">
            <div class="flex gap-0.5 p-0.5">
              <MenuItem v-for="emoji in feedReactions" :key="emoji" :value="emoji" :aria-label="fill(t('React with {emoji}'), { emoji })"
                class="justify-center px-2 text-[16px]" @click="react(emoji)">{{ emoji }}</MenuItem>
            </div>
          </MenuContent>
        </Menu>
        <span v-if="!expanded" class="ms-auto flex items-center gap-3">
          <a v-if="entry.comments.length" v-bind="linkProps(router, entryLink)" class="text-[13px] text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
            {{ counted(t, entry.comments.length, "{count} comment", "{count} comments") }}
          </a>
          <Button v-if="writable" size="sm" variant="ghost" :aria-expanded="commenting" @click="commenting = !commenting">
            <MessageSquare v-bind="icon" class="size-3.5" />{{ t("Comment") }}
          </Button>
        </span>
      </div>
      <section v-if="comments.length || (writable && (expanded || commenting))" :aria-label="t('Comments')" class="flex flex-col gap-3 border-t border-border pt-3">
        <InlineLink v-if="hidden" :to="entryLink" class="self-start text-[13px] font-medium">{{ counted(t, hidden, "Show {count} earlier comment", "Show {count} earlier comments") }}</InlineLink>
        <ol v-if="comments.length" class="flex flex-col gap-3">
          <li v-for="{ comment, who } in comments" :key="comment.id" class="flex min-w-0 items-start gap-2.5">
            <PersonAvatar :person="who" />
            <div class="min-w-0 flex-1 rounded-[10px] bg-muted/60 px-3 py-2 text-[13px]">
              <p class="flex flex-wrap items-baseline gap-x-2">
                <InlineLink v-if="who" :to="userProfilePath(who.id)">{{ who.name }}</InlineLink>
                <span v-else class="font-semibold">{{ t("Former teammate") }}</span>
                <time :datetime="comment.at" class="text-[12px] text-muted-foreground">{{ ago(comment.at, language) }}</time>
              </p>
              <p class="mt-0.5 whitespace-pre-line text-pretty" dir="auto">{{ comment.body }}</p>
            </div>
          </li>
        </ol>
        <FeedComment v-if="writable && (expanded || commenting)" :entry="entry" :auto-focus="commenting" />
      </section>
    </CardContent>
    <Dialog v-if="editing" open @open-change="(open: boolean) => { if (!open) editing = false }">
      <DialogBackdrop />
      <DialogContent class="[--dialog-width:520px]">
        <FeedComposer :entry="entry" @saved="editing = false">
          <template #heading>
            <DialogHeader><DialogTitle>{{ t("Edit post") }}</DialogTitle><DialogDescription>{{ t("Changes show for everyone who follows the feed.") }}</DialogDescription></DialogHeader>
          </template>
          <template #footer>
            <DialogFooter>
              <DialogClose>
                <template #render="{ props }"><Button v-bind="props" variant="ghost">{{ t("Cancel") }}</Button></template>
              </DialogClose>
              <Button type="submit" variant="primary">{{ t("Save") }}</Button>
            </DialogFooter>
          </template>
        </FeedComposer>
      </DialogContent>
    </Dialog>
    <AlertDialog v-model:open="deleting">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t("Delete this post?") }}</AlertDialogTitle>
          <AlertDialogDescription>{{ entry.authorId === actor?.id ? t("The post and its comments are removed for everyone.") : fill(t("You’re deleting a post by {name}. It and its comments are removed for everyone."), { name: author?.name ?? t("Former teammate") }) }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <AlertDialogClose variant="destructive" :data-agent-confirm="`Deletes the feed post “${entry.title}” and its comments`" @click="remove">{{ t("Delete post") }}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Card>
</template>
