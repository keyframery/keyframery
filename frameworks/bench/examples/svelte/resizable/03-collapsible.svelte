<script lang="ts">
// Collapsible, and remembered
// A `collapsible` panel snaps shut when dragged below its `minSize`. `autoSaveId` keeps the layout between visits.

import { Resizable, ResizableHandle, ResizablePanel } from "$lib/components/keyframery/resizable"
</script>

<Resizable autoSaveId="docs-example-layout" class="h-[200px] w-full max-w-[480px] rounded-[14px] border">
  <ResizablePanel defaultSize={30} minSize={20} collapsible>
    <div class="grid h-full place-items-center text-[13px] text-muted-foreground">Drag me shut</div>
  </ResizablePanel>
  <ResizableHandle />
  <ResizablePanel defaultSize={70}>
    <div class="grid h-full place-items-center text-[13px] text-muted-foreground">Content</div>
  </ResizablePanel>
</Resizable>
