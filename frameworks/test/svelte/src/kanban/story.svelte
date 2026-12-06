<script lang="ts">
  import { useKanban } from "$lib/components/keyframery/kanban"

  let { frame, enabled, replay }: { frame?: HTMLDivElement; enabled: boolean; replay: number } = $props()
  const board = useKanban()
  let cursor = $state<HTMLDivElement>()

  $effect(() => {
    const root = frame
    const pointer = cursor
    if (!root || !pointer || !enabled || !replay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = "CHK-171"
    const findCard = () => root.querySelector<HTMLElement>(`[data-slot=kanban-card][data-card-id=${id}]`)
    const findColumn = (column: string) => root.querySelector<HTMLElement>(`[data-slot=kanban-column][data-column-id=${column}]`)
    const getHandle = () => findCard()?.querySelector<HTMLElement>("[data-slot=kanban-card-handle]")
    const key = (key: string) => board.keyCard(new KeyboardEvent("keydown", { key, cancelable: true }), id)
    const arrow = (direction: number) => (getComputedStyle(root).direction === "rtl" ? -direction : direction) > 0 ? "ArrowRight" : "ArrowLeft"
    const aim = (target: HTMLElement | null | undefined) => {
      if (!target || !target.getClientRects().length) return
      const base = root.getBoundingClientRect()
      const rect = target.getBoundingClientRect()
      pointer.style.setProperty("--story-x", `${rect.left + rect.width / 2 - base.left}px`)
      pointer.style.setProperty("--story-y", `${rect.top + rect.height / 2 - base.top}px`)
      pointer.hidden = false
    }
    let index = 0
    let running = true
    let visible = false
    let pickedUp = false
    let opened = false
    let until = 0
    let delay = 0
    let timer: number | undefined
    const beats: [number, () => void][] = [
      [850, () => {
        if (findCard()?.dataset.columnId !== "progress") board.moveCard(id, "progress", 0)
        board.showColumn("progress")
      }],
      [720, () => aim(getHandle())],
      [470, () => { key(" "); pickedUp = true }],
      [890, () => {
        key(arrow(1))
        key("End")
        aim(findColumn("review")?.querySelector<HTMLElement>("[data-slot=kanban-drop-indicator]") ?? getHandle())
      }],
      [1600, () => {
        key(" ")
        pickedUp = false
        board.showColumn("review")
      }],
      [550, () => aim(findCard()?.querySelector<HTMLElement>("[data-kanban-detail]"))],
      [2650, () => {
        findCard()?.querySelector<HTMLElement>("[data-kanban-detail]")?.click()
        opened = true
        pointer.hidden = true
      }],
      [1000, () => closeDetails()],
      [650, () => aim(getHandle())],
      [500, () => { key(" "); pickedUp = true }],
      [950, () => {
        key(arrow(-1))
        key("Home")
        aim(findColumn("progress")?.querySelector<HTMLElement>("[data-slot=kanban-column-header]") ?? getHandle())
      }],
      [1850, () => { key(" "); pickedUp = false; board.showColumn("progress"); pointer.hidden = true }],
    ]
    const closeDetails = () => {
      if (opened) document.querySelector<HTMLElement>("[data-kanban-play-close]")?.click()
      opened = false
    }
    // A person reaching for the board takes over from the tour: a real pointer move stops it.
    const stop = () => {
      if (!running) return
      running = false
      window.clearTimeout(timer)
      observer.disconnect()
      pointer.hidden = true
      if (pickedUp) key("Escape")
      root.removeEventListener("pointermove", interrupt)
      document.removeEventListener("pointerdown", interrupt, true)
      document.removeEventListener("keydown", interrupt, true)
      document.removeEventListener("focusin", interrupt, true)
    }
    const interrupt = (event: Event) => {
      if (event.isTrusted && event.type === "pointermove") closeDetails()
      const target = event.target
      if (event.isTrusted && (event.type !== "focusin" || (target instanceof Element && !root.contains(target) && !target.closest("[data-kanban-details]")))) stop()
    }
    const step = () => {
      timer = undefined
      if (!running || !visible) return
      const beat = beats[index++]
      if (!beat) { stop(); return }
      const [hold, act] = beat
      act()
      schedule(hold)
    }
    const schedule = (wait: number) => {
      window.clearTimeout(timer)
      delay = wait
      if (!visible || !running) return
      until = performance.now() + wait
      timer = window.setTimeout(step, wait)
    }
    const observer = new IntersectionObserver(([entry]) => {
      const next = entry.isIntersecting && entry.intersectionRatio >= 0.55
      if (visible === next) return
      visible = next
      if (!visible) {
        if (timer !== undefined) delay = Math.max(0, until - performance.now())
        window.clearTimeout(timer)
        timer = undefined
        pointer.hidden = true
      } else schedule(delay)
    }, { threshold: [0, 0.55] })
    observer.observe(root)
    root.addEventListener("pointermove", interrupt)
    document.addEventListener("pointerdown", interrupt, true)
    document.addEventListener("keydown", interrupt, true)
    document.addEventListener("focusin", interrupt, true)
    return stop
  })
</script>

<div bind:this={cursor} hidden aria-hidden="true" class="pointer-events-none absolute left-0 top-0 z-10 translate-x-(--story-x) translate-y-(--story-y) transition-transform duration-[calc(500ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none">
  <svg width="20" height="24" viewBox="0 0 20 24" class="fill-foreground stroke-background drop-shadow-sm" stroke-width="1.5">
    <path d="M3 2v17l4.7-4.9 3.5 7.3 3-1.5-3.6-7.1 6.7-1.2z" />
  </svg>
</div>
