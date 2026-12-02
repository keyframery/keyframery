<script lang="ts">
import { Search } from "@lucide/svelte"
import { InputGroup, InputGroupAddon, InputGroupInput } from "$lib/components/keyframery/input-group"
</script>

<InputGroup>
  <InputGroupAddon>
    <Search />
  </InputGroupAddon>
  <InputGroupInput aria-label="Search" placeholder="Search" />
</InputGroup>
