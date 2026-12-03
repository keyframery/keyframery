<script setup lang="ts">
import { computed, mergeProps } from "vue"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent } from "@/components/keyframery/card"
import { cn } from "@/lib/utils"
import { AppearanceSections } from "../appearance"
import { PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import Account from "./Account.vue"
import Billing from "./Billing.vue"
import Notifications from "./Notifications.vue"
import StoreDetails from "./StoreDetails.vue"
import Team from "./Team.vue"
import { SETTINGS_SECTIONS } from "./sections"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ section: string }>()
const router = useRouter()
const current = computed(() => SETTINGS_SECTIONS.find((section) => section.to === (props.section ? "/settings/" + props.section : "/settings")) ?? SETTINGS_SECTIONS[0])
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Settings" :description="current.hint" />
    <div class="flex flex-col gap-[var(--br-section)]">
      <!-- The sidebar lists these sections on wide screens; below that, a row of them sits here. -->
      <nav aria-label="Settings sections" class="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:hidden">
        <Button
          v-for="s in SETTINGS_SECTIONS"
          :key="s.to"
          variant="ghost"
          :aria-current="s === current ? 'page' : undefined"
          :class="cn('shrink-0 justify-start', s === current && 'bg-accent text-accent-foreground')"
        >
          <template #render="{ props: anchorProps }">
            <a v-bind="mergeProps(anchorProps, linkProps(router, s.to))">
              {{ s.label }}
            </a>
          </template>
        </Button>
      </nav>
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <StoreDetails v-if="current.to === '/settings'" />
        <Account v-if="current.to === '/settings/account'" />
        <template v-if="current.to === '/settings/appearance'">
          <div class="grid gap-[var(--br-gap)] xl:grid-cols-2 xl:items-start">
            <Card>
              <CardContent>
                <AppearanceSections group="look" class="[&>*:first-child]:pt-0 [&>*:last-child]:pb-0" />
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <AppearanceSections group="motion" class="[&>*:first-child]:pt-0 [&>*:last-child]:pb-0" />
              </CardContent>
            </Card>
          </div>
        </template>
        <Notifications v-if="current.to === '/settings/notifications'" />
        <Team v-if="current.to === '/settings/team'" />
        <Billing v-if="current.to === '/settings/billing'" />
      </div>
    </div>
  </div>
</template>
