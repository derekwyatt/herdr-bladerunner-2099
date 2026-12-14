// Blade Runner 2099 pane header: a strip of salvaged hardware above each terminal.
//   (o) [ CLAUDE CODE ]  ~/dev/herdr  · · · · · · · · · ·  o o o o o o o o  RECORDING  (▯)(▯)(▯)(▯)(▯)
// A scraped steel rail. A jewel lamp for the status (amber working, red blocked and strobing, teal
// done, unlit idle), the name on a torn strip of cloth (red on the pane that has the keyboard, brown
// on the others), the
// folder typed beside it, a perforated strip, eight small bulbs of mismatched whites that flicker
// while the agent works (no two fittings here are the same colour temperature), the status word,
// and five round bakelite keys (split right, split down, full, zoom, close).
// A narrow pane sheds the status word, then the bulbs, then the folder; the keys go last, one at a
// time from the left (split right first), and the close key never goes.
// Click: focus the pane. Props from the app: { pane, terminal }.

import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, home, shared } from "herdr";

const C = { shadow: "#15100c", umber: "#1f1711", umberHi: "#2a1f17", edge: "#4a3a2a", well: "#0e0a07",
  cream: "#f1e6c8", creamDim: "#b8a684", dust: "#8c7a62", sun: "#ffb23e", sunDim: "#6b4416",
  teal: "#3fd1c1", red: "#ff4a36", tapeRed: "#b83a26", tapeBrown: "#3a2c20", brass: "#c9a24a", brassDim: "#7d6126" };
const TEX = "mods/bladerunner2099-header/tex/";
const ART = "mods/bladerunner2099-header/art/";
const RAIL_W = 1800; // rail.png is 3600 x 60, drawn 30 high
const SIGN = "Big Shoulders";
const TYPE = "Courier Prime";
const WORD = { working: "RECORDING", blocked: "WITNESS NEEDED", done: "SEALED", idle: "DORMANT" };
const STROBE = { from: 0.2, to: 1, period: 500, easing: "ease-in-out" };
const ICON = (n) => `mods/bladerunner2099-pane/icons/${n}.svg`;
// The bulbs: salvaged, so their whites differ (warm, pink, green fluorescent, cool, amber).
const BULBS = ["#ffd9a0", "#ffc4b0", "#e6f2c4", "#fff1d6", "#d8ecff", "#ffb86a", "#fff1d6", "#ffd9a0"];
// Cached per-bulb loop (random periods picked once, identical across renders).
const BULB_LOOPS = BULBS.map(() => ({ from: 0.12, to: 1, period: 200 + Math.floor(Math.random() * 420), easing: "ease-in-out" }));
const HOLES = 90;

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}
// A perforated strip: a clipped run of small holes punched in the plate.
const holes = () => h_flex().flex_1().min_w(0).h(10).overflow_hidden().items_center()
  .children(Array.from({ length: HOLES }, () => div().w(3).h(3).flex_none().mr(5).rounded(2).bg(C.well)));
const bulbs = (on) => h_flex().flex_none().gap(3).items_center()
  .children(BULBS.map((c, i) => (on
    ? div().w(5).h(5).flex_none().rounded(3).bg(c).loop("opacity", BULB_LOOPS[i])
    : div().w(5).h(5).flex_none().rounded(3).bg("#3a2e22"))));

export default class Br2099Pane extends View {
  init() { this.width = 0; }

