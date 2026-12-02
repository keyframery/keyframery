<script lang="ts">
import { NumberInput, NumberInputControl, NumberInputDecrement, NumberInputGroup, NumberInputIncrement } from "$lib/components/keyframery/number-input"
</script>

<NumberInput defaultValue={1} min={0}>
  <NumberInputGroup>
    <NumberInputDecrement aria-label="Decrease" />
    <NumberInputControl aria-label="Quantity" />
    <NumberInputIncrement aria-label="Increase" />
  </NumberInputGroup>
</NumberInput>
