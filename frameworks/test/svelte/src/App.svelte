<script lang="ts">
  /* The phase 1 pilots in the normal install layout. #/<slug> shows one, like the React lab. */
  import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "$lib/components/keyframery/tabs"
  import { Switch } from "$lib/components/keyframery/switch"
  import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "$lib/components/keyframery/popover"
  import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "$lib/components/keyframery/accordion"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectLabel, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "$lib/components/keyframery/dialog"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from "$lib/components/keyframery/slider"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Stepper, StepperList } from "$lib/components/keyframery/stepper"
  import RichTextEditorProof from "./RichTextEditorProof.svelte"

  import EventCalendarDemo from "./EventCalendarDemo.svelte"
  import KanbanBoard from "./kanban/board.svelte"
  import { readFixture } from "./kanban/fixture"
  const params = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search)
  const kanbanFixture = readFixture(params.get("fixture"))
  const kanbanWipMode = params.get("controls")?.split(",").find((control) => control.startsWith("wipMode:"))?.slice("wipMode:".length)

  let { keepMounted = false }: { keepMounted?: boolean } = $props()
  let slug = $state(typeof location === "undefined" ? "" : location.hash.replace(/^#\/?/, ""))
  $effect(() => {
    const onHash = () => (slug = window.location.hash.replace(/^#\/?/, ""))
    onHash()
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  })
  $effect(() => {
    if (slug !== "kanban") return
    const params = new URLSearchParams(location.search)
    const html = document.documentElement
    const previous = { dark: html.classList.contains("dark"), dir: html.dir, motion: html.dataset.motion }
    if (params.get("theme") === "dark") html.classList.add("dark")
    if (params.get("dir") === "rtl") html.dir = "rtl"
    html.dataset.motion = params.get("motion") ?? "subtle"
    return () => {
      html.classList.toggle("dark", previous.dark)
      html.dir = previous.dir
      if (previous.motion === undefined) delete html.dataset.motion
      else html.dataset.motion = previous.motion
    }
  })
  const show = (s: string) => !slug || slug === s
</script>

{#if slug === "rich-text-editor-proof"}
  <RichTextEditorProof />
{:else}
<main class={`flex min-h-screen flex-col items-center gap-16 py-16 text-foreground ${slug === "kanban"
  ? "bg-background px-4"
  : "bg-[oklch(0.975_0_0)] px-8 dark:bg-[oklch(0.125_0_0)]"}`}>
  {#if show("tabs")}
    <section data-demo="tabs" class="w-[420px] max-w-full">
      <Tabs defaultValue="overview">
        <TabsList aria-label="Summer fête">
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="activity">Activity</TabsTab>
          <TabsTab value="people">People</TabsTab>
          <TabsTab value="billing">Billing</TabsTab>
        </TabsList>
        <TabsPanels>
          <TabsPanel value="overview"><p class="text-[13px]">Saturday 12 July, on the village green.</p></TabsPanel>
          <TabsPanel value="activity"><p class="text-[13px]">Clare added the raffle prizes.</p></TabsPanel>
          <TabsPanel value="people"><p class="text-[13px]">Clare Dawson, Rob Fenwick, Nadia Haddad.</p></TabsPanel>
          <TabsPanel value="billing"><p class="text-[13px]">£240 of £300 raised.</p></TabsPanel>
        </TabsPanels>
      </Tabs>
    </section>
  {/if}

  {#if show("switch")}
    <section data-demo="switch" class="flex w-[360px] max-w-full flex-col gap-4">
      <label class="flex items-center justify-between text-[13px] font-medium">Order updates <Switch defaultChecked /></label>
      <label class="flex items-center justify-between text-[13px] font-medium">Price drops <Switch /></label>
    </section>
  {/if}

  {#if show("popover")}
    <section data-demo="popover">
      <Popover>
        <PopoverTrigger>2 guests</PopoverTrigger>
        <PopoverContent {keepMounted}>
          <PopoverTitle>Who's coming?</PopoverTitle>
          <PopoverDescription>Up to 8 guests, infants stay free.</PopoverDescription>
          <div class="mt-3 flex justify-end"><PopoverClose variant="primary">Done</PopoverClose></div>
        </PopoverContent>
      </Popover>
    </section>
  {/if}

  {#if show("accordion")}
    <section data-demo="accordion" class="w-[440px] max-w-full">
      <Accordion defaultValue={["baggage"]}>
        <AccordionItem value="baggage">
          <AccordionHeader><AccordionTrigger>How much baggage can I bring?</AccordionTrigger></AccordionHeader>
          <AccordionPanel><p>One cabin bag up to 8 kg and one checked bag up to 23 kg.</p><p>Sports gear counts as checked.</p></AccordionPanel>
        </AccordionItem>
        <AccordionItem value="changes">
          <AccordionHeader><AccordionTrigger>Can I change my flight?</AccordionTrigger></AccordionHeader>
          <AccordionPanel><p>Yes, up to 2 hours before departure.</p><p>Changes are free on this fare.</p></AccordionPanel>
        </AccordionItem>
        <AccordionItem value="refunds">
          <AccordionHeader><AccordionTrigger>How do refunds work?</AccordionTrigger></AccordionHeader>
          <AccordionPanel><p>Cancel 24 hours before for a full refund.</p></AccordionPanel>
        </AccordionItem>
      </Accordion>
    </section>
  {/if}

  {#if show("checkbox")}
    <section data-demo="checkbox" class="flex w-[340px] max-w-full flex-col gap-3">
      <label class="flex items-center gap-3 text-[13px]"><Checkbox defaultChecked /> Passport</label>
      <label class="flex items-center gap-3 text-[13px]"><Checkbox /> Phone charger</label>
      <label class="flex items-center gap-3 text-[13px]"><Checkbox /> Sunscreen</label>
    </section>
  {/if}

  {#if show("select")}
    <section data-demo="select" class="w-[260px]">
      <Select placeholder="Choose a cabin">
        <SelectLabel>Cabin</SelectLabel>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent {keepMounted}>
          <SelectItem value="economy"><SelectItemText>Economy</SelectItemText><SelectItemIndicator /></SelectItem>
          <SelectItem value="premium"><SelectItemText>Premium economy</SelectItemText><SelectItemIndicator /></SelectItem>
          <SelectItem value="business"><SelectItemText>Business</SelectItemText><SelectItemIndicator /></SelectItem>
        </SelectContent>
      </Select>
    </section>
  {/if}

  {#if show("dialog")}
    <section data-demo="dialog">
      <Dialog>
        <DialogTrigger>Edit trip</DialogTrigger>
        <DialogBackdrop />
        <DialogContent {keepMounted}>
          <DialogHeader>
            <DialogTitle>Edit trip</DialogTitle>
            <DialogDescription>Change the name and dates.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose>Cancel</DialogClose>
            <DialogClose variant="primary">Save</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  {/if}

  {#if show("segmented-control")}
    <section data-demo="segmented-control">
      <SegmentedControl aria-label="Billing period" defaultValue="yearly">
        <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
        <SegmentedControlItem value="yearly">Yearly</SegmentedControlItem>
        <SegmentedControlItem value="lifetime">Lifetime</SegmentedControlItem>
      </SegmentedControl>
    </section>
  {/if}

  {#if show("menu")}
    <section data-demo="menu">
      <Menu>
        <MenuTrigger>Trip options</MenuTrigger>
        <MenuContent {keepMounted}>
          <MenuItem value="edit">Edit trip</MenuItem>
          <MenuItem value="share">Share trip</MenuItem>
        </MenuContent>
      </Menu>
    </section>
  {/if}

  {#if show("slider")}
    <section data-demo="slider" class="w-[340px] max-w-full">
      <Slider defaultValue={50} aria-label="Volume">
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    </section>
  {/if}

  {#if show("badge")}
    <section data-demo="badge">
      <Badge variant="success">Confirmed</Badge>
    </section>
  {/if}

  {#if show("stepper")}
    <section data-demo="stepper" class="w-[420px] max-w-full">
      <Stepper
        aria-label="Order progress"
        interactive={false}
        value="packed"
        steps={[
          { value: "placed", label: "Placed" },
          { value: "packed", label: "Packed" },
          { value: "shipped", label: "Shipped" },
        ]}
      >
        <StepperList />
      </Stepper>
    </section>
  {/if}

  {#if slug === "event-calendar" || slug.startsWith("event-calendar/")}
    <section data-demo="event-calendar" class="w-full max-w-[1180px]">
      <EventCalendarDemo example={slug.split("/")[1] || "01-week"} />
    </section>
  {/if}

  {#if show("kanban")}
    <section data-demo="kanban" class={`w-full min-w-0 ${slug === "kanban" ? "max-w-[1034px]" : "max-w-[1220px]"}`}>
      <KanbanBoard autoplay fixture={kanbanFixture} wipMode={kanbanWipMode === "warn" ? kanbanWipMode : "hard"} />
    </section>
  {/if}
</main>
{/if}
