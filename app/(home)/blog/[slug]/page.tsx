import { ListTree, NotebookText } from "lucide-react"
import "@site/components/blog/editorial.css"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { PreviewLink } from "@site/components/blog/preview-link"
import { ReadingRing } from "@site/components/blog/reading-ring"
import { UiSdkRecipeDemo } from "@site/components/blog/ui-sdk-recipe-demo"
import { Cover } from "@site/components/stageshow/cover"
import { hasCover } from "@site/components/stageshow/covers"
import { getMDXComponents } from "@site/components/mdx"
import { AUTHORS, authorPath, blog, longDate, readingTime, type Post } from "@site/lib/blog"
import { blogPostData, faqData, JsonLd, pageMetadata } from "@site/lib/seo"
import { SITE } from "@site/lib/shared"

const image = (post: Post) => `/og/blog/${post.slugs[0]}/image.png`

/** `code` in a TL;DR line or a FAQ answer, as inline code. */
function inline(text: string) {
  return text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))
}

export default async function Page(props: PageProps<"/blog/[slug]">) {
  const { slug } = await props.params
  const post = blog.getPage([slug])
  if (!post) notFound()

  const { title, description, published, updated, tldr, tags, faq = [], sources, disclosure, archived, about } = post.data
  const author = AUTHORS[post.data.author]
  const { words, minutes } = await readingTime(post)
  const toc = [
    ...post.data.toc.filter((t) => t.depth === 2),
    ...(faq.length ? [{ title: "Questions", url: "#questions", depth: 2 }] : []),
    ...(sources.length ? [{ title: "Sources", url: "#sources", depth: 2 }] : []),
  ]
  const MDX = post.data.body

  return (
    <div className="kf-ed ed-post grid grid-cols-[minmax(0,1fr)] gap-x-[clamp(44px,6vw,88px)] lg:grid-cols-[minmax(0,740px)_248px] lg:justify-center">
      <JsonLd
        data={blogPostData({
          path: post.url,
          headline: title,
          description,
          image: `${SITE}${image(post)}`,
          published,
          updated,
          author,
          words,
          minutes,
          tldr: tldr.map((line) => line.replaceAll("`", "")),
          tags,
          sources,
          about: about ?? tags.slice(0, 1),
        })}
      />
      {faq.length > 0 && <JsonLd data={faqData(faq.map(({ q, a }) => ({ q, text: a.replaceAll("`", "") })))} />}

      <header className="lg:col-start-1">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex items-center gap-2 whitespace-nowrap">
            <li>
              <Link href="/" className="hover:text-foreground">
                Keyframery
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/blog" className="hover:text-foreground">
                Blog
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="max-w-[40ch] truncate text-foreground">
              {title}
            </li>
          </ol>
        </nav>
        <h1 className="mt-8">{title}</h1>
        <p className="mt-5 max-w-[64ch] text-[17px] leading-relaxed text-pretty text-muted-foreground md:text-lg">{description}</p>
        <div className="mt-7 flex items-start gap-3 text-[13px] sm:items-center text-muted-foreground">
          {author.avatar && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={author.avatar} alt="" width={40} height={40} className="size-10 rounded-full object-cover ring-1 ring-border" />
          )}
          <div>
            <p className="text-sm">
              By{" "}
              <Link href={authorPath(author)} rel="author" className="font-medium text-foreground underline-offset-4 hover:underline">
                {author.name}
              </Link>
            </p>
            <p className="mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
              <span>
                Published <time dateTime={published}>{longDate(published)}</time>
              </span>
              {updated && updated !== published && (
                <>
                  <span aria-hidden="true" className="max-sm:hidden">·</span>
                  <span>
                    Updated <time dateTime={updated}>{longDate(updated)}</time>
                  </span>
                </>
              )}
              <span aria-hidden="true" className="max-sm:hidden">·</span>
              <span>{minutes} min read</span>
            </p>
          </div>
        </div>
      </header>

      {/* The post's main finding as a short self-playing illustration. */}
      {hasCover(slug) && <div className="ed-frame mt-9 lg:col-start-1"><Cover name={slug} /></div>}

      {archived && (
        <p role="note" className="mt-8 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-[15px] leading-relaxed lg:col-start-1">
          <span className="font-semibold">An earlier version of Keyframery. </span>
          {archived}{" "}
          <Link href="/docs" className="font-medium underline underline-offset-4">
            Read the current docs
          </Link>
          .
        </p>
      )}

      <aside aria-labelledby="tldr" className="ed-summary mt-10 lg:col-start-1">
        <h2 id="tldr" className="flex items-center gap-2 font-semibold tracking-tight text-foreground">
          <NotebookText aria-hidden className="size-4 text-cut" />
          TL;DR
        </h2>
        <ul className="mt-5 grid list-disc gap-4 pl-5 text-[16px] leading-7 marker:text-cut">
          {tldr.map((line) => (
            <li key={line}>{inline(line)}</li>
          ))}
        </ul>
      </aside>

      {/* One list, in the reading order on phones; on wide screens it sits beside the article and stays in view. */}
      <nav
        aria-labelledby="contents"
        className="ed-index mt-8 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-8 lg:row-start-1 lg:mt-1 lg:self-start"
      >
        <h2 id="contents" className="flex items-center gap-2 text-sm font-medium">
          <ListTree aria-hidden className="size-4 text-muted-foreground" />
          Contents
        </h2>
        <ol className="mt-4 text-sm text-muted-foreground">
          {toc.map((item) => (
            <li key={item.url}>
              <a href={item.url}>
                {item.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {disclosure && (
        <p className="mt-6 rounded-lg border border-dashed px-4 py-3 text-sm leading-relaxed text-muted-foreground lg:col-start-1">
          <span className="font-medium text-foreground">Disclosure: </span>
          {disclosure}
        </p>
      )}

      <article id="article" className="prose mt-10 max-w-none lg:col-start-1">
        <MDX components={getMDXComponents({ a: PreviewLink, UiSdkRecipeDemo })} />
        {faq.length > 0 && (
          <section aria-labelledby="questions">
            <h2 id="questions">Questions</h2>
            {faq.map(({ q, a }) => (
              <div key={q}>
                <h3>{q}</h3>
                <p>{inline(a)}</p>
              </div>
            ))}
          </section>
        )}
        {sources.length > 0 && (
          <section aria-labelledby="sources">
            <h2 id="sources">Sources</h2>
            <ol>
              {sources.map((s) => (
                <li key={s.url}>
                  <PreviewLink href={s.url}>{s.title}</PreviewLink>
                </li>
              ))}
            </ol>
          </section>
        )}
      </article>

      <section id="author" aria-label="About the author" className="mt-14 flex flex-col items-start gap-4 rounded-2xl border border-[var(--ed-line)] bg-[var(--ed-panel)] p-6 sm:flex-row sm:p-8 lg:col-start-1">
        {author.avatar && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={author.avatar} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-full object-cover" />
        )}
        <div>
          <p className="text-sm text-muted-foreground">Written by</p>
          <p className="mt-1 font-semibold">
            <Link href={authorPath(author)} className="underline-offset-4 hover:underline">
              {author.name}
            </Link>
            <span className="font-normal text-muted-foreground">, {author.role}</span>
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{author.bio}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {author.sameAs.map((u) => (
              <PreviewLink key={u} href={u} rel="me" className="underline underline-offset-4">
                {new URL(u).hostname === "x.com" ? "X" : new URL(u).hostname === "github.com" ? "GitHub" : new URL(u).hostname}
              </PreviewLink>
            ))}
          </p>
        </div>
      </section>

      <ReadingRing target="article" />
    </div>
  )
}

export function generateStaticParams() {
  return blog.getPages().map((post) => ({ slug: post.slugs[0] }))
}

export async function generateMetadata(props: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await props.params
  const post = blog.getPage([slug])
  if (!post) notFound()
  const { title, seoTitle, description, published, updated, author, tags } = post.data
  const writer = AUTHORS[author]
  return pageMetadata({
    title: seoTitle ?? title,
    description,
    path: post.url,
    image: image(post),
    markdown: `${post.url}.md`,
    article: { published, updated, authorUrl: `${SITE}${authorPath(writer)}`, tags },
    imageAlt: `${title}: a dark card with the post title, ${author} and the date`,
  })
}
