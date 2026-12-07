<script lang="ts">
  import { ErrorPage } from "./errors"
  import { useStore } from "./store.svelte"
  import TicketDetail from "./ticket-detail.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const ticket = $derived(store.state.tickets.find((row) => row.id === id))
</script>

{#if ticket}
  <TicketDetail {ticket} />
{:else}
  <ErrorPage code="404" />
{/if}
