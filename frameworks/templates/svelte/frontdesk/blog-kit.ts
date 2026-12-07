import type { Post } from "./data"
import type { Message } from "./i18n"

export const blogPath = "/team/blog"
export const postPath = (id: string) => `${blogPath}/${encodeURIComponent(id)}`
export const postStatusName: Record<Post["status"], Message> = { draft: "Draft", scheduled: "Scheduled", published: "Published" }
export const postTags = ["Product", "Practice operations", "Release notes", "Guides", "Company"] as const satisfies readonly Message[]

/** The date that matters for a post: when it went out, when it will, or when it was last edited. */
export const postDate = (post: Post) => post.publishedAt ?? post.scheduledAt ?? post.updatedAt

export const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 72)

/** Plain text of a post's HTML body, for counts and the search preview. */
export const plainText = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()

/** Reading time at 220 words a minute, never under one. */
export const readingMinutes = (html: string) => Math.max(1, Math.round(plainText(html).split(" ").filter(Boolean).length / 220))

/** The page heading is the post title, so the body starts at the second heading level. */
export const postHeadings = [2, 3, 4] as const
