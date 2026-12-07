import type { HelpArticle } from "./data"

export const helpPath = (publicPage: boolean) => publicPage ? "/front/help-center" : "/help-center"
export const articlePath = (article: HelpArticle, publicPage: boolean) =>
  `${helpPath(publicPage)}/${encodeURIComponent(publicPage ? article.slug : article.id)}`

export function matchesHelp(query: string, ...fields: string[]) {
  const words = query.toLocaleLowerCase().trim().split(/\s+/)
  const text = fields.join(" ").toLocaleLowerCase().replace(/<[^>]*>/g, " ")
  return words.every((word) => text.includes(word))
}
