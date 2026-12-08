<script module lang="ts">
  import { MotionStyleSwitcher, type MotionStyleSwitcherProps as SwitcherProps } from "../preferences"

  export type MotionStyleSwitcherProps = SwitcherProps
</script>

<script lang="ts">
  let { style, ...rest }: MotionStyleSwitcherProps = $props()
  const theme = "--preferences-track:var(--motion-style-track,var(--muted));" +
    "--preferences-key:var(--motion-style-key,var(--kf-preferences-key));" +
    "--preferences-ink:var(--motion-style-ink,var(--muted-foreground));" +
    "--preferences-selected-ink:var(--motion-style-selected-ink,var(--foreground));" +
    "--preferences-height:var(--motion-style-height,2rem);" +
    "--preferences-radius:var(--motion-style-radius,12px);" +
    "--preferences-key-radius:var(--motion-style-key-radius,9px);" +
    "--preferences-gap:var(--motion-style-gap,0.125rem);"
</script>

<MotionStyleSwitcher {...rest} style={theme + (style ?? "")} />
