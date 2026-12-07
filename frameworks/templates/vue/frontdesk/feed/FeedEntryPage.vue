<script setup lang="ts">
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"

import { useDashboardFormat } from "../dashboard-widgets"
import { ErrorPage } from "../errors"
import { fill } from "../format"
import { useT } from "../i18n"
import { InlineLink, PageHeader, pageStack } from "../kit"
import { userProfilePath } from "../profiles/profile-links"
import { useStore } from "../store"
import { Fact, Facts, Section } from "../team-kit"
import { feedPath, kindName } from "./feed-model"
import FeedItem from "./FeedItem.vue"

const props = defineProps<{ id: string }>()
const { state } = useStore()
const t = useT()
const format = useDashboardFormat()
const entry = computed(() => state.feed.find((row) => row.id === props.id))
const author = computed(() => state.team.find((member) => member.id === entry.value?.authorId))
const people = computed(() => new Set([
  ...(entry.value?.reactions.flatMap((reaction) => reaction.memberIds) ?? []),
  ...(entry.value?.comments.map((comment) => comment.authorId) ?? []),
]))
</script>

<template>
  <ErrorPage v-if="!entry" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: feedPath, label: t('Feed') }" :title="entry.title" :description="fill(t('Posted by {name}'), { name: author?.name ?? t('Former teammate') })">
      <template #badges><Badge variant="outline">{{ t(kindName[entry.kind]) }}</Badge></template>
    </PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)]">
      <FeedItem :entry="entry" expanded />
      <Section :title="t('Details')">
        <Facts>
          <Fact :label="t('Author')"><InlineLink v-if="author" :to="userProfilePath(author.id)">{{ author.name }}</InlineLink><template v-else>—</template></Fact>
          <Fact :label="t('Kind of post')">{{ t(kindName[entry.kind]) }}</Fact>
          <Fact :label="t('Posted')"><bdi>{{ format.date(entry.at) }}, {{ format.time(entry.at) }}</bdi></Fact>
          <Fact :label="t('Comments')">{{ format.number(entry.comments.length) }}</Fact>
          <Fact :label="t('People involved')">{{ format.number(people.size) }}</Fact>
        </Facts>
      </Section>
    </div>
  </div>
</template>
