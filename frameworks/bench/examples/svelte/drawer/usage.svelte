<script lang="ts">
import { Drawer, DrawerBackdrop, DrawerContent, DrawerGrip, DrawerHeader, DrawerTitle, DrawerTrigger } from "$lib/components/keyframery/drawer"
</script>

<Drawer>
  <DrawerTrigger>Open</DrawerTrigger>
  <DrawerBackdrop />
  <DrawerContent>
    <DrawerGrip />
    <DrawerHeader>
      <DrawerTitle>Title</DrawerTitle>
    </DrawerHeader>
  </DrawerContent>
</Drawer>
