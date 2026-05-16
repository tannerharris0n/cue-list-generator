# Build: Cue List Generator (standalone, shareable on GitHub)

You are building a complete standalone React + Vite + Express app at `C:\Projects\cue-list-generator\`. This is the entire scope of your session.

## What it does
Turns an event timeline + rig description + look intent into a **starter cue stack** a lighting designer can take to the desk and refine. Console-family-aware: cue numbering, terminology, and command-line syntax hints differ across ETC Eos, MA2/MA3, Avolites, Hog 4, Chamsys, Onyx.

Built for **Tanner Harrison** (12+ years professional lighting designer at NW Lighting) but **shipped as an open-source project** for working LDs, programmers, and design students. There's nothing like it for free that's console-family-aware.

This is a niche but high-value open-source contribution — make the README inviting to LDs who'll instantly recognize the pain it solves.

## Reference codebase
Sibling repo `C:\Projects\adhd-tools\`:
- `server.cjs` — auth, CSRF, Anthropic proxy
- `src/api.js`, `src/theme.js`
- `src/tools/SocialPost.jsx` — best small reference for form + history
- `src/tools/FortiCLI.jsx` — reference for table-style output (cue list IS a table)

## Tech stack (already decided)
- Vite + React 18, no TypeScript
- Express + optional auth (`AUTH_PASSWORD`)
- Anthropic proxy + BYO-key fallback (same pattern as the other tools in the family)
- localStorage only — no backend persistence
- Print-to-PDF via `window.print()` + `@media print` CSS — designers want a paper cue sheet on the desk

## Repo structure
```
cue-list-generator/
  .gitignore
  README.md
  LICENSE                ← MIT
  package.json
  vite.config.js
  nixpacks.toml
  index.html
  server.cjs
  src/
    main.jsx
    App.jsx
    theme.js             ← Lighting-industry vibe: dark mode default makes sense (designers work in dark booths). Optional theme toggle. Accent: warm amber `#EAB308` reads "lighting" without being on-the-nose.
    api.js
    CueListGenerator.jsx ← Main tool (~750 lines)
    Settings.jsx
