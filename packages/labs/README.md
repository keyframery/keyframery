# keyframery

**Keyframery Labs: interactive UI that AI agents can play.** The first lab is a real-sounding guitar. Your AI plays it, and you hear it in your browser. The guitar also listens to itself and tells the AI what came out, so the AI can check its own pitch, timing and tuning.

## Add it to your AI app

```json
{
  "mcpServers": {
    "guitar": { "command": "npx", "args": ["-y", "keyframery", "guitar"] }
  }
}
```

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
