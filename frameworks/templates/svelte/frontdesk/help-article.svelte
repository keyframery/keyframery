<script lang="ts">
  import { ArrowLeft, ChevronRight, ThumbsDown, ThumbsUp } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card } from "$lib/components/keyframery/card"
  import { cn } from "$lib/utils"

  import { date } from "./format"
  import ArticleBody from "./help-article-body.svelte"
  import ArticleLink from "./help-article-link.svelte"
  import ContactSupport from "./help-contact.svelte"
  import { helpPath } from "./help-topics"
  import { translate, useLanguage, useT } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { id, publicPage = false }: { id: string; publicPage?: boolean } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const article = $derived(store.state.articles.find((row) => row.published && (row.id === id || row.slug === id)))
  const back = $derived({ to: helpPath(publicPage), label: t("Back to help center") })
  const category = $derived(store.state.helpCategories.find((row) => row.id === article?.categoryId))
  const related = $derived(article ? store.state.articles.filter((row) => row.published && row.categoryId === article.categoryId && row.id !== article.id) : [])
  const vote = $derived(article ? store.state.articleVotes[article.id] : undefined)
</script>

{#if article}
  {@const guide = article}
  <div class={cn(pageStack, "mx-auto w-full max-w-5xl")}>
    {#if publicPage}
      <nav aria-label={t("Breadcrumb")}>
        <ol class="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
          <li><a {...linkProps(router, back.to)} class="rounded-[4px] font-medium text-foreground outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">{t("Help center")}</a></li>
          <li aria-hidden="true"><ChevronRight size={14} strokeWidth={1.75} class="rtl:-scale-x-100" /></li>
          <li aria-current="page" lang={language() === "en" ? undefined : "en"} class="truncate">{guide.title}</li>
        </ol>
      </nav>
    {:else}
      <nav aria-label={t("Help center")}>
        <LinkButton variant="ghost" class="px-0 hover:bg-transparent" link={linkProps(router, back.to)}>
          <ArrowLeft {...icon} class="rtl:-scale-x-100" />{back.label}
        </LinkButton>
      </nav>
    {/if}
    <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_16rem]">
      <article lang={language() === "en" ? undefined : "en"} class="min-w-0 rounded-[16px] border border-border bg-card p-5 sm:p-8">
        <header class="border-b border-border pb-5">
          {#if category}<p class="mb-2 text-[13px] font-medium text-muted-foreground">{translate(language(), category.name)}</p>{/if}
          <h1 data-page-heading tabindex="-1" class="text-3xl font-semibold tracking-tight outline-none">{guide.title}</h1>
          <p class="mt-3 text-[14px] leading-relaxed text-muted-foreground">{guide.summary}</p>
          <time datetime={guide.updatedAt} class="mt-3 block text-xs text-muted-foreground"><bdi>{date(guide.updatedAt, language())}</bdi></time>
        </header>
        <ArticleBody body={guide.body} />
        <footer class="mt-7 border-t border-border pt-5">
          <div class="flex flex-wrap items-center gap-2" role="group" aria-label={t("Was this article helpful?")}>
            <p class="me-1 text-sm font-medium">{t("Was this article helpful?")}</p>
            <div class="flex shrink-0 gap-2">
              <Button aria-pressed={vote === true} variant={vote === true ? "primary" : "default"} onclick={() => store.actions.voteOnArticle(guide.id, true)}>
                <ThumbsUp {...icon} />{t("Yes")}
              </Button>
              <Button aria-pressed={vote === false} variant={vote === false ? "primary" : "default"} onclick={() => store.actions.voteOnArticle(guide.id, false)}>
                <ThumbsDown {...icon} />{t("No")}
              </Button>
            </div>
          </div>
          <p role="status" class="mt-3 min-h-5 text-[13px] text-muted-foreground">{#if vote !== undefined}{t("Thanks for your feedback.")}{/if}</p>
        </footer>
      </article>
      <aside class="flex min-w-0 flex-col gap-3">
        {#if related.length}
          <Card class="gap-3 p-4">
            <h2 class="text-sm font-semibold">{t("Related articles")}</h2>
            <ul class="divide-y divide-border">
              {#each related as row (row.id)}<ArticleLink article={row} {publicPage} />{/each}
            </ul>
          </Card>
        {/if}
        <Card class="items-start gap-3 p-4">
          <h2 class="text-sm font-semibold">{t("Still need help?")}</h2>
          <ContactSupport {publicPage} />
        </Card>
      </aside>
    </div>
  </div>
{:else}
  <PageHeader title={t("Page not found")} description={t("This help article may have moved or been removed.")} {back} />
{/if}
