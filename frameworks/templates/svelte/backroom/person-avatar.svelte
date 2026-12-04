<script lang="ts">
  import { Avatar, AvatarFallback, AvatarImage } from "$lib/components/keyframery/avatar"
  import type { Customer, Member } from "./data"
  import { initials } from "./format"

  let { person, size = "sm" }: {
    person: Pick<Customer, "name" | "avatar"> | Pick<Member, "name" | "avatar"> | undefined
    size?: "sm" | "md" | "lg"
  } = $props()
</script>

<Avatar {size}>
  {#if person?.avatar}<AvatarImage src={person.avatar} alt="" />{/if}
  <AvatarFallback>{initials(person?.name ?? "")}</AvatarFallback>
</Avatar>
