<script lang="ts">
  import type { Attachment } from "svelte/attachments"

  import { AgentPointerPanel } from "$lib/components/keyframery/agent-pointer/parts"
  import type { ApprovalRequest } from "$lib/components/keyframery/approval"

  import AskDecision from "./ask-decision.svelte"
  import { placeAsk } from "./ask-placement"
  import type { PointerState } from "./ask-pointer-state.svelte"

  let { scope, request, frame, rtl }: {
    scope: HTMLElement; request: ApprovalRequest; frame: PointerState["frame"]; rtl: boolean
  } = $props()

  const place: Attachment<HTMLElement> = (sheet) => {
    const viewport = window.visualViewport
    const update = () => {
      const marked = [...scope.querySelectorAll("[data-agent-confirm]")].find(
        (element) => element.getAttribute("data-agent-confirm") === request.step.confirm,
      )
      const fit = placeAsk({
        left: viewport?.offsetLeft ?? 0, top: viewport?.offsetTop ?? 0,
        width: viewport?.width ?? window.innerWidth, height: viewport?.height ?? window.innerHeight,
      }, marked?.getBoundingClientRect() ?? frame, rtl, {
        width: 344, height: sheet.scrollHeight, minWidth: 260, minHeight: 94,
      })
      sheet.style.visibility = fit ? "visible" : "hidden"
      if (!fit) return
      sheet.style.left = `${fit.left}px`
      sheet.style.top = `${fit.top}px`
      sheet.style.width = `${fit.width}px`
      sheet.style.maxHeight = `${fit.height}px`
    }
    update()
    const sizes = new ResizeObserver(update)
    sizes.observe(sheet)
    viewport?.addEventListener("resize", update)
    window.addEventListener("resize", update)
    return () => {
      sizes.disconnect()
      viewport?.removeEventListener("resize", update)
      window.removeEventListener("resize", update)
    }
  }
</script>

<AgentPointerPanel
  {@attach place}
  data-ask-compact=""
  class="pointer-events-auto fixed w-[min(344px,calc(100vw-24px))] overflow-y-auto rounded-[10px]"
>
  {#key request.id}<AskDecision {request} />{/key}
</AgentPointerPanel>
