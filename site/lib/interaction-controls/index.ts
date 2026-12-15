import { expressive } from "./expressive"
import { spatial } from "./spatial"
import { timing } from "./timing"
import type { InteractionControls } from "./types"

export const interactionControls: Record<string, InteractionControls> = { ...timing, ...spatial, ...expressive }