  render() {
    const p = panes().find((x) => x.pane === props()?.pane);
    if (!p) return div();
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const st = p.status;
    const pane = p.pane;
    const lit = p.focused;
    const blocked = st === "blocked";
    // What fits (see the header comment). A key is 22 wide plus an 8 gap; 120 keeps the lamp and some name.
    const w = this.width === 0 ? 9999 : this.width;
    const roomy = w > 580, showBulbs = w > 440, showFolder = w > 340;
    const keys = Math.max(1, Math.min(5, Math.floor((w - 120) / 30)));
    const full = Boolean((shared("fullscreen.state") ?? {})[shared("layout")]);
    const toggleFull = () => { run("pane.focus", { pane }); run("fullscreen.toggle"); };
    const tone = blocked ? C.red : st === "working" ? C.sun : st === "done" ? C.teal : C.dust;
    const lampName = blocked ? "red" : st === "working" ? "amber" : st === "done" ? "teal" : "off";
    // A round bakelite key with an engraved cream glyph: amber and lit while its mode is on (full,
    // zoom); the close key's rim turns red under the hand.
    const key = (id, icon, command, args, on = false, danger = false) => div().id(id).w(22).h(22).flex_none().flex().items_center().justify_center()
      .rounded(11).bg(on ? "#3a2408" : C.umberHi).border(1).border_color(on ? C.sun : C.brassDim).cursor_pointer()
      .hover((s) => s.bg(on ? "#4a2e0c" : "#35281d").border_color(danger ? C.red : on ? C.sun : C.brass))
      .on_click((_e, cx) => { cx.stop_propagation(); if (typeof command === "function") command(); else run(command, args); })
      .child(svg(ICON(icon)).w(11).h(11).text_color(on ? C.sun : lit ? C.cream : C.creamDim));
    const cloth = blocked ? C.red : lit ? C.tapeRed : C.tapeBrown;
    return h_flex().id(`pane-head-${pane}`).relative().size_full().pl(6).pr(8).gap(8).items_center().overflow_hidden()
      .bg(C.umber).border_b(1).border_color(blocked ? C.red : C.edge)
      .on_size_change((size, cx) => { if (Math.abs(size.width - this.width) > 1) { this.width = size.width; cx.notify(); } })
      .on_click(() => run("pane.focus", { pane }))
      // The rail: dark steel, scraped (two lengths, end to end, for a very wide pane).
      .child(image(`${ART}rail.png`).absolute().top(0).left(0).w(RAIL_W).h(30).opacity(lit ? 1 : 0.6))
      .when(w > RAIL_W, (el) => el.child(image(`${ART}rail.png`).absolute().top(0).left(RAIL_W).w(RAIL_W).h(30).opacity(lit ? 1 : 0.6)))
      .child(div().flex_none().w(20).h(20).when(blocked, (e) => e.loop("opacity", STROBE)).child(image(`${TEX}lamp-${lampName}.svg`).w(20).h(20)))
      // The name: stencilled on a strip of cloth tied to the rail, its end torn.
      .child(h_flex().flex_shrink(1).min_w(0).max_w(280).h(20).items_center()
        .child(div().flex_shrink(1).min_w(0).h(20).pl(8).pr(3).flex().items_center().rounded_l(1).bg(cloth)
          .child(div().truncate().font_family(SIGN).font_weight(700).text_size(13.5).line_height(1)
            .text_color(blocked ? C.shadow : lit ? "#fff6e0" : C.creamDim).child(String(name).toUpperCase())))
        .child(svg(`${TEX}frayed.svg`).flex_none().w(17).h(20).text_color(cloth)))
      .when(showFolder, (el) => el.child(div().flex_shrink(1).min_w(0).max_w(320).truncate().font_family(TYPE).text_size(11.5)
        .text_color(lit ? C.creamDim : C.dust).child(folder(p.cwd))))
      .child(holes())
      .when(showBulbs, (el) => el.child(bulbs(st === "working")))
      .when(roomy && Boolean(WORD[st]), (el) => el.child(div().flex_none().font_family(SIGN).font_weight(700).text_size(11.5).text_color(tone)
        .when(blocked, (e) => e.loop("opacity", STROBE)).child(WORD[st])))
      .when(keys >= 5, (el) => el.child(key(`br99-s-${pane}`, "split-r", "pane.split", { pane, direction: "right" })))
      .when(keys >= 4, (el) => el.child(key(`br99-d-${pane}`, "split-d", "pane.split", { pane, direction: "down" })))
      .when(keys >= 3, (el) => el.child(key(`br99-f-${pane}`, "full", toggleFull, undefined, full)))
      .when(keys >= 2, (el) => el.child(key(`br99-z-${pane}`, p.zoomed ? "zoom-out" : "zoom", "pane.zoom", { pane }, Boolean(p.zoomed))))
      .child(key(`br99-x-${pane}`, "close", "pane.close", { pane }, false, true));
  }
}
