<script module lang="ts">
  import { Preferences } from "@ui-sdk/svelte/preferences"
  import type { ComponentProps } from "svelte"
  import { motionStyle, type MotionStylePreference } from "./motion-style"

  export type MotionStyleProps = Omit<ComponentProps<typeof Preferences>, "preferences"> & { preference?: MotionStylePreference }
</script>

<script lang="ts">
  let { preference = motionStyle, ...rest }: MotionStyleProps = $props()
</script>

<Preferences {...rest} preferences={[preference]} />
