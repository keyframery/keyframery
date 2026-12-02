# Keyframery for Svelte

Svelte parts follow the React originals in `src/components` across Subtle and Springy. The motion
rules are in `MOTION.md`, `HOUSE.md` and `CORE.md`.

## What a user installs

```
$lib/components/keyframery/<slug>/<part-name>.svelte  One Svelte component per part
$lib/components/keyframery/<slug>/index.ts             React export names and Svelte props types
$lib/components/keyframery/core/<slug>-core.ts         Shared UI SDK core definitions
$lib/keyframery.ts                                    Speed, provider and shared types
$lib/keyframery-provider.svelte                        Provider implementation
$lib/motion-speed.svelte                               Speed for roots without an element
$lib/label-copies.ts                                   Inert label copies for Tabs and Segmented Control
$lib/utils.ts                                         The project's shadcn-svelte cn helper
```

The source files use SvelteKit's `$lib` alias. The registry lets shadcn-svelte write imports using
the aliases in the app's `components.json`. Use those same aliases when importing the parts into
your app. On projects using Node package imports such as `#lib`, include the file extension in
the specifier, for example `#lib/components/keyframery/button/index.js`. The paths above assume
the standard `$lib` layout.

```sh
npx shadcn-svelte@latest add https://keyframery.com/r/svelte/button.json
```

The component registry pulls in Motion, which installs the Svelte provider and injects the
global motion tokens into the CSS file configured in `components.json`. Declare
`@layer ui-sdk;` before Tailwind so the SDK's runtime styles sit below utility styles.

## Where things live

- `frameworks/svelte/<slug>/` holds the generated part files and barrel. Regenerate them with
  `node scripts/frameworks/generate.mjs [slug …]`. The Svelte target covers the same 96 components as Vue.
- `scripts/frameworks/svelte-parts/<slug>/` holds templates for parts that need extra markup
  or script. Templates can use `@@CLASS(Part)` or `@@CLASS(Part,N,orig)` for React classes.
- `frameworks/overrides/svelte/<slug>/` holds complete hand ports. The generator copies a
  directory here in place of emitting the corresponding generated parts.
- `frameworks/svelte/core/` contains the React core definitions and their local dependencies.
  The generator rewrites core import paths for the install layout.
- `frameworks/svelte/_lib/` holds reusable utilities and provider code. Its `keyframery.css`
  is identical to the Vue stylesheet and contains tokens and the five motion styles. Component
  keyframes and registered properties ship with the component root. The registry uses `_lib`
  and leaves the older sketches in `frameworks/svelte/lib` and `frameworks/svelte/keyframery.css` unused.
- `node scripts/frameworks/build-registry-svelte.mjs` builds `public/r/svelte/` after the React
  registry has generated the shared token CSS. `pnpm check` verifies the Svelte item files and
  their dependencies.
- `frameworks/test/svelte/` uses the same layout as an installed app. Run
  `node scripts/frameworks/sync-test.mjs svelte` from the repository root to refresh it.

## Rules for every part

- Target Svelte 5 and UI SDK 0.1.0-beta.23. Use `<script lang="ts">`, runes, and snippets. Preserve
  UI SDK behavior by using its native Svelte part where available and `createParts` with the
  shared definition for Keyframery core components.
- Apply React primitive classes, then its UI classes, then the user's `class` with `cn`. Keep the
  React elements that provide chevrons, checks, copied labels, and other visual details.
- Forward SDK props, callbacks and documented bindings. Keep Keyframery extras and defaults
  such as `speed`, `variant`, `size` and `presentation`. A state-aware `children` snippet receives
  the state as its first argument. Place markup-valued props in named snippets where the SDK
  expects a snippet and keep function-valued props in the shape the SDK expects.
- Use the SDK's `render({ props, state, children })` snippet for custom elements. Spread its
  props on the element and render its provided content when the part owns content, such as
  a slider thumb's input. The Svelte SDK's native `class` prop accepts Svelte class values.
- Use context for the speed multiplier and the CSS custom property `--kf-speed` on roots
  with an element. Headless roots use a `display: contents` span when speed is explicit.
  Popups normally render in place in Svelte, and apply the context speed to the content so it
  also reaches a popup moved to a different container. `KeyframeryProvider` supplies app-wide
  speed and motion. Set `data-motion` on the document element for server-rendered first paint.
- Copy React's component styles into a global style block so Svelte keeps the `kf-*` names.
  Port timing gates, rolls and other local animation logic with the same speed and flourish.
- Preserve agent attributes, labels, and ARIA relationships. Use browser APIs from effects or
  handlers so server rendering can produce the same initial markup as hydration.

## Typed props

