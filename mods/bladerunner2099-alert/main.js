// Blade Runner 2099 alert: a steel plate with a torn red cloth hung over it, floating at the top of
// the work area, there only while an agent is blocked.
//   (o)  WITNESS NEEDED                                           HELD FOR
//        HERDR / CLAUDE CODE                                      [0][3]:[1][2]
//        It stopped recording and is waiting on you.              [ ATTEND ]
//    ~~~~ the cloth's ragged hem, the scarred plate showing under it ~~~~
// art/banner.png (1400 x 350, opaque) is the whole picture: the cloth is whole for its top 160 px or
// so, where the words are stencilled in cream; a red bauble pulses beside them. Herdr draws a frame
// round a floating mod, so the picture fills it. The clock (split flaps) counts UP from when each
// agent was first seen blocked (1 s data timer, only while something is blocked and the window is
// visible). ATTEND focuses that agent's pane.

import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, run, window } from "herdr";

const C = { shadow: "#15100c", well: "#0e0a07", cream: "#f1e6c8", creamDim: "#b8a684", red: "#ff4a36", redHot: "#ff8a78", ink: "#1a120c" };
const TEX = "mods/bladerunner2099-header/tex/";
const ART = "mods/bladerunner2099-header/art/";
const STENCIL = "Saira Stencil One";
const SIGN = "Big Shoulders";
const TYPE = "Courier Prime";
const NBSP = " ";
const HALO = { from: 0.35, to: 1, period: 1400, easing: "ease-in-out" };
const W = 660, H = Math.round(660 * 350 / 1400);
const two = (n) => String(n).padStart(2, "0");
const waited = (since) => {
  const s = Math.max(0, Math.floor((Date.now() - since) / 1000));
  return `${two(Math.min(99, Math.floor(s / 60)))}${two(s % 60)}`;
};
const flap = (ch) => div().relative().flex_none().w(17).h(23).rounded(3).bg(C.well).border(1).border_color("#3a2e22")
  .flex().items_center().justify_center()
  .child(div().font_family(SIGN).font_weight(700).text_size(19).line_height(1).text_color(C.cream).child(ch))
  .child(div().absolute().left(0).right(0).top(11).h(1).bg("#000000").opacity(0.75));

export default class Br2099Alert extends View {
  init(_props, cx) {
    this.since = new Map();
    cx.timer.every(1000, (cx) => { if (this.since.size && window()?.visible !== false) cx.notify(); });
  }

  render() {
    const blocked = agents().filter((a) => a.status === "blocked");
    const now = Date.now();
    for (const a of blocked) if (!this.since.has(a.address)) this.since.set(a.address, now);
    for (const k of [...this.since.keys()]) if (!blocked.some((a) => a.address === k)) this.since.delete(k);
    if (!blocked.length) return div();
    const a = blocked[0];
    const n = blocked.length;
    const who = [a.space_name, a.pane_name ?? a.program?.name].filter(Boolean).join(" / ").toUpperCase();
    const t = waited(this.since.get(a.address) ?? now);
    return div().relative().w(W).h(H).overflow_hidden()
      .child(image(`${ART}banner.png`).absolute().top(0).left(0).w(W).h(H))
      .child(h_flex().relative().h(80).px(22).gap(14).items_center()
        .child(div().relative().w(56).h(56).flex_none()
          .child(image(`${TEX}halo-red.svg`).absolute().left(-12).top(-12).w(80).h(80).loop("opacity", HALO))
          .child(image(`${ART}mini-bauble-red.png`).absolute().left(5).top(5).w(46).h(46)))
        .child(v_flex().flex_1().min_w(0).gap(4)
          .child(div().flex_none().whitespace_nowrap().font_family(STENCIL).text_size(20).line_height(1).text_color(C.cream).child("WITNESS NEEDED"))
          .child(div().truncate().font_family(SIGN).font_weight(700).text_size(19).line_height(1.05).text_color("#fff6e0").child(who))
          .child(div().truncate().font_family(TYPE).text_size(12).text_color("#f6d9c6")
            .child(n > 1 ? `${n} waiting · ATTEND goes to the first` : "It stopped recording and is waiting on you.")))
        .child(v_flex().flex_none().items_end().gap(4)
          .child(div().font_family(SIGN).font_weight(700).text_size(10).line_height(1).text_color(C.cream).child("HELD FOR"))
          .child(h_flex().gap(2).items_center()
            .child(flap(t[0])).child(flap(t[1]))
            .child(v_flex().w(7).gap(6).items_center().child(div().w(3).h(3).rounded(2).bg(C.creamDim)).child(div().w(3).h(3).rounded(2).bg(C.creamDim)))
            .child(flap(t[2])).child(flap(t[3])))
          .child(div().id("alert-attend").h(20).px(16).flex().items_center().rounded(3).bg(C.cream)
            .font_family(SIGN).font_weight(800).text_size(13).text_color(C.ink).cursor_pointer()
            .hover((s) => s.bg("#ffffff"))
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .on_click(() => run("pane.focus", { pane: a.pane }))
            .child("ATTEND"))));
  }
}
