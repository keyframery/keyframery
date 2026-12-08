export const pickerKey = Symbol("kf-date-picker")
export type PickerContext = {
  shown: { current: string | null }
  readonly months: number
  readonly direction: "next" | "previous" | "none"
  field: HTMLDivElement | undefined
}
