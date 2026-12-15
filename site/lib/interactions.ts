export const interactions = [
  { slug: "orbit-copy", title: "Orbit Copy", caption: "Copy a URL, title or formatted link.", moves: "Pull · Snap" },
  { slug: "ribbon-gallery", title: "Ribbon Gallery", caption: "Pin one photo and keep browsing.", moves: "Bend · Pin" },
  { slug: "rewind-send", title: "Rewind Send", caption: "Undo a message before it goes out.", moves: "Rewind · Restore" },
  { slug: "daylight-dial", title: "Daylight Dial", caption: "Compare meeting times across 170 locations.", moves: "Scrub · Dissolve" },
  { slug: "prism-picker", title: "Prism Picker", caption: "Sample two colors and check contrast.", moves: "Drag · Magnify" },
  { slug: "walk-filter", title: "Walk Filter", caption: "Find cafés within walking distance.", moves: "Trace · Focus" },
  { slug: "gravity-bag", title: "Gravity Bag", caption: "Pack a bag and take any item back out.", moves: "Flick · Settle" },
  { slug: "sound-field", title: "Sound Field", caption: "Blend rain, waves and glowing embers.", moves: "Blend · Drift" },
  { slug: "elastic-feedback", title: "Elastic Feedback", caption: "Capture a rating and its priority.", moves: "Stretch · Spring" },
  { slug: "variable-wave", title: "Variable Wave", caption: "Record a headline and export its motion.", moves: "Ripple · Replay" },
  { slug: "shortcut-stage", title: "Shortcut Stage", caption: "Turn a shortcut into a working search box.", moves: "Press · Expand" },
  { slug: "signal-square", title: "Signal Square", caption: "Turn a link into a scannable QR code.", moves: "Scatter · Assemble" },
]

export const interactionPath = (slug: string) => "/docs/interactions/" + slug
export const numberOf = (index: number) => String(index + 1).padStart(2, "0")