```

**Theme decision**: Default to dark mode for this tool (LDs work in dark rooms). Add a theme toggle in settings. Light mode is still available for daytime planning. Document the choice in `theme.js` comment.

## Form fields (CueListGenerator.jsx)

**Show context**
- **Event type** — chips: Corporate keynote, Concert, Theatre, Wedding, Worship service, Conference panel, Awards show, Fashion show, Sports broadcast, Dance recital, Other (free text)
- **Console family** — chips: ETC Eos family (Eos, Ti, Element, Gio), ETC ColorSource, MA2, MA3, Avolites Diamond / Tiger, Hog 4, Chamsys MagicQ, Onyx (Obsidian), Generic (no console-specific syntax)
- **Rig description** — textarea. e.g., "12 Robe Megapointes FOH (positions FOH-L1 through FOH-R6), 8 ETC Source Four PARs upstage cyc, 6 Chauvet COLORado Solo strips at floor, 4 Robe BMFL spots side". Encourage specificity in placeholder.

**Look intent**
- **Color palette intent** — textarea. e.g., "Warm amber wash (CTO 2700K equivalent) for pre-show, deep blue + magenta wash for VIP entrance, white wash for keynote, amber/red wash for awards reveal".
- **Style notes** — multi-select chips: Theatrical (motivated, slow fades), Broadcast-friendly (5600K key, even faces), EDM / high-energy, Intimate / club, Corporate-clean, Dramatic / cinematic, Worship / contemplative, Concert / rock, Dance (high contrast back, low front)

**Timeline**
- **Cue points** — large textarea, multi-line. One cue point per line. Placeholder shows format:
  ```
  -10 min: pre-show, doors open, audience arriving
  0:00: house to half, walk-in music starts
  0:02: lights out, video roll
  0:04: snap to keynote look as speaker enters
  0:30: gentle build to Q&A
  0:45: out, video roll, lights to mid
  ```

**Optional**
- **Specific must-have cues** — textarea ("Need a snap blackout at the punchline at 0:18", "Speaker walks DSC at 0:12 — chase with BMFL spot")
- **Backup / safety cues needed?** — checkbox: include suggested panic / blackout / abort cues at end of stack

CTA: **"Generate cue stack"**.

## Output sections

1. **Cue list** — Primary output. HTML table with columns:
   - Cue # (formatted per console — Eos: `1`, `1.5`, `2`; MA2: `1`, `2`, `3`; Hog 4: `1/1`, `1/2`)
   - Label (≤ 20 chars, desk-readable)
   - Fade Time (e.g., `3` or `3/5` for split)
   - Follow / Wait (if any)
   - Description (what the look is)
   - Fixtures involved (high-level: "FOH movers + cyc PARs")
   - Intent (one line on what story this serves)

   Sticky header. Print-friendly. Use monospace font for cue numbers and times.

2. **Group / palette suggestions** — Recommended groups (e.g., "Group 1: FOH Movers") and palettes to build first (color, beam, focus, intensity). Console-specific syntax hint where helpful: e.g., for Eos: `Group 1 + Group 5 At Color Palette 3 Time 5 Enter`.

3. **Pre-show checklist** — Bullets: focus check sequence, intensity check, comm check (wireless DMX, follow-spot ops), backup confirmation. Practical and brief.

4. **Run notes** — What to watch during the show ("Speaker tends to walk DSC at the 12-minute mark", "Cue 7 is the snap blackout — be ready").

5. **Backup / safety cues** — Only if user checked the box: blackout cue, panic-up cue (full stage open white), abort-to-house cue, with cue numbers slotted into the stack appropriately (e.g., cuelist 999 or named "PANIC").

6. **Console syntax cheat** — Only if user picked a specific console (not Generic): 4–6 bullets with the most useful command-line incantations for THIS show ("To recolor cyc only: `Group 5 At Color Palette 7 Enter`").

Each section: own copy button. **"Print cue sheet"** button at top triggers `window.print()` with print CSS that:
- Hides everything except cue list table + run notes
- Renders table at full page width
- Uses Courier or another monospace for cue #s and times
- Forces white background, black text (override dark mode)
- `page-break-inside: avoid` on table rows

## System prompt requirements
- Voice: working LD with 12+ years in the field. Practical, not academic. Knows the cue stack is a starting point — labels and times will get tweaked at the desk.
- **Hard rules:**
  - No em dashes
  - Don't invent fixture types beyond what user described
  - Cue numbers MUST follow chosen console's convention (validate via prompt examples)
  - Fade times realistic (theatre cues 3–7s, snap = 0, slow build 15–60s)
  - Labels short and desk-readable
  - When user mentions specific gear by name, use that gear in relevant cues — don't substitute "movers" generically
- Console terminology must be correct:
  - **Eos**: cues, palettes (intensity, color, focus, beam), groups, magic sheets
  - **MA2/MA3**: presets (PoolType.PoolNumber), executors, sequences
  - **Avolites**: palettes, playbacks, cuelists
  - **Hog 4**: palettes, cuelists, scenes
  - **Chamsys**: palettes, playbacks, cuestacks
- Output JSON:
  ```json
  {
    "show_title": "short label, used in history",
    "cues": [{"number": "1", "label": "Pre-show", "fade": "3", "follow": null, "description": "...", "fixtures": "...", "intent": "..."}],
    "groups": [{"number": "1", "name": "FOH Movers", "fixtures": "..."}],
    "palettes": [{"type": "color", "number": "1", "name": "Warm Amber", "values": "..."}],
    "preshow_checklist": ["..."],
    "run_notes": ["..."],
    "backup_cues": [{"number": "999", "label": "PANIC", "description": "..."}], // OR null
    "console_syntax_tips": [{"action": "...", "syntax": "..."}] // OR null for Generic
  }
  ```

## History drawer
Right-side slide-in. Each row: show_title + event_type + console_family + date. Load restores form + results. Last 25 in localStorage.

## README must include
- "Open-source AI cue list generator for live event lighting designers"
- Screenshot placeholder
- Why it exists (no free tool does this; programmers waste hours on the boring 80% of starter cue stacks)
- Setup instructions
- Console support matrix (which consoles, what level of support)
- Disclaimer: outputs are starter stacks; the desk is still where the show comes alive
- License: MIT
- "Built by Tanner Harrison · NW Lighting"

## Out of scope (v1)
- Direct console integration (no MIDI, no OSC, no .esf / .show file export — that's the Showfile Tracker domain)
- Built-in fixture library lookup
- Patch generation
- DMX channel assignments
- Magic sheet visualization
- Multi-act / multi-scene structure (single cue list per generation)

## Build order
Same as Daily Shutdown — scaffold, server, theme (with dark default + toggle), app, main tool, settings, verify, README, git init, gh repo create.

## Done when
- `npm run build` clean
- Runs in open / gated / BYO-key modes
- Dark theme default; toggle to light works
- Print view renders cue table + run notes cleanly (test in Chrome print preview, with both dark and light theme — print should always force light)
- localStorage persists form + last 25 shows
- Console-specific cue numbering correct in samples (test with Eos, MA2, Hog 4)
- README + LICENSE present
- Repo ready to push

## Adhd-tools integration
**Currently NOT planned** for direct integration. NW Lighting work doesn't happen daily, so it doesn't need to live in the always-open toolbox. If Tanner later wants it, would create a new `lighting` category in `adhd-tools/src/registry.js`'s `CATEGORIES` and add the tool there with route `/cuelist`.

## Memory note
See `C:\Users\Tanner\.claude\projects\C--Projects-adhd-tools\memory\project_repo_architecture.md`.
