<script lang="ts">
  /* This fixture is checked by svelte-check and is separate from the browser entry point. */
  import { Accordion, AccordionItem, type AccordionItemProps, type AccordionProps } from "$lib/components/keyframery/accordion"
  import { Badge, type BadgeProps } from "$lib/components/keyframery/badge"
  import { Checkbox, type CheckboxProps } from "$lib/components/keyframery/checkbox"
  import { Dialog, DialogClose, DialogContent, type DialogCloseProps, type DialogProps } from "$lib/components/keyframery/dialog"
  import { Menu, MenuContent, MenuItem, type MenuItemProps, type MenuProps } from "$lib/components/keyframery/menu"
  import { Popover, PopoverContent, type PopoverContentProps, type PopoverProps } from "$lib/components/keyframery/popover"
  import { SegmentedControl, SegmentedControlItem, type SegmentedControlProps } from "$lib/components/keyframery/segmented-control"
  import { Select, SelectContent, SelectItem, type SelectItemProps, type SelectProps } from "$lib/components/keyframery/select"
  import { Slider, SliderControl, SliderThumb, type SliderProps } from "$lib/components/keyframery/slider"
  import { Stepper, StepperList, type StepperProps } from "$lib/components/keyframery/stepper"
  import { Switch, type SwitchProps } from "$lib/components/keyframery/switch"
  import { Tabs, TabsList, TabsTab, type TabsProps, type TabsTabProps } from "$lib/components/keyframery/tabs"

  type Section = "one" | "two"
  let tab = $state<Section | null>("one")
  let accordionValue = $state<Section[]>(["one"])
  let segment = $state<Section | null>("two")
  let selected = $state<number[] | undefined>([1])
  let checked = $state(false)
  let on = $state(false)
  let dialogOpen = $state(false)
  let menuOpen = $state(false)
  let popoverOpen = $state(false)
  let volume = $state<SliderProps["value"]>(40)

  const tabs = { speed: "fast", orientation: "vertical", class: "w-80" } satisfies TabsProps<Section>
  const tabsTab = { value: "one", disabled: true } satisfies TabsTabProps
  const accordion = { speed: "fast", multiple: true } satisfies AccordionProps<Section>
  const accordionItem = { value: "one" } satisfies AccordionItemProps<Section>
  const segmented = { speed: "normal", orientation: "horizontal" } satisfies SegmentedControlProps<Section>
  const select = { multiple: true, speed: "slow", presentation: "auto" } satisfies SelectProps<number, true>
  const selectItem = { value: 1 } satisfies SelectItemProps<number>
  const checkbox = { speed: 0.8, name: "terms", required: true } satisfies CheckboxProps
  const toggle = { speed: "fast", name: "alerts" } satisfies SwitchProps
  const dialog = { speed: "normal", presentation: "sheet" } satisfies DialogProps
  const dialogClose = { variant: "icon" } satisfies DialogCloseProps
  const menu = { speed: "fast", presentation: "auto" } satisfies MenuProps
  const menuItem = { value: "edit" } satisfies MenuItemProps
  const popover = { speed: "slow", presentation: "auto", modal: true } satisfies PopoverProps
  const popoverContent = { side: "bottom", align: "start", sideOffset: 8 } satisfies PopoverContentProps
  const slider = { speed: "fast", min: 0, max: 100, step: 5 } satisfies SliderProps
  const badge = { count: 5, max: 99, dot: true, variant: "success" } satisfies BadgeProps
  const stepper = { speed: "fast", steps: [{ value: "one", label: "First step" }], defaultValue: "one" } satisfies StepperProps

  // @ts-expect-error Tabs orientation is horizontal or vertical.
  const badTabs: TabsProps = { orientation: "diagonal" }
  // @ts-expect-error TabsTab requires a string value.
  const badTab: TabsTabProps = { value: 1 }
  // @ts-expect-error Accordion's selected values are an array.
  const badAccordion: AccordionProps<Section> = { defaultValue: "one" }
  // @ts-expect-error AccordionItem preserves the requested value union.
  const badAccordionItem: AccordionItemProps<Section> = { value: "three" }
  // @ts-expect-error SegmentedControl preserves the requested value union.
  const badSegment: SegmentedControlProps<Section> = { value: "three" }
  // @ts-expect-error A multiple Select takes an array of values.
  const badSelect: SelectProps<number, true> = { multiple: true, value: 1 }
  // @ts-expect-error SelectItem preserves the requested value type.
  const badItem: SelectItemProps<number> = { value: "one" }
  // @ts-expect-error Checkbox checked has no string state.
  const badCheckbox: CheckboxProps = { checked: "yes" }
  // @ts-expect-error Switch speed is a preset or number.
  const badSwitch: SwitchProps = { speed: "warp" }
  // @ts-expect-error Dialog open is boolean.
  const badDialog: DialogProps = { open: "yes" }
  // @ts-expect-error DialogClose has its own variant names.
  const badClose: DialogCloseProps = { variant: "ghost" }
  // @ts-expect-error Menu presentation has no drawer value.
  const badMenu: MenuProps = { presentation: "drawer" }
  // @ts-expect-error MenuItem takes a string value.
  const badMenuItem: MenuItemProps = { value: 1 }
  // @ts-expect-error Popover speed is a preset or number.
  const badPopover: PopoverProps = { speed: true }
  // @ts-expect-error PopoverContent side is a supported placement.
  const badPopoverContent: PopoverContentProps = { side: "middle" }
  // @ts-expect-error Slider min is a number.
  const badSlider: SliderProps = { min: "zero" }
  // @ts-expect-error Badge variant has no ghost value.
  const badBadge: BadgeProps = { variant: "ghost" }
  // @ts-expect-error Each Stepper step needs a label.
  const badStepper: StepperProps = { steps: [{ value: "one" }] }
  void [
    badTabs, badTab, badAccordion, badAccordionItem, badSegment, badSelect, badItem, badCheckbox,
    badSwitch, badDialog, badClose, badMenu, badMenuItem, badPopover, badPopoverContent, badSlider,
    badBadge, badStepper,
  ]
