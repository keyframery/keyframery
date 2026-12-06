<script lang="ts">
  import { CircleHelp } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"

  import FaqAnswers from "./faq-answers.svelte"
  import ContactSupport from "./help-contact.svelte"
  import HelpSearch from "./help-search.svelte"
  import TopicButtons from "./help-topics.svelte"
  import { matchesHelp } from "./help-topics"
  import { translate, useLanguage, useT } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  const language = useLanguage()
  const router = useRouter()
  const query = $derived(router.query.get("q") ?? "")
  const topic = $derived(router.query.get("topic"))
  const opened = $derived(router.query.get("question") ?? undefined)
  const groups = $derived(store.state.helpCategories
    .filter(({ id }) => !topic || topic === id)
    .map((category) => ({
      category,
      questions: store.state.faqs.filter((faq) => faq.categoryId === category.id && matchesHelp(query, faq.question, faq.answer, category.name)),
    }))
    .filter(({ questions }) => questions.length))
</script>

<div class={pageStack}>
  <PageHeader title={t("Frequently asked questions")} description={t("Answers about clinic setup, calendar connections and billing.")}
    back={{ to: "/help-center", label: t("Back to help center") }}>
    {#snippet actions()}<ContactSupport />{/snippet}
  </PageHeader>
  <div class="flex flex-col gap-3">
    <HelpSearch label={t("Search questions")} value={query} onChange={(q) => router.setQuery({ q, question: null })} />
    <TopicButtons topics={store.state.helpCategories} selected={topic} />
  </div>
  {#each groups as { category, questions } (category.id)}
    <section class="grid max-w-4xl gap-2.5">
      <h2 class="text-[15px] font-semibold tracking-tight">{translate(language(), category.name)}</h2>
      <FaqAnswers {questions} initialQuestion={opened} />
    </section>
  {:else}
    <Empty class="min-h-52 rounded-xl border border-dashed border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><CircleHelp {...icon} /></EmptyMedia>
        <EmptyTitle>{t("No matching questions")}</EmptyTitle>
      </EmptyHeader>
      <Button onclick={() => router.setQuery({ q: null, topic: null, question: null })}>{t("Clear filters")}</Button>
    </Empty>
  {/each}
</div>
