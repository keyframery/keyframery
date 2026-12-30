import type { ComponentType } from "react"

export function register<Props>(
  tag: string,
  view: ComponentType<Props>,
  schema: { boolean: string[]; number: string[]; events: string[] },
  examples?: Record<string, () => Promise<{ default: ComponentType<Props> }>>,
): void
