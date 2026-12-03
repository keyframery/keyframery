<script lang="ts">
  import { Check, Search } from "@lucide/svelte"

  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardFooter, CardTitle } from "$lib/components/keyframery/card"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Input } from "$lib/components/keyframery/input"

  import type { App } from "./extras"
  import { Choice, icon, LabelledField, pageStack, PageHeader } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const SHOW = [
    { value: "all", label: "All apps" },
    { value: "connected", label: "Connected" },
    { value: "available", label: "Not connected" },
  ]
  const SORT = [
    { value: "category", label: "By kind" },
    { value: "az", label: "A to Z" },
    { value: "za", label: "Z to A" },
  ]

  /** What each app asks to do and the information it needs. */
  const PERMISSIONS: Record<App["category"], string[]> = {
    Payments: ["Create payments at checkout", "Refund payments you refund here", "Read payouts for the dashboard"],
    Messages: ["Read and send messages for the Inbox", "Post alerts you choose"],
    Files: ["Read the folder you choose", "Attach files to products"],
    Reports: ["Write a copy of orders and stock", "Read nothing back"],
    "Sales channels": ["Read products, customers and orders once", "Nothing is changed in the other store"],
  }
  const ASK: Record<App["category"], { label: string; placeholder: string }> = {
    Payments: { label: "Account email", placeholder: "accounts@tidelineprints.com" },
    Messages: { label: "Address or channel", placeholder: "#orders" },
    Files: { label: "Folder", placeholder: "Print masters" },
    Reports: { label: "Where to write", placeholder: "Tideline orders 2026" },
    "Sales channels": { label: "Store address", placeholder: "tideline.myshopify.com" },
  }

  const store = useStore()
  const { actions } = store
  const router = useRouter()
  const search = $derived(router.query.get("q") ?? "")
  const show = $derived(router.query.get("show") ?? "all")
  const sort = $derived(router.query.get("sort") ?? "category")
  const list = $derived(store.state.apps
    .filter((a) => (show === "connected" ? a.connected : show === "available" ? !a.connected : true))
    .filter((a) => !search.trim() || `${a.name} ${a.category} ${a.description}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (sort === "az" ? a.name.localeCompare(b.name) : sort === "za" ? b.name.localeCompare(a.name) : 0)))
  const connected = $derived(store.state.apps.filter((a) => a.connected).length)

  let connecting = $state.raw<App | null>(null)
  let managing = $state.raw<App | null>(null)
  let confirming = $state(false)
  let value = $state("")
  let error = $state<string | null>(null)
  let busy = $state(false)

  function openConnect(app: App) {
    value = ""
    error = null
    busy = false
    connecting = app
  }

  async function submitConnection(event: SubmitEvent) {
    event.preventDefault()
    const app = connecting
    if (!app || busy) return
    if (value.trim().length < 3) {
      error = `Enter the ${ASK[app.category].label.toLowerCase()}.`
      return
    }
    busy = true
    const account = value.trim()
    await new Promise((resolve) => setTimeout(resolve, 700))
    actions.connectApp(app.id, account)
    if (connecting === app) connecting = null
  }

  function openManage(app: App) {
    confirming = false
    managing = app
  }
</script>

<div class={pageStack}>
  <PageHeader title="Apps" description={`${connected} of ${store.state.apps.length} connected. Each one works with the orders, products and customers already here.`} />
  <div class="flex flex-wrap items-center gap-2">
    <div class="relative w-full sm:w-64">
      <Search {...icon} class="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <Input aria-label="Search apps" placeholder="Search apps" value={search} class="ps-8" onValueChange={(value) => router.setQuery({ q: value || null }, { replace: true })} />
    </div>
    <Choice label="Show" value={show} onChange={(v) => router.setQuery({ show: v === "all" ? null : v }, { replace: true })} options={SHOW} class="w-40" />
    <Choice label="Sort" value={sort} onChange={(v) => router.setQuery({ sort: v === "category" ? null : v }, { replace: true })} options={SORT} class="w-36 sm:ms-auto" />
  </div>
  {#if list.length}
    <ul class="grid gap-[var(--br-gap)] sm:grid-cols-2 xl:grid-cols-3" aria-label="Apps">
      {#each list as a (a.id)}
        <li>
          <Card class="h-full gap-4">
            <CardContent class="flex flex-1 flex-col gap-3">
              <div class="flex items-center gap-3">
                <span class="grid size-10 shrink-0 place-items-center rounded-[10px] bg-background shadow-[0_0_0_1px_var(--border)] dark:bg-white">
                  <img src={a.logo} alt="" class="size-6 object-contain" />
                </span>
                <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                  <CardTitle>{a.name}</CardTitle>
                  <span class="text-[12px] text-muted-foreground">{a.category}</span>
                </div>
                {#if a.connected}<Badge variant="success" class="shrink-0 self-start">Connected</Badge>{/if}
              </div>
              <p class="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{a.connected && a.account ? a.account : a.description}</p>
            </CardContent>
            <CardFooter>
              {#if a.connected}
                <Button onclick={() => openManage(a)}>Manage</Button>
              {:else}
                <Button variant="primary" onclick={() => openConnect(a)}>Connect</Button>
              {/if}
            </CardFooter>
          </Card>
        </li>
      {/each}
    </ul>
  {:else}
    <Empty class="py-16">
      <EmptyHeader>
        <EmptyTitle>No apps match</EmptyTitle>
        <EmptyDescription>Try another name, or show all apps.</EmptyDescription>
      </EmptyHeader>
      <Button onclick={() => router.setQuery({ q: null, show: null }, { replace: true })}>Clear the search</Button>
    </Empty>
  {/if}
  {#if connecting}
    {@const ask = ASK[connecting.category]}
    <Dialog open onOpenChange={(open) => { if (!open) connecting = null }}>
      <DialogBackdrop />
      <DialogContent initialFocus="[data-connect-account]">
        <form onsubmit={submitConnection} novalidate class="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Connect {connecting.name}</DialogTitle>
            <DialogDescription>{connecting.description}</DialogDescription>
          </DialogHeader>
          <div class="flex flex-col gap-2 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
            <span class="font-medium">{connecting.name} will be able to</span>
            <ul class="flex flex-col gap-1.5">
              {#each PERMISSIONS[connecting.category] as permission (permission)}
                <li class="flex items-start gap-2 text-muted-foreground">
                  <Check {...icon} class="mt-0.5 shrink-0 text-foreground" />
                  {permission}
                </li>
              {/each}
            </ul>
          </div>
          <LabelledField label={ask.label} {error}>
            <Input {value} data-connect-account="" placeholder={ask.placeholder} onValueChange={(next) => { value = next; error = null }} />
          </LabelledField>
          <DialogFooter>
            <DialogClose>Cancel</DialogClose>
            <Button variant="primary" type="submit" disabled={busy}>{busy ? "Connecting…" : `Connect ${connecting.name}`}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  {/if}
  <Dialog open={!!managing && !confirming} onOpenChange={(open) => { if (!open) managing = null }}>
    <DialogBackdrop />
    <DialogContent>
      <div class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>{managing?.name}</DialogTitle>
          <DialogDescription>Connected to {managing?.account}.</DialogDescription>
        </DialogHeader>
        <ul class="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
          {#if managing}
            {#each PERMISSIONS[managing.category] as permission (permission)}
              <li class="flex items-start gap-2">
                <Check {...icon} class="mt-0.5 shrink-0 text-foreground" />
                {permission}
              </li>
            {/each}
          {/if}
        </ul>
        <DialogFooter class="sm:justify-between">
          <Button variant="destructive" onclick={() => { confirming = true }}>Disconnect</Button>
          <DialogClose>Done</DialogClose>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
  <AlertDialog open={!!managing && confirming} onOpenChange={(open) => { if (!open) confirming = false }}>
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Disconnect {managing?.name}?</AlertDialogTitle>
        <AlertDialogDescription>{managing?.category === "Payments" ? "Customers can't pay this way until you connect it again." : "It stops at once. Nothing already copied is deleted."}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>Keep it</AlertDialogClose>
        <AlertDialogClose variant="destructive" data-agent-confirm={`Disconnects ${managing?.name}`} onclick={() => {
          if (managing) actions.disconnectApp(managing.id)
          managing = null
        }}>Disconnect</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</div>
