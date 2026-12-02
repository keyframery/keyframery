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

Configure `$lib` to resolve to `src/lib`. On SvelteKit scaffolds that only define `#lib`, add
the `$lib` alias in Vite and the corresponding TypeScript path.
Import the motion token CSS globally after Tailwind. Declare `@layer ui-sdk;` before Tailwind so
the SDK's runtime styles sit below utility styles. The shadcn-svelte registry supports explicit
file targets and CSS injection. The registry build and CLI install checks are later work.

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
  keyframes and registered properties ship with the component root.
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
