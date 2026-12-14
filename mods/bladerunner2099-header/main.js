// Blade Runner 2099 sign for the `BladeRunner-2099` layout: the top of the left bay, a neon sign
// on dark slate-blue container steel and a flip clock beside it.
//   L O S  A N G E L E S          (o)(o)      teal tubes, the last one failing; window lamps
//   2 0 9 9              [1][0]:[4][2]        coral tubes; a split-flap clock
//                        MON 14 DEC 2099      the real day and month, the year always 2099
// A click on the neon opens the command palette (no hover cue). The two lamps at the top right are
// the window keys: the first maximizes the window or puts it back (lit while maximized); the second
// is the guarded power lamp: one press arms it (red, strobing), a second within 4 s quits Herdr
// (terminals keep running in the core), else it goes back to teal.
// The layout's look is "sunshine noir", after the Prime Video series: Los Angeles in 2099 as faded
// glory, hard sun and long shadow, a city built from scarred, sun-faded shipping containers and hung
// with torn cloth, things made from mid-century parts with their workings showing.
// Fonts for the whole layout live in ./fonts: Tilt Neon (neon tubes), Big Shoulders (signage, keys,
// counters), Courier Prime (typed cards, the UI font), Saira Stencil One (stencilled numbers) and
// Josefin Sans (names), all SIL OFL 1.1. Shared art lives here too: ./art (make_art.py writes the
// container stack behind the window, the bays' steel walls, the corrugation and scars laid over the
// mods' panels, the alert's cloth, the bauble, the alcove) and ./tex (lamps, pull, reel, fan, the
// frayed cloth end, glows).

import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { run, shared, window, layoutOptions } from "herdr";

const C = { shadow: "#15100c", well: "#0e0a07", edge: "#4a3a2a", cream: "#f1e6c8", creamDim: "#b8a684",
  coral: "#ff6a4d", coralHot: "#ffd9cc", teal: "#4fd9c9", tealHot: "#dcfff8", red: "#ff4a36" };
const TEX = "mods/bladerunner2099-header/tex/";
const ART = "mods/bladerunner2099-header/art/";
const NEON = "Tilt Neon";
const SIGN = "Big Shoulders";
const TYPE = "Courier Prime";
const NBSP = " ";
const two = (n) => String(n).padStart(2, "0");
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
// The whole sign hums a little; one tube is on its way out.
const HUM = { from: 0.86, to: 1, period: 2300, easing: "ease-in-out" };
const DYING = { from: 0.18, to: 1, period: 190, easing: "linear" };
const lamp = (name) => image(`${TEX}lamp-${name}.svg`).w(20).h(20);

export default class Br2099Header extends View {
  init(_props, cx) {
    this.minute = -1;
    cx.timer.every(5000, (cx) => {
      if (window()?.visible === false) return;
      const m = new Date().getMinutes();
      if (m !== this.minute) { this.minute = m; cx.notify(); }
    });
  }

  // Power: guarded. Teal while running; armed, red and strobing.
  power() {
    const armed = this.armed === true;
    return div().id("power").flex_none().w(20).h(20).cursor_pointer()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        if (this.armed) {
          this.armed = false;
          // macOS keeps running without a window; elsewhere closing the window quits.
          run(window()?.platform === "macos" ? "app.quit" : "window.close");
          return;
        }
        this.armed = true;
        const turn = (this.turn = (this.turn ?? 0) + 1);
        cx.timer.after(4000, (cx) => {
          if (this.turn !== turn || !this.armed) return;
          this.armed = false;
          cx.notify();
        });
        cx.notify();
      })
      .child(div().w(20).h(20).when(armed, (e) => e.loop("opacity", { from: 0.25, to: 1, period: 500 }))
        .child(lamp(armed ? "red" : "teal")));
  }

  // Frame: maximize the window, or back. Lit while maximized.
  frame() {
    const max = window()?.maximized === true;
    return div().id("frame").flex_none().w(20).h(20).cursor_pointer()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => { run("window.maximize"); cx.notify(); })
      .child(lamp(max ? "white" : "off"));
  }

  // One leaf of the flip clock: a dark card, a cream figure, the split across its middle.
  flap(ch) {
    return div().relative().flex_none().w(23).h(34).rounded(3).bg(C.well).border(1).border_color("#3a2e22")
      .flex().items_center().justify_center()
      .child(div().font_family(SIGN).font_weight(700).text_size(27).line_height(1).text_color(C.cream).child(ch))
      .child(div().absolute().left(0).right(0).top(16).h(1).bg("#000000").opacity(0.75))
      .child(div().absolute().left(0).right(0).top(0).h(16).rounded_t(3).bg("#ffffff").opacity(0.035));
  }

  render() {
    const now = new Date();
    const hh = two(now.getHours()), mm = two(now.getMinutes());
    const openPalette = () => (layoutOptions().palette !== "palette-nav" ? run("app.palette")
      : this.paletteWasOpen ? run("overlay.close", { id: shared("palette-nav.alive")?.overlay }) : run("mod.open", { name: "palette-nav" }));
    const city = "LOS ANGELES";
    return h_flex().relative().size_full().px(14).py(10).gap(8).items_stretch().overflow_hidden()
      // The sign's wall: dark slate-blue container steel (bay-slate.png, 560 x 200, clipped).
      .child(image(`${ART}bay-slate.png`).absolute().top(0).left(0).w(560).h(200))
      // The neon: a hidden button for the command palette.
      .child(v_flex().id("neon-palette").relative().flex_1().min_w(0).justify_center().gap(0)
        .on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); this.paletteWasOpen = Date.now() - (shared("palette-nav.alive")?.at ?? 0) < 700; })
        // A press while the palette is open dismisses it (the press outside it may already have): don't open it again.
        .on_click(openPalette)
        .child(image(`${TEX}neon-red.svg`).absolute().left(-40).top(22).w(270).h(90).loop("opacity", HUM))
        .child(image(`${TEX}neon-teal.svg`).absolute().left(-30).top(-12).w(240).h(80))
        .child(h_flex().relative().flex_none().gap(0).whitespace_nowrap().font_family(NEON).text_size(15).line_height(1).text_color(C.teal)
          .children([...city].map((ch, i) => div().flex_none().mr(ch === " " ? 6 : 3.5)
            .when(i === city.length - 1, (el) => el.loop("opacity", DYING)).child(ch === " " ? NBSP : ch))))
        .child(div().relative().flex_none().mt(4).whitespace_nowrap().font_family(NEON).text_size(66).line_height(1).text_color(C.coral)
          .loop("opacity", HUM).child("2099")))
      .child(v_flex().flex_none().items_end().justify_between()
        .child(h_flex().gap(6).child(this.frame()).child(this.power()))
        .child(v_flex().items_end().gap(5)
          .child(h_flex().gap(2).items_center()
            .child(this.flap(hh[0])).child(this.flap(hh[1]))
            .child(v_flex().w(8).gap(7).items_center().child(div().w(3).h(3).rounded(2).bg(C.creamDim)).child(div().w(3).h(3).rounded(2).bg(C.creamDim)))
            .child(this.flap(mm[0])).child(this.flap(mm[1])))
          .child(div().font_family(TYPE).text_size(10.5).whitespace_nowrap().text_color(C.creamDim)
            .child(`${DAYS[now.getDay()]} ${two(now.getDate())} ${MONTHS[now.getMonth()]} 2099`))));
  }
}
