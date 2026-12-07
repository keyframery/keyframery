<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte"
  import type { HelpArticle } from "./data"
  import { articlePath } from "./help-topics"
  import { icon } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"

  let { article, publicPage, showSummary = false }: { article: HelpArticle; publicPage: boolean; showSummary?: boolean } = $props()
  const router = useRouter()
</script>

<li>
  <LinkButton variant="ghost" link={linkProps(router, articlePath(article, publicPage))}
    class="h-auto min-h-10 w-full justify-between gap-3 rounded-md bg-none! px-1 py-2.5 text-start whitespace-normal shadow-none!">
    <span class="min-w-0" lang="en" dir="auto">
      <span class="block break-words font-medium">{article.title}</span>
      {#if showSummary}<span class="mt-1 block text-[12px] leading-relaxed text-muted-foreground">{article.summary}</span>{/if}
    </span>
    <ArrowUpRight {...icon} class="shrink-0 text-muted-foreground rtl:-scale-x-100" />
  </LinkButton>
</li>
