/** Tideline Prints. A sample store kept in memory for the lifetime of this component. */
import { createMemo, createSignal, For } from "solid-js"
import { createToaster, Toast, ToastClose, ToastRegion, ToastTitle } from "@/components/keyframery/toast"
import { Switch } from "@/components/keyframery/switch"
import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Account, Choices, createRouter, Field, Form, Grid, Heading, Numbers, Panel, Shell, text, Trend } from "../admin"
import { analytics, customerOf, initialState, me, orderByNumber, overview, payoutsOf, reducer, type Action, type Period } from "./store"
import { type Order, type Product, type Role, variantTitle, NOW } from "./data"
import { savedReplies, type Discount } from "./extras"
import { day, money, percent } from "./format"
import { downloadOrdersCsv } from "./export"

const nav = [
  { label: "Store", links: [["/", "Dashboard"], ["/orders", "Orders"], ["/products", "Products"], ["/inventory", "Inventory"], ["/customers", "Customers"], ["/reviews", "Reviews"], ["/discounts", "Discounts"], ["/payouts", "Payouts"]] },
  { label: "Workspace", links: [["/inbox", "Inbox"], ["/apps", "Apps"], ["/notifications", "Notifications"]] },
  { label: "Account", links: [["/settings", "Settings"], ["/settings/account", "Account"], ["/settings/appearance", "Appearance"], ["/settings/team", "Team and roles"], ["/settings/billing", "Billing"], ["/settings/notifications","Notification settings"], ["/help", "Help"], ["/sign-in", "Sign out"]] },
].map(group => ({ ...group, links: group.links.map(([to, label]) => ({ to, label })) }))

