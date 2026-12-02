<script module lang="ts">
  import { motionLabels, motionStyle, type MotionStyleValue, type MotionStylePreference } from "./motion-style"
  import PreferenceSwitcher, { type PreferenceSwitcherProps } from "./preference-switcher.svelte"

  export type MotionStyleSwitcherProps = Omit<PreferenceSwitcherProps<MotionStyleValue>, "preference" | "labels"> & {
    preference?: MotionStylePreference
  }
</script>

<script lang="ts">
  let { preference = motionStyle, "aria-label": label = "Motion style", ...rest }: MotionStyleSwitcherProps = $props()
</script>

<PreferenceSwitcher {...rest} {preference} labels={motionLabels} aria-label={label} />
