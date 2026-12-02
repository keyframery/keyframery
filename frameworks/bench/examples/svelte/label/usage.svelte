<script lang="ts">
import { Input } from "$lib/components/keyframery/input"
import { Label, LabelMarker } from "$lib/components/keyframery/label"
</script>

<Label for="name">
  Name{" "}
  <LabelMarker>Required</LabelMarker>
</Label>
<Input id="name" required />
