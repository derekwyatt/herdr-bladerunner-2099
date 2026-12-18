// Blade Runner 2099 booths for the `BladeRunner-2099` layout: the bar over the terminals. The tabs
// are booths, each a short shipping container (painted corrugated steel, rusted and scraped, its
// paint and scars picked by the tab's id) with its number stencilled on it; the panels and sides
// are lamp-cap keys, the square illuminated pushbuttons of a 1970s control desk, each cap its own
// colour.
//   [FILES]  [01 CLAUDE CODE] [02 ZSH] [+]      TABS LIVE HOLD   [FILES][DIFF][MD]…[MEMORY][STACK]
//                                               0 0 3 0 0 1 0 0 0
// A booth stands in the sun (bright paint) for the shown tab and in shade otherwise. Its jewel lamp:
// white for the shown tab, amber and flickering while it works, teal when done, red and strobing
// when blocked, unlit otherwise.
// Behaviour kept from the themed headers: drag to reorder, double-click to rename, right-click
// menu, scroll to switch, per-space side panel memory. FILES-side keys open the side panel;
// RECORDS and MEMORY fold away the left and right bays; STACK docks them split (records left,
// memory right) or stacked (both in the left bay), and the MEMORY key moves left with it. Between
// the booths and the keys are three counters on number wheels (TABS in this space, agents LIVE,
// agents on HOLD waiting for you) over a row of marquee bulbs with a light running along it.
// It also opens the daybreak (bladerunner2099-boot) the first time the layout shows.

import { View, div, image } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { spaces, panes, agents, run, openOverlay, shared, setShared, layout, nextCommand, focused, layoutOptions } from "herdr";
import { TabDrag } from "./tabdrag.js";

const C = { shadow: "#15100c", umber: "#1f1711", umberHi: "#2a1f17", edge: "#4a3a2a", well: "#0e0a07",
  cream: "#f1e6c8", creamDim: "#b8a684", dust: "#8c7a62", ink: "#1a120c", sun: "#ffb23e",
  teal: "#3fd1c1", red: "#ff4a36", brass: "#c9a24a", brassDim: "#7d6126", unlit: "#3a2e22" };
const SIGN = "Big Shoulders";
const TYPE = "Courier Prime";
const rint = (a, b) => Math.round(a + Math.random() * (b - a));
const two = (n) => String(n).padStart(2, "0");
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const drawn = new Map();
const draw = (key, make) => {
  if (!drawn.has(key)) { if (drawn.size > 400) drawn.clear(); drawn.set(key, make()); }
  return drawn.get(key);
};
// Container paints, as the records bay's: [in the sun, in shade, edge in shade, ink in the sun, ink in shade].
const PAINTS = [
  ["#6fb3aa", "#2f5a55", "#1c3835", "#12302c", "#7fb5ad"], ["#cf6a50", "#6a3226", "#421e17", "#3a1209", "#d08a76"],
  ["#e3b352", "#6b5222", "#433314", "#3a2a08", "#c9a45a"], ["#86aacb", "#38516a", "#223445", "#132434", "#8fb0cc"],
  ["#e08a4a", "#6e4020", "#452713", "#3a1c08", "#d49a6c"], ["#ded5be", "#6a6455", "#423e35", "#2a261e", "#bdb49c"],
  ["#9aa566", "#4a5230", "#2e331e", "#1e230c", "#a3ad78"]];
const ART = "mods/bladerunner2099-header/art/";
const TEX = "mods/bladerunner2099-header/tex/";
const STENCIL = "Saira Stencil One";
const BOOTH_H = 50, STEEL_W = Math.ceil(BOOTH_H * 1000 / 96); // corrug.png and scar-N.png are 1000 x 96
// Lamp caps: [lit, unlit].
const CAP = { amber: ["#ffb23e", "#4a3210"], teal: ["#4fd9c9", "#17403c"], white: ["#fff1d6", "#4a4234"], coral: ["#ff7a5c", "#4f2118"],
  blue: ["#7fb8dc", "#1f3a4c"], jade: ["#86ad9b", "#27403a"], yellow: ["#ffd95a", "#4a3e12"] };

