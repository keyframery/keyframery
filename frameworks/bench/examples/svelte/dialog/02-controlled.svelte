<script lang="ts">
// Controlled
// Pass `open` and `onOpenChange` to open it from code, like after a save.

import { Button } from "$lib/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"

let open = $state(false)

function setOpen(next: typeof open | ((previous: typeof open) => typeof open)) {
  open = typeof next === "function" ? next(open) : next
}

const publish = () => new Promise((resolve) => setTimeout(resolve, 900)).then(() => setOpen(true))
</script>

<Button variant="primary" onclick={publish}>Publish</Button>
<Dialog open={open} onOpenChange={setOpen}>
  <DialogBackdrop />
  <DialogContent>
    <DialogHeader>
      <DialogTitle>It's live</DialogTitle>
      <DialogDescription>Your post is published and shared with 1,204 followers.</DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <DialogClose variant="primary">Done</DialogClose>
    </DialogFooter>
  </DialogContent>
</Dialog>
