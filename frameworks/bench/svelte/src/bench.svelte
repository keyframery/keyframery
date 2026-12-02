<script lang="ts">
  import type { Component } from "svelte"

  const modules = import.meta.glob<{ default: Component }>([
    "../../examples/svelte/*/*.svelte",
    "!../../examples/svelte/_*/*.svelte",
  ])
  const index: Record<string, string[]> = {}
  const loaders: Record<string, () => Promise<{ default: Component }>> = {}
  for (const [file, load] of Object.entries(modules)) {
    const match = file.match(/examples\/svelte\/([^/]+)\/([^/]+)\.svelte$/)
    if (!match) continue
    const [, slug, example] = match
    ;(index[slug] ??= []).push(example)
    loaders[`${slug}/${example}`] = load
  }
  for (const examples of Object.values(index))
    examples.sort((a, b) => (a === "usage" ? -1 : b === "usage" ? 1 : a.localeCompare(b)))

  const viteErrors: string[] = []
  const benchWindow = window as Window & { __benchIndex?: typeof index; __viteErrors?: string[] }
  benchWindow.__benchIndex = index
  benchWindow.__viteErrors = viteErrors
  import.meta.hot?.on("vite:error", ({ err }) => viteErrors.push(err.message))

  const readRoute = () => location.hash.replace(/^#\/?/, "")
  let id = $state(readRoute())
  let Example = $state<Component>()
  let error = $state<string>()

  $effect(() => {
    document.documentElement.removeAttribute("data-bench-ready")
    Example = undefined
    error = undefined
    if (!id.includes("/")) return

    const load = loaders[id]
    if (!load) {
      error = `no Svelte example ${id}`
      return
    }

    let active = true
    let errorTimer: ReturnType<typeof setTimeout> | undefined
    load().then(
      ({ default: component }) => {
        if (!active) return
        Example = component
      },
      (failure: Error) => {
        // Vite's socket message can name the missing file or export.
        if (!active) return
        errorTimer = setTimeout(() => (error = [failure.message, ...viteErrors].join("\n")), 150)
      },
    )
    return () => {
      active = false
      clearTimeout(errorTimer)
    }
  })

  $effect(() => {
    if (!Example && !error) return
    const status = error ? "error" : "ok"
    const frame = requestAnimationFrame(() => document.documentElement.setAttribute("data-bench-ready", status))
    return () => cancelAnimationFrame(frame)
  })
</script>

<svelte:window onhashchange={() => (id = readRoute())} />

{#if !id.includes("/")}
  <main class="mx-auto max-w-[900px] p-10 text-[13px]">
    <h1 class="mb-4 font-semibold">Svelte bench: {Object.keys(index).length} components</h1>
    {#each Object.entries(index) as [slug, examples] (slug)}
      <p>
        <b>{slug}</b>
        {#each examples as example (example)}
          <a class="ml-2 underline" href="#/{slug}/{example}">{example}</a>
        {/each}
      </p>
    {/each}
  </main>
{:else}
  <main data-bench-stage class="flex min-h-screen justify-center bg-background px-10 py-16 text-foreground">
    <div data-bench-example={id} class="flex w-[640px] justify-center">
      {#if error}
        <pre data-bench-error="load" class="text-[12px] whitespace-pre-wrap text-destructive">{error}</pre>
      {:else if Example}
        {#key id}
          <svelte:boundary onerror={(failure) => (error = `render: ${failure instanceof Error ? failure.message : String(failure)}`)}>
            <Example />
          </svelte:boundary>
        {/key}
      {/if}
    </div>
  </main>
{/if}