export function Backroom(props: { basePath?: string; askEndpoint?: string | null } = {}) {
  const [state, setState] = createSignal(initialState())
  const toaster = createToaster({ duration: 3000 })
  const setMessage = (text: string) => { if (text) toaster(text) }
  const router = createRouter(props.basePath)
  const { path, go } = router
  const person = () => me(state())!
  const id = () => path().split("/")[2]
  const send = (action: Action, status = "Changes saved") => {
    setState(previous => reducer(previous, action))
    setMessage(status)
  }
  const search = () => [
    ...state().orders.map(o => ({ label: "#" + o.number + " · " + customerOf(state(), o.customerId)?.name, to: "/orders/" + o.number })),
    ...state().products.map(p => ({ label: p.name, to: "/products/" + p.id })),
    ...state().customers.map(c => ({ label: c.name, hint: c.email, to: "/customers/" + c.id })),
    ...state().conversations.map(c => ({ label: c.subject, to: "/inbox/" + c.id })),
  ]
  const orders = (list: Order[], recent = false) => <Grid go={go} label={recent ? "Recent orders" : "All orders"} limit={recent ? 6 : undefined}
    columns={["Order", "Customer", "Placed", "Payment", "Fulfilment", "Total"]}
    rows={list.map(o => ({ to: "/orders/" + o.number, cells: ["#" + o.number, customerOf(state(), o.customerId)?.name ?? "", day(o.createdAt), o.payment, o.status === "cancelled" ? o.status : o.fulfilment, money(o.total)] }))} />

  function Dashboard() {
    const data = createMemo(() => overview(state(), state().period))
    const visits = createMemo(() => analytics(state(), state().period))
    const [traffic, setTraffic] = createSignal(false)
    return <>
      <Heading title="Dashboard">
        <SegmentedControl aria-label="Period" value={String(state().period)} onValueChange={value => value && send({ type: "period/set", period: Number(value) as Period }, "")}>
          {[7, 30, 90].map(n => <SegmentedControlItem value={String(n)}>{n} days</SegmentedControlItem>)}
        </SegmentedControl>
        <Button onClick={() => downloadOrdersCsv(state(), state().period)}>Export</Button>
      </Heading>
      <SegmentedControl aria-label="Dashboard view" value={traffic() ? "analytics" : "overview"} onValueChange={value => setTraffic(value === "analytics")}>
        <SegmentedControlItem value="overview">Overview</SegmentedControlItem><SegmentedControlItem value="analytics">Analytics</SegmentedControlItem>
      </SegmentedControl>
      <Numbers items={traffic() ? [["Sessions", visits().now.sessions], ["Purchases", visits().now.purchased], ["Conversion", percent(visits().conversion.value)], ["Orders", data().orders.value]]
        : [["Revenue", money(data().revenue.value)], ["Orders", data().orders.value], ["Average order", money(data().average.value)], ["Refund rate", percent(data().refundRate.value)]]} />
      <div class="grid gap-4 lg:grid-cols-[1.75fr_1fr]">
        <Trend title={traffic() ? "Sessions" : "Revenue"} labels={data().buckets.map(b => day(b.from))} values={traffic() ? visits().buckets.map(b => b.sessions) : data().buckets.map(b => b.revenue)} format={traffic() ? String : money} />
        <Panel title="Best sellers">
          <For each={data().bestSellers}>{row => <button class="flex w-full items-center gap-3 text-start text-[13px] hover:underline" onClick={() => go("/products/" + row.product.id)}>
            <img src={row.product.photo} alt="" class="size-9 rounded-md object-cover" />{row.product.name}<span class="ms-auto tabular-nums">{money(row.revenue)}</span>
          </button>}</For>
        </Panel>
      </div>
      {orders(data().recent, true)}
    </>
  }

  function CreateOrder() {
    const [step, setStep] = createSignal(0)
    const [product, setProduct] = createSignal(state().products[0])
    const [customer, setCustomer] = createSignal(state().customers[0])
    const [quantity, setQuantity] = createSignal(1)
    const [variant, setVariant] = createSignal(product().variants[0])
    const total = () => variant().price * quantity()
    const submit = (data: FormData) => {
      if (step() === 0) setCustomer(state().customers.find(c => c.id === text(data, "customer"))!)
      if (step() === 1) {
        const next = state().products.find(p => p.id === text(data, "product"))!
        if (product() !== next) setVariant(next.variants[0])
        setProduct(next)
      }
      if (step() === 2) {
        setQuantity(Number(data.get("quantity")))
        setVariant(product().variants.find(v => v.id === text(data, "variant"))!)
      }
      if (step() < 3) return setStep(v => v + 1)
      const number = Math.max(...state().orders.map(o => o.number)) + 1
      const createdAt = new Date(NOW).toISOString()
      send({ type: "order/create", order: { number, customerId: customer().id, address: customer().address, channel: "online", createdAt,
        lines: [{ productId: product().id, variantId: variant().id, name: product().name, quantity: quantity(), price: variant().price, photo: product().photo, variantTitle: variantTitle(variant()) }],
        shipping: 0, shippingMethod: "Standard", discount: 0, tax: Math.round(total() * 23 / 123), total: total(), subtotal: total(), refunded: 0,
        payment: "pending", fulfilment: "unfulfilled", status: "open", events: [{ id: String(number), at: createdAt, kind: "placed", text: "Order created" }] } }, "Order created")
      go("/orders/" + number)
    }
    return <Panel title={"Create order · " + (step() + 1) + " of 4"}>
      <Form submit={submit} label={step() === 3 ? "Create order" : "Continue"}>
        {step() === 0 && <Choices name="customer" label="Customer" value={customer().id} options={state().customers.map(c => [c.id, c.name])} />}
        {step() === 1 && <Choices name="product" label="Product" value={product().id} options={state().products.map(p => [p.id, p.name])} />}
        {step() === 2 && <>
          <Choices name="variant" label="Variant" value={variant().id} options={product().variants.map(v => [v.id, variantTitle(v) + " · " + money(v.price)])} />
          <Field name="quantity" label="Quantity" type="number" min={1} value={quantity()} />
        </>}
        {step() === 3 && <p>{customer().name} · {quantity()} × {product().name} · {variantTitle(variant())} · {money(total())}</p>}
      </Form>
      {step() > 0 && <Button onClick={() => setStep(v => v - 1)}>Back</Button>}
    </Panel>
  }

  function OrderDetail() {
    const order = () => orderByNumber(state(), Number(id()))
    const [action, setAction] = createSignal("")
    if (!order()) return <Missing />
    const o = () => order()!
    const number = o().number
    const by = person().name
    const document = () => path().split("/")[3]
    return <>
      <Heading title={(document() === "invoice" ? "Invoice " : document() ? "Packing slip " : "Order ") + "#" + number}>
        {document() ? <Button class="print:hidden" onClick={() => window.print()}>Print</Button> : <>
          <Button onClick={() => go(path() + "/invoice")}>Invoice</Button>
          <Button onClick={() => go(path() + "/packing-slip")}>Packing slip</Button>
        </>}
      </Heading>
      <Panel title={customerOf(state(), o().customerId)?.name}>
        <p>{o().address.line1}, {o().address.city} · {o().status} · {o().payment} · {o().fulfilment}</p>
        {o().lines.map(line => <div class="flex items-center gap-3">
          <img src={line.photo} class="size-12 rounded object-cover" alt="" />
          <span>{line.quantity} × {line.name} · {line.variantTitle}</span>
          <strong class="ms-auto">{money(line.quantity * line.price)}</strong>
        </div>)}
        <p>Total {money(o().total)} · Refunded {money(o().refunded)}</p>
      </Panel>
      {!document() && <>
        {o().status === "open" && <Panel title="Actions">
          <div class="flex flex-wrap gap-2">
            {o().payment === "pending" && <Button onClick={() => send({ type: "order/markPaid", number, by })}>Mark as paid</Button>}
            {o().fulfilment === "unfulfilled" && <Button variant="primary" onClick={() => setAction("Fulfil order")}>Fulfil order</Button>}
            {o().refunded < o().total && o().payment !== "pending" && <Button onClick={() => setAction("Refund")}>Refund</Button>}
            <Button onClick={() => setAction("Add note")}>Add note</Button>
            {o().fulfilment === "unfulfilled" && <Button variant="destructive" onClick={() => setAction("Cancel order")}>Cancel order</Button>}
          </div>
          {action() && <Form label={"Confirm " + action().toLowerCase()} submit={data => {
            const reason = text(data, "reason")
            if (action() === "Fulfil order") send({ type: "order/fulfil", number, by, carrier: text(data, "carrier"), tracking: text(data, "tracking") })
            else if (action() === "Add note") send({ type: "order/note", number, by, text: reason })
            else if (action() === "Refund") send({ type: "order/refund", number, by, amount: Number(data.get("amount")), reason })
            else send({ type: "order/cancel", number, by, reason })
            setAction("")
          }}>
            {action() === "Fulfil order" ? <><Field name="carrier" label="Carrier" /><Field name="tracking" label="Tracking number" /></> :
              <Field name="reason" label={action() === "Add note" ? "Note" : "Reason"} />}
            {action() === "Refund" && <Field name="amount" label="Refund in cents" type="number" min={1} max={o().total - o().refunded} value={o().total - o().refunded} />}
          </Form>}
        </Panel>}
        <Panel title="Timeline">{o().events.map(e => <p>{day(e.at)} · {e.text}</p>)}</Panel>
      </>}
    </>
  }

  function ProductEditor() {
    const current = state().products.find(p => p.id === id())
    if (!current && id() !== "new") return <Missing />
    const key = current?.id ?? crypto.randomUUID()
    const original = current ?? state().products[0]
    const submit = (form: FormData) => {
      const name = text(form, "name")
      const product: Product = {
        ...original, name, id: key, description: text(form, "description"),
        handle: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        status: text(form, "status") as Product["status"],
        variants: original.variants.map((v, i) => ({
          ...v, productId: key, id: current ? v.id : key + "-" + i,
          price: Number(form.get("price" + i)), stock: Number(form.get("stock" + i)),
        })),
      }
      send({ type: current ? "product/save" : "product/create", product })
      go("/products")
    }
    return <Panel title={current?.name ?? "Add product"}>
      <Form submit={submit}>
        <Field name="name" label="Name" value={current?.name} />
        <Field name="description" label="Description" value={current?.description} />
        <Choices name="status" label="Status" value={current?.status ?? "draft"} options={["draft", "active", "archived"].map(s => [s,s])} />
        {original.variants.map((v,i) => <fieldset class="grid grid-cols-2 gap-3 border-t border-border pt-3">
          <legend>{variantTitle(v)}</legend>
          <Field name={"price" + i} label="Price in cents" value={v.price} type="number" min={0} />
          <Field name={"stock" + i} label="Stock" value={current ? v.stock : 0} type="number" min={0} />
        </fieldset>)}
      </Form>
    </Panel>
  }

  function Missing() {
    return <Panel title="Page not found"><Button onClick={() => go("/")}>Return to the dashboard</Button></Panel>
  }

  function Team() {
    const roles: [string, string][] = [["admin", "Admin"], ["staff", "Staff"], ["viewer", "Viewer"]]
    return <>
      <Panel title="Invite a member">
        <Form label="Add invitation" submit={fields => {
          const email = text(fields, "email").toLowerCase()
          if (state().team.some(m => m.email.toLowerCase() === email)) return setMessage("This address is already on the team")
          send({ type: "team/invite", member: { id: crypto.randomUUID(), name: text(fields,"name"), email,
            role: text(fields, "role") as Role, status: "invited", lastActive: new Date().toISOString(), title: "",
          } }, "Sample invitation added")
        }}>
          <Field label="Name" name="name" />
          <Field label="Email" name="email" type="email" />
          <Choices name="role" label="Role" options={roles} value="staff" />
        </Form>
      </Panel>
      <Panel title="Team and roles">
        <For each={state().team}>{member =>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div><p>{member.name}</p><p class="text-xs text-muted-foreground">{member.email} · {member.status}</p></div>
            {member.role === "owner" ? <span>Owner</span> :
              <form class="flex items-end gap-2" onSubmit={event => {
                event.preventDefault()
                send({ type: "team/role", id: member.id, role: text(new FormData(event.currentTarget), "role") as Role })
              }}>
                <Choices name="role" label={"Role for " + member.name} value={member.role} options={roles} />
                <Button type="submit">Save</Button>
              </form>}
          </div>
        }</For>
      </Panel>
    </>
  }

  function StorePage() {
    const section = path().split("/")[1]
    const key = id()
    switch (section) {
      case "": return <Dashboard />
      case "orders": return key === "new" ? <CreateOrder /> : key ? <OrderDetail /> : <>
        <Heading title="Orders"><Button variant="primary" onClick={() => go("/orders/new")}>Create order</Button></Heading>
        {orders([...state().orders].reverse())}
      </>
      case "inventory":
      case "products": return key ? <ProductEditor /> : <>
        <Heading title={section === "inventory" ? "Inventory" : "Products"}>
          <Button onClick={() => go("/products/new")}>Add product</Button>
        </Heading>
        <Grid label="Catalog" go={go} columns={["Name", "Collection", "Status", "In stock", "From"]}
          rows={state().products.map(p => ({ cells: [p.name, p.collection, p.status, p.variants.reduce((a,v) => a + v.stock, 0), money(Math.min(...p.variants.map(v => v.price)))], to: "/products/" + p.id }))} />
      </>
      case "customers": {
        const customer = customerOf(state(), key)
        if (!key) return <Grid go={go} label="Customers" columns={["Name", "Email", "City", "Orders"]}
          rows={state().customers.map(c => ({ cells: [c.name, c.email, c.address.city, state().orders.filter(o => o.customerId === c.id).length], to: "/customers/" + c.id }))} />
        if (!customer) return <Missing />
        return <>
          <Panel title={customer.name}>
            <Form submit={data => send({ type: "customer/update", id: key, patch: { name: text(data, "name"), email: text(data, "email"), note: text(data, "note") } })}>
              <Field label="Name" name="name" value={customer.name} />
              <Field label="Email" type="email" name="email" value={customer.email} />
              <Input aria-label="Note" name="note" value={customer.note} />
            </Form>
          </Panel>
          {orders(state().orders.filter(o => o.customerId === key))}
        </>
      }
      case "inbox": {
        const thread = () => state().conversations.find(c => c.id === key)
        if (!key) return <Grid go={go} label="Inbox" columns={["Subject", "Channel", "Status", "Unread"]}
          rows={state().conversations.map(c => ({ cells: [c.subject, c.channel, c.status, c.unread], to: "/inbox/" + c.id }))} />
        if (!thread()) return <Missing />
        const [draft, setDraft] = createSignal("")
        return <Panel title={thread()!.subject}>
          {thread()!.messages.map(m => <p class={m.from === "customer" ? "me-8" : "ms-8 rounded-lg bg-muted p-3"}>{m.text}</p>)}
          <div class="flex flex-wrap gap-1">{savedReplies.map(reply => <Button onClick={() => setDraft(reply.text)}>{reply.title}</Button>)}</div>
          <Form label="Send reply" submit={data => {
            send({ type: "inbox/send", id: key, message: { id: crypto.randomUUID(), from: person().id, text: text(data, "message"), at: new Date().toISOString() } }, "Reply sent")
            setDraft("")
          }}><Input required aria-label="Reply" name="message" value={draft()} onInput={event => setDraft(event.currentTarget.value)} /></Form>
          <Button onClick={() => send({ type: "inbox/update", id: key, patch: { status: thread()!.status === "open" ? "done" : "open", unread: 0 } })}>{thread()!.status === "open" ? "Mark done" : "Reopen"}</Button>
        </Panel>
      }
      case "apps": return <div class="grid gap-4 md:grid-cols-2">
        {state().apps.map(app => <Panel title={app.name}>
          <img src={app.logo} alt="" class="size-8" /><p>{app.description}</p>
          <Button onClick={() => send({ type: "app/set", id: app.id, connected: !app.connected })}>{app.connected ? "Disconnect" : "Connect"}</Button>
        </Panel>)}
      </div>
      case "discounts": {
        const discount = (code: string, value: number): Discount => ({ id: crypto.randomUUID(), code, value, kind: "percent", appliesTo: "all", minimum: 0, startsAt: new Date(NOW).toISOString(), limit: null, used: 0, paused: false })
        return <>
          <Panel title="Create discount">
            <Form label="Create discount" submit={data => {
              const code = text(data, "code").toUpperCase()
              if (!code || state().discounts.some(d => d.code === code)) return setMessage("Enter a unique code")
              send({ type: "discount/save", discount: discount(code, Number(data.get("value"))) })
            }}>
              <Field name="code" label="Code" /><Field name="value" label="Percent off" type="number" min={1} max={100} />
            </Form>
            <label class="block text-xs">Import a CSV of codes and percentages
              <input class="block py-2" type="file" accept=".csv" onChange={async event => {
                const file = event.currentTarget.files?.[0]
                if (!file) return
                const discounts = (await file.text()).trim().split(/\r?\n/).map(line => line.split(","))
                  .filter(([code,value]) => code.trim() && Number(value) > 0 && Number(value) <= 100)
                  .map(([code,value]) => discount(code.trim().toUpperCase(), Number(value)))
                if (discounts.length) send({ type: "discount/import", discounts }, discounts.length + " discounts imported")
                else setMessage("No valid codes found")
              }} />
            </label>
          </Panel>
          <Grid label="Discounts" columns={["Code", "Value", "Uses", "Status", ""]} go={go} rows={state().discounts.map(d => ({
            cells: [d.code, d.kind === "amount" ? money(d.value) : d.kind === "shipping" ? "Free shipping" : d.value + "%", d.used, d.paused ? "Paused" : "Enabled"],
            control: <Button onClick={() => send({ type: "discount/save", discount: { ...d, paused: !d.paused } })}>{d.paused ? "Resume" : "Pause"}</Button>,
          }))} />
        </>
      }
      case "reviews": {
        const review = () => state().reviews.find(r => r.id === key)
        if (!key) return <Grid go={go} label="Reviews" columns={["Review", "Rating", "Published", "Status"]}
          rows={state().reviews.map(r => ({ cells: [r.title, r.rating, day(r.createdAt), r.status], to: "/reviews/" + r.id }))} />
        if (!review()) return <Missing />
        return <Panel title={review()!.title}>
          <p>{review()!.body}</p><p>{review()!.reply?.text}</p>
          <Form label="Post reply" submit={data => send({ type: "review/reply", id: key, reply: { text: text(data, "reply"), at: new Date().toISOString(), by: person().name } })}>
            <Field label="Reply" name="reply" />
          </Form>
          <Button onClick={() => send({ type: "review/status", id: key, status: review()!.status === "hidden" ? "published" : "hidden" })}>{review()!.status === "hidden" ? "Publish" : "Hide"}</Button>
        </Panel>
      }
      case "payouts": {
        const payout = payoutsOf(state()).find(p => p.id === key)
        if (payout) return <Grid go={go} label={payout.bank} columns={["Order", "Type", "Amount"]}
          rows={payout.lines.map(l => ({ cells: ["#" + l.orderNumber, l.kind, money(l.net)], to: "/orders/" + l.orderNumber }))} />
        return <Grid go={go} label="Payouts" columns={["Arrival", "Status", "Bank", "Amount"]}
          rows={payoutsOf(state()).map(p => ({ cells: [day(p.arrivesAt), p.status, p.bank, money(p.amount)], to: "/payouts/" + p.id }))} />
      }
      case "notifications": return <Panel title="Notifications">
        <Button onClick={() => send({ type: "notifications/read", ids: "all" })}>Mark all read</Button>
        {state().notifications.map(n => <p class={n.read ? "text-muted-foreground" : "font-medium"}>{n.title} · {n.body}</p>)}
      </Panel>
      case "settings": {
        if (key === "team") return <Team />
        if (key === "billing") return <Grid go={go} label={state().plan.name + " plan"} columns={["Invoice", "Date", "Amount", "Status"]} rows={state().invoices.map(i => ({ cells: [i.id, day(i.date), money(i.amount), i.status] }))} />
        if (key === "notifications") return <Panel title="Notifications">{Object.entries(state().settings.notifications).map(([k,v]) =>
          <label class="flex items-center gap-2"><Switch checked={v} onCheckedChange={checked => send({ type: "settings/update", patch: { notifications: { ...state().settings.notifications, [k]: checked } } })} />{k.replace(/([A-Z])/g, " $1")}</label>)}</Panel>
        const target = key === "account" ? person() : state().settings
        return <Panel title={key === "account" ? "Account" : "Store details"}>
          <Form submit={data => {
            const patch = { name: text(data, "name"), email: text(data, "email") }
            send(key === "account" ? { type: "team/update", id: person().id, patch } : { type: "settings/update", patch })
          }}>
            <Field label="Name" name="name" value={target.name} /><Field label="Email" name="email" type="email" value={target.email} />
          </Form>
        </Panel>
      }
      case "help": return <Panel title="Help"><p>Press ⌘K or Ctrl K to find an order, customer, product or page. All changes stay in this tab. Reload to restore the sample store.</p></Panel>
      default: return <Missing />
    }
  }
  const auth = () => ["/sign-in", "/sign-up", "/forgot-password", "/reset-password", "/verify", "/two-step"].includes(path())
  return <>{auth() ? <Account router={router} email={person().email} password="tideline-2026"
    signIn={(email, name) => { if (name) send({ type: "team/update", id: person().id, patch: { email, name } }) }} />
    : <Shell template="backroom" askEndpoint={props.askEndpoint} workspace={state().settings.name} nav={nav} router={router} user={person().name} search={search}>
      <For each={[path()]}>{() => <StorePage />}</For>
      <ToastRegion toaster={toaster} side="bottom" align="end" aria-label="Store updates">
        {() => <Toast><ToastTitle class="flex-1" /><ToastClose /></Toast>}
      </ToastRegion>
    </Shell>}</>
}

export default Backroom
