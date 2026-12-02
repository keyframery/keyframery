<script lang="ts">
// Collapsed with a menu
// Put `BreadcrumbEllipsis` in a menu trigger to list the pages a long trail leaves out. The menu unfolds from it.

import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "$lib/components/keyframery/breadcrumb"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
</script>

<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink href="/docs">Docs</BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem>
      <Menu>
        <MenuTrigger>
          <BreadcrumbEllipsis />
          {#snippet render({ props, children, state })}
            <button {...props} type="button" aria-label="Show 2 more pages" class={[props.class, "cursor-pointer rounded-[7px] hover:bg-accent"]}>
              {@render children?.(state)}
            </button>
          {/snippet}
        </MenuTrigger>
        <MenuContent align="start">
          <MenuItem value="guides">
            Guides
            {#snippet render({ props, children, state })}
              <a {...props} href="/docs/guides">
                {@render children?.(state)}
              </a>
            {/snippet}
          </MenuItem>
          <MenuItem value="forms">
            Forms
            {#snippet render({ props, children, state })}
              <a {...props} href="/docs/guides/forms">
                {@render children?.(state)}
              </a>
            {/snippet}
          </MenuItem>
        </MenuContent>
      </Menu>
    </BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem>
      <BreadcrumbPage>Validation</BreadcrumbPage>
    </BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>