</script>

<Tabs {...tabs} bind:value={tab}>
  <TabsList aria-label="Sections">
    <TabsTab {...tabsTab}>One</TabsTab>
    <TabsTab value="two">
      {#snippet render({ props })}
        <button {...props}>Two</button>
      {/snippet}
    </TabsTab>
  </TabsList>
</Tabs>
<Accordion {...accordion} bind:value={accordionValue}>
  <AccordionItem {...accordionItem} />
</Accordion>
<SegmentedControl {...segmented} bind:value={segment}>
  <SegmentedControlItem value="one">One</SegmentedControlItem>
</SegmentedControl>
<Select {...select} bind:value={selected}>
  <SelectContent>
    <SelectItem {...selectItem}>One</SelectItem>
  </SelectContent>
</Select>
<Checkbox {...checkbox} bind:checked aria-label="Accept terms" />
<Switch {...toggle} bind:checked={on}>
  {#snippet children(state)}
    {state.checked ? "Enabled" : "Disabled"}
  {/snippet}
</Switch>
<Dialog {...dialog} bind:open={dialogOpen}>
  <DialogContent><DialogClose {...dialogClose} /></DialogContent>
</Dialog>
<Menu {...menu} bind:open={menuOpen}>
  <MenuContent><MenuItem {...menuItem}>Edit</MenuItem></MenuContent>
</Menu>
<Popover {...popover} bind:open={popoverOpen}>
  <PopoverContent {...popoverContent}>Details</PopoverContent>
</Popover>
<Slider {...slider} bind:value={volume}>
  <SliderControl><SliderThumb /></SliderControl>
</Slider>
<Badge {...badge} />
<Stepper {...stepper}><StepperList /></Stepper>
