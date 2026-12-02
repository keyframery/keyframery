<script lang="ts">
// With checkboxes
// `checkable` adds a checkbox to each item. Checking a folder checks everything in it.

import { Tree, TreeGroup, TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeItemLabel } from "$lib/components/keyframery/tree"

const permissions = [
  { value: "projects", label: "Projects", children: ["View", "Edit", "Delete"] },
  { value: "billing", label: "Billing", children: ["View invoices", "Change plan"] },
]
</script>

<Tree aria-label="Permissions" checkable defaultChecked={["projects/View"]} defaultExpanded={["projects"]} class="w-full max-w-[260px]">
  {#each permissions as group (group.value)}
    <TreeItem value={group.value}>
      <TreeItemLabel>
        <TreeItemIndicator />
        <TreeItemCheckbox />
        {group.label}
      </TreeItemLabel>
      <TreeGroup>
        {#each group.children as child (child)}
          <TreeItem value={`${group.value}/${child}`}>
            <TreeItemLabel>
              <TreeItemCheckbox />
              {child}
            </TreeItemLabel>
          </TreeItem>
        {/each}
      </TreeGroup>
    </TreeItem>
  {/each}
</Tree>
