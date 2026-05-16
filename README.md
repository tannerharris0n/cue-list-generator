# Cue List Generator

**Open-source AI cue list generator for live event lighting designers.**

Turn an event timeline, rig description, and look intent into a console-ready starter cue stack. ETC Eos, MA2/MA3, Avolites, Hog 4, Chamsys, Onyx — cue numbering and terminology adapt per console family.

```
┌──────────────────────────────────────────────────────────────┐
│  Cue #  Label           Fade   Description                   │
│  ────   ─────────────   ────   ──────────────────────────    │
│  1      Pre-show        5      Warm amber wash, cyc at 40%   │
│  1.5    House to half   3      Audience dim, walk-in music   │
│  2      Lights out      0      Snap to black, video roll     │
│  3      Speaker in      4      Snap to keynote, FOH movers   │
│  ...                                                          │
└──────────────────────────────────────────────────────────────┘
```

> *Screenshot placeholder — add a real one once the tool is deployed.*

## Why this exists

Working LDs and programmers spend a non-trivial chunk of every show prepping the boring 80% of a starter cue stack. Numbering. Labels. Fade times that approximate "theatre" or "concert" or "corporate keynote." Pre-show checklists. Group and palette starters. The desk is where the show actually comes alive, but the desk doesn't help with the prep that has to happen *before* you sit down at it.

This tool exists because there is no free, console-family-aware AI tool for that prep work. The paid options are either generic chatbots that don't know the difference between an Eos cue list and an MA3 sequence, or they're proprietary plugins locked to one console maker. This is open-source, BYO-key (or self-host), and outputs in the syntax of the desk you're actually using.

It is **not** a replacement for design. It is a starting point you take to the desk and refine.

## Features

- **Console-family-aware**: cue numbering, terminology, and command-line syntax hints differ per console.
- **Starter cue stack**: numbered cues with labels, fades, follow/wait, descriptions, fixtures, and intent.
- **Group and palette suggestions**: recommended layout for the rig you described.
- **Pre-show checklist**: focus, intensity, comm, backup confirmation.
- **Run notes**: what to watch during the show.
- **Optional safety cues**: panic / blackout / abort-to-house, parked at the end of the stack.
- **Console syntax cheat**: 4 to 6 useful command-line incantations for your console.
- **Print-to-PDF**: clean cue sheet for the desk via your browser's print dialog.
- **Local history**: last 25 shows in localStorage. No backend persistence, no telemetry.
- **Dark mode default**: LDs work in dark rooms. Light mode toggle for daytime planning.

## Console support matrix

| Console family               | Cue numbering         | Terminology                                    | Syntax hints |
| ---------------------------- | --------------------- | ---------------------------------------------- | ------------ |
| ETC Eos family               | `1`, `1.5`, `2`       | cues, palettes, groups, magic sheets           | ✓            |
| ETC ColorSource              | `1`, `2`, `3`         | cues, presets, groups, faders                  | ✓            |
| MA2                          | `1`, `2`, `3`         | sequences, executors, presets, groups          | ✓            |
| MA3                          | `1`, `2`, `3`         | sequences, cues, presets, phasers              | ✓            |
| Avolites (Diamond, Tiger, …) | `1`, `2`, `3`         | palettes, playbacks, cuelists, key macros      | ✓            |
| Hog 4                        | `1/1`, `1/2`, `1/3`   | palettes, cuelists, scenes                     | ✓            |
| Chamsys MagicQ               | `1`, `2`, `3`         | palettes, playbacks, cue stacks                | ✓            |
| Onyx (Obsidian)              | `1`, `2`, `3`         | presets, cuelists, executors, groups           | ✓            |
| Generic                      | `1`, `2`, `3`         | cues, groups, looks                            | — (skipped)  |

Quality of syntax hints depends on how well-documented each console family is. Eos and MA3 land most accurately; Avolites and Onyx are good but more macro-style.

## Setup

### Run locally

Requires Node.js 20+.

```bash
git clone https://github.com/tannerharrison/cue-list-generator.git
cd cue-list-generator
npm install
npm run dev          # http://localhost:5173 (vite dev server)
```

In a second terminal, run the API server:

```bash
node server.cjs      # http://localhost:3000 (proxy + static)
```

Vite's dev server proxies `/api/*` to `localhost:3000` automatically.

### Production build

```bash
npm run build        # outputs to dist/
node server.cjs      # serves dist/ + API on PORT (default 3000)
```

### Environment variables

| Var                 | Purpose                                                                 |
| ------------------- | ----------------------------------------------------------------------- |
| `ANTHROPIC_API_KEY` | Anthropic API key for the server-side proxy. Optional if all users BYO. |
| `AUTH_PASSWORD`     | If set, gates the app behind password login. If unset, runs open.       |
| `SESSION_SECRET`    | HMAC secret for session cookies (gated mode). Random per-boot if unset. |
| `PORT`              | Server port. Default `3000`.                                            |
| `NODE_ENV`          | `production` enables secure cookies. Default `production`.              |

### Three operating modes

- **Open + server key**: anyone hitting the URL can generate cue stacks against the server's Anthropic key. Good for sharing with collaborators on a trusted instance.
- **Gated + server key**: password login required. Same as above but private.
- **BYO key (any mode)**: users paste their own Anthropic API key in Settings, and the client calls Anthropic directly from the browser. The server's `ANTHROPIC_API_KEY` is ignored for those users.

The BYO key option is what makes this tool genuinely free to share: anyone can self-host or use a public instance and pay only for their own usage.

## Deployment

Includes a `nixpacks.toml` for one-click deploys on Railway, Coolify, Fly, etc. Set `ANTHROPIC_API_KEY` (and optionally `AUTH_PASSWORD`) and you're live.

## Disclaimer

The cue stack this tool generates is a **starting point**. Cue numbers, labels, fade times, and look intent will get tweaked at the desk once you're in the room. The model can't see the venue, the audience, the comm chatter, or the speaker who walks DSC instead of CS. You can. Don't take the output to a show without reviewing it like you would any pre-prep someone else handed you.

## Contributing

PRs welcome. Especially good fits:

- More accurate command syntax for consoles you actually program on
- Better prompt examples that lock in good cue numbering
- Print stylesheet tuning for different paper sizes
- Additional output sections an LD would actually use (e.g., spot-call sheet, magic sheet outline)

This tool was built without bloat as a goal. If a feature isn't going to genuinely save an LD time at load-in, it probably doesn't belong.

## License

MIT. See [LICENSE](LICENSE).

## Credits

Built by **Tanner Harrison** at NW Lighting. 12+ years in live event lighting design — the pain this solves is personal.

Part of a small family of single-purpose AI tools at [tools.tannerharrison.com](https://tools.tannerharrison.com).
