"use client"

import { ArrowLeft, ArrowUpRight, ChevronRight, BookOpen, CalendarDays, CircleHelp, CreditCard, FileText, MessageCircle, ThumbsDown, ThumbsUp } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { cn } from "@/lib/utils"

import type { HelpArticle } from "./data"
import { FaqAnswers } from "./faq"
import { date } from "./format"
import { ContactSupport } from "./help-contact"
import { HelpSearch, matchesHelp, TopicButtons } from "./help-topics"
import { translate, useLanguage, useT } from "./i18n"
import { icon, PageHeader, pageStack } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { useStore } from "./store"

const topicIcons = { "getting-started": BookOpen, scheduling: CalendarDays, "account-billing": CreditCard }

const helpPath = (publicPage: boolean) => publicPage ? "/front/help-center" : "/help-center"
const articlePath = (article: HelpArticle, publicPage: boolean) => `${helpPath(publicPage)}/${encodeURIComponent(publicPage ? article.slug : article.id)}`

export function HelpCenterPage({ publicPage = false }: { publicPage?: boolean }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const query = router.query.get("q") ?? ""
  const topic = router.query.get("topic")
  const groups = state.helpCategories
    .filter(({ id }) => !topic || topic === id)
    .map((category) => ({
      category,
      articles: state.articles.filter((article) => article.published && article.categoryId === category.id
        && matchesHelp(query, article.title, article.summary, category.name, article.body)),
    }))
    .filter(({ articles }) => articles.length)

  return (
    <div className={cn(pageStack, publicPage && "gap-10 sm:gap-12")}>
      <div className={cn("flex flex-col gap-5 rounded-[18px] border border-border bg-muted/35 px-5 py-6 sm:p-8", publicPage && "sm:p-10")}>
        {publicPage ? (
          <div>
            <h1 data-page-heading tabIndex={-1} className="text-4xl font-semibold tracking-tight outline-none sm:text-5xl">{t("Help center")}</h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">{t("Set up your clinic, connect your calendars and manage your Larkspur account.")}</p>
          </div>
        ) : (
          <PageHeader title={t("Help center")} description={t("Guides for setting up and running your clinic workspace.")}
            actions={<Button render={<a {...linkProps(router, "/faq")} />}><CircleHelp {...icon} />{t("FAQ")}</Button>} />
        )}
        <HelpSearch label={t("Search articles")} value={query} onChange={(q) => router.setQuery({ q })} />
      </div>
      <section aria-labelledby="fd-help-topics" className="flex flex-col gap-4">
        <h2 id="fd-help-topics" className="text-lg font-semibold tracking-tight sm:text-xl">{t("Browse by topic")}</h2>
        <TopicButtons topics={state.helpCategories} selected={topic} />
        {groups.length ? (
          <div className={cn("grid gap-3 sm:grid-cols-2 xl:grid-cols-3", groups.length === 1 && "sm:grid-cols-1 xl:grid-cols-1")}>
            {groups.map(({ category, articles }) => {
              const TopicIcon = topicIcons[category.id as keyof typeof topicIcons] ?? BookOpen
              return (
                <Card key={category.id} className="gap-4 p-4 sm:p-5">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-muted"><TopicIcon {...icon} /></span>
                    <h3 className="text-[15px] font-semibold tracking-tight">{translate(language, category.name)}</h3>
                  </div>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{translate(language, category.description)}</p>
                  <ul className="divide-y divide-border border-t border-border">
                    {articles.map((article) => <ArticleLink key={article.id} article={article} publicPage={publicPage} showSummary={groups.length === 1} />)}
                  </ul>
                </Card>
              )
            })}
          </div>
        ) : (
          <Empty className="min-h-52 rounded-xl border border-dashed border-border">
            <EmptyHeader>
              <EmptyMedia variant="icon"><FileText {...icon} /></EmptyMedia>
              <EmptyTitle>{t("No matching articles")}</EmptyTitle>
            </EmptyHeader>
            <Button onClick={() => router.setQuery({ q: null, topic: null })}>{t("Clear filters")}</Button>
          </Empty>
        )}
      </section>
      {publicPage && (
        <section className="flex flex-col gap-3" aria-labelledby="fd-help-questions">
          <h2 id="fd-help-questions" className="text-xl font-semibold tracking-tight">{t("Frequently asked questions")}</h2>
          <FaqAnswers questions={state.faqs} />
        </section>
      )}
      <section aria-labelledby="fd-help-contact" className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/30 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-background"><MessageCircle {...icon} /></span>
          <div>
            <h2 id="fd-help-contact" className="text-sm font-semibold">{t("Still need help?")}</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">{t("Tell us what you are trying to do and where you got stuck.")}</p>
          </div>
        </div>
        <ContactSupport publicPage={publicPage} />
      </section>
    </div>
  )
}

function ArticleLink({ article, publicPage, showSummary = false }: { article: HelpArticle; publicPage: boolean; showSummary?: boolean }) {
  const router = useRouter()
  return (
    <li>
      <Button
        variant="ghost"
        className="h-auto min-h-10 w-full justify-between gap-3 rounded-md bg-none! px-1 py-2.5 text-start whitespace-normal shadow-none!"
        render={<a {...linkProps(router, articlePath(article, publicPage))} />}
      >
        <span className="min-w-0" lang="en" dir="auto">
          <span className="block break-words font-medium">{article.title}</span>
          {showSummary && <span className="mt-1 block text-[12px] leading-relaxed text-muted-foreground">{article.summary}</span>}
        </span>
        <ArrowUpRight {...icon} className="shrink-0 text-muted-foreground rtl:-scale-x-100" />
      </Button>
    </li>
  )
}

