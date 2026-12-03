<script lang="ts">
  import { onMount, type Snippet } from "svelte"
  import { ArrowLeft, Download, Printer } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { icon } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { toaster } from "./store.svelte"

  let {
    title,
    back,
    switcher,
    onDownload,
    children,
  }: {
    title: string
    back: { to: string; label: string }
    switcher?: Snippet
    onDownload: () => Promise<void>
    children: Snippet
  } = $props()
  const router = useRouter()
  const link = $derived(linkProps(router, back.to))
  let paperArea = $state<HTMLElement>()
  let zoom = $state(1)
  let busy = $state(false)

  onMount(() => {
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width
      zoom = width < 640 ? 1 : Math.min(1, width / 794)
    })
    if (paperArea) observer.observe(paperArea)
    return () => observer.disconnect()
  })

  async function download() {
    busy = true
    try {
      await onDownload()
    } catch {
      toaster.error("Couldn't make the PDF", { description: "Try Print, then Save as PDF." })
    } finally {
      busy = false
    }
  }
</script>

<div data-print-root="" class="min-h-svh bg-muted/40 print:bg-white">
  <header data-print-hide="" class="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-md">
    <div class="mx-auto flex h-14 max-w-[880px] items-center gap-3 px-4 sm:px-6">
      <Button variant="ghost" size="icon" aria-label={back.label} class="shrink-0 rtl:-scale-x-100" onclick={link.onclick}>
        {#snippet render({ props, state, children })}
          <a {...props} href={link.href}>{@render children?.(state)}</a>
        {/snippet}
        <ArrowLeft {...icon} />
      </Button>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (The router focuses the page heading after navigation.) -->
      <h1 data-page-heading tabindex={-1} class="min-w-0 flex-1 truncate text-[14px] font-semibold outline-none">
        {title}
      </h1>
      {@render switcher?.()}
      <Button aria-label="Download as PDF" disabled={busy} onclick={download}>
        <Download {...icon} />
        <span class="max-sm:sr-only">Download</span>
      </Button>
      <Button variant="primary" onclick={() => window.print()} aria-label="Print">
        <Printer {...icon} />
        <span class="max-sm:sr-only">Print</span>
      </Button>
    </div>
  </header>
  <main bind:this={paperArea} class="mx-auto flex max-w-[880px] flex-col items-center gap-6 px-3 py-6 sm:px-6 sm:py-10 print:block print:max-w-none print:p-0">
    <div class="flex w-full flex-col items-center gap-6 print:block" style:zoom={zoom}>
      {@render children()}
    </div>
  </main>
</div>

<style>
  @page { size: A4; margin: 0 }
  @media print {
    :global(html), :global(body) { background: #fff !important; }
    :global(body *:not(:has([data-print-root])):not([data-print-root]):not([data-print-root] *)) { display: none !important; }
    :global([data-print-root] [data-print-hide]) { display: none !important; }
    :global([data-print-root]), :global([data-backroom]) { background: #fff !important; min-height: 0 !important; padding: 0 !important; }
  }
</style>
