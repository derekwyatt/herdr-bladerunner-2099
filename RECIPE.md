# Blade Runner 2099

Herdr after the look of *Blade Runner 2099* (Los Angeles, 2099): "sunshine noir". Not rain and night but hard, hot sun
and long shadow, and a city of faded glory built from scarred, sun-bleached shipping containers hung with torn,
striped cloth. Things are salvaged and mismatched, mid-century parts with their workings showing; light sources are
tired (real neon, aged bulbs of different whites). Your spaces are containers in the L.A.P.D.'s records stack, your
agents are memories held on glass baubles (in the series memories are kept on baubles), your tabs are short containers
along the top. Big Shoulders for signage, Courier Prime for anything typed, Saira Stencil One for stencilled numbers,
Tilt Neon for the neon, Josefin Sans for names.

![Blade Runner 2099](preview.png)

## What you see

The window has 18 px padding and 12 px gaps, no title bar (traffic lights moved off-screen), Courier Prime as the UI
font, and behind everything a picture of a stack of shipping containers in sun and shadow
(`mods/bladerunner2099-header/art/stack.png`, `fit: cover`). The root is a ROW of three bays. The bays are dark
painted container steel with 1 px `#4a3a2a` borders and 2 px corners. Terminals get 14 px / 12 px padding and opacity
0.95. Layout colours: accent `#ffb23e`, background `#1c1510`, canvas `#15100c`, chrome `#1f1711`, surface and popover
`#2a1f17`, border `#4a3a2a`, input `#35281d`, selected `#3d2e20`, hover `#30241a`.

Palette: shadow `#15100c`, umber `#1f1711`/`#2a1f17`, cream `#f1e6c8` (dim `#b8a684`), dust `#8c7a62`, sun `#ffb23e`,
teal `#3fd1c1`, red `#ff4a36`, brass `#c9a24a` (dim `#7d6126`). Container paints, each [sun, shade, edge, ink in sun,
ink in shade]: teal `#6fb3aa`, oxide red `#cf6a50`, ochre `#e3b352`, sky `#86aacb`, rust orange `#e08a4a`, white
`#ded5be`, olive `#9aa566` (see the PAINTS tables in the spaces and tabs mods).

Status everywhere: working RECORDING (amber), blocked WITNESS NEEDED (red, strobing), done SEALED (teal), idle DORMANT
(dust).

