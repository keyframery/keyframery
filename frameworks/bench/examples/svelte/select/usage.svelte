<script lang="ts">
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"

// Give UI SDK the same labels before its manually rendered list opens.
const items = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]
</script>

<Select defaultValue="light" {items}>
  <SelectTrigger aria-label="Theme">
    <SelectValue />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="light">Light</SelectItem>
    <SelectItem value="dark">Dark</SelectItem>
  </SelectContent>
</Select>
