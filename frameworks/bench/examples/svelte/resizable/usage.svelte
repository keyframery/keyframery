<script lang="ts">
import { Resizable, ResizableHandle, ResizablePanel } from "$lib/components/keyframery/resizable"
</script>

<Resizable>
  <ResizablePanel defaultSize={30}>Sidebar</ResizablePanel>
  <ResizableHandle />
  <ResizablePanel defaultSize={70}>Content</ResizablePanel>
</Resizable>
