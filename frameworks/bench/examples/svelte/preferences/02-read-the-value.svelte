<!-- Read the value. The component renders from the current preference. -->
<script lang="ts">
  import { createPreference } from "@ui-sdk/core"
  import { Preferences, PreferenceSwitcher, usePreference } from "$lib/components/keyframery/preferences"

  const units = createPreference({
    values: ["km", "miles"],
    defaultValue: "km",
    attribute: "data-units",
  })
  const walks = [
    { name: "Seven Sisters cliff path", km: 22 },
    { name: "Derwentwater loop", km: 16 },
  ]
  const unitsState = usePreference(units)
</script>

<Preferences preferences={[units]}>
  <div class="flex w-full max-w-[300px] flex-col gap-3 text-[13.5px]">
    <PreferenceSwitcher preference={units} labels={{ km: "Kilometres", miles: "Miles" }} aria-label="Units" />
    {#each walks as walk (walk.name)}
      <div class="flex items-center justify-between gap-3">
        <span>{walk.name}</span>
        <span class="text-muted-foreground tabular-nums">{unitsState.current.value === "km" ? `${walk.km} km` : `${(walk.km * 0.621).toFixed(1)} mi`}</span>
      </div>
    {/each}
  </div>
</Preferences>
