<script module lang="ts">
  export const errorCodes = ["401", "403", "404", "500", "503"] as const
  export type ErrorCode = (typeof errorCodes)[number]

  const errorCopy: Record<ErrorCode, { title: string; body: string }> = {
    "401": { title: "You're signed out", body: "Sign in again to get back to Tideline Prints. Anything you were doing is still where you left it." },
    "403": { title: "This page isn't open to your role", body: "Your account can't see this page. Ask Niamh Brennan, the store owner, to change your role in Team and roles." },
    "404": { title: "We couldn't find that page", body: "The address may be mistyped, or the page has moved. Check it, or start again from the dashboard." },
    "500": { title: "Something broke on our side", body: "The page hit an error while it was loading. We've logged it. Try again, and if it keeps happening, write to support." },
    "503": { title: "Backroom is down for a short update", body: "We're updating the admin and will be back by 15:30 Dublin time. Your shop stays open and orders keep coming in." },
  }
</script>

<script lang="ts">
  import { ArrowLeft, LayoutGrid, LogIn, RotateCw } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { linkProps, useRouter } from "./router.svelte"
  import { me, useStore } from "./store.svelte"

  let { code, standalone = false, onRetry }: {
    code: ErrorCode
    standalone?: boolean
    onRetry?: () => void
  } = $props()

  const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const
  const router = useRouter()
  const store = useStore()
  let home = $derived(linkProps(router, "/"))
  let signedIn = $derived(!!me(store.state))
  let { title, body } = $derived(errorCopy[code])

  function goBack() {
    if (router.visits > 0) router.back()
    else router.navigate("/")
  }

  function signIn() {
    if (router.exists("/sign-in")) router.navigate("/sign-in")
    else {
      store.actions.signIn(store.state.team[0].id)
      if (code === "401" && router.path === "/401") router.navigate("/")
    }
  }
</script>

{#snippet content()}
  <section aria-labelledby="error-title" class="mx-auto flex max-w-[30rem] flex-col items-center text-center">
    <div aria-hidden="true" class="text-[clamp(88px,18vw,148px)] leading-none font-semibold tracking-[-0.06em] text-foreground/[0.09] tabular-nums select-none dark:text-foreground/[0.12]">
      {code}
    </div>
    <h1 id="error-title" data-page-heading tabindex="-1" class="-mt-3 text-[22px] leading-tight font-semibold tracking-tight outline-none text-balance">
      {title}
    </h1>
    <p class="mt-2.5 text-[14px] leading-relaxed text-pretty text-muted-foreground">{body}</p>
    <div class="mt-8 flex flex-wrap items-center justify-center gap-2">
      {#if code === "401" && !signedIn}
        <Button variant="primary" size="lg" onclick={signIn}>
          <LogIn {...icon} />
          Sign in again
        </Button>
      {:else if code === "500" || code === "503"}
        <Button variant="primary" size="lg" onclick={onRetry ?? (() => window.location.reload())}>
          <RotateCw {...icon} />
          {code === "503" ? "Check again" : "Try again"}
        </Button>
      {:else}
        <Button size="lg" onclick={goBack}>
          <ArrowLeft {...icon} class="rtl:-scale-x-100" />
          Go back
        </Button>
      {/if}
      {#if signedIn || code !== "401"}
        <Button size="lg" variant={code === "500" || code === "503" ? "default" : "primary"} onclick={home.onclick}>
          <LayoutGrid {...icon} />
          Back to the dashboard
          {#snippet render({ props, state, children })}
            <a {...props} href={home.href}>{@render children?.(state)}</a>
          {/snippet}
        </Button>
      {/if}
    </div>
    <p class="mt-10 text-[12px] text-muted-foreground tabular-nums">Error {code} · {router.basePath}{router.path === "/" ? "" : router.path}</p>
  </section>
{/snippet}

{#if standalone}
  <main class="relative grid min-h-svh place-items-center bg-background px-4 py-16 text-foreground">
    <div class="absolute inset-x-0 top-0 flex h-14 items-center px-5 text-[14px] font-semibold tracking-tight">{store.state.settings.name}</div>
    {@render content()}
  </main>
{:else}
  <div class="grid min-h-[calc(100svh-10rem)] place-items-center px-4 py-16">{@render content()}</div>
{/if}
