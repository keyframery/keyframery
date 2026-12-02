<script lang="ts">
import { Stat } from "$lib/components/keyframery/stat"
</script>

<Stat label="Revenue" value={48210} formatValue={(v) => `$${v.toLocaleString("en-US")}`} delta={0.124} />
