<script lang="ts">
  import { Input, type InputProps } from "$lib/components/keyframery/input"

  let { label, ...props }: InputProps & { label: string } = $props()
</script>

<label class="kf-editor-field"><span>{label}</span><Input {...props} /></label>
