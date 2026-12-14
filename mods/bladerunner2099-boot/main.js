// Blade Runner 2099 daybreak: a full-window dialog the booths open once per app run. Three stages, 8 s:
//   1 NIGHT  0.0–1.6 s  the container stack in the dark; the day comes up on it in steps
//   2 DAY    1.6–5.4 s  the stack in full sun; two lines type out
//   3 SIGN   5.4–8.0 s  the neon comes on over it: LOS ANGELES / 2099, and how many memories are held
// Then it closes itself. A click or Esc skips it. Replay: `herdr-app do mod.open --name bladerunner2099-boot`.
// Stage changes, the dawn and the typing are timers (the app's .frames run on a shared clock and
// can't sequence a one-off; transitions don't animate in this build); the neon's hum is native.

import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, closeOverlay, agents } from "herdr";

const C = { black: "#070504", cream: "#f1e6c8", creamDim: "#b8a684", sun: "#ffb23e", coral: "#ff6a4d", teal: "#4fd9c9" };
const TEX = "mods/bladerunner2099-header/tex/";
const NEON = "Tilt Neon";
const TYPE = "Courier Prime";
const SIGN = "Big Shoulders";
const NBSP = " ";
const STAGES = [1600, 5400, 8000];
const LINES = ["The rain stopped fifty years ago.", "It's our time now."];
const TYPE_MS = 42;
const DAWN_MS = 50;
const HUM = { from: 0.84, to: 1, period: 2100, easing: "ease-in-out" };
const DYING = { from: 0.15, to: 1, period: 180, easing: "linear" };
// The tubes strike: a few stutters, then steady (steps of 70 ms from the start of the stage).
const STRIKE = [0, 1, 0, 0, 1, 1, 0, 1];

export default class Br2099Boot extends View {
  init(_props, cx) {
    this.stage = 0; this.typed = 0; this.dark = 1; this.strike = 0;
    STAGES.forEach((ms, i) => cx.timer.after(ms, (cx) => {
      if (i === STAGES.length - 1) return this.close();
      this.stage = i + 1; cx.notify();
    }));
    // The dawn: the dark over the wall thins in small steps for the first stage.
    cx.timer.every(DAWN_MS, (cx) => {
      if (this.dark <= 0.02) return;
      this.dark = Math.max(0, this.dark - DAWN_MS / 1500);
      cx.notify();
    });
    const total = LINES.join("\n").length;
    cx.timer.every(TYPE_MS, (cx) => {
      if (this.stage !== 1 || this.typed >= total) return;
      this.typed += 1; cx.notify();
    });
    cx.timer.every(70, (cx) => {
      if (this.stage !== 2 || this.strike >= STRIKE.length) return;
      this.strike += 1; cx.notify();
    });
    this.handle = cx.focus_handle();
    cx.timer.after(30, () => this.handle.focus());
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    closeOverlay(props().overlay);
  }

  // The wall, oversized in a centred clipped box so it covers any window (image() keeps aspect).
  wall() {
    return h_flex().absolute().top(0).left(0).size_full().items_center().justify_center().overflow_hidden()
      .child(image("mods/bladerunner2099-header/art/stack.png").flex_none().w(3840).h(2400));
  }

  day() {
    const text = LINES.join("\n").slice(0, this.typed).split("\n");
    return v_flex().size_full().items_center().justify_end().pb(120).gap(8)
      .children(text.map((line, i) => div().px(14).py(4).rounded(2).bg("#0b0705cc").font_family(TYPE).text_size(i === 0 ? 22 : 18)
        .text_color(i === 0 ? C.cream : C.sun).child(line)));
  }

  sign() {
    const n = agents().length;
    const lit = this.strike >= STRIKE.length || STRIKE[this.strike] === 1;
    const city = "LOS ANGELES";
    return v_flex().size_full().items_center().justify_center().gap(4)
      .child(div().relative().flex().flex_col().items_center().px(70).py(36).rounded(10).bg("#0b0705e6").border(1).border_color("#4a3a2a")
        .when(lit, (el) => el
          .child(image(`${TEX}neon-teal.svg`).absolute().left(40).top(-20).w(600).h(200))
          .child(image(`${TEX}neon-red.svg`).absolute().left(-40).top(40).w(780).h(260).loop("opacity", HUM)))
        .child(h_flex().relative().flex_none().whitespace_nowrap().font_family(NEON).text_size(40).line_height(1).text_color(lit ? C.teal : "#1d4a45")
          .children([...city].map((ch, i) => div().flex_none().mr(ch === " " ? 18 : 10)
            .when(lit && i === city.length - 1, (el) => el.loop("opacity", DYING)).child(ch === " " ? NBSP : ch))))
        .child(div().relative().flex_none().mt(6).whitespace_nowrap().font_family(NEON).text_size(190).line_height(1).text_color(lit ? C.coral : "#4f2118")
          .when(lit, (el) => el.loop("opacity", HUM)).child("2099")))
      .child(div().mt(18).px(12).py(4).rounded(2).bg("#0b0705cc").font_family(SIGN).font_weight(700).text_size(16).text_color(C.cream)
        .child(`RECORDS OPEN · ${n} MEMOR${n === 1 ? "Y" : "IES"} HELD`));
  }

  render() {
    return div().id("br2099-boot").relative().size_full().bg(C.black).cursor_pointer().overflow_hidden()
      .track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") this.close(); })
      .on_click(() => this.close())
      .child(this.wall())
      .when(this.dark > 0.02, (el) => el.child(div().absolute().top(0).left(0).size_full().bg(C.black).opacity(this.dark)))
      .when(this.stage === 1, (el) => el.child(div().absolute().top(0).left(0).size_full().child(this.day())))
      .when(this.stage === 2, (el) => el.child(div().absolute().top(0).left(0).size_full().bg("#07050499").child(this.sign())));
  }
}
