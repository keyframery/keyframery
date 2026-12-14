# keyframery

## Install components

Choose one command for your framework. Follow the [setup guide](https://keyframery.com/docs/installation) first. React, Vue and Svelte use their respective shadcn CLIs and your project's `components.json`. Solid uses the built-in installer.

```sh
npx keyframery add tabs --react
npx keyframery add tabs --vue
npx keyframery add tabs --svelte
npx keyframery add tabs --solid
```

Add `--motion` for the Motion engine. Plain CSS is the default.

## Install Solid components

From a Solid 2 app with Tailwind CSS v4, install the source for one component, several components, a template, or the entire library.

```sh
npx keyframery add tabs dialog --solid
npx keyframery add tabs-motion --solid
npx keyframery add round --solid
npx keyframery add all --solid --motion
```

Import `./components/keyframery/keyframery.css` after Tailwind in your stylesheet under `src`. Import the parts from `./components/keyframery/tabs` in your app. Both engines use the same paths. To switch back to CSS, run the first command again. The installer checks for local edits and only replaces changed files if you use `--overwrite`. Use `--no-install` to print the package command and manage dependencies yourself.

See the [Solid setup guide](https://keyframery.com/docs/installation/solid) for Vite configuration, motion styles and presets.

## Add the guitar to your AI app

```json
{
  "mcpServers": {
    "guitar": { "command": "npx", "args": ["-y", "keyframery", "guitar"] }
  }
}
```

To run the native Solid 2 version, set `args` to `["-y", "keyframery", "guitar", "--solid"]`. The default uses React. Both ship prebuilt with the same controls, sound engine, recordings and MCP tools.

This works with Claude Desktop, Claude Code, Cursor and any MCP client that runs local servers. Ask your AI to play something. The guitar opens in your browser. Click **Turn on sound** once, because browsers need one click before a page can play audio.

Everything runs on your computer. The page is served on `127.0.0.1` with a one-time token, and nothing is sent to Keyframery.

## What the AI can do

- **Set up the guitar:** steel acoustic, nylon classical, and clean, jazz, crunch and high-gain electric. Any tuning (standard, drop D, open G, DADGAD, or six notes of its own), single strings tuned by note or by cents, a capo, tempo and swing.
- **Shape the sound:** volume, bass/mid/treble, drive, chorus, delay, room, strum speed, human feel, pick and fret noise.
- **Play:** single notes with hammer-ons, pull-offs, slides, bends, vibrato, palm mutes, harmonics and dead notes. Strummed chords by name or by frets. ASCII tab. Timed melodies. Whole songs with sections, strum patterns and fingerpicking.
- **Listen:** every play returns how many notes were heard at the right pitch, how close the attacks were to the beat, and the peak level. `check_tuning` plays each open string and reports how many cents it is off.

With a capo on, chords, frets and tabs count from the capo, the way chord sheets write them.

## Credits

Guitar recordings: FluidR3 GM SoundFont by Frank Wen, converted by Benjamin Gleitzman ([midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts)), licensed CC BY 3.0. See `SAMPLES-LICENSE.txt`.
