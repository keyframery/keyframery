<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { MailLabel } from "./data"
  import { translate, useLanguage } from "./i18n"

  let { label }: { label: MailLabel } = $props()
  const language = useLanguage()
</script>

<Badge variant="outline" class="max-w-full gap-1.5 text-[11px]">
  <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full" style:background-color={label.color}></span>
  <span class="min-w-0 truncate">{translate(language(), label.name)}</span>
</Badge>
