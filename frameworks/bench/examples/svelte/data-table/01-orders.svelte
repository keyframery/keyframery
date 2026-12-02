<script lang="ts">
  // A list screen
  import { Download } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem } from "$lib/components/keyframery/menu"

  type Member = { id: string; name: string; team: string; role: "Owner" | "Editor" | "Viewer"; trips: number }

  const people = ["Maya Chen", "Tom Okafor", "Ines Duarte", "Sam Price", "Lena Brandt", "Joe Walsh", "Aiko Mori", "Ravi Shah", "Clara Ruiz", "Ola Nord", "Ben Carter", "Nia Evans"]
  const teams = ["Lisbon", "Leeds", "Berlin"]
  const roles = ["Owner", "Editor", "Viewer"] as const
  const members: Member[] = people.map((name, i) => ({ id: String(i + 1), name, team: teams[i % 3], role: roles[(i * 7) % 3], trips: (i * 5) % 13 }))

  function columnDefinitions(name: DataTableColumnDef<Member>["cell"], role: DataTableColumnDef<Member>["cell"]): DataTableColumnDef<Member>[] {
    return [
      { id: "name", header: "Name", searchable: true, hideable: false, sticky: true, cell: name },
      { id: "team", header: "Team", filter: { options: teams.map((value) => ({ value })) } },
      { id: "role", header: "Role", filter: { options: roles.map((value) => ({ value })) }, cell: role },
      { id: "trips", header: "Trips", align: "end", hideBelow: "sm" },
    ]
  }
</script>

{#snippet name(member: Member)}<span class="font-medium">{member.name}</span>{/snippet}
{#snippet role(member: Member)}<Badge variant={member.role === "Owner" ? "default" : "secondary"}>{member.role}</Badge>{/snippet}
{#snippet exportIcon()}<Download size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}

<DataTable label="Team members" class="w-full max-w-[720px]" data={members} columns={columnDefinitions(name, role)}
  defaultPageSize={5} pageSizes={[5, 10, 20]} searchPlaceholder="Search people">
  {#snippet rowActions()}
    <MenuItem value="edit">Edit</MenuItem>
    <MenuItem value="remove" destructive>Remove</MenuItem>
  {/snippet}
  {#snippet bulkActions()}
    <DataTableBulkAction icon={exportIcon} label="Export" />
  {/snippet}
</DataTable>
