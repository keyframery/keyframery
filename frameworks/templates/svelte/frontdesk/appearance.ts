/* How the admin looks and moves: theme, layout, sidebar style and skin, cards, content width, accent,
   language, density, reading direction, motion style and motion speed. The store holds all of it except
   the motion style, which is a UI SDK preference (`frontdeskMotion`) so every Keyframery component,
   popups included, follows it. It remembers choices on this device.

   `useApplyAppearance` puts the choices on the page; `AppearanceDrawer` is the settings sheet. */
export {
  accents, cards, frontdeskMotion, languages, layouts, motionLabels, skins, useApplyAppearance, useRememberAppearance, widths,
  type MotionStyleValue,
} from "./appearance-effects.svelte"
export { default as AppearanceDrawer } from "./appearance-drawer.svelte"
export { default as AppearanceSections } from "./appearance-sections.svelte"
