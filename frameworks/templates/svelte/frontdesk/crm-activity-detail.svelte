<script lang="ts">
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import { activitiesPath, activityContext, recordUrl } from "./crm-activity"
  import ActivityType from "./crm-activity-type.svelte"
  import { fill } from "./crm-strings"
  import { ErrorPage } from "./errors"
  import { count, when } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const t = useT()
  const language = useLanguage()
  let activity = $derived(store.state.activities.find((row) => row.id === id))
</script>

{#snippet heading(text: string)}
  <CardTitle>
    {#snippet render({ props })}<h2 {...props}>{text}</h2>{/snippet}
  </CardTitle>
{/snippet}

{#if !activity}
  <ErrorPage code="404" />
{:else}
  {@const row = activity}
  {@const { company, contact, deal, owner } = activityContext(store.state, row)}
  <div class={pageStack}>
    <PageHeader back={{ to: activitiesPath, label: t("Activities") }}>
      {#snippet title()}<bdi>{row.title}</bdi>{/snippet}
      {#snippet description()}<time datetime={row.createdAt}>{when(row.createdAt, language())} UTC</time>{/snippet}
      {#snippet badges()}<ActivityType type={row.type} />{/snippet}
    </PageHeader>
    <div class="grid min-w-0 gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader>{@render heading(t("Activity"))}</CardHeader>
        <CardContent class="space-y-4">
          <p class="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{row.body || t("No notes recorded.")}</p>
          {#if owner}
            <div class="flex items-center gap-2 border-t border-border pt-4">
              <PersonAvatar person={owner} size="md" />
              <div class="text-[13px]"><div class="font-medium">{owner.name}</div><div class="text-xs text-muted-foreground">{t("Logged by")}</div></div>
            </div>
          {/if}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>{@render heading(t("Related records"))}</CardHeader>
        <CardContent>
          <dl class="divide-y divide-border text-[13px]">
            {#each [
              [t("Company"), company?.name, company && recordUrl("companies", company.id)],
              [t("Contact"), contact?.name, contact && recordUrl("contacts", contact.id)],
              [t("Deal"), deal?.name, deal && recordUrl("deals", deal.id)],
              ...(row.duration ? [[t("Duration"), fill(t("{minutes} min"), { minutes: count(row.duration, language()) }), undefined]] : []),
            ] as [label, value, to] (label)}
              <div class="grid grid-cols-[minmax(5rem,1fr)_minmax(0,2fr)] items-baseline gap-2 py-2.5 first:pt-0 last:pb-0">
                <dt class="text-muted-foreground">{label}</dt>
                <dd class="break-words">
                  {#if to && value}<InlineLink {to} class="whitespace-normal text-start">{value}</InlineLink>{:else}{value ?? "—"}{/if}
                </dd>
              </div>
            {/each}
          </dl>
        </CardContent>
      </Card>
    </div>
  </div>
{/if}
