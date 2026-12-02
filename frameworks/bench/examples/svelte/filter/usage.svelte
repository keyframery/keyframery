<script lang="ts">
import { Filter } from "$lib/components/keyframery/filter"
</script>

<Filter label="Status" options={[
        { value: "paid", label: "Paid", count: 12 },
        { value: "pending", label: "Pending", count: 4 },
      ]} />
