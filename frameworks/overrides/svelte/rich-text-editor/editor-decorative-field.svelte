<script lang="ts">
  import { Checkbox } from "$lib/components/keyframery/checkbox"

  let { label, defaultChecked }: { label: string; defaultChecked?: boolean } = $props()
  const id = $props.id()
</script>

<div class="kf-editor-checkbox">
  <Checkbox {id} name="decorative" {defaultChecked} />
  <label for={id}>{label}</label>
</div>
