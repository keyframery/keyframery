<script lang="ts">
  import { ArrowLeft, LayoutGrid, LogIn, RotateCw } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"

  import { errorCopy, type ErrorCode } from "./errors"
  import { count } from "./format"
  import { useT } from "./i18n"
  import { icon, WorkspaceMark } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { me, useStore } from "./store.svelte"

  let { code, standalone = false, onRetry }: { code: ErrorCode; standalone?: boolean; onRetry?: () => void } = $props()
  const router = useRouter()
  const t = useT()
  const store = useStore()
  let signedIn = $derived(!!me(store.state) && !store.state.session?.locked)
  let copy = $derived(errorCopy[code])
  let displayCode = $derived(count(Number(code), t.language))

  const goBack = () => {
    /* Back only when there is somewhere to go back to inside the admin; otherwise home. */
    if (router.visits > 0) router.back()
    else router.navigate("/")
  }
</script>

{#snippet content()}
  <section aria-labelledby="error-title" class="mx-auto flex max-w-[30rem] flex-col items-center text-center">
    <div aria-hidden="true" class="text-[clamp(88px,18vw,148px)] leading-none font-semibold tracking-[-0.06em] text-foreground/[0.09] tabular-nums select-none dark:text-foreground/[0.12]">
      {displayCode}
    </div>
    <h1 id="error-title" data-page-heading tabindex="-1" class="-mt-3 text-[22px] leading-tight font-semibold tracking-tight outline-none text-balance">
      {t(copy.title)}
    </h1>
    <p class="mt-2.5 text-[14px] leading-relaxed text-pretty text-muted-foreground">{t(copy.body)}</p>
    <div class="mt-8 flex flex-wrap items-center justify-center gap-2">
      {#if code === "401"}
        <LinkButton variant="primary" size="lg" link={linkProps(router, "/sign-in")}>
          <LogIn {...icon} />
          {t("Sign in again")}
        </LinkButton>
      {:else if code === "500" || code === "503"}
        <Button variant="primary" size="lg" onclick={onRetry ?? (() => window.location.reload())}>
          <RotateCw {...icon} />
          {code === "503" ? t("Check again") : t("Try again")}
        </Button>
      {:else}
        <Button size="lg" onclick={goBack}>
          <ArrowLeft {...icon} class="rtl:-scale-x-100" />
          {t("Go back")}
        </Button>
      {/if}
      {#if signedIn || code !== "401"}
        <LinkButton size="lg" variant={code === "500" || code === "503" ? "default" : "primary"} link={linkProps(router, "/")}>
          <LayoutGrid {...icon} />
          {t("Back to the dashboard")}
        </LinkButton>
      {/if}
    </div>
    <p class="mt-10 text-[12px] text-muted-foreground tabular-nums">{t("Error")} {displayCode}</p>
  </section>
{/snippet}

{#if !standalone}
  <div class="grid min-h-[calc(100svh-10rem)] place-items-center px-4 py-16">{@render content()}</div>
{:else}
  <main class="relative grid min-h-svh place-items-center bg-background px-4 py-16 text-foreground">
    <div class="absolute inset-x-0 top-0 flex h-14 items-center gap-2.5 px-5 text-[14px] font-semibold tracking-tight"><WorkspaceMark size="sm" />{store.state.settings.name}</div>
    {@render content()}
  </main>
{/if}
