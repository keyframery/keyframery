/* The AI SDK chat with Svelte state: `ai`'s AbstractChat (the class @ai-sdk/react's useChat wraps) over a
   ChatState whose fields are runes, so the thread re-renders as the stream arrives. */
import { AbstractChat, type ChatInit, type ChatState, type ChatStatus, type UIMessage } from "ai"

class RuneChatState<Message extends UIMessage> implements ChatState<Message> {
  messages = $state<Message[]>([])
  status = $state<ChatStatus>("ready")
  error = $state<Error | undefined>()
  pushMessage = (message: Message) => { this.messages.push(message) }
  popMessage = () => { this.messages.pop() }
  replaceMessage = (index: number, message: Message) => { this.messages[index] = message }
  snapshot = <T>(thing: T): T => $state.snapshot(thing) as T
}

export class AskChat<Message extends UIMessage> extends AbstractChat<Message> {
  constructor(init: Omit<ChatInit<Message>, "messages">) {
    super({ ...init, state: new RuneChatState<Message>() })
  }
}