// Side panel widths: Markdown reads better wide.
const PANEL_PX = { files: 368, changes: 368, markdown: 640, "markdown-local": 640 };
// The side panel's Markdown block: the layout's "markdown" option picks md-review ("markdown", the
// standard one) or markdown-panel ("markdown-local"); the other one stays hidden, so its mod may be missing.
const mdChild = () => (layoutOptions().markdown === "markdown-panel" ? "markdown-local" : "markdown");
// Add-on keys (layout options, on unless switched off in Settings > Look).
const addOn = (key) => layoutOptions()[key] !== false;
// px: the width this space last had for this panel (local change), else the panel's default.
const showPanel = (id, px) => {
  run("layout.select", { stack: "panel-body", child: id });
  run("layout.resize", { id: "panel", px: px ?? PANEL_PX[id] ?? 368 });
  run("layout.show", { id: "panel" });
};
function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}
// Docking. Split: the "sidebar" column holds the sign and the drawers, the "monitor" column the
// memory. Stacked: "monitor" stays hidden and "sidebar" holds the drawers over "agents-docked", a
// second memory.
const DOCK = "bladerunner2099.dock";
// VITALS: the fan (bladerunner2099-spaces) and the recorder
// (bladerunner2099-agents) show while this is on. Kept in shared state for the other mods, and in
// localStorage so it survives a restart.
const VITALS = "bladerunner2099.vitals";
// The marquee bulbs: the light steps from bulb to bulb, 10 s each way. P is the position on each
// step (0..11 then back 10..1). The new bulb lights at once; the one it left cools like a filament,
// dimming through GLOW over the step and going dark just before the next bulb lights. Each step is
// split into SUB ticks of one shared .frames clock; every face (lit, or one glow level) is a holder
// that only has width on its own ticks (the flipbook trick: its text is a run of zeros then).
const LEDS = 12;
const SWEEP_MS = 20000;
const P = [...Array(LEDS).keys(), ...Array.from({ length: LEDS - 2 }, (_, k) => LEDS - 2 - k)];
const GLOW = [0.8, 0.6, 0.45, 0.33, 0.23, 0.15, 0.08, 0];
const SUB = GLOW.length;
const TICK_MS = Math.round(SWEEP_MS / P.length / SUB);
const ticks = (on) => P.flatMap((_, s) => Array.from({ length: SUB }, (_, k) => (on(s, k) ? "00" : "")));
const prev = (s) => P[(s + P.length - 1) % P.length];
const LIT = Array.from({ length: LEDS }, (_, j) => ticks((s) => P[s] === j));
const FADE = Array.from({ length: LEDS }, (_, j) => GLOW.map((_, g) => ticks((s, k) => k === g && P[s] !== j && prev(s) === j)));
const vitalsOn = () => shared(VITALS) !== false;
const toggleVitals = () => {
  const next = !vitalsOn();
  setShared(VITALS, next);
  try { localStorage.setItem(VITALS, next ? "on" : "off"); } catch {}
};
const dockMode = () => (shared(DOCK) === "stacked" ? "stacked" : "split");
const isShown = (id, root = layout()) => { const n = find(root, id); return Boolean(n && !n.hidden); };
const shownNow = (root, mode) => (mode === "stacked"
  ? { index: isShown("sidebar", root) && isShown("spaces", root), lapd: isShown("sidebar", root) && isShown("agents-docked", root) }
  : { index: isShown("sidebar", root), lapd: isShown("monitor", root) });
