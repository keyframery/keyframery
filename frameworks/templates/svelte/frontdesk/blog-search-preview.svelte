<script lang="ts">
  import type { Post } from "./data"
  import { useT } from "./i18n"
  import { Section } from "./team-kit"

  let { post }: { post: Pick<Post, "title" | "slug" | "excerpt"> } = $props()
  const t = useT()
  let title = $derived(`${post.title || t("Untitled post")} · Larkspur`)
</script>

<Section title={t("Search preview")} description={t("How the post can appear in search results.")}>
  <div class="flex min-w-0 flex-col gap-1" dir="ltr">
    <p class="truncate text-[12px] text-muted-foreground">larkspur.example › blog › {post.slug || "…"}</p>
    <p class="line-clamp-2 text-[15px] leading-snug font-medium text-[color:var(--chart-1)]" dir="auto">{title}</p>
    <p class="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground" dir="auto">{post.excerpt || t("The excerpt appears here.")}</p>
  </div>
  {#if title.length > 60}
    <p class="mt-3 text-[12px] text-muted-foreground">{t("Titles over 60 characters may be cut short.")}</p>
  {/if}
</Section>
