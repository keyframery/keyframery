<script lang="ts">
  import { Ellipsis, MailPlus, Upload } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import { cn } from "$lib/utils"

  import type { Member } from "./data"
  import { count, date } from "./format"
  import { translate, useT } from "./i18n"
  import { icon, PersonAvatar } from "./kit"
  import ImportDialog from "./settings-import-dialog.svelte"
  import InviteDialog from "./settings-invite-dialog.svelte"
  import { RemovalDialog } from "./settings-kit"
  import RoleDialog from "./settings-role-dialog.svelte"
  import { availableSeats } from "./settings-team"
  import { can, me, useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  let fd = $derived(store.state)
  let language = $derived(fd.appearance.language)
  let person = $derived(me(fd))
  let writable = $derived(can(fd, "team:write"))
  let seats = $derived(availableSeats(fd))
  let inviting = $state(false)
  let importing = $state(false)
  let editing = $state<Member | null>(null)
  let removing = $state<Member | null>(null)
</script>

<Card class="gap-3">
  <CardHeader class="max-sm:has-data-[slot=card-action]:grid-cols-1">
    <CardTitle>{t("Members")}</CardTitle>
    <CardDescription>
      {t("{count} members").replace("{count}", count(fd.team.length, language))}
      {#if Number.isFinite(seats)} · {t("{count} seats available").replace("{count}", count(seats, language))}{/if}
    </CardDescription>
    {#if writable}
      <CardAction class="flex flex-wrap gap-2 max-sm:col-start-1 max-sm:row-start-3 max-sm:mt-2 max-sm:justify-self-start">
        <Button disabled={!seats} onclick={() => (importing = true)}><Upload {...icon} />{t("Import CSV")}</Button>
        <Button variant="primary" disabled={!seats} onclick={() => (inviting = true)}><MailPlus {...icon} />{t("Invite member")}</Button>
      </CardAction>
    {/if}
  </CardHeader>
  <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
    <Table aria-label={t("Members")} class="w-full [--table-height:var(--fd-row-tall,3.5rem)]">
      <TableHeader>
        <TableRow>
          <TableHead class="text-start">{t("Person")}</TableHead>
          <TableHead class="px-1.5 text-start sm:w-40">{t("Role")}</TableHead>
          <TableHead class="hidden text-start md:table-cell">{t("Last active")}</TableHead>
          {#if writable}<TableHead class="w-9 px-1 sm:w-14"><span class="sr-only">{t("Actions")}</span></TableHead>{/if}
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each fd.team as member (member.id)}
          {@const self = person?.id === member.id}
          {@const role = fd.roles.find(({ id }) => id === member.role)}
          {@const manageable = !self && member.role !== "owner" && role?.permissions.every((permission) => can(fd, permission))}
          <TableRow>
            <TableCell class="w-full max-w-0 py-2 sm:w-auto sm:max-w-none">
              <div class="flex min-w-0 items-center gap-2.5">
                <PersonAvatar person={member} size="md" />
                <span class="flex min-w-0 flex-col gap-0.5">
                  <span class="flex min-w-0 flex-wrap items-center gap-1.5 whitespace-normal font-medium">
                    {member.name}
                    {#if self}<span class="text-xs font-normal text-muted-foreground">{t("(you)")}</span>{/if}
                    {#if member.status === "invited"}<Badge variant="outline">{t("Invited")}</Badge>{/if}
                    {#if member.status === "unverified"}<Badge variant="outline">{t("Unverified")}</Badge>{/if}
                  </span>
                  <bdi class="truncate text-xs text-muted-foreground">{member.email}</bdi>
                </span>
              </div>
            </TableCell>
            <TableCell class="px-1.5 whitespace-normal text-muted-foreground">{role?.builtIn ? translate(language, role.name) : role?.name ?? member.role}</TableCell>
            <TableCell class="hidden text-muted-foreground md:table-cell">{date(member.lastActive, language)}</TableCell>
            {#if writable}
              <TableCell class="px-1 text-end">
                {#if manageable}
                  <Menu>
                    <MenuTrigger aria-label={t("Manage {name}").replace("{name}", member.name)}>
                      {#snippet render({ props })}
                        <Button {...props} variant="ghost" size="icon-sm" class={cn(typeof props.class === "string" && props.class)}><Ellipsis {...icon} /></Button>
                      {/snippet}
                    </MenuTrigger>
                    <MenuContent align="end">
                      <MenuItem onSelect={() => (editing = member)}>{t("Change role")}</MenuItem>
                      <MenuItem onSelect={() => (removing = member)}>{t("Remove member")}</MenuItem>
                    </MenuContent>
                  </Menu>
                {/if}
              </TableCell>
            {/if}
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </CardContent>
</Card>
{#if inviting && writable}<InviteDialog onClose={() => (inviting = false)} />{/if}
{#if importing && writable}<ImportDialog onClose={() => (importing = false)} />{/if}
{#if editing && writable}<RoleDialog member={editing} onClose={() => (editing = null)} />{/if}
<RemovalDialog
  removal={removing && writable ? {
    title: t("Remove {name}?").replace("{name}", removing.name),
    description: t("They will lose access to this workspace."),
    label: t("Remove member"), confirm: `Removes ${removing.name} from the team`,
    run: () => { if (removing) store.actions.removeMember(removing.id) },
  } : null}
  onClose={() => (removing = null)}
/>
