<script lang="ts">
  import { speedValue, useSpeed, type KeyframeryProviderProps } from "./keyframery"

  let { speed, motion, children }: KeyframeryProviderProps = $props()
  useSpeed(() => speed)

  $effect(() => {
    const html = document.documentElement
    const value = speedValue(speed)
    const previousMotion = html.getAttribute("data-motion")
    const previousSpeed = html.style.getPropertyValue("--kf-speed")
    const previousSpeedPriority = html.style.getPropertyPriority("--kf-speed")

    if (motion !== undefined) html.setAttribute("data-motion", motion)
    if (value !== undefined) html.style.setProperty("--kf-speed", String(value))

    return () => {
      if (motion !== undefined) {
        if (previousMotion === null) html.removeAttribute("data-motion")
        else html.setAttribute("data-motion", previousMotion)
      }
      if (value !== undefined) {
        if (previousSpeed) html.style.setProperty("--kf-speed", previousSpeed, previousSpeedPriority)
        else html.style.removeProperty("--kf-speed")
      }
    }
  })
</script>

{@render children?.()}
