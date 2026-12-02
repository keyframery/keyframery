<script lang="ts">
import { Stepper, StepperList } from "$lib/components/keyframery/stepper"
</script>

<Stepper aria-label="Order progress" interactive={false} value="packed" steps={[
        { value: "placed", label: "Placed" },
        { value: "packed", label: "Packed" },
        { value: "shipped", label: "Shipped" },
      ]}>
  <StepperList />
</Stepper>
