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

  import type { AlertDialogProps } from "$lib/components/keyframery/alert-dialog"
  import type { AutocompleteProps } from "$lib/components/keyframery/autocomplete"
  import type { AvatarProps } from "$lib/components/keyframery/avatar"
  import type { ButtonProps } from "$lib/components/keyframery/button"
  import type { CarouselProps } from "$lib/components/keyframery/carousel"
  import type { CollapsibleProps } from "$lib/components/keyframery/collapsible"
  import type { ColorPickerProps } from "$lib/components/keyframery/color-picker"
  import type { ComboboxProps } from "$lib/components/keyframery/combobox"
  import type { CommandProps } from "$lib/components/keyframery/command"
  import type { DrawerProps } from "$lib/components/keyframery/drawer"
  import type { FieldProps } from "$lib/components/keyframery/field"
  import type { FileInputProps } from "$lib/components/keyframery/file-input"
  import type { HoverCardProps } from "$lib/components/keyframery/hover-card"
  import type { ImageCropperProps } from "$lib/components/keyframery/image-cropper"
  import type { InputProps } from "$lib/components/keyframery/input"
  import type { LabelProps } from "$lib/components/keyframery/label"
  import type { MeterProps } from "$lib/components/keyframery/meter"
  import type { NavigationMenuProps } from "$lib/components/keyframery/navigation-menu"
  import type { NumberInputProps } from "$lib/components/keyframery/number-input"
  import type { OTPInputProps } from "$lib/components/keyframery/otp-input"
  import type { PasswordInputProps } from "$lib/components/keyframery/password-input"
  import type { ProgressProps } from "$lib/components/keyframery/progress"
  import type { RadioProps } from "$lib/components/keyframery/radio"
  import type { RatingProps } from "$lib/components/keyframery/rating"
  import type { ResizablePanelProps } from "$lib/components/keyframery/resizable"
  import type { ScrollAreaScrollbarProps } from "$lib/components/keyframery/scroll-area"
  import type { SeparatorProps } from "$lib/components/keyframery/separator"
  import type { TextareaProps } from "$lib/components/keyframery/textarea"
  import type { TimelineProps } from "$lib/components/keyframery/timeline"
  import type { ToastRegionProps } from "$lib/components/keyframery/toast"
  import type { ToggleProps } from "$lib/components/keyframery/toggle"
  import type { TooltipProps } from "$lib/components/keyframery/tooltip"
  import type { TriggerMenuProps } from "$lib/components/keyframery/trigger-menu"

  import { createPreference } from "@ui-sdk/core"
  import type { CalendarProps } from "$lib/components/keyframery/calendar"
  import type { ContextMenuProps } from "$lib/components/keyframery/context-menu"
  import type { DateInputProps } from "$lib/components/keyframery/date-input"
  import type { DatePickerProps } from "$lib/components/keyframery/date-picker"
  import type { ListboxProps } from "$lib/components/keyframery/listbox"
  import type { MenubarProps } from "$lib/components/keyframery/menubar"
  import type { MotionStyleSwitcherProps } from "$lib/components/keyframery/motion-style"
  import type { PaginationProps } from "$lib/components/keyframery/pagination"
  import type { PreferenceSwitcherProps } from "$lib/components/keyframery/preferences"
  import type { TimeInputProps } from "$lib/components/keyframery/time-input"
  import type { TokenInputProps } from "$lib/components/keyframery/token-input"
  import type { ToolbarProps } from "$lib/components/keyframery/toolbar"
  import type { TreeProps } from "$lib/components/keyframery/tree"
  import type { WaterfallProps } from "$lib/components/keyframery/waterfall"

  import { createAgentPointer, type AgentPointerProps } from "$lib/components/keyframery/agent-pointer"
  import type { AlertProps } from "$lib/components/keyframery/alert"
  import type { ApprovalProps } from "$lib/components/keyframery/approval"
  import type { AspectRatioProps } from "$lib/components/keyframery/aspect-ratio"
  import type { AttachmentProps } from "$lib/components/keyframery/attachment"
  import type { BreadcrumbProps } from "$lib/components/keyframery/breadcrumb"
  import type { BubbleProps } from "$lib/components/keyframery/bubble"
  import type { ButtonGroupProps } from "$lib/components/keyframery/button-group"
  import type { CardProps } from "$lib/components/keyframery/card"
  import type { ChartProps } from "$lib/components/keyframery/chart"
  import type { CodeBlockProps } from "$lib/components/keyframery/code-block"
  import type { DataTableProps } from "$lib/components/keyframery/data-table"
  import type { DescriptionListProps } from "$lib/components/keyframery/description-list"
  import type { DiffViewerProps } from "$lib/components/keyframery/diff-viewer"
  import type { DirectionProps } from "$lib/components/keyframery/direction"
  import type { EmptyProps } from "$lib/components/keyframery/empty"
  import type { FilterProps } from "$lib/components/keyframery/filter"
  import type { FormProps } from "$lib/components/keyframery/form"
  import type { InputGroupProps } from "$lib/components/keyframery/input-group"
  import type { ItemProps } from "$lib/components/keyframery/item"
  import type { KbdProps } from "$lib/components/keyframery/kbd"
  import type { MarkdownProps } from "$lib/components/keyframery/markdown"
  import type { MarkerProps } from "$lib/components/keyframery/marker"
  import type { MessageScrollerProps } from "$lib/components/keyframery/message-scroller"
  import type { MessageProps } from "$lib/components/keyframery/message"
  import type { NativeSelectProps } from "$lib/components/keyframery/native-select"
  import type { PromptComposerProps } from "$lib/components/keyframery/prompt-composer"
  import type { QuestionnaireProps } from "$lib/components/keyframery/questionnaire"
  import type { ReasoningProps } from "$lib/components/keyframery/reasoning"
  import type { SidebarProviderProps } from "$lib/components/keyframery/sidebar"
  import type { SkeletonProps } from "$lib/components/keyframery/skeleton"
  import type { SparklineProps } from "$lib/components/keyframery/sparkline"
  import type { SpinnerProps } from "$lib/components/keyframery/spinner"
  import type { StatProps } from "$lib/components/keyframery/stat"
  import type { TableProps } from "$lib/components/keyframery/table"
  import type { ToolCallProps } from "$lib/components/keyframery/tool-call"
  import type { TraceProps } from "$lib/components/keyframery/trace"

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

  // Generated native wrappers
  void ({ open: true } satisfies AlertDialogProps)
  // @ts-expect-error AlertDialog rejects the invalid prop value.
  void ({ open: "yes" } satisfies AlertDialogProps)

  void ({ value: "tea" } satisfies AutocompleteProps)
  // @ts-expect-error Autocomplete rejects the invalid prop value.
  void ({ value: 1 } satisfies AutocompleteProps)

  void ({ size: "sm" } satisfies AvatarProps)
  // @ts-expect-error Avatar rejects the invalid prop value.
  void ({ size: "huge" } satisfies AvatarProps)

  void ({ variant: "ghost", size: "sm" } satisfies ButtonProps)
  // @ts-expect-error Button rejects the invalid prop value.
  void ({ variant: "danger" } satisfies ButtonProps)

  void ({ orientation: "horizontal" } satisfies CarouselProps)
  // @ts-expect-error Carousel rejects the invalid prop value.
  void ({ orientation: "diagonal" } satisfies CarouselProps)

  void ({ defaultOpen: true } satisfies CollapsibleProps)
  // @ts-expect-error Collapsible rejects the invalid prop value.
  void ({ defaultOpen: 1 } satisfies CollapsibleProps)

  void ({ defaultValue: "#0090ff" } satisfies ColorPickerProps)
  // @ts-expect-error ColorPicker rejects the invalid prop value.
  void ({ defaultValue: true } satisfies ColorPickerProps)

  void ({ multiple: true, value: [1, 2] } satisfies ComboboxProps<number, true>)
  // @ts-expect-error Combobox rejects the invalid prop value.
  void ({ multiple: true, value: 1 } satisfies ComboboxProps<number, true>)

  void ({ query: "file" } satisfies CommandProps)
  // @ts-expect-error Command rejects the invalid prop value.
  void ({ query: 1 } satisfies CommandProps)

  void ({ defaultOpen: true } satisfies DrawerProps)
  // @ts-expect-error Drawer rejects the invalid prop value.
  void ({ defaultOpen: "open" } satisfies DrawerProps)

  void ({ name: "email" } satisfies FieldProps)
  // @ts-expect-error Field rejects the invalid prop value.
  void ({ name: 1 } satisfies FieldProps)

  void ({ multiple: true } satisfies FileInputProps)
  // @ts-expect-error FileInput rejects the invalid prop value.
  void ({ multiple: 1 } satisfies FileInputProps)

  void ({ open: true } satisfies HoverCardProps)
  // @ts-expect-error HoverCard rejects the invalid prop value.
  void ({ open: "yes" } satisfies HoverCardProps)

  void ({ src: "/photo.jpg" } satisfies ImageCropperProps)
  // @ts-expect-error ImageCropper rejects the invalid prop value.
  void ({ src: 1 } satisfies ImageCropperProps)

  void ({ type: "email" } satisfies InputProps)
  // @ts-expect-error Input rejects the invalid prop value.
  void ({ type: false } satisfies InputProps)

  void ({ for: "email" } satisfies LabelProps)
  // @ts-expect-error Label rejects the invalid prop value.
  void ({ for: 1 } satisfies LabelProps)

  void ({ value: 70, high: 90 } satisfies MeterProps)
  // @ts-expect-error Meter rejects the invalid prop value.
  void ({ high: "90" } satisfies MeterProps)

  void ({ value: "products" } satisfies NavigationMenuProps<"products" | "about">)
  // @ts-expect-error NavigationMenu rejects the invalid prop value.
  void ({ value: "missing" } satisfies NavigationMenuProps<"products" | "about">)

  void ({ min: 0 } satisfies NumberInputProps)
  // @ts-expect-error NumberInput rejects the invalid prop value.
  void ({ min: "zero" } satisfies NumberInputProps)

  void ({ maxLength: 4 } satisfies OTPInputProps)
  // @ts-expect-error OTPInput rejects the invalid prop value.
  void ({ maxLength: "four" } satisfies OTPInputProps)

  void ({ name: "password" } satisfies PasswordInputProps)
  // @ts-expect-error PasswordInput rejects the invalid prop value.
  void ({ name: true } satisfies PasswordInputProps)

  void ({ value: 60 } satisfies ProgressProps)
  // @ts-expect-error Progress rejects the invalid prop value.
  void ({ value: "60" } satisfies ProgressProps)

  void ({ value: "email" } satisfies RadioProps)
  // @ts-expect-error Radio rejects the invalid prop value.
  void ({ value: false } satisfies RadioProps)

  void ({ defaultValue: 3 } satisfies RatingProps)
  // @ts-expect-error Rating rejects the invalid prop value.
  void ({ defaultValue: "three" } satisfies RatingProps)

  void ({ defaultSize: 30 } satisfies ResizablePanelProps)
  // @ts-expect-error ResizablePanel rejects the invalid prop value.
  void ({ defaultSize: "wide" } satisfies ResizablePanelProps)

  void ({ orientation: "vertical" } satisfies ScrollAreaScrollbarProps)
  // @ts-expect-error ScrollAreaScrollbar rejects the invalid prop value.
  void ({ orientation: "diagonal" } satisfies ScrollAreaScrollbarProps)

  void ({ orientation: "horizontal" } satisfies SeparatorProps)
  // @ts-expect-error Separator rejects the invalid prop value.
  void ({ orientation: "diagonal" } satisfies SeparatorProps)

  void ({ rows: 3 } satisfies TextareaProps)
  // @ts-expect-error Textarea rejects the invalid prop value.
  void ({ rows: "three" } satisfies TextareaProps)

  void ({ speed: "fast" } satisfies TimelineProps)
  // @ts-expect-error Timeline rejects the invalid prop value.
  void ({ speed: true } satisfies TimelineProps)

  void ({ speed: 1 } satisfies ToastRegionProps)
  // @ts-expect-error ToastRegion rejects the invalid prop value.
  void ({ speed: "instant" } satisfies ToastRegionProps)

  void ({ size: "icon" } satisfies ToggleProps)
  // @ts-expect-error Toggle rejects the invalid prop value.
  void ({ size: "wide" } satisfies ToggleProps)

  void ({ open: false } satisfies TooltipProps)
  // @ts-expect-error Tooltip rejects the invalid prop value.
  void ({ open: 1 } satisfies TooltipProps)

  void ({ triggers: [{ char: "@", items: [] }] } satisfies TriggerMenuProps)
  // @ts-expect-error TriggerMenu rejects the invalid prop value.
  void ({ triggers: ["@"] } satisfies TriggerMenuProps)

  // Hand-ported native wrappers
  const view = createPreference({ values: ["list", "grid"], defaultValue: "list", attribute: "data-view" })

  void ({ months: 2 } satisfies CalendarProps)
  // @ts-expect-error Calendar rejects the invalid prop value.
  void ({ months: "two" } satisfies CalendarProps)

  void ({ presentation: "popover" } satisfies ContextMenuProps)
  // @ts-expect-error ContextMenu rejects the invalid prop value.
  void ({ presentation: "drawer" } satisfies ContextMenuProps)

  void ({ defaultValue: "2026-12-02" } satisfies DateInputProps)
  // @ts-expect-error DateInput rejects the invalid prop value.
  void ({ defaultValue: 20261202 } satisfies DateInputProps)

  void ({ open: true, presentation: "sheet" } satisfies DatePickerProps)
  // @ts-expect-error DatePicker rejects the invalid prop value.
  void ({ open: "yes" } satisfies DatePickerProps)

  void ({ multiple: true, value: ["one"] } satisfies ListboxProps<string, true>)
  // @ts-expect-error Listbox rejects the invalid prop value.
  void ({ multiple: true, value: "one" } satisfies ListboxProps<string, true>)

  void ({ orientation: "horizontal" } satisfies MenubarProps)
  // @ts-expect-error Menubar rejects the invalid prop value.
  void ({ orientation: "diagonal" } satisfies MenubarProps)

  void ({ orientation: "horizontal" } satisfies MotionStyleSwitcherProps)
  // @ts-expect-error MotionStyleSwitcher rejects the invalid prop value.
  void ({ orientation: "diagonal" } satisfies MotionStyleSwitcherProps)

  void ({ total: 120, pageSize: 10 } satisfies PaginationProps)
  // @ts-expect-error Pagination rejects the invalid prop value.
  void ({ total: "all" } satisfies PaginationProps)

  void ({ preference: view, labels: { list: "List" } } satisfies PreferenceSwitcherProps<"list" | "grid">)
  // @ts-expect-error PreferenceSwitcher rejects the invalid prop value.
  void ({ preference: view, labels: { large: "Large" } } satisfies PreferenceSwitcherProps<"list" | "grid">)

  void ({ defaultValue: "09:30" } satisfies TimeInputProps)
  // @ts-expect-error TimeInput rejects the invalid prop value.
  void ({ defaultValue: 930 } satisfies TimeInputProps)

  void ({ defaultValue: ["hello"] } satisfies TokenInputProps)
  // @ts-expect-error TokenInput rejects the invalid prop value.
  void ({ defaultValue: "hello" } satisfies TokenInputProps)

  void ({ orientation: "vertical" } satisfies ToolbarProps)
  // @ts-expect-error Toolbar rejects the invalid prop value.
  void ({ orientation: "sideways" } satisfies ToolbarProps)

  void ({ defaultExpanded: ["src"] } satisfies TreeProps)
  // @ts-expect-error Tree rejects the invalid prop value.
  void ({ defaultExpanded: "src" } satisfies TreeProps)

  void ({ items: [{ value: "request", label: "GET /checkout", start: 0, duration: 120 }] } satisfies WaterfallProps)
  // @ts-expect-error Waterfall rejects the invalid prop value.
  void ({ items: [{ value: "request", label: "GET /checkout", start: 0, duration: "120" }] } satisfies WaterfallProps)

  // Wrappers built on UI SDK core
  const pointer = createAgentPointer()
  const chartData = [{ month: "Jan", visitors: 1840 }]
  const chartConfig = { visitors: { label: "Visitors" } }
  type Order = { id: string }

  void ({ controller: pointer } satisfies AgentPointerProps)
  // @ts-expect-error AgentPointer rejects the invalid prop value.
  void ({ controller: false } satisfies AgentPointerProps)

  void ({ variant: "destructive" } satisfies AlertProps)
  // @ts-expect-error Alert rejects the invalid prop value.
  void ({ variant: "muted" } satisfies AlertProps)

  void ({ autoFocus: "deny" } satisfies ApprovalProps)
  // @ts-expect-error Approval rejects the invalid prop value.
  void ({ autoFocus: "always" } satisfies ApprovalProps)

  void ({ ratio: 16 / 9 } satisfies AspectRatioProps)
  // @ts-expect-error AspectRatio rejects the invalid prop value.
  void ({ ratio: "16:9" } satisfies AspectRatioProps)

  void ({ value: "photo", status: "uploading", progress: 25 } satisfies AttachmentProps)
  // @ts-expect-error Attachment rejects the invalid prop value.
  void ({ value: "photo", status: "paused" } satisfies AttachmentProps)

  void ({ speed: "fast" } satisfies BreadcrumbProps)
  // @ts-expect-error Breadcrumb rejects the invalid prop value.
  void ({ speed: true } satisfies BreadcrumbProps)

  void ({ variant: "muted", align: "end" } satisfies BubbleProps)
  // @ts-expect-error Bubble rejects the invalid prop value.
  void ({ align: "left" } satisfies BubbleProps)

  void ({ orientation: "vertical" } satisfies ButtonGroupProps)
  // @ts-expect-error ButtonGroup rejects the invalid prop value.
  void ({ orientation: "diagonal" } satisfies ButtonGroupProps)

  void ({ interactive: true, spotlight: true } satisfies CardProps)
  // @ts-expect-error Card rejects the invalid prop value.
  void ({ interactive: "yes" } satisfies CardProps)

  void ({ data: chartData, config: chartConfig, categoryKey: "month" } satisfies ChartProps)
  // @ts-expect-error Chart rejects the invalid prop value.
  void ({ data: "Jan", config: chartConfig, categoryKey: "month" } satisfies ChartProps)

  void ({ code: "const total = 5", lineNumbers: true } satisfies CodeBlockProps)
  // @ts-expect-error CodeBlock rejects the invalid prop value.
  void ({ code: 5 } satisfies CodeBlockProps)

  void ({ data: [{ id: "1042" }], columns: [{ id: "id", header: "Order" }] } satisfies DataTableProps<Order>)
  // @ts-expect-error DataTable rejects the invalid prop value.
  void ({ data: [{ id: 1042 }], columns: [{ id: "id", header: "Order" }] } satisfies DataTableProps<Order>)

  void ({ layout: "grid", columns: 2 } satisfies DescriptionListProps)
  // @ts-expect-error DescriptionList rejects the invalid prop value.
  void ({ columns: "two" } satisfies DescriptionListProps)

  void ({ before: "return 1", after: "return 2", wordDiff: true } satisfies DiffViewerProps)
  // @ts-expect-error DiffViewer rejects the invalid prop value.
  void ({ wordDiff: "true" } satisfies DiffViewerProps)

  void ({ dir: "rtl", lang: "ar" } satisfies DirectionProps)
  // @ts-expect-error Direction rejects the invalid prop value.
  void ({ dir: "right" } satisfies DirectionProps)

  void ({ announce: true } satisfies EmptyProps)
  // @ts-expect-error Empty rejects the invalid prop value.
  void ({ announce: "yes" } satisfies EmptyProps)

  void ({ options: [{ value: "paid", label: "Paid", count: 12 }] } satisfies FilterProps)
  // @ts-expect-error Filter rejects the invalid prop value.
  void ({ options: [{ value: "paid", label: "Paid", count: "12" }] } satisfies FilterProps)

  void ({ method: "post" } satisfies FormProps)
  // @ts-expect-error Form rejects the invalid prop value.
  void ({ method: 1 } satisfies FormProps)

  void ({ speed: 0.8 } satisfies InputGroupProps)
  // @ts-expect-error InputGroup rejects the invalid prop value.
  void ({ speed: true } satisfies InputGroupProps)

  void ({ variant: "outline" } satisfies ItemProps)
  // @ts-expect-error Item rejects the invalid prop value.
  void ({ variant: "ghost" } satisfies ItemProps)

  void ({ pressed: true } satisfies KbdProps)
  // @ts-expect-error Kbd rejects the invalid prop value.
  void ({ pressed: "yes" } satisfies KbdProps)

  void ({ content: "**Welcome**", streaming: true } satisfies MarkdownProps)
  // @ts-expect-error Markdown rejects the invalid prop value.
  void ({ content: 5 } satisfies MarkdownProps)

  void ({ variant: "separator" } satisfies MarkerProps)
  // @ts-expect-error Marker rejects the invalid prop value.
  void ({ variant: "line" } satisfies MarkerProps)

  void ({ stickToEnd: true } satisfies MessageScrollerProps)
  // @ts-expect-error MessageScroller rejects the invalid prop value.
  void ({ stickToEnd: 1 } satisfies MessageScrollerProps)

  void ({ speed: "slow" } satisfies MessageProps)
  // @ts-expect-error Message rejects the invalid prop value.
  void ({ speed: true } satisfies MessageProps)

  void ({ defaultValue: "todo" } satisfies NativeSelectProps)
  // @ts-expect-error NativeSelect rejects the invalid prop value.
  void ({ defaultValue: 1 } satisfies NativeSelectProps)

  void ({ maxLength: 1000, status: "streaming" } satisfies PromptComposerProps)
  // @ts-expect-error PromptComposer rejects the invalid prop value.
  void ({ maxLength: "1000" } satisfies PromptComposerProps)

  void ({ items: [{ name: "service", required: true, choices: ["tune-up"] }] } satisfies QuestionnaireProps)
  // @ts-expect-error Questionnaire rejects the invalid prop value.
  void ({ items: [{ name: "service", choices: [1] }] } satisfies QuestionnaireProps)

  void ({ streaming: true, autoClose: false } satisfies ReasoningProps)
  // @ts-expect-error Reasoning rejects the invalid prop value.
  void ({ streaming: "yes" } satisfies ReasoningProps)

  void ({ defaultCollapsed: true } satisfies SidebarProviderProps)
  // @ts-expect-error SidebarProvider rejects the invalid prop value.
  void ({ defaultCollapsed: "yes" } satisfies SidebarProviderProps)

  void ({ shimmer: true } satisfies SkeletonProps)
  // @ts-expect-error Skeleton rejects the invalid prop value.
  void ({ shimmer: "yes" } satisfies SkeletonProps)

  void ({ data: [1, 3, 2], trendColor: true } satisfies SparklineProps)
  // @ts-expect-error Sparkline rejects the invalid prop value.
  void ({ data: ["one", "three"] } satisfies SparklineProps)

  void ({ variant: "spokes", size: "lg" } satisfies SpinnerProps)
  // @ts-expect-error Spinner rejects the invalid prop value.
  void ({ size: "xxl" } satisfies SpinnerProps)

  void ({ speed: "fast" } satisfies StatProps)
  // @ts-expect-error Stat rejects the invalid prop value.
  void ({ speed: true } satisfies StatProps)

  void ({ speed: 0.8 } satisfies TableProps)
  // @ts-expect-error Table rejects the invalid prop value.
  void ({ speed: true } satisfies TableProps)

  void ({ name: "find_order", status: "done" } satisfies ToolCallProps)
  // @ts-expect-error ToolCall rejects the invalid prop value.
  void ({ name: "find_order", status: "archived" } satisfies ToolCallProps)

  void ({ speed: 0.8 } satisfies TraceProps)
  // @ts-expect-error Trace rejects the invalid prop value.
  void ({ speed: true } satisfies TraceProps)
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
