import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { PostCard } from "@site/components/blog/post-card"
import { PreviewLink } from "@site/components/blog/preview-link"
import { Cover } from "@site/components/stageshow/cover"
import { allPosts, AUTHORS, authorPath } from "@site/lib/blog"
import { authorPageData, JsonLd, pageMetadata } from "@site/lib/seo"

const bySlug = (slug: string) => Object.values(AUTHORS).find((a) => a.slug === slug)

const LABELS: Record<string, string> = { "x.com": "X", "github.com": "GitHub", "linkedin.com": "LinkedIn", "www.linkedin.com": "LinkedIn" }

export default async function Page(props: PageProps<"/authors/[slug]">) {
  const { slug } = await props.params
  const author = bySlug(slug)
  if (!author) notFound()
  const posts = allPosts().filter((p) => p.data.author === author.name)
  const initials = author.name
    .split(" ")
    .map((w) => w[0])
    .join("")

  return (
    <div className="kf-ed">
      <JsonLd data={authorPageData(author, posts.map((p) => ({ path: p.url, headline: p.data.title })))} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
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
        </ol>
      </nav>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
        <header className="lg:sticky lg:top-24">
          {author.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={author.avatar} alt={author.name} width={88} height={88} className="size-[88px] rounded-full object-cover" />
          ) : (
            <div aria-hidden="true" className="grid size-[88px] shrink-0 place-items-center rounded-full bg-muted text-[28px] font-semibold text-muted-foreground">
              {initials}
            </div>
          )}
          <div>
            <h1 className="mt-6">{author.name}</h1>
            <p className="mt-3 max-w-[32ch] text-pretty text-muted-foreground">
              {author.role} · {author.homeLocation}
            </p>
          </div>
          <section aria-labelledby="elsewhere" className="mt-10">
            <h2 id="elsewhere" className="text-sm font-semibold">
              Elsewhere
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {author.sameAs.map((u) => (
                <li key={u}>
                  <PreviewLink href={u} rel="me" className="text-sm font-medium text-cut hover:underline">
                    {LABELS[new URL(u).hostname] ?? new URL(u).hostname}
                  </PreviewLink>
                </li>
              ))}
            </ul>
          </section>
        </header>

        <div>
          <div className="ed-frame"><Cover name="author" /></div>

          <div className="mt-8 grid gap-5 text-[17px] leading-7 text-[var(--ed-copy)]">
            {author.about.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>

          <section aria-labelledby="writes-about" className="mt-10">
            <h2 id="writes-about" className="text-sm font-semibold">
              Writes about
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {author.knowsAbout.map((t) => (
                <li key={t} className="rounded-full border px-3 py-1 text-sm text-muted-foreground">
                  {t}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="projects" className="mt-10">
            <h2 id="projects" className="text-sm font-semibold">
              Projects
            </h2>
            <ul className="mt-3 grid gap-2">
              {author.projects.map((p) => (
                <li key={p.url}>
                  <PreviewLink href={p.url} className="font-medium underline-offset-4 hover:underline">
                    {p.name}
                  </PreviewLink>
                  <span className="text-muted-foreground">: {p.note}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {posts.length > 0 && (
        <section aria-labelledby="posts" className="mt-16 border-t pt-12 lg:mt-24">
          <h2 id="posts" className="text-[28px] font-semibold tracking-tight">
            Posts by {author.name.split(" ")[0]}
          </h2>
          <ol className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <li key={p.url}>
                <PostCard post={p} as="h3" />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}

export function generateStaticParams() {
  return Object.values(AUTHORS).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata(props: PageProps<"/authors/[slug]">): Promise<Metadata> {
  const { slug } = await props.params
  const author = bySlug(slug)
  if (!author) notFound()
  // Kept short for search results: the full role and bio are on the page.
  return pageMetadata({ absolute: `${author.name}, creator of Keyframery`, description: author.summary, path: authorPath(author) })
}