Every wrapper derives props from the SDK using `ComponentProps<typeof SdkPart>` or the SDK's
exported core prop types. `PartProps<P>` keeps named fields from the SDK's broad index signature
when individual fields need to be replaced. Export each public part's props by its React name
with a `Props` suffix. Mirror generic parameters with `generics="…"` to preserve inferred values,
and pass each documented bindable prop through with `$bindable`.

The strict `frameworks/test/svelte/typecheck/PropsTypes.svelte` fixture checks valid props and
expected failures. Run `pnpm exec svelte-check --threshold error` from the test app after syncing.

## Parity bench

`node scripts/frameworks/bench-convert.mjs --fw svelte [slug …]` ports examples into the Svelte
bench. The bench serves `#/<slug>/<example>` at port 4717. Run
`node scripts/frameworks/bench-parity.mjs --fw svelte [slug …]` to compare each example with
React in Subtle and Springy. The script writes Svelte reports and side-by-side screenshots.
Use `--dir rtl` to set the document direction on both sides. For measured CSS transitions,
the JSON report records both input-to-transition times and their signed offset in
`transitionStarts`. Offsets beyond 17 ms are reported even when aligned trajectories match.

## Checks before handing over

- Strict Svelte prop checks and production builds for the test app and bench.
- Inspect screenshot pairs at rest and after interaction. Check light, dark and 390px wide.
- SvelteKit smoke test with server HTML checked for each component's data slots and a hydrated,
  interactive page checked for console and hydration errors.
- Verify regeneration preserves Vue outputs and run the root `pnpm check`.

## UI SDK Svelte adapter notes

The Svelte adapter uses the browser top layer for popups. Use `container` to move content
outside its normal location.

- Svelte's SDK takes class values and gives state to `children` and `render`. Pass a snippet to
  style state-dependent markup or target the part's SDK data attributes in CSS.
- Tabs and Segmented Control mirror rendered labels into the clipped, inert indicator. The
  copies populate after mount, when UI SDK measures the indicator.
- Put plain AccordionPanel copy in a `<p>` so it gets the same layout and cascade as a React
  text child. A Svelte snippet can render arbitrary markup and has no inspectable child list.
  For example, `<AccordionPanel><p>Changes are free on this fare.</p></AccordionPanel>`.
- Pass a changing plain label as `text` as well as Badge children to use the label as the dot's
  pulse key, e.g. `<Badge dot text={label}>{label}</Badge>`. A count supplies its own pulse key.
- With a selected value and manually rendered Select options, the Svelte SDK can mount a
  hidden list to resolve the label before opening. Pass matching option data as `items` on the
  root and keep the styled children for the popup. This also makes labels available in SSR.
- Pass `items` on Combobox when an initial value needs its label before the popup opens. For
  Autocomplete, Command and Listbox data examples, keep the styled item renderer so labels,
  shortcuts and indicators have the same markup as composed items.
- Pass Markdown source as `content={markdown}`. Use `text={markdown}` on ReasoningContent to
  apply Markdown formatting, or provide a snippet for custom markup.
- In UI SDK beta.23, a controlled TokenInput that transforms typed text into tokens can
  defer the transformed value assignment with `queueMicrotask` so it runs after the editor's
  native value update.

## Known differences

- Motion Style and Preferences can apply the new easing to the Playful item's release scale in Svelte while React uses the previous easing. The settled selection matches.
- Combobox `03-multiple` can report pointer modality in Svelte and keyboard modality in React during typing. The popup looks the same.
- Agent Pointer `03-resolve-target` has one sRGB channel of rounding difference in the success green emitted by the React and Svelte build pipelines.
- Rating `01-basic` can start the fill transition 17–19 ms apart. The settled star and label match.
- Filter `02-bar` and `03-single` have intermittent popup transition start offsets.
- Data Table `02-controlled` has intermittent popup transition start offsets.
- Reasoning `01-streaming` has intermittent height transition start offsets.
- Listbox `01-single` and `02-multiple` can show a transient vertical measurement difference when the probe changes target. Focus and selection after each key match.
- Independent Markdown and Reasoning stream timers can put the examples one word apart at capture time.

## Upstream issues

