<script lang="ts">
// A multi-step form
// Linear by default: Continue moves on, and the step buttons go back to any step already reached. Panels arrive from the side you moved toward.

import { Button } from "$lib/components/keyframery/button"
import { Stepper, StepperList, StepperPanel } from "$lib/components/keyframery/stepper"

const steps = [
  { value: "account", label: "Account" },
  { value: "team", label: "Team" },
  { value: "billing", label: "Billing" },
]

let step = $state("account")

function setStep(next: typeof step | ((previous: typeof step) => typeof step)) {
  step = typeof next === "function" ? next(step) : next
}

let index = $derived(steps.findIndex((s) => s.value === step))
</script>

<Stepper aria-label="Set up workspace" steps={steps} value={step} onValueChange={setStep} class="max-w-lg">
  <StepperList />
  <div class="grid text-[13px] *:[grid-area:1/1]">
    <StepperPanel value="account">Choose a name and a password.</StepperPanel>
    <StepperPanel value="team">Invite the people you work with.</StepperPanel>
    <StepperPanel value="billing">Add a card. You won't be charged during the trial.</StepperPanel>
  </div>
  <div class="flex justify-between">
    <Button variant="ghost" disabled={index === 0} onclick={() => setStep(steps[index - 1].value)}>Back</Button>
    <Button variant="primary" disabled={index === steps.length - 1} onclick={() => setStep(steps[index + 1].value)}>Continue</Button>
  </div>
</Stepper>
