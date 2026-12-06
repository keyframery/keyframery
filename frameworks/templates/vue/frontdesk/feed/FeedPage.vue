<script setup lang="ts">
import { computed } from "vue"

import { Card, CardContent } from "@/components/keyframery/card"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import { feedKinds, type Member } from "../data"
import { useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import { InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { userProfilePath } from "../profiles/profile-links"
import { useRouter } from "../router"
import { can, useStore } from "../store"
import { Quiet, Section } from "../team-kit"
import { kindName } from "./feed-model"
import FeedComposer from "./FeedComposer.vue"
import FeedItem from "./FeedItem.vue"

const { state } = useStore()
const router = useRouter()
const t = useT()
const format = useDashboardFormat()
const kind = computed(() => feedKinds.find((value) => value === router.query.get("kind")))
const entries = computed(() => state.feed.filter((entry) => !kind.value || entry.kind === kind.value).sort((a, b) => b.at.localeCompare(a.at)))
const week = computed(() => {
  const latest = state.feed.reduce((newest, row) => row.at > newest ? row.at : newest, "")
  return state.feed.filter((entry) => Date.parse(entry.at) > Date.parse(latest) - 7 * 86_400_000)
})
const weekStats = computed(() => [
  ["Post", "Posts", week.value.length],
  ["comment", "Comments", week.value.reduce((n, entry) => n + entry.comments.length, 0)],
  ["reaction", "Reactions", week.value.reduce((n, entry) => n + entry.reactions.reduce((m, reaction) => m + reaction.memberIds.length, 0), 0)],
] as const)
const active = computed(() => {
  const posters = new Map<string, number>()
  for (const entry of state.feed) {
    posters.set(entry.authorId, (posters.get(entry.authorId) ?? 0) + 1)
    for (const comment of entry.comments) posters.set(comment.authorId, (posters.get(comment.authorId) ?? 0) + 1)
  }
  return [...posters].sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([id, n]) => ({ member: state.team.find((row) => row.id === id), n })).filter((row): row is { member: Member; n: number } => !!row.member)
})
function filter(next: unknown) {
  if (typeof next === "string") router.setQuery({ kind: next === "all" ? null : next }, { replace: false })
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Feed')" :description="t('What the team is shipping, closing and celebrating.')" />
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <FeedComposer v-if="can(state, 'feed:write')" />
        <SegmentedControl :aria-label="t('Show')" :value="kind ?? 'all'" class="max-w-full self-start overflow-x-auto" @value-change="filter">
          <SegmentedControlItem value="all">{{ t("All") }}</SegmentedControlItem>
          <SegmentedControlItem v-for="value in feedKinds" :key="value" :value="value">{{ t(kindName[value]) }}</SegmentedControlItem>
        </SegmentedControl>
        <h2 class="sr-only">{{ t("Posts") }}</h2>
        <ol v-if="entries.length" class="flex flex-col gap-[var(--fd-gap)]">
          <li v-for="entry in entries" :key="entry.id"><FeedItem :entry="entry" /></li>
        </ol>
        <Card v-else><CardContent class="py-10 text-center"><Quiet>{{ t("Nothing here yet. Share the first update.") }}</Quiet></CardContent></Card>
      </div>
      <aside class="flex min-w-0 flex-col gap-[var(--fd-gap)] lg:sticky lg:top-4" :aria-label="t('Feed summary')">
        <Section :title="t('This week')">
          <dl class="grid grid-cols-3 gap-3 text-center">
            <div v-for="[one, many, n] in weekStats" :key="many" class="flex flex-col-reverse gap-1">
              <dt class="text-[12px] text-muted-foreground first-letter:uppercase">{{ t(n === 1 ? one : many) }}</dt>
              <dd class="text-[20px] leading-none font-semibold tabular-nums">{{ format.number(n) }}</dd>
            </div>
          </dl>
        </Section>
        <Section :title="t('Most active')">
          <ul class="flex flex-col gap-2.5">
            <li v-for="{ member, n } in active" :key="member.id" class="flex min-w-0 items-center gap-2.5 text-[13px]">
              <PersonAvatar :person="member" />
              <InlineLink :to="userProfilePath(member.id)" class="min-w-0 flex-1 truncate text-start">{{ member.name }}</InlineLink>
              <span class="text-muted-foreground tabular-nums">{{ format.number(n) }}</span>
            </li>
          </ul>
        </Section>
      </aside>
    </div>
  </div>
</template>
