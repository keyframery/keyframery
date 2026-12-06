<script lang="ts">
  import type { Snippet } from "svelte"

  import { cn } from "$lib/utils"

  import { authAddress } from "./auth"
  import { linkLook } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"

  let { to, children }: { to: string; children: Snippet } = $props()
  const router = useRouter()
</script>

<LinkButton variant="ghost" size="sm" class={cn(linkLook, "font-medium text-foreground")} link={linkProps(router, authAddress(router, to))}>
  {@render children()}
</LinkButton>
