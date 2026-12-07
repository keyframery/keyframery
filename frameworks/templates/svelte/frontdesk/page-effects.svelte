<script lang="ts">
  /* React's PageEffects: the document title follows the page, and after a navigation focus moves to the
     page's marked field or its heading. */
  import { useRouter } from "./router.svelte"

  let { title, workspaceName, documentTitle }: { title: string; workspaceName: string; documentTitle?: string } = $props()
  const router = useRouter()

  $effect(() => {
    void router.path
    const before = document.title
    const next = documentTitle ?? `${title} · ${workspaceName}`
    const applyTitle = () => {
      if (document.title !== next) document.title = next
    }
    applyTitle()
    // The host may stream its preview title after the embedded route has hydrated.
    const head = documentTitle ? new MutationObserver(applyTitle) : null
    head?.observe(document.head, { childList: true, characterData: true, subtree: true })
    return () => {
      head?.disconnect()
      if (document.title === next) document.title = before
    }
  })

  $effect(() => {
    const { path, visits } = router
    if (!path || visits === 0) return
    const marked = document.querySelector<HTMLElement>("[data-page-autofocus]")
    const field = marked?.matches("input, textarea") ? marked : marked?.querySelector<HTMLElement>("input, textarea")
    ;(field ?? document.querySelector<HTMLElement>("[data-page-heading]"))?.focus({ preventScroll: true })
  })
</script>
