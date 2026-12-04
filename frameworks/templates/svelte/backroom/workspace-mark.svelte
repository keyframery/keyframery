<script lang="ts">
  import { FlaskConical } from "@lucide/svelte"

  let { id, size = "md" }: { id: string; size?: "sm" | "md" } = $props()

  /* Each store's own picture. The sandbox has none. */
  const WORKSPACE_PHOTO: Record<string, string | undefined> = { tideline: "/demo/coast-5.jpg", wholesale: "/demo/canal.jpg" }
  let photo = $derived(WORKSPACE_PHOTO[id])
  let box = $derived(size === "sm" ? "size-6 rounded-[7px]" : "size-8 rounded-[9px]")
</script>

<span aria-hidden="true" class={`relative grid ${box} shrink-0 place-items-center overflow-hidden bg-muted text-muted-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]`}>
  {#if photo}
    <img src={photo} alt="" class="absolute inset-0 size-full object-cover" />
  {:else}
    <FlaskConical size={14} strokeWidth={1.75} />
  {/if}
</span>
