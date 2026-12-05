<script lang="ts">
  import Icon from "./icon.svelte"

  let { id }: { id: string } = $props()
</script>

{#if id === "shipped"}
  <Icon name="CircleCheck" />
{:else if id === "progress" || id === "review"}
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.5" />
    <path d={id === "progress" ? "M12 12V4a8 8 0 0 1 8 8Z" : "M12 12V4a8 8 0 1 1-8 8Z"} fill="currentColor" />
  </svg>
{:else}
  <Icon name="Circle" />
{/if}
