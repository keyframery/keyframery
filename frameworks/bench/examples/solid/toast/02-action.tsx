import { Button } from "@/components/keyframery/button"
import { createToaster, ToastRegion } from "@/components/keyframery/toast"

export default function ToastAction() {
  const toast = createToaster()
  return (
    <>
      <Button
        variant="destructive"
        onClick={() =>
          toast("Email archived", {
            action: { label: "Undo", onAction: () => toast.success("Moved back to the inbox") },
          })
        }
      >
        Archive
      </Button>
      <ToastRegion toaster={toast} />
    </>
  )
}
