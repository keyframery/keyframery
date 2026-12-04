import * as React from "react"

import { Label, LabelMarker } from "@/components/ui/label"
import { Radio, RadioGroup } from "@/components/ui/radio"
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "@/components/ui/slider"

export const meta = { name: "Label", group: "Forms" }

/* The demo plays itself: pressing a label moves focus into its control, so the label inks in and
   its marker pops; sending without a seat turns Seating invalid until one is picked. */
export const play = [
  { click: 'label[for="kf-seating"]', wait: 1500 },
  { click: 'label[for="kf-party"]', wait: 1500 },
  { click: '[data-action="send"]', wait: 1700 },
  { click: '[data-seat="terrace"] [data-slot="radio"]', wait: 1500 },
  { click: '[data-action="clear"]', wait: 1400 },
]

const seats = [
  { value: "indoors", label: "Indoors", hint: "Main room" },
  { value: "terrace", label: "Terrace", hint: "Heated" },
  { value: "bar", label: "Bar", hint: "Walk-in" },
]

const key =
  "inline-flex h-8 items-center rounded-[9px] px-3 text-[13px] leading-none font-medium transition-[scale] duration-[calc(200ms*var(--kf-speed,1))] ease-pop active:scale-[0.96] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"

export const controls = {
  title: { type: "text", label: "Heading", default: "Book a table" },
  subtitle: { type: "text", label: "Booking", default: "Padella, Friday 22 November at 8pm" },
  seatingLabel: { type: "text", label: "Seating label", default: "Seating" },
  partyLabel: { type: "text", label: "Party label", default: "Party size" },
  requiredText: { type: "text", label: "Required marker", default: "Required" },
  optionalText: { type: "text", label: "Optional marker", default: "Optional" },
  markers: { type: "switch", label: "Show markers", default: true, group: "Behaviour" },
  disabled: { type: "switch", label: "Disable controls", default: false, group: "Behaviour" },
  forceInvalid: { type: "switch", label: "Invalid seating", default: false, group: "Behaviour" },
  items: { type: "slider", label: "Seating options", default: 3, min: 2, max: 3, step: 1, unit: "", group: "Layout" },
  width: { type: "slider", label: "Width", default: 400, min: 320, max: 480, step: 1, unit: "px", group: "Layout" },
  gap: { type: "slider", label: "Marker gap", default: 6, min: 0, max: 20, step: 1, unit: "px", group: "Layout" },
  font: { type: "slider", label: "Label size", default: 13, min: 10, max: 18, step: 1, unit: "px", group: "Layout" },
  corners: { type: "select", label: "Marker corners", default: "pill", options: ["pill", "soft", "square"] },
  ink: { type: "color", label: "Label", default: "", group: "Colours" },
  focus: { type: "color", label: "Focused", default: "", group: "Colours" },
  errorColour: { type: "color", label: "Invalid", default: "", group: "Colours" },
  marker: { type: "color", label: "Marker", default: "", group: "Colours" },
  markerInk: { type: "color", label: "Marker text", default: "", group: "Colours" },
} as const

