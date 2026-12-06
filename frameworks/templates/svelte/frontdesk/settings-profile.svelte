<script lang="ts">
  import { me, useStore } from "./store.svelte"
  import ProfileForm from "./settings-profile-form.svelte"

  const store = useStore()
  let person = $derived(me(store.state))
</script>

{#if person}
  {#key person.id}
    <ProfileForm {person} />
  {/key}
{/if}
