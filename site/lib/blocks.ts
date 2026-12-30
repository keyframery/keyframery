// The gallery, sidebar, page metadata, downloads and registry all use the same public names.
// Blocks are grouped by what someone is building. Keep each group together and in this order:
// the gallery, the numbering and the sidebar follow the list.
export const blockCategories = [
  { name: "Hero" },
  { name: "Portfolio" },
  { name: "Launch" },
] as const

type Entry = { slug: string; title: string; category: (typeof blockCategories)[number]["name"]; caption: string }

export const blocks = [
  { slug: "in-common", title: "In Common", category: "Hero", caption: "Press a detail and every row that shares it opens up." },
  { slug: "photo-brief", title: "Photo Brief", category: "Portfolio", caption: "Pick photos, arrange them in order and draft a shoot brief." },
  { slug: "waitlist", title: "Waitlist ticket", category: "Launch", caption: "Type your email, then tear off the stub to join the line." },
] as const satisfies readonly Entry[]

export type Block = (typeof blocks)[number]
