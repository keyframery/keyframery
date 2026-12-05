// Support reply
// Format text or choose Link without leaving the reply.
import { RichTextEditor } from "@/components/ui/rich-text-editor"

export default function SupportReply() {
  return <div className="w-full max-w-[630px]">
    <RichTextEditor label="Reply to Morgan" subtitle="Order #4281" format="html"
      defaultValue="<p>Hi Morgan,</p><p>Your replacement is on its way. It should arrive by <strong>Friday, 4 December</strong>.</p><p>Thanks for your patience,<br>Mina</p>"
      placeholder="Write a reply…" counts="words" />
  </div>
}
