<script lang="ts">
  import { AvatarGroup, AvatarGroupCount } from "$lib/components/keyframery/avatar"
  import { cn } from "$lib/utils"

  import type { Member } from "./data"
  import { count } from "./format"
  import { useLanguage } from "./i18n"
  import PersonAvatar from "./person-avatar.svelte"

  let { people, class: className, limit = 3 }: {
    people: readonly (Pick<Member, "id" | "name" | "avatar"> | undefined)[]
    class?: string
    limit?: number
  } = $props()

  const language = useLanguage()
  let members = $derived(people.filter((person) => person !== undefined))
  let names = $derived(members.map(({ name }) => name).join(", "))
  let extra = $derived(members.length - limit)
</script>

{#if members.length}
  <AvatarGroup role="img" aria-label={names} title={names}
    class={cn("shrink-0 [--avatar-ring:var(--card)] [--avatar-overlap:-0.25rem] rtl:[&>*:not(:first-child)]:ml-0 rtl:[&>*:not(:first-child)]:-mr-1", className)}>
    {#each members.slice(0, limit) as member (member.id)}
      <PersonAvatar person={member} />
    {/each}
    {#if extra > 0}<AvatarGroupCount size="sm"><bdi>+{count(extra, language())}</bdi></AvatarGroupCount>{/if}
  </AvatarGroup>
{/if}
