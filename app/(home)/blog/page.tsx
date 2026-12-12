import { Rss } from "lucide-react"
import type { Metadata } from "next"
import { PostCard } from "@site/components/blog/post-card"
import { allPosts, readingTime } from "@site/lib/blog"
import { blogIndexData, JsonLd, pageMetadata } from "@site/lib/seo"

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Blog: UI motion and coding agent tests",
    description: "Notes on UI motion, UI SDK, shadcn/ui and building with coding agents: tests we ran, what we found, and how to apply it in your own app.",
    path: "/blog",
  }),
  alternates: { canonical: "https://keyframery.com/blog", types: { "application/rss+xml": "https://keyframery.com/blog/rss.xml" } },
}

export default async function Page() {
  const posts = await Promise.all(allPosts().map(async (post) => ({ post, ...(await readingTime(post)) })))

  return (
    <div className="kf-ed">
      <JsonLd data={blogIndexData(posts.map(({ post }) => ({ path: post.url, headline: post.data.title, published: post.data.published, updated: post.data.updated })))} />
      <header className="mb-10 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-4 sm:mb-14">
        <h1>Blog</h1>
        <a href="/blog/rss.xml" className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--ed-line)] bg-[var(--ed-panel)] px-3.5 py-2 text-sm font-medium hover:border-foreground/30">
          <Rss aria-hidden className="size-3.5 text-cut" />
          RSS
        </a>
        <p className="col-span-full max-w-[64ch] text-[17px] leading-relaxed text-pretty text-muted-foreground">
          Notes on UI motion, UI SDK, shadcn/ui and building with coding agents: tests we ran, what we found, and how to apply it in your own app.
        </p>
      </header>
      {/* The newest post leads at full width; the rest sit three to a row, each tile as wide as its illustration's phone design. */}
      <ol className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map(({ post, minutes }, i) => (
          <li key={post.url} className={i === 0 ? "sm:col-span-2 lg:col-span-3" : undefined}>
            <PostCard post={post} minutes={minutes} featured={i === 0} />
          </li>
        ))}
      </ol>
    </div>
  )
}
