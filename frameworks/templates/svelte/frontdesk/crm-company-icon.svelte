<script lang="ts">
  import { Building2 } from "@lucide/svelte"
  import { icon } from "./kit"

  let { large = false }: { large?: boolean } = $props()
</script>

<span class={large ? "grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted text-muted-foreground" : "grid size-8 shrink-0 place-items-center rounded-[8px] bg-muted text-muted-foreground"}>
  <Building2 {...icon} />
</span>
