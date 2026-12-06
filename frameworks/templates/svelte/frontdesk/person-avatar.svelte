<script lang="ts">
  import { Avatar, AvatarFallback, AvatarImage } from "$lib/components/keyframery/avatar"

  import { initials } from "./format"

  let { person, size = "sm" }: { person: { id?: string; name: string; avatar?: string } | undefined; size?: "sm" | "md" | "lg" } = $props()

  const avatarAccents = ["#278775", "#4879b9", "#a0607c", "#ae732f", "#6766a0", "#508045"]

  function avatarAccent(id: string) {
    let hash = 2166136261
    for (const character of id) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619)
    return avatarAccents[((hash ^ (hash >>> 16)) >>> 0) % avatarAccents.length]
  }

  let color = $derived(person ? avatarAccent(person.id || person.name) : undefined)
</script>

<Avatar {size}
  style={color ? `--fd-avatar-accent: ${color}` : undefined}
  class={color && "[--avatar-face:color-mix(in_oklab,var(--fd-avatar-accent)_17%,var(--card))] [--avatar-ink:color-mix(in_oklab,var(--fd-avatar-accent)_55%,var(--foreground))] dark:[--avatar-face:color-mix(in_oklab,var(--fd-avatar-accent)_25%,var(--card))] dark:[--avatar-ink:color-mix(in_oklab,var(--fd-avatar-accent)_40%,var(--foreground))]"}>
  {#if person?.avatar}<AvatarImage src={person.avatar} alt="" />{/if}
  <AvatarFallback>{initials(person?.name ?? "")}</AvatarFallback>
</Avatar>