Filed 2 Dec 2026: TokenInput controlled transform (vercel-labs/ui#1738), controlled object loop (vercel-labs/ui#1739),
press release easing after a preference change (vercel-labs/ui#1740). Already tracked: the closed Select label
(vercel-labs/ui#1200), and the standalone keyed part, fixed in core after beta.23 (vercel-labs/ui#1595).

### Select mounts the closed option list to resolve a composed selected label

**Versions** — `@ui-sdk/svelte@0.1.0-beta.23`, `@ui-sdk/core@0.1.0-beta.23`,
Svelte 5.59.2. React comparison uses `@ui-sdk/react@0.1.0-beta.23`.

```svelte
<script lang="ts">
  import {
    Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectItemText,
  } from "@ui-sdk/svelte/select"
</script>

<Select defaultValue="dark">
  <SelectTrigger><SelectValue /></SelectTrigger>
  <SelectContent>
    <SelectItem value="dark"><SelectItemText>Dark</SelectItemText></SelectItem>
  </SelectContent>
</Select>
```

**Expected** — The closed trigger displays Dark while the option list remains unmounted, as
with the corresponding React composition.

**Actual** — The Svelte adapter mounts a hidden list to discover the composed label.

**Workaround** — Supply `items={[{ value: "dark", label: "Dark" }]}` on the root. Keep the
composed popup children for styling. The explicit label is also available to server rendering.

### TokenInput drops a synchronous transformation in its controlled value callback

**Versions** — `@ui-sdk/svelte@0.1.0-beta.23`, `@ui-sdk/core@0.1.0-beta.23`,
Svelte 5.59.2.

```svelte
<script lang="ts">
  import {
    TokenInput, TokenInputEditor, TokenInputToken, type TokenInputValue,
  } from "@ui-sdk/svelte/token-input"

  let value = $state<TokenInputValue>([])
  function update(next: TokenInputValue) {
    const last = next.at(-1)
    if (typeof last === "string" && last.endsWith(",")) {
      const email = last.slice(0, -1)
      value = [...next.slice(0, -1), { type: "email", value: email, label: email }]
    } else {
      value = next
    }
  }
</script>

<TokenInput {value} onValueChange={update}>
  {#snippet token(item)}<TokenInputToken>{item.label}</TokenInputToken>{/snippet}
  <TokenInputEditor aria-label="Invite" />
</TokenInput>
```

Type `work@example.com,` in the editor.

**Expected** — The address becomes one token and the comma is consumed.

**Actual** — The editor keeps the address as plain text.

**Workaround** — Run the transformed assignment in `queueMicrotask` after the native edit
updates. See `frameworks/bench/examples/svelte/token-input/01-emails.svelte`.

### Svelte core adapters fail on standalone keyed parts and controlled object normalization

**Versions** — `@ui-sdk/svelte@0.1.0-beta.23`, `@ui-sdk/core@0.1.0-beta.23`,
Svelte 5.59.2.

**Standalone keyed slot repro** — Render a part whose value is a key without a collection.

```svelte
<script lang="ts">
  import { definePrimitive } from "@ui-sdk/core"
  import { createParts } from "@ui-sdk/svelte/primitive"

  const combo = definePrimitive({
    name: "combo-repro",
    options: {},
    state: () => ({}),
    api: () => ({}),
    slots: (slot) => ({
      root: slot({}),
      key: slot<{ value: string }>({
        props: { value: "key" },
        attrs: (_, part) => ({ "data-key": part.key }),
      }),
    }),
  })
  const { Root, Key } = createParts(combo, { root: "span", key: "kbd" })
</script>

<Root><Key value="enter">Enter</Key></Root>
```

**Expected** — The Key part renders the standalone value as a `kbd` and supplies the
slot's state and attributes.

**Actual** — The adapter throws `Cannot read properties of undefined (reading 'keyOf')`
when connecting the slot. Data Table's keyed `head` and `row` parts hit the same path.

**Workaround** — In a custom part, call `usePart(combo, "key", () => ({ value }))`
and render with `Part`. The Data Table wrappers use the same explicit options pattern.

**Controlled filters repro** — Use a controlled object whose `sync` step returns a normalized
copy, and derive part state from it in a store subscriber.

```svelte
<script lang="ts">
  import { definePrimitive } from "@ui-sdk/core"
  import { createParts } from "@ui-sdk/svelte/primitive"

  type Options = { filters?: Record<string, string[]> }
  const table = definePrimitive({
    name: "filters-repro",
    options: { filters: "value" },
    controlled: ["filters"],
    state: (options: Options) => ({ filters: { ...options.filters }, count: 0 }),
    sync: (options) => options.filters === undefined ? {} : { filters: { ...options.filters } },
    api: ({ store, onDestroy }) => {
      let previous = store.get().filters
      onDestroy(store.subscribe(() => {
        const { filters } = store.get()
        if (filters === previous) return
        previous = filters
        store.set({ count: filters.status?.length ?? 0 })
      }))
      return {}
    },
    slots: (slot) => ({
      root: slot({ attrs: (state) => ({ "data-count": state.count }) }),
    }),
  })
  const { Root } = createParts(table, { root: "div" })
</script>

<Root filters={{ status: ["Paid"] }} />
```

**Expected** — The store synchronizes the controlled filter and renders `data-count="1"`.

**Actual** — A store read in the subscriber invokes the adapter's live options getter.
Each sync produces a different filters object and re-enters the subscriber until the stack
overflows with `Maximum call stack size exceeded`.

**Workaround** — Keep the same core instance and call `instance.setOptions(next)` with an
option snapshot on real input changes. See `frameworks/overrides/svelte/data-table/data-table-root.svelte`.
