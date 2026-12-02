/* The first grid's shown month, used by the root to select the month-change direction. */
export const shownMonthKey = Symbol("kf-calendar-shown-month")
export type ShownMonth = { current: string | null }