export default function LabelDemo({
  title = "Book a table",
  subtitle = "Padella, Friday 22 November at 8pm",
  seatingLabel = "Seating",
  partyLabel = "Party size",
  requiredText = "Required",
  optionalText = "Optional",
  markers = true,
  disabled = false,
  forceInvalid = false,
  items = 3,
  width = 400,
  gap = 6,
  font = 13,
  corners = "pill",
  ink = "",
  focus = "",
  errorColour = "",
  marker = "",
  markerInk = "",
}: {
  title?: string
  subtitle?: string
  seatingLabel?: string
  partyLabel?: string
  requiredText?: string
  optionalText?: string
  markers?: boolean
  disabled?: boolean
  forceInvalid?: boolean
  items?: number
  width?: number
  gap?: number
  font?: number
  corners?: "pill" | "soft" | "square"
  ink?: string
  focus?: string
  errorColour?: string
  marker?: string
  markerInk?: string
}) {
  const theme = {
    "--label-gap": `${gap}px`,
    "--label-font": `${font}px`,
    "--label-marker-radius": corners === "pill" ? "9999px" : corners === "soft" ? "6px" : "0px",
    ...(errorColour ? { "--label-invalid": errorColour } : {}),
    ...(markerInk ? { "--label-marker-ink": markerInk } : {}),
    ...(ink ? { "--label-ink": ink } : {}),
    ...(focus ? { "--label-focus": focus } : {}),
    ...(marker ? { "--label-marker": marker } : {}),
  } as React.CSSProperties
  const [seat, setSeat] = React.useState<string | null>(null)
  const [party, setParty] = React.useState(4)
  const [request, setRequest] = React.useState<"invalid" | "sent" | null>(null)
  const invalid = forceInvalid || request === "invalid"
  const sent = request === "sent" && !invalid

  return (
    <form
      style={{ ...theme, maxWidth: width }}
      className="w-full max-w-[400px]"
      onSubmit={(e) => {
        e.preventDefault()
        setRequest(seat && !forceInvalid ? "sent" : "invalid")
      }}
    >
      <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
      <p className="mt-1 text-[12px] text-muted-foreground">{subtitle}</p>

      <div className="mt-5 flex items-center justify-between">
        <Label htmlFor="kf-seating">
          {seatingLabel} {markers && <LabelMarker>{requiredText}</LabelMarker>}
        </Label>
        <span
          className={[
            "text-[11.5px] transition-[opacity,translate] duration-[calc(220ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
            invalid ? "text-destructive" : sent ? "text-muted-foreground" : "translate-y-0.5 opacity-0",
          ].join(" ")}
          aria-live="polite"
        >
          {invalid ? "Pick where you'd like to sit" : sent ? "Request sent" : ""}
        </span>
      </div>
      <RadioGroup
        disabled={disabled}
        id="kf-seating"
        value={seat}
        onValueChange={(v) => {
          setSeat(v as string)
          setRequest(null)
        }}
        aria-invalid={invalid || undefined}
        className="mt-2.5 grid grid-cols-3 gap-2 [--kf-radio-pad:0px] before:z-10 before:rounded-[12px] before:shadow-[0_0_0_1.5px_var(--primary)]"
      >
        {seats.slice(0, items).map((s) => (
          <label
            key={s.value}
            data-seat={s.value}
            className={[
              "flex cursor-pointer items-center gap-2.5 rounded-[12px] bg-background px-3 py-2.5",
              "shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.04)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]",
              "transition-shadow duration-[calc(150ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
              "hover:shadow-[0_0_0_1px_rgb(0_0_0/0.14),0_1px_2px_rgb(0_0_0/0.05)] dark:hover:shadow-[0_0_0_1px_rgb(255_255_255/0.14)]",
              invalid ? "ring-1 ring-destructive/50" : "",
              "has-data-checked:[anchor-name:--kf-radio]",
              "has-data-disabled:cursor-not-allowed has-data-disabled:opacity-60 has-data-disabled:hover:shadow-[0_0_0_1px_rgb(0_0_0/0.08)] dark:has-data-disabled:hover:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]",
            ].join(" ")}
          >
            <Radio value={s.value} className="data-checked:[anchor-name:none]" />
            <span className="flex flex-col gap-1">
              <span className="text-[13px] leading-none font-medium">{s.label}</span>
              <span className="text-[11px] leading-none text-muted-foreground">{s.hint}</span>
            </span>
          </label>
        ))}
      </RadioGroup>

      <Slider
        disabled={disabled}
        id="kf-party"
        value={party}
        onValueChange={(v) => {
          setParty(v as number)
          if (sent) setRequest(null)
        }}
        min={1}
        max={12}
        className="mt-6 gap-0"
      >
        <div className="flex items-center justify-between">
          <Label htmlFor="kf-party">
            {partyLabel} {markers && <LabelMarker>{optionalText}</LabelMarker>}
          </Label>
          <span className="text-[13px] text-muted-foreground tabular-nums">
            <SliderValue className="text-foreground" /> {party === 1 ? "guest" : "guests"}
          </span>
        </div>
        <SliderControl className="mt-3">
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>

      <div className="mt-6 flex items-center justify-end gap-2">
        <button
          type="button"
          data-action="clear"
          disabled={disabled || (!seat && party === 4 && request === null)}
          onClick={() => {
            setSeat(null)
            setRequest(null)
            setParty(4)
          }}
          className={`${key} text-muted-foreground enabled:hover:bg-foreground/[0.045] enabled:hover:text-foreground disabled:opacity-50`}
        >
          Clear
        </button>
        <button
          type="submit"
          data-action="send"
          disabled={disabled || sent || request === "invalid"}
          className={`${key} bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.25)] disabled:opacity-50`}
        >
          Request table
        </button>
      </div>
    </form>
  )
}
