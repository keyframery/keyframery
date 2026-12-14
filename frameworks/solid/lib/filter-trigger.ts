/* Only the trigger uses the press recipe. The reset key still uses CSS. */
export const triggerMotion = "transition-[scale,background-color,box-shadow,color] duration-[calc(200ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.04*var(--kf-flourish,1))] motion-reduce:transition-none!"
export function triggerRef(setAnchor: (element: HTMLElement | null) => void) {
  return setAnchor
}
