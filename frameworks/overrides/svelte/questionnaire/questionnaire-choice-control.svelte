<script module lang="ts">
  export type QuestionnaireChoiceControlProps = { value: string; type: "radio" | "checkbox"; disabled?: boolean }
</script>

<script lang="ts">
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Radio } from "$lib/components/keyframery/radio"
  let { value, type, disabled }: QuestionnaireChoiceControlProps = $props()
</script>

{#if type === "checkbox"}<Checkbox {value} {disabled} />{:else}<Radio {value} {disabled} class="data-checked:[anchor-name:none]" />{/if}
