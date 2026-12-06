<script lang="ts">
  import { BookOpen, CalendarDays, CircleHelp, CreditCard, FileText, MessageCircle } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card } from "$lib/components/keyframery/card"
  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { cn } from "$lib/utils"

  import FaqAnswers from "./faq-answers.svelte"
  import ArticleLink from "./help-article-link.svelte"
  import ContactSupport from "./help-contact.svelte"
  import HelpSearch from "./help-search.svelte"
  import TopicButtons from "./help-topics.svelte"
  import { matchesHelp } from "./help-topics"
  import { translate, useLanguage, useT } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { publicPage = false }: { publicPage?: boolean } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const topicIcons = { "getting-started": BookOpen, scheduling: CalendarDays, "account-billing": CreditCard }
  const query = $derived(router.query.get("q") ?? "")
  const topic = $derived(router.query.get("topic"))
  const groups = $derived(store.state.helpCategories
    .filter(({ id }) => !topic || topic === id)
    .map((category) => ({
      category,
      articles: store.state.articles.filter((article) => article.published && article.categoryId === category.id
        && matchesHelp(query, article.title, article.summary, category.name, article.body)),
    }))
    .filter(({ articles }) => articles.length))
</script>

<div class={cn(pageStack, publicPage && "gap-10 sm:gap-12")}>
  <div class={cn("flex flex-col gap-5 rounded-[18px] border border-border bg-muted/35 px-5 py-6 sm:p-8", publicPage && "sm:p-10")}>
    {#if publicPage}
      <div>
        <h1 data-page-heading tabindex="-1" class="text-4xl font-semibold tracking-tight outline-none sm:text-5xl">{t("Help center")}</h1>
        <p class="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">{t("Set up your clinic, connect your calendars and manage your Larkspur account.")}</p>
      </div>
    {:else}
      <PageHeader title={t("Help center")} description={t("Guides for setting up and running your clinic workspace.")}>
        {#snippet actions()}<LinkButton link={linkProps(router, "/faq")}><CircleHelp {...icon} />{t("FAQ")}</LinkButton>{/snippet}
      </PageHeader>
    {/if}
    <HelpSearch label={t("Search articles")} value={query} onChange={(q) => router.setQuery({ q })} />
  </div>
  <section aria-labelledby="fd-help-topics" class="flex flex-col gap-4">
    <h2 id="fd-help-topics" class="text-lg font-semibold tracking-tight sm:text-xl">{t("Browse by topic")}</h2>
    <TopicButtons topics={store.state.helpCategories} selected={topic} />
    {#if groups.length}
      <div class={cn("grid gap-3 sm:grid-cols-2 xl:grid-cols-3", groups.length === 1 && "sm:grid-cols-1 xl:grid-cols-1")}>
        {#each groups as { category, articles } (category.id)}
          {@const TopicIcon = topicIcons[category.id as keyof typeof topicIcons] ?? BookOpen}
          <Card class="gap-4 p-4 sm:p-5">
            <div class="flex items-center gap-2.5">
              <span class="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-muted"><TopicIcon {...icon} /></span>
              <h3 class="text-[15px] font-semibold tracking-tight">{translate(language(), category.name)}</h3>
            </div>
            <p class="text-[13px] leading-relaxed text-muted-foreground">{translate(language(), category.description)}</p>
            <ul class="divide-y divide-border border-t border-border">
              {#each articles as article (article.id)}<ArticleLink {article} {publicPage} showSummary={groups.length === 1} />{/each}
            </ul>
          </Card>
        {/each}
      </div>
    {:else}
      <Empty class="min-h-52 rounded-xl border border-dashed border-border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText {...icon} /></EmptyMedia>
          <EmptyTitle>{t("No matching articles")}</EmptyTitle>
        </EmptyHeader>
        <Button onclick={() => router.setQuery({ q: null, topic: null })}>{t("Clear filters")}</Button>
      </Empty>
    {/if}
  </section>
  {#if publicPage}
    <section class="flex flex-col gap-3" aria-labelledby="fd-help-questions">
      <h2 id="fd-help-questions" class="text-xl font-semibold tracking-tight">{t("Frequently asked questions")}</h2>
      <FaqAnswers questions={store.state.faqs} />
    </section>
  {/if}
  <section aria-labelledby="fd-help-contact" class="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/30 p-4 sm:p-5">
    <div class="flex items-center gap-3">
      <span class="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-background"><MessageCircle {...icon} /></span>
      <div>
        <h2 id="fd-help-contact" class="text-sm font-semibold">{t("Still need help?")}</h2>
        <p class="mt-1 text-[13px] text-muted-foreground">{t("Tell us what you are trying to do and where you got stuck.")}</p>
      </div>
    </div>
    <ContactSupport {publicPage} />
  </section>
</div>