const set = (id, on) => run(on ? "layout.show" : "layout.hide", { id });
const place = (mode, { index, lapd }) => {
  if (mode === "stacked") {
    set("monitor", false); set("spaces", index); set("agents-docked", lapd); set("sidebar", index || lapd);
  } else {
    set("agents-docked", false); set("spaces", true); set("sidebar", index); set("monitor", lapd);
  }
};
const toggleSide = (which) => {
  const mode = dockMode(), s = shownNow(layout(), mode);
  place(mode, { ...s, [which]: !s[which] });
};
const switchDock = () => {
  if (!find(layout(), "agents-docked")) return;
  const mode = dockMode(), next = mode === "split" ? "stacked" : "split";
  const s = shownNow(layout(), mode);
  setShared(DOCK, next);
  place(next, { index: s.index, lapd: true });
};
const toggleMarkdown = () => {
  const root = layout(), panel = find(root, "panel"), body = find(root, "panel-body");
  if (panel && !panel.hidden && body?.active === mdChild()) run("layout.hide", { id: "panel" });
  else showPanel(mdChild());
};
const timelineOn = () => {
  const f = focused();
  return Boolean(f?.tab && panes().some((p) => p.tab === f.tab && p.mod === "over9k-prompts"));
};

// The Questions window (the questions mod: what Claude asked in passing). Its key lights while the
// window is up and counts the open questions; the mod keeps both in shared state.
const questionsOn = () => shared("questions.shown") === true;
const questionsLabel = () => {
  const n = Number(shared("questions.open")) || 0;
  return n ? `QUERY ${n}` : "QUERY";
};
const toggleQuestions = () => run("mod.open", { name: "questions" });

export default class Br2099Tabs extends View {
  init(_props, cx) {
    this.tabdrag = new TabDrag(8); // dragging tabs to reorder them (tabdrag.js)
    this.scroll = ScrollHandle.new(); // keeps the shown tab in view as you cycle (as the shipped `tabs` does)
    this.panels = JSON.parse(localStorage.getItem("panels") ?? "{}");
    // Local change: each space remembers how wide you dragged each panel ({ space: { panel: px } }).
    try { this.sizes = JSON.parse(localStorage.getItem("panel-sizes") ?? "{}"); } catch { this.sizes = {}; }
    // Keys (keys.json, layout:BladeRunner-2099): ctrl-shift-m the Markdown panel, ctrl-shift-b the
    // records, ctrl-shift-a the memory, ctrl-shift-d split/stacked docking, ctrl-shift-i the vitals.
    try { if (shared(VITALS) === undefined || shared(VITALS) === null) setShared(VITALS, localStorage.getItem(VITALS) !== "off"); } catch {}
    const COMMANDS = { markdown: toggleMarkdown, index: () => toggleSide("index"), lapd: () => toggleSide("lapd"), dock: switchDock, vitals: toggleVitals };
    cx.spawn(async (cx) => { for (;;) { COMMANDS[await nextCommand()]?.(); cx.notify(); } });
    if (!globalThis.br2099Booted) {
      globalThis.br2099Booted = true;
      cx.timer.after(60, () => openOverlay({ mod: "bladerunner2099-boot", kind: "dialog", modal: true, frame: "none", width: 1, height: 1 }));
    }
  }