export function HelpArticlePage({ id, publicPage = false }: { id: string; publicPage?: boolean }) {
  const readerLanguage = useLanguage()
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const article = state.articles.find((row) => row.published && (row.id === id || row.slug === id))
  const back = { to: helpPath(publicPage), label: t("Back to help center") }
  if (!article) return <PageHeader title={t("Page not found")} description={t("This help article may have moved or been removed.")} back={back} />

  const category = state.helpCategories.find((row) => row.id === article.categoryId)
  const related = state.articles.filter((row) => row.published && row.categoryId === article.categoryId && row.id !== article.id)
  const vote = state.articleVotes[article.id]
  return (
    <div className={cn(pageStack, "mx-auto w-full max-w-5xl")}>
      {publicPage ? (
        <nav aria-label={t("Breadcrumb")}>
          <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
            <li><a {...linkProps(router, back.to)} className="rounded-[4px] font-medium text-foreground outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">{t("Help center")}</a></li>
            <li aria-hidden><ChevronRight size={14} strokeWidth={1.75} className="rtl:-scale-x-100" /></li>
            <li aria-current="page" lang={language === "en" ? undefined : "en"} className="truncate">{article.title}</li>
          </ol>
        </nav>
      ) : (
        <nav aria-label={t("Help center")}>
          <Button variant="ghost" className="px-0 hover:bg-transparent" render={<a {...linkProps(router, back.to)} />}>
            <ArrowLeft {...icon} className="rtl:-scale-x-100" />{back.label}
          </Button>
        </nav>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_16rem]">
        <article className="min-w-0 rounded-[16px] border border-border bg-card p-5 sm:p-8">
          <header className="border-b border-border pb-5">
            {category && <p className="mb-2 text-[13px] font-medium text-muted-foreground">{translate(language, category.name)}</p>}
            <h1 data-page-heading tabIndex={-1} lang="en" dir="auto" className="text-3xl font-semibold tracking-tight outline-none">{article.title}</h1>
            <p lang="en" dir="auto" className="mt-3 text-[14px] leading-relaxed text-muted-foreground">{article.summary}</p>
            <time dateTime={article.updatedAt} className="mt-3 block text-xs text-muted-foreground"><bdi>{date(article.updatedAt, readerLanguage)}</bdi></time>
          </header>
          <ArticleBody body={article.body} />
          <footer className="mt-7 border-t border-border pt-5">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("Was this article helpful?")}>
              <p className="me-1 text-sm font-medium">{t("Was this article helpful?")}</p>
              <div className="flex shrink-0 gap-2">
                <Button aria-pressed={vote === true} variant={vote === true ? "primary" : "default"} onClick={() => actions.voteOnArticle(article.id, true)}>
                  <ThumbsUp {...icon} />{t("Yes")}
                </Button>
                <Button aria-pressed={vote === false} variant={vote === false ? "primary" : "default"} onClick={() => actions.voteOnArticle(article.id, false)}>
                  <ThumbsDown {...icon} />{t("No")}
                </Button>
              </div>
            </div>
            <p role="status" className="mt-3 min-h-5 text-[13px] text-muted-foreground">{vote !== undefined && t("Thanks for your feedback.")}</p>
          </footer>
        </article>
        <aside className="flex min-w-0 flex-col gap-3">
          {!!related.length && (
            <Card className="gap-3 p-4">
              <h2 className="text-sm font-semibold">{t("Related articles")}</h2>
              <ul className="divide-y divide-border">
                {related.map((row) => <ArticleLink key={row.id} article={row} publicPage={publicPage} />)}
              </ul>
            </Card>
          )}
          <Card className="items-start gap-3 p-4">
            <h2 className="text-sm font-semibold">{t("Still need help?")}</h2>
            <ContactSupport publicPage={publicPage} />
          </Card>
        </aside>
      </div>
    </div>
  )
}

// Render the guide's headings, paragraphs and numbered steps as React text.
function ArticleBody({ body }: { body: string }) {
  const blocks = Array.from(body.matchAll(/<(h2|p|ol)>([\s\S]*?)<\/\1>/gi))
  const text = (value: string) => value.replace(/<[^>]*>/g, "")
  return (
    <div lang="en" dir="auto" className="max-w-[70ch] space-y-3 pt-5 text-[14px] leading-relaxed">
      {blocks.length ? blocks.map(([, tag, value], index) => {
        const key = `${tag}-${index}`
        if (tag === "h2") return <h2 key={key} className="pt-1 text-[16px] font-semibold tracking-tight">{text(value)}</h2>
        if (tag === "ol") return <ol key={key} className="list-decimal space-y-2 ps-5">{Array.from(value.matchAll(/<li>([\s\S]*?)<\/li>/gi)).map(([item, step]) => <li key={item}>{text(step)}</li>)}</ol>
        return <p key={key}>{text(value)}</p>
      }) : <p>{text(body)}</p>}
    </div>
  )
}

export const helpCenterRoutes: RouteDef[] = [
  { pattern: "/help-center", title: "Help center", render: () => <HelpCenterPage /> },
  {
    pattern: "/help-center/:id", title: "Article",
    crumbs: () => [{ label: "Help center", to: "/help-center" }, { label: "Article" }],
    render: ({ params }) => <HelpArticlePage key={params.id} id={params.id} />,
  },
]
