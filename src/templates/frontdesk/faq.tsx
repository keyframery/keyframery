"use client"

import { CircleHelp } from "lucide-react"

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"

import type { Faq } from "./data"
import { ContactSupport } from "./help-contact"
import { HelpSearch, matchesHelp, TopicButtons } from "./help-topics"
import { useLanguage, useT, translate } from "./i18n"
import { icon, PageHeader, pageStack } from "./kit"
import { useRouter, type RouteDef } from "./router"
import { useStore } from "./store"

export function FaqAnswers({ questions, initialQuestion }: { questions: Faq[]; initialQuestion?: string }) {
  const language = useLanguage()
  return (
    <Card lang={language === "en" ? undefined : "en"} className="block px-4 py-1 sm:px-6">
      <Accordion key={initialQuestion} defaultValue={initialQuestion ? [initialQuestion] : undefined} collapsible multiple keepMounted>
        {questions.map((faq) => (
          <AccordionItem value={faq.id} key={faq.id}>
            <AccordionHeader render={<h3 />}>
              <AccordionTrigger className="text-start">{faq.question}</AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel className="max-w-[72ch] *:pe-10 *:ps-0">{faq.answer}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </Card>
  )
}

function FaqPage() {
  const { state } = useStore()
  const t = useT()
  const language = useLanguage()
  const router = useRouter()
  const query = router.query.get("q") ?? ""
  const topic = router.query.get("topic")
  const opened = router.query.get("question") ?? undefined
  const groups = state.helpCategories
    .filter(({ id }) => !topic || topic === id)
    .map((category) => ({
      category,
      questions: state.faqs.filter((faq) => faq.categoryId === category.id && matchesHelp(query, faq.question, faq.answer, category.name)),
    }))
    .filter(({ questions }) => questions.length)
  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Frequently asked questions")}
        description={t("Answers about clinic setup, calendar connections and billing.")}
        back={{ to: "/help-center", label: t("Back to help center") }}
        actions={<ContactSupport />}
      />
      <div className="flex flex-col gap-3">
        <HelpSearch label={t("Search questions")} value={query} onChange={(q) => router.setQuery({ q, question: null })} />
        <TopicButtons topics={state.helpCategories} selected={topic} />
      </div>
      {groups.map(({ category, questions }) => (
        <section key={category.id} className="grid max-w-4xl gap-2.5">
          <h2 className="text-[15px] font-semibold tracking-tight">{translate(language, category.name)}</h2>
          <FaqAnswers questions={questions} initialQuestion={opened} />
        </section>
      ))}
      {!groups.length && (
        <Empty className="min-h-52 rounded-xl border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><CircleHelp {...icon} /></EmptyMedia>
            <EmptyTitle>{t("No matching questions")}</EmptyTitle>
          </EmptyHeader>
          <Button onClick={() => router.setQuery({ q: null, topic: null, question: null })}>{t("Clear filters")}</Button>
        </Empty>
      )}
    </div>
  )
}

export const faqRoutes: RouteDef[] = [{ pattern: "/faq", title: "FAQ", render: () => <FaqPage /> }]
