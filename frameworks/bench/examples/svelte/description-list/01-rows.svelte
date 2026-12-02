<script lang="ts">
// An order's details, with copy buttons
// A copy button copies the value beside it and confirms on itself with a drawn check. Below 28rem wide the rows stack.

import {
  DescriptionList,
  DescriptionListActions,
  DescriptionListCopy,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
  DescriptionListValue,
} from "$lib/components/keyframery/description-list"

const rows = [
  { label: "Order", value: "#1048", copy: true },
  { label: "Placed", value: "18 November 2026, 14:02" },
  { label: "Payment", value: "Visa ending 4242" },
  { label: "Tracking", value: "1Z 999 AA1 01 2345 6784", copy: true },
]
</script>

<DescriptionList aria-label="Order details" class="max-w-md">
  {#each rows as row (row.label)}
    <DescriptionListItem>
      <DescriptionListTerm>{row.label}</DescriptionListTerm>
      <DescriptionListDetails>
        <DescriptionListValue>{row.value}</DescriptionListValue>
        {#if row.copy}
          <DescriptionListActions>
            <DescriptionListCopy />
          </DescriptionListActions>
        {/if}
      </DescriptionListDetails>
    </DescriptionListItem>
  {/each}
</DescriptionList>
