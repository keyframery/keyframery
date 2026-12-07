<script lang="ts">
  import type { Snippet } from "svelte"
  import { cn } from "$lib/utils"

  import { useLanguage, useT, type Message } from "./i18n"
  import { fill } from "./format"
  import { WorkspaceMark } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"

  type SiteLink = { to: string; hash?: string }
  type LocalizedLink = SiteLink & { label: Message; lang?: undefined }
  type EnglishLink = SiteLink & { label: string; lang: "en" }
  type FrontLink = LocalizedLink | EnglishLink
  let { children }: { children: Snippet } = $props()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const nav: LocalizedLink[] = [
    { label: "Features", to: "/front", hash: "features" },
    { label: "Pricing", to: "/front/pricing" },
    { label: "Help center", to: "/front/help-center" },
  ]
  const footer: { label: Message; links: FrontLink[] }[] = [
    { label: "Product", links: [
      { label: "Features", to: "/front", hash: "features" },
      { label: "Pricing", to: "/front/pricing" },
      { label: "Open the demo workspace", to: "/" },
    ] },
    { label: "Resources", links: [
      { label: "Help center", to: "/front/help-center" },
      { label: "Set up your first clinic", to: "/front/help-center/set-up-your-clinic", lang: "en" },
      { label: "Connect an external calendar", to: "/front/help-center/connect-a-calendar", lang: "en" },
    ] },
    { label: "Account", links: [
      { label: "Sign in", to: "/sign-in" },
      { label: "Create an account", to: "/sign-up" },
      { label: "Terms", to: "/terms" },
    ] },
  ]
  const languages = [["en", "English"], ["es", "Español"], ["ar", "العربية"]] as const
  const width = "mx-auto w-full max-w-[74rem] px-5 sm:px-8"
  const textLink = "rounded-[4px] outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
  const wideLink = "rounded-[8px] px-3 py-1.5 text-[14px] font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-foreground"
  const narrowLink = "shrink-0 rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground outline-none first:-ms-2.5 focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
  const active = (to: string) => to !== "/front" && (router.path === to || router.path.startsWith(to + "/"))

  function destination({ to, hash }: FrontLink) {
    return hash ? { href: router.href(to) + "#" + hash } : linkProps(router, to)
  }

  function localizedAddress(locale: string) {
    const query = new URLSearchParams(router.query)
    query.set("lang", locale)
    return router.path + "?" + query
  }
</script>

{#snippet links(className: string)}
  {#each nav as item (item.label)}
    <a {...destination(item)} aria-current={active(item.to) ? "page" : undefined} class={className}>{t(item.label)}</a>
  {/each}
{/snippet}

<div data-frontdesk-public="" class="flex min-h-svh flex-col [--fd-section:1.75rem]">
  <div class="sr-only focus-within:not-sr-only focus-within:absolute focus-within:start-4 focus-within:top-4 focus-within:z-50">
    <LinkButton variant="primary" link={{ href: "#fd-front-main", onclick: () => {} }}>{t("Skip to content")}</LinkButton>
  </div>
  <header class="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
    <div class={cn(width, "flex h-14 items-center gap-4 sm:h-16 sm:gap-8")}>
      <a {...linkProps(router, "/front")} class="-ms-1 flex shrink-0 items-center gap-2.5 rounded-[10px] px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <WorkspaceMark /><span class="text-[16px] font-semibold tracking-tight">Larkspur</span>
      </a>
      <nav aria-label={t("Public site navigation")} class="hidden items-center gap-1 md:flex">{@render links(wideLink)}</nav>
      <div class="ms-auto flex items-center gap-1.5 sm:gap-2">
        <LinkButton variant="ghost" class="bg-none! shadow-none!" link={linkProps(router, "/sign-in")}>{t("Sign in")}</LinkButton>
        <LinkButton variant="primary" link={linkProps(router, "/sign-up")}>{t("Get started")}</LinkButton>
      </div>
    </div>
    <nav aria-label={t("Public site sections")} class={cn(width, "-mt-1 flex gap-1 overflow-x-auto pb-2 md:hidden")}>{@render links(narrowLink)}</nav>
  </header>
  <main id="fd-front-main" tabindex="-1" class={cn(width, "flex-1 pt-10 pb-20 outline-none sm:pt-16 sm:pb-28")}>
    {@render children()}
  </main>
  <footer class="border-t border-border bg-muted/30">
    <div class={cn(width, "grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-[1.4fr_repeat(3,1fr)]")}>
      <div class="col-span-2 flex flex-col items-start gap-3 sm:col-span-3 lg:col-span-1">
        <a {...linkProps(router, "/front")} class="-ms-1 flex items-center gap-2.5 rounded-[10px] px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <WorkspaceMark size="sm" /><span class="text-[15px] font-semibold tracking-tight">Larkspur</span>
        </a>
        <p class="max-w-[18rem] text-[13px] leading-relaxed text-muted-foreground">{t("Scheduling software for clinic front desks and the care networks they belong to.")}</p>
      </div>
      {#each footer as group (group.label)}
        <nav aria-label={t(group.label)} class="flex flex-col gap-3">
          <h2 class="text-[13px] font-semibold">{t(group.label)}</h2>
          <ul class="flex flex-col gap-2.5 text-[13px] text-muted-foreground">
            {#each group.links as link (link.label)}
              <li>
                <a {...destination(link)} lang={language() !== "en" ? link.lang : undefined} class={textLink}>{link.lang ? link.label : t(link.label)}</a>
              </li>
            {/each}
          </ul>
        </nav>
      {/each}
    </div>
    <div class={width}>
      <div class="flex flex-col-reverse gap-4 border-t border-border py-6 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-[13px] text-muted-foreground"><bdi dir="ltr">{fill(t("© 2026 {company}"), { company: "Larkspur" })}</bdi> · {t("A sample company for the Frontdesk template.")}</p>
        <nav aria-label={t("Choose a language")} class="-ms-2 flex flex-wrap gap-1">
          {#each languages as [locale, name] (locale)}
            <a {...linkProps(router, localizedAddress(locale))} hreflang={locale} lang={locale} aria-current={language() === locale ? "true" : undefined}
              class="rounded-[8px] px-2 py-1 text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-muted aria-[current=true]:font-medium aria-[current=true]:text-foreground">{name}</a>
          {/each}
        </nav>
      </div>
    </div>
  </footer>
</div>