- **Left bay** (`sidebar` column, 300 px, 240–460, resizable):
  - **The sign** (138 px, `bladerunner2099-header`), on dark slate-blue container steel (`art/bay-slate.png`):
    LOS ANGELES in teal Tilt Neon (15 px, letter-spaced, the last letter's tube failing) over 2099 in coral Tilt Neon
    (66 px, humming), soft neon glows behind them (`tex/neon-*.svg`). A click on the neon opens the command palette.
    Right: two jewel lamps (window maximize, and a guarded power lamp: one press arms it, red and strobing, a second
    within 4 s closes the window, `app.quit` on macOS), and a split-flap clock HH:MM over "MON 14 DEC 2099" (the real
    day and month, the year always 2099).
  - **Records** (`bladerunner2099-spaces`), on dark oxide-red steel with a bar of sun through a grating
    (`art/bay-oxide.png`): a cloth tag RECORDS (stencilled, its end torn: `tex/frayed.svg`) and "NN FILES", then one
    42 px container side per space: painted corrugated steel (`art/corrug.png`) with this container's rust and scrapes
    (`art/scar-N.png`, picked with the paint by a hash of the space id), a stencilled number, a brass holder with a
    typed card (name, tab count), a jewel lamp (`tex/lamp-*.svg`), a brass cup pull. The shown space's container is in
    the sun (bright paint, white card); the rest are in shade. "+ OPEN A FILE" under them.
  - **Vent** (under the records, shown with VITALS): a machine load gauge. A fan behind its guard, a big temperature
    and `LOAD 3.42 / 16`, `5M … · 15M …`. Heat = 30 + 60 × (1-minute load ÷ threads) °C, no ceiling; the fan turns
    faster with load; red from three-quarters load, flashing when overloaded; heading ALL QUIET / WORKING / RUNNING HOT
    / OVERLOADED. Read every 5 s while the window is visible: `exec("sh", ["-c", …])` on `/proc/loadavg` (in WSL mode
    that runs in the distro) or `sysctl vm.loadavg` on a Mac, and the thread count.
- **Centre** (`centre` column):
  - **The booths** (72 px, `bladerunner2099-tabs`, the set's header): a RECORDS key, then the tabs as 178 × 50 short
    containers (paint and scars by tab id, number stencilled, a dark plate with the status word over the name, a jewel
    lamp: white for the shown tab, amber flickering, teal, red strobing), a dashed "+" box; then three counters on
    number wheels (TABS in this space, LIVE agents, agents on HOLD) over a row of marquee bulbs with a light running
    along it; then lamp-cap keys (square illuminated pushbuttons, each its own colour): FILES, DIFF, MD, SKILLS, TIME,
    QUERY n, VITALS, MEMORY, STACK. Three brass rivets mark the gaps between groups.
  - **The terminals** (`main`): pane gap 10, corners 8, background `#15100cf2`, a 4 px `#2a1f17` frame (`#8a5a26`
    when focused), veil 0.32 on unfocused panes. Each pane's 30 px header (`bladerunner2099-pane`) is a scraped dark
    steel rail (`art/rail.png`): a jewel lamp, the name stencilled on a strip of cloth tied to the rail (red on the
    focused pane, brown otherwise, red when blocked) with a torn end, the folder typed beside it, a perforated strip,
    eight small mismatched bulbs that flicker while the agent works, the status word, and five round bakelite keys
    (split right, split down, full, zoom, close). Narrow panes shed the word, the bulbs, the folder, then keys.
  - **Witness needed** (`alert`, floating at the top of `work-body`, `bladerunner2099-alert`): only while an agent is
    blocked. A 660 × 165 picture (`art/banner.png`): a red cloth, whole at the top and torn to a ragged hem below,
    hung over a dark scarred steel plate stencilled "L.A.P.D. PROPERTY DIVISION". On the cloth: a red bauble pulsing,
    WITNESS NEEDED (Saira Stencil One, cream), the space / agent name, "It stopped recording and is waiting on you.",
    and on the right HELD FOR with a flip clock counting up and an ATTEND key that focuses that pane.
  - **Side panel** (`panel`, 368 px, hidden): `panel-head` with look `bladerunner2099` (the same steel rail, cloth
    title, perforated strip and round keys) over the `panel-body` stack: files, changes, md-review or markdown-panel.
  - **Usage strip** (46 px, at the BOTTOM of the centre column, `usage-limits` with look `bladerunner2099`: Courier
    Prime, cream; teal fine, sun warns, red alarm). Shown in the file; the Usage limits option's "off" hides it.
- **Right bay** (`monitor` column, 360 px, 280–560), on dark teal steel (`art/bay-teal.png`), `bladerunner2099-agents`:
  a MEMORY tag and "01 / 14"; the agent on show in Josefin Sans Light 22 px; an alcove 0.6 as tall as it is wide (the
  inside of an open container: teal steel in shade, a slatted bar of sun, torn curtains drawn aside; `art/niche.png`
  cropped) with the bauble on a brass cradle and its light thrown on the wall (`tex/halo-*.svg`); the state word with
  two decorative figures (REEL, DRIFT); the tape recorder (two reels, `tex/reel.svg`, and between them 72 bars of a
  speech waveform mirrored about a centre line, a voice said at random as it goes: words of one to four syllables
  swelling and fading, parted by short silences and now and then a pause for breath; each agent keeps its own
  tape); then on a dark backing the list of agents: a small bauble
  (`art/mini-bauble-*.png`), the name, `No. NN · MODEL`, the state word or a RETIRE tag, and a footer
  "NN HELD · NN RECORDING · NN WAITING".

The **bauble**: a dark glass sphere (`art/bauble-base.png`) with a fresnel rim lit warm from the upper left and teal
from the lower right; inside it a light (`art/glow-<tone>-a|b|c.png`, three swirls per tone, amber, red, teal, dim)
and over it the reflection of a louvred window (`art/bauble-sheen.png`), ray-traced off the sphere so its slats bow
with the glass and narrow toward the rim.

## How it behaves

- **The bauble on show**: one you clicked in the list (until the keyboard moves to another agent's terminal), else a
  blocked agent, else the agent in the focused terminal. Its light: amber working, red blocked (quicker), teal done,
  nearly out when idle. The light swirls (two extra glow layers fade in and out of step, `.loop("opacity")`) and the
  reels turn only while that agent is the one in the focused terminal and is working or blocked; otherwise everything
  holds still, so a dozen idle agents cost nothing.
- **The waveform**: working and in focus, the tape runs right to left: every 90 ms the oldest bar leaves and a new
  one comes in (a `cx.timer` that runs only while those reels turn and the window is shown; it redraws the window,
  but only while the focused terminal's own agent is working and redrawing it anyway). Stopped, the tape holds
  where it was; blocked, the whole waveform pulses red; done, still teal; dormant, a faint flat line.
- **Records**: click shows the space, double-click renames, right-click opens the space menu; drag a container to
  reorder (it lifts out and follows the pointer, the others jump aside, a dashed slot shows where it lands; the list
  scrolls near its edges). The list keeps the shown space in view.
- **Booths**: drag to reorder (`tabdrag.js`), double-click renames, right-click menu, scroll wheel switches tabs. The
  FILES / DIFF / MD keys open the side panel at the width that space last had for it (per-space memory). RECORDS and
  MEMORY fold away the left and right bays (Ctrl+Shift+B, Ctrl+Shift+A); STACK (Ctrl+Shift+D) docks memory under the
  records in the left bay (no alcove there; the MEMORY key moves left beside RECORDS); VITALS (Ctrl+Shift+I) shows or
  hides the vent and the recorder. Shared keys `bladerunner2099.dock`, `bladerunner2099.vitals`.
- **Daybreak** (`bladerunner2099-boot`, opened by the booths once per app run): an 8 s full-window dialog. The stack
  in the dark, the day coming up on it in steps (a 50 ms timer thins a dark layer); two lines typing ("The rain
  stopped fifty years ago." / "It's our time now."); then the neon striking on, LOS ANGELES / 2099, with how many
  memories are held. Click or Esc skips it.
- **Witness needed** clock: counts up from when each agent was first seen blocked, on a 1 s timer that only runs while
  something is blocked and the window is visible.

## Built from

- `layouts/BladeRunner-2099.json`, `layouts/BladeRunner-2099.svg` (the picker preview), `themes/BladeRunner-2099.json`
  (background `#15100c`, foreground `#eadfc8`, cursor `#ffb23e`, warm ANSI; working `#ffb23e`, blocked `#ff4a36`,
  done `#3fd1c1`, idle `#8c7a62`).
- `bladerunner2099-header`: the sign, and the whole set's fonts (`fonts/`) and art. `art/make_art.py` (Python, Pillow,
  numpy) writes every picture: `stack.png`, `bay-{oxide,teal,slate}.png`, `corrug.png`, `scar-0..7.png`, `rail.png`,
  `banner.png`, the bauble layers, `mini-bauble-*.png`, `niche.png`; and `tex/` SVGs (lamps, pull, reel, fan, guard,
  screw, frayed, neon and halo glows). The art is noise-built: fbm for paint fade, rust and dents, streaks for rust
  runs, a corrugation profile lit from the upper left, cloth with folds, stripes, holes and a ragged hem, a hard sun
  from the upper left with a grating's shadow.
- `bladerunner2099-spaces`, `-tabs` (+ `tabdrag.js`), `-pane` (+ `icons/`), `-agents`, `-alert`, `-boot`.
- Shared helpers with their `bladerunner2099` looks: `panel-head`, `claude-restart`, `questions` (LOOKS and
  LAYOUT_LOOK), and `usage-limits` (`props.look`; the standard copy ignores it). Plus `focus-dim`, `space-swap`,
  `fullscreen`, `link-router`, `timeline-toggle`, `over9k-prompts`, `md-review`, `skillsgate`.
- Root floats: focus-dim, space-swap, questions (host), fullscreen, claude-restart (look `bladerunner2099`);
  `link_handlers: ["link-router"]`; options markdown, palette, usage_limits (shows/hides `bottom` and `usage-limits`),
  skillsgate, timeline, questions, claude_restart.

## Watch out

- **The dimmer's copy must match.** focus-dim's veil holds live copies of the terminal blocks; if its mirror of the
  layout gives a terminal a different height, the two views resize it back and forth (the terminal jitters a line or
  two while unfocused and the copy covers what it shouldn't). `layout()` leaves out options' `set` patches, so a block
  hidden in the file and shown by an option is invisible to it: keep option-shown blocks shown in the file (the usage
  strip is), and focus-dim applies the selected options' geometry patches too.
- **Images are cached by name.** A regenerated PNG keeps showing the old one until the file name changes or the app
  restarts; rename when you change art (that's why the sheen is `bauble-sheen.png`).
- A layout and its theme share a file name (`layouts/X.json`, `themes/X.json`): never stage them in one folder.
- New mod folders: write `mod.json` (`"place": "none"`) before Herdr sees the folder, or it docks the mod into the
  shown layout.
- `.transition()` and `.spring()` don't animate in this build; `.loop()` ping-pongs (its period is the round trip);
  keep periods at 100 ms or more. `svg().spin()` draws above later siblings. `image()` keeps aspect.
- One font family, one file: two static files of one family (Regular + Bold) draw Bold on Windows. Every font here is
  a single file (Big Shoulders and Josefin Sans are variable and their weights work).
- Keep text at 10 px or more (the window zoom shrinks it further).

## Done when

- The window shows the container stack behind three bays; the sign's neon hums and its clock flips; the records show
  one painted, scarred container per space with the shown one in the sun.
- An agent at work: amber bauble swirling, reels turning, the tape running past, RECORDING on its pane, its booth's
  lamp flickering. An agent waiting: the torn red banner drops in with WITNESS NEEDED and a counting clock, the
  bauble turns red, ATTEND takes you there.
- The vent's temperature and fan follow `uptime`'s load (30 °C idle, 90 °C at one load per thread, past it uncapped).
- Clicking away from the window dims it without moving a terminal by a line, and the usage strip stays visible.
- `herdr-app check` passes for every mod and `herdr-app status` shows no errors.
