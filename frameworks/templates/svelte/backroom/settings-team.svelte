<script lang="ts">
  import { MailPlus } from "@lucide/svelte"

  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import type { Member, Role } from "./data"
  import { ago, plural } from "./format"
  import { Choice, icon, LabelledField, PersonAvatar } from "./kit"
  import { me, useStore } from "./store.svelte"

  const ROLES: { value: Role; label: string; hint: string }[] = [
    { value: "owner", label: "Owner", hint: "Everything, including billing and closing the store." },
    { value: "admin", label: "Admin", hint: "Everything except billing." },
    { value: "staff", label: "Staff", hint: "Orders, products and customers." },
    { value: "viewer", label: "Viewer", hint: "Can look at everything, change nothing." },
  ]
  const roleOptions = ROLES.map(({ value, label }) => ({ value, label, disabled: value === "owner" }))
  const inviteRoles = roleOptions.filter((option) => option.value !== "owner")

  const store = useStore()
  const { actions } = store
  const person = $derived(me(store.state))
  const seats = $derived(store.state.plan.usage.find((u) => u.label === "Staff seats"))
  const isOwner = $derived(person?.role === "owner")
  let inviting = $state(false)
  let removing = $state.raw<Member | null>(null)
  let email = $state("")
  let role = $state<Role>("staff")
  let error = $state<string | null>(null)

  function openInvite() {
    email = ""
    role = "staff"
    error = null
    inviting = true
  }

  function submitInvite(event: SubmitEvent) {
    event.preventDefault()
    const address = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(address)) {
      error = "Enter an email address like name@example.com."
      return
    }
    if (store.state.team.some((m) => m.email === address)) {
      error = "They're already on the team."
      return
    }
    actions.inviteMember(address, role)
    inviting = false
  }
</script>

<Card class="gap-3">
  <CardHeader>
    <CardTitle>Team</CardTitle>
    <CardDescription>
      {plural(store.state.team.length, "person", "people")}
      {seats ? ` · ${seats.limit - store.state.team.length} of ${seats.limit} seats free` : ""}
    </CardDescription>
    <CardAction>
      <Button variant="primary" onclick={openInvite} disabled={!!seats && store.state.team.length >= seats.limit}>
        <MailPlus {...icon} />
        Invite
      </Button>
    </CardAction>
  </CardHeader>
  <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
    <Table aria-label="Team" class="w-full min-w-[620px] [--table-height:var(--br-row-tall,3.5rem)]">
      <TableHeader>
        <TableRow>
          <TableHead class="text-start">Person</TableHead>
          <TableHead class="w-40 text-start">Role</TableHead>
          <TableHead class="hidden text-start md:table-cell">Last active</TableHead>
          <TableHead class="w-24 text-end"><span class="sr-only">Actions</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each store.state.team as member (member.id)}
          {@const self = member.id === person?.id}
          <TableRow>
            <TableCell>
              <span class="flex min-w-0 items-center gap-2.5">
                <PersonAvatar person={member} size="md" />
                <span class="flex min-w-0 flex-col gap-0.5">
                  <span class="flex items-center gap-1.5 truncate font-medium">
                    {member.name}
                    {#if self}<span class="text-[12px] font-normal text-muted-foreground">(you)</span>{/if}
                    {#if member.status === "invited"}<Badge variant="outline">Invited</Badge>{/if}
                  </span>
                  <span class="truncate text-[12px] text-muted-foreground">{member.title || member.email}</span>
                </span>
              </span>
            </TableCell>
            <TableCell>
              <Choice label={`Role for ${member.name}`} value={member.role} disabled={self || member.role === "owner" || !isOwner}
                onChange={(value) => actions.changeRole(member.id, value as Role)} options={roleOptions} />
            </TableCell>
            <TableCell class="hidden text-muted-foreground md:table-cell">{member.status === "invited" ? `Invited ${ago(member.lastActive)}` : ago(member.lastActive)}</TableCell>
            <TableCell class="text-end">
              {#if !self && member.role !== "owner"}
                <Button size="sm" variant="ghost" onclick={() => { removing = member }} disabled={!isOwner}>Remove</Button>
              {/if}
            </TableCell>
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </CardContent>
</Card>

<Card>
  <CardHeader><CardTitle>What each role can do</CardTitle></CardHeader>
  <CardContent>
    <dl class="grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-[120px_1fr]">
      {#each ROLES as role (role.value)}
        <dt class="font-medium">{role.label}</dt>
        <dd class="text-muted-foreground">{role.hint}</dd>
      {/each}
    </dl>
  </CardContent>
</Card>

<Dialog open={inviting} onOpenChange={(open) => { if (!open) inviting = false }}>
  <DialogBackdrop />
  <DialogContent initialFocus="[data-invite-email]">
    <form onsubmit={submitInvite} novalidate class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>Invite to the team</DialogTitle>
        <DialogDescription>They get an email with a link to set a password. It works for 7 days.</DialogDescription>
      </DialogHeader>
      <LabelledField label="Email" {error}>
        <Input type="email" data-invite-email="" value={email} onValueChange={(value) => {
          email = value
          error = null
        }} placeholder="name@example.com" />
      </LabelledField>
      <LabelledField label="Role" hint={ROLES.find((option) => option.value === role)?.hint}>
        <Choice label="Role" value={role} onChange={(value) => { role = value as Role }} options={inviteRoles} />
      </LabelledField>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="primary" type="submit">Send invitation</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
<AlertDialog open={!!removing} onOpenChange={(open) => { if (!open) removing = null }}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
      <AlertDialogDescription>They're signed out at once and can't sign in again. Their notes and order history stay.</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>Keep</AlertDialogClose>
      <AlertDialogClose variant="destructive" data-agent-confirm={`Removes ${removing?.name} from the team`} onclick={() => {
        if (removing) actions.removeMember(removing.id)
        removing = null
      }}>Remove</AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
