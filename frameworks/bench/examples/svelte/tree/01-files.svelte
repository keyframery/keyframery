<!-- File tree. Folders open to their real height. Arrow keys move, right opens, left closes, and typing jumps to a name. -->
<script lang="ts">
  import { File, Folder } from "@lucide/svelte"
  import { Tree, TreeGroup, TreeItem, TreeItemIndicator, TreeItemLabel } from "$lib/components/keyframery/tree"

  type Node = { value: string; label: string; children?: Node[] }
  const files: Node[] = [
    {
      value: "app",
      label: "app",
      children: [
        { value: "app/layout.tsx", label: "layout.tsx" },
        { value: "app/page.tsx", label: "page.tsx" },
        { value: "app/settings", label: "settings", children: [{ value: "app/settings/page.tsx", label: "page.tsx" }] },
      ],
    },
    { value: "components", label: "components", children: [{ value: "components/button.tsx", label: "button.tsx" }] },
    { value: "package.json", label: "package.json" },
  ]
</script>

{#snippet rows(nodes: Node[])}
  {#each nodes as node (node.value)}
    <TreeItem value={node.value}>
      <TreeItemLabel>
        {#if node.children}
          <TreeItemIndicator />
          <Folder />
        {:else}
          <File />
        {/if}
        {node.label}
      </TreeItemLabel>
      {#if node.children}
        <TreeGroup>{@render rows(node.children)}</TreeGroup>
      {/if}
    </TreeItem>
  {/each}
{/snippet}

<Tree aria-label="Files" defaultExpanded={["app"]} defaultValue="app/page.tsx" class="w-full max-w-[260px]">
  {@render rows(files)}
</Tree>
