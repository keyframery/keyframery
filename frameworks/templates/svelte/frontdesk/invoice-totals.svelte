<script lang="ts">
  import type { Invoice } from "./data"
  import { money } from "./format"
  import { useLanguage } from "./i18n"
  import { invoiceSummary } from "./invoice-pdf"
  import { summaryLabel, usePeopleT } from "./people-strings"

  let { invoice }: { invoice: Pick<Invoice, "subtotal" | "discount" | "taxRate" | "tax" | "total"> } = $props()
  const language = useLanguage()
  const t = usePeopleT()
  let amounts = $derived(invoiceSummary(invoice))
</script>

<dl class="grid gap-2.5 tabular-nums">
  {#each amounts as { id, value }, index (id)}
    {@const total = index === amounts.length - 1}
    <div class={total ? "mt-1 flex justify-between gap-3 border-t pt-3 font-semibold" : "flex justify-between gap-3"}>
      <dt class={total ? undefined : "text-muted-foreground"}><bdi>{summaryLabel(t, id, invoice.taxRate, language())}</bdi></dt>
      <dd><bdi dir="ltr">{money(value, language())}</bdi></dd>
    </div>
  {/each}
</dl>
