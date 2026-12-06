<script lang="ts">
  import { Avatar, AvatarFallback, AvatarImage } from "$lib/components/keyframery/avatar"

  import { initials } from "./format"

  let { person, size = "sm" }: { person: { name: string; avatar?: string } | undefined; size?: "sm" | "md" | "lg" } = $props()
</script>

<Avatar {size}>
  {#if person?.avatar}<AvatarImage src={person.avatar} alt="" />{/if}
  <AvatarFallback>{initials(person?.name ?? "")}</AvatarFallback>
</Avatar>
