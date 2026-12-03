<script lang="ts">
  import type { Snippet } from "svelte"
  import { useStore } from "./store.svelte"

  let { title, description, children, footer }: {
    title: string
    description: string | Snippet
    children: Snippet
    footer?: Snippet
  } = $props()

  const store = useStore()
</script>

<div class="grid min-h-svh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
  <main class="flex flex-col px-6 py-8 sm:px-10">
    <div class="flex items-center gap-2.5">
      <img src="/demo/coast-1.jpg" alt="" class="size-8 rounded-[9px] object-cover ring-1 ring-black/10" />
      <span class="text-[14px] font-semibold tracking-tight">{store.state.settings.name}</span>
    </div>
    <div class="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center gap-7 py-12">
      <div class="flex flex-col gap-2">
        <h1 data-page-heading tabindex="-1" class="text-[26px] leading-tight font-semibold tracking-tight outline-none">
          {title}
        </h1>
        <p class="text-[14px] text-muted-foreground">
          {#if typeof description === "string"}{description}{:else}{@render description()}{/if}
        </p>
      </div>
      {@render children()}
      {#if footer}<div class="text-[13px] text-muted-foreground">{@render footer()}</div>{/if}
    </div>
    <p class="text-[12px] text-muted-foreground">© 2026 {store.state.settings.legalName}</p>
  </main>
  <aside aria-hidden="true" class="relative hidden overflow-hidden lg:block">
    <img src="/demo/coast-5.jpg" alt="" class="absolute inset-0 size-full object-cover" />
    <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"></div>
    <figure class="absolute inset-x-10 bottom-10 flex flex-col gap-3 text-white">
      <blockquote class="max-w-[440px] text-[20px] leading-snug font-medium tracking-tight">
        "Every print is made to order in the studio in Galway, and every order goes out from this desk."
      </blockquote>
      <figcaption class="text-[13px] text-white/75">Pebble shore, from the Coast collection</figcaption>
    </figure>
  </aside>
</div>
