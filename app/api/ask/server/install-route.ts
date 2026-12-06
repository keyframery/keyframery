import type { LanguageModel } from "ai"

import { createAskHandlers } from "./template"

export const maxDuration = 60

// Set this to your provider's AI SDK model, e.g. "anthropic/claude-haiku-5.5" for Vercel AI Gateway.
// Keep credentials in server environment variables.
const model: LanguageModel | undefined = undefined

// Before going live, authenticate this endpoint and authorise every write on your server for the
// signed-in user, including Undo if backed by your API. Ask's approvals let the user review changes.
// The download includes the default template for this route.
export const { GET, POST } = createAskHandlers(model)