  syncPanel(space, panel, body, enabled) {
    if (!space || !panel) return;
    // panel-head's zoom hides the terminal area; if the panel is gone or back to a plain width, bring it back.
    if (find(layout(), "main")?.hidden && (panel.hidden || panel.size?.px)) run("layout.show", { id: "main" });
    const now = panel.hidden ? null : body?.active ?? null;
    if (space.id !== this.space) {
      const first = this.space === undefined;
      this.space = space.id; this.pending = null;
      if (!(first && !(space.id in this.panels))) {
        const stored = this.panels[space.id] ?? null, want = enabled.includes(stored) ? stored : null;
        this.shownNow = want;
        if (want !== now) {
          this.pending = { want, until: Date.now() + 1000, px: want ? this.sizes[space.id]?.[want] ?? PANEL_PX[want] ?? 368 : null };
          if (want) showPanel(want, this.sizes[space.id]?.[want]);
          else run("layout.hide", { id: "panel" });
          return;
        }
        // The same panel is open in both spaces: give it this space's width.
        const mine = want ? this.sizes[space.id]?.[want] : null;
        if (mine && mine !== panel.size?.px) {
          this.pending = { want, until: Date.now() + 1000, px: mine };
          run("layout.resize", { id: "panel", px: mine });
          return;
        }
      }
    }
    if (this.pending) {
      const settling = this.pending.want !== now || (this.pending.px && this.pending.px !== panel.size?.px);
      if (settling && Date.now() < this.pending.until) return;
      this.pending = null;
    }
    // A panel just opened here by something that doesn't know this space's width for it (a rail
    // key, a link, a panel key of another mod): give it that width.
    const opened = now && now !== this.shownNow;
    this.shownNow = now;
    const kept = opened ? this.sizes[space.id]?.[now] : null;
    if (kept && panel.size?.px && Math.round(panel.size.px) !== kept) {
      this.pending = { want: now, until: Date.now() + 1000, px: kept };
      run("layout.resize", { id: "panel", px: kept });
      return;
    }
    // Settled in this space: note the open panel's width whenever it changes (a drag of its edge).
    const px = now ? Math.round(panel.size?.px ?? 0) : 0;
    if (px > 0 && this.sizes[space.id]?.[now] !== px) {
      this.sizes[space.id] = { ...this.sizes[space.id], [now]: px };
      localStorage.setItem("panel-sizes", JSON.stringify(this.sizes));
    }
    if (this.panels[space.id] === now) return;
    this.panels[space.id] = now;
    localStorage.setItem("panels", JSON.stringify(this.panels));
  }

  // Three counters on number wheels: TABS in this space, agents LIVE (working), agents on HOLD
  // (waiting on you; its figures go red above zero). Under them the marquee bulbs.
  counters(tabs) {
    const list = agents();
    const blocked = list.filter((a) => a.status === "blocked").length;
    const wheel = (ch, hot) => div().relative().flex_none().w(13).h(20).rounded(2).bg(C.well).border(1).border_color("#2a1f17")
      .flex().items_center().justify_center()
      .child(div().font_family(SIGN).font_weight(700).text_size(16).line_height(1).text_color(hot ? C.red : C.cream).child(ch))
      .child(div().absolute().left(0).right(0).top(0).h(4).bg("#000000").opacity(0.45))
      .child(div().absolute().left(0).right(0).bottom(0).h(4).bg("#000000").opacity(0.45));
    const fig = (k, v, hot = false) => v_flex().items_center().gap(2)
      .child(div().font_family(SIGN).font_weight(700).text_size(10.5).line_height(1).text_color(hot ? C.red : C.creamDim).child(k))
      .child(h_flex().gap(1).children([...String(Math.min(v, 999)).padStart(3, "0")].map((ch) => wheel(ch, hot))));
    // One bulb's lit (or cooling) face, shown only on its steps.
    const state = (slots, color, level = 1) => h_flex().absolute().top(0).left(0).h(5).overflow_hidden()
      .child(div().h(5).whitespace_nowrap().text_size(8).text_color("#00000000").frames(slots, TICK_MS))
      .child(div().absolute().top(0).left(0).w(5).h(5).rounded(3).bg(color).opacity(level));
    return v_flex().flex_none().gap(5).px(10).py(6).rounded(4).bg(C.shadow).border(1).border_color(C.edge)
      .child(h_flex().gap(12)
        .child(fig("TABS", tabs)).child(fig("LIVE", list.filter((a) => a.status === "working").length)).child(fig("HOLD", blocked, blocked > 0)))
      .child(h_flex().h(5).gap(6).justify_center().children(Array.from({ length: LEDS }, (_, j) => div().relative().w(5).h(5).rounded(3).bg("#ffd9a033")
        .children(GLOW.map((level, g) => state(FADE[j][g], "#ffd9a0", level))).child(state(LIT[j], "#fff6e0")))));
  }

