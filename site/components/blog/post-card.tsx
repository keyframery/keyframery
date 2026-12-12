import "./editorial.css"
import Link from "next/link"

import { Cover } from "@site/components/stageshow/cover"
import { hasCover } from "@site/components/stageshow/covers"
import { longDate, type Post } from "@site/lib/blog"

/**
 * A post on the blog index and the author page: its illustration, then the date, title and summary.
 * The title's link covers the whole card, so the illustration is clickable too.
 */
export function PostCard({
  post,
  minutes,
  featured = false,
  as: Heading = "h2",
}: {
  post: Post
  minutes?: number
  /** The newest post on the blog index: wider, with the illustration beside the text on large screens. */
  featured?: boolean
  as?: "h2" | "h3"
}) {
  const slug = post.slugs[0]
  const { title, description, published, archived } = post.data

  return (
    <article className={featured ? "ed-story ed-feature" : "ed-story"}>
      {hasCover(slug) && (
        <div className="ed-frame">
          <Cover name={slug} />
        </div>
      )}
      <div>
        <div className="ed-dateline">
          <time dateTime={published}>{longDate(published)}</time>
          {minutes ? <span>· {minutes} min read</span> : null}
          <svg aria-hidden className="ed-arrow ml-auto" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M6 4L10 8" />
            <path d="M10 8L6 12" />
          </svg>
        </div>
        <Heading>
          <Link href={post.url} className="outline-offset-2">{title}</Link>
        </Heading>
        <p className={`leading-relaxed text-pretty text-muted-foreground ${featured ? "text-base" : "text-[15px]"}`}>{description}</p>
        {archived && <p className="mt-3 inline-flex w-fit rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">Tested the earlier shadcn/ui version</p>}
      </div>
    </article>
  )
}
