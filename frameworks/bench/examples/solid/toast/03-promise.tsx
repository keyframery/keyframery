import { Button } from "@/components/keyframery/button"
import { createToaster, ToastRegion } from "@/components/keyframery/toast"

const publish = () => new Promise((resolve) => setTimeout(resolve, 1800))

export default function ToastPromise() {
  const toast = createToaster()
  return (
    <>
      <Button
        variant="primary"
        onClick={() => toast.promise(publish, { loading: "Publishing…", success: "Published", error: "Couldn't publish" })}
      >
        Publish
      </Button>
      <ToastRegion toaster={toast} side="top" align="center" />
    </>
  )
}