  // A lamp-cap key: a square illuminated pushbutton with its name on the cap, bright when on.
  key(id, label, action, on = false, color = "white") {
    const [lit, unlit] = CAP[color] ?? CAP.white;
    return div().id(id).flex_none().h(32).min_w(46).px(8).flex().items_center().justify_center().rounded(3).cursor_pointer()
      .bg(on ? lit : unlit).border(1).border_color(on ? "#fff6e0" : "#00000066")
      .font_family(SIGN).font_weight(800).text_size(12.5).line_height(1).text_color(on ? C.ink : lit)
      .hover((s) => s.border_color(lit))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action)
      .child(label);
  }

  render() {
    const space = spaces().find((p) => p.active);
    const shown = this.tabdrag.arrange(space?.tabs ?? []);
    // Scroll the row so the shown tab stays in view when it changes (tab.next/prev, a click, a move).
    const active = shown.findIndex((c) => c.active);
    if (shown[active]?.id !== this.selected || active !== this.selectedIndex) {
      this.selected = shown[active]?.id; this.selectedIndex = active;
      if (active >= 0) this.scroll.scroll_to_item(active);
    }
    const reveal = (_size, cx) => { if (active >= 0) { this.scroll.scroll_to_item(active); cx.notify(); } };
    const ps = panes();

    // A booth: a short container, its number stencilled on the steel, a dark plate with the status
    // word over the name, and a jewel lamp (amber working, red blocked and strobing, teal done).
    const booth = (c, i) => {
      const program = ps.find((p) => p.tab === c.id && p.program?.agent)?.program ?? ps.find((p) => p.tab === c.id)?.program;
      const name = /^(tb)?\d+$/.test(c.name) ? program?.name ?? "Terminal" : c.name;
      const st = c.status, lit = c.active, blocked = st === "blocked";
      const k = hash(c.id);
      const [sun, shade, deep, inkSun, inkShade] = PAINTS[k % PAINTS.length];
      const lamp = blocked ? "red" : st === "working" ? "amber" : st === "done" ? "teal" : lit ? "white" : "off";
      const word = blocked ? "WITNESS NEEDED" : st === "working" ? "RECORDING" : st === "done" ? "SEALED" : lit ? "OCCUPIED" : "VACANT";
      return h_flex().id(`tab-${c.id}`).relative().h(BOOTH_H).w(178).flex_none().pl(7).pr(6).gap(6).items_center().rounded(2).overflow_hidden()
        // A rename or status mark on this or an earlier tab can push the shown one out.
        .when(i <= active, (el) => el.on_size_change(reveal))
        .bg(lit ? sun : shade).border(1).border_color(lit ? "#fff3d4" : deep)
        .cursor_pointer().when(!lit, (el) => el.hover((s) => s.bg(inkShade)))
        .on_mouse_down("left", (e, cx) => this.tabdrag.press(c, shown, e, cx))
        .on_window_mouse_move((e) => this.tabdrag.see(c.id, e))
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space.id } } }); })
        .child(image(`${ART}corrug.png`).absolute().top(0).left(0).w(STEEL_W).h(BOOTH_H).opacity(lit ? 1 : 0.7))
        .child(image(`${ART}scar-${k % 8}.png`).absolute().top(0).left(-((k >> 3) % 4) * 70).w(STEEL_W).h(BOOTH_H).opacity(lit ? 1 : 0.5))
        .child(div().flex_none().w(30).font_family(STENCIL).text_size(22).line_height(1).text_color(lit ? inkSun : inkShade).child(two(i + 1)))
        .child(v_flex().flex_1().min_w(0).h(36).px(6).gap(4).justify_center().rounded(2).bg(lit ? "#15100cf0" : "#15100cb8")
          .child(div().truncate().font_family(SIGN).font_weight(700).text_size(10.5).line_height(1)
            .text_color(blocked ? C.red : st === "working" ? C.sun : st === "done" ? C.teal : C.dust).child(c.zoomed ? `${word} · ZOOM` : word))
          .child(div().truncate().font_family(TYPE).text_size(13).line_height(1).text_color(blocked ? C.red : lit ? C.cream : C.creamDim)
            .child(String(name).toUpperCase())))
        .child(div().flex_none().w(18).h(18)
          .when(blocked, (e) => e.loop("opacity", draw(`strobe:${c.id}`, () => ({ from: 0.15, to: 1, period: rint(450, 600) }))))
          .when(st === "working", (e) => e.loop("opacity", draw(`flicker:${c.id}`, () => ({ from: 0.45, to: 1, period: rint(240, 620), easing: "linear" }))))
          .child(image(`${TEX}lamp-${lamp}.svg`).w(18).h(18)));
    };

    const root = layout();
    const panel = find(root, "panel"), body = find(root, "panel-body");
    const skillsgate = find(root, "skillsgate-panel");
    const enabled = [...(shared("workspace.panels") ?? ["files", "changes"]), mdChild()];
    this.syncPanel(space, panel, body, enabled);
    const mode = dockMode(), sides = shownNow(root, mode);
    const memoryKey = () => this.key("side-lapd", "MEMORY", () => toggleSide("lapd"), sides.lapd, "teal");
    const panelKey = (id, label, color) => {
      const on = panel && !panel.hidden && body?.active === id;
      return this.key(`panel-${id}`, label, () => (on ? run("layout.hide", { id: "panel" }) : showPanel(id, this.sizes[space?.id]?.[id])), on, color);
    };

    // A gap in the keys: three rivets.
    const rivets = () => v_flex().flex_none().gap(7).children(Array.from({ length: 3 }, () => div().w(4).h(4).rounded(2).bg(C.brassDim)));
    return h_flex().size_full().min_w(0).gap(10).items_center()
      .on_scroll_wheel((e) => { if (Math.abs(e.delta.y) >= 1) run(e.delta.y > 0 ? "tab.prev" : "tab.next"); })
      .child(this.key("side-index", "RECORDS", () => toggleSide("index"), sides.index, "jade"))
      // Stacked, the memory lives in the left bay, so its key moves left beside RECORDS.
      .when(mode === "stacked", (el) => el.child(memoryKey()))
      .child(rivets())
      .child(h_flex().id("tab-scroll").flex_1().min_w(0).items_center().gap(8).overflow_x_scrollbar().track_scroll(this.scroll)
          .on_size_change(reveal)
          // A press on a tab starts a drag; moves and the release are followed window-wide (tabdrag.js).
          .on_window_mouse_move((e, cx) => this.tabdrag.move(e, cx))
          .on_window_mouse_up("left", (_e, cx) => this.tabdrag.release(cx))
        .children(shown.map((c, i) => this.tabdrag.place(booth(c, i), c.id)))
        .child(div().id("tab-new").w(40).h(40).flex_none().flex().items_center().justify_center().rounded(3)
          .border(1).border_dashed().border_color(C.edge)
          .font_family(SIGN).font_weight(700).text_size(24).line_height(1).text_color(C.dust)
          .cursor_pointer().hover((s) => s.text_color(C.cream).border_color(C.creamDim))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click(() => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 })).child("+")))
      .child(rivets())
      .child(this.counters(shown.length))
      .child(rivets())
      .when(enabled.includes("files"), (el) => el.child(panelKey("files", "FILES", "amber")))
      .when(enabled.includes("changes"), (el) => el.child(panelKey("changes", "DIFF", "coral")))
      .child(panelKey(mdChild(), "MD", "white"))
      .when(Boolean(skillsgate) && addOn("skillsgate"), (el) => el.child(this.key("panel-skillsgate", "SKILLS",
        () => run("layout.toggle", { id: "skillsgate-panel" }), !skillsgate.hidden, "blue")))
      .when(addOn("timeline"), (el) => el.child(this.key("panel-timeline", "TIME", () => run("mod.open", { name: "timeline-toggle" }), timelineOn(), "yellow")))
      .when(addOn("questions"), (el) => el.child(this.key("questions", questionsLabel(), toggleQuestions, questionsOn(), "coral")))
      .child(this.key("vitals", "VITALS", toggleVitals, vitalsOn(), "white"))
      .child(rivets())
      .when(mode !== "stacked", (el) => el.child(memoryKey()))
      .when(Boolean(find(root, "agents-docked")), (el) => el.child(this.key("dock", "STACK", switchDock, mode === "stacked", "amber")));
  }
}
