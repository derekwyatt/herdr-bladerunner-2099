// Blade Runner 2099 memory for the right bay of the `BladeRunner-2099` layout: the agents as
// memory baubles (in the series memories are kept on glass baubles), one of them on show in an
// alcove, the rest listed below.
//   [ MEMORY ]                        02 / 07
//   HERDR / CLAUDE CODE                          the bauble on show, in Josefin Sans
//   ╭─────────────╮
//   │   ╭─────╮   │   the alcove is an open container: teal steel in shade, slatted sun across its
//   │   │ (o) │   │   back, torn curtains drawn aside, and the bauble on a brass cradle: the light
//   │   │     │   │   held in it is the agent's state
//   ╰───┴─────┴───╯
//   RECORDING              REEL 0412 · DRIFT .14
//   (@)  ▁▃▇█▅▂ ▁▄▆▃ ▂▅█▆▃▁  (@)                 the recorder: two reels and the voice on the tape
//   (o) HERDR / CLAUDE CODE          RECORDING   one row per agent, a small bauble for its state
// On show: a bauble picked by hand (a click on a row), else one that is blocked, else the agent
// whose terminal has the keyboard, else the last one picked. Working, the light inside is amber and
// alive; blocked, red and quick; done, teal and still; dormant, nearly out. It moves only for the
// agent in focus (see alive): otherwise the bauble and the reels are still.
// Sorting, setAgentOrder and the RETIRE tag (idle agents on an outdated Claude Code) as in the
// other agent lists. The bay's own wall is dark teal container steel (art/bay-teal.png). The art is
// in bladerunner2099-header/art (make_art.py).

import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, focused, run, setAgentOrder, shared, settings, window as herdrWindow } from "herdr";

const C = { shadow: "#15100c", umber: "#1f1711", umberHi: "#2a1f17", edge: "#4a3a2a", well: "#0e0a07",
  cream: "#f1e6c8", creamDim: "#b8a684", dust: "#8c7a62", sun: "#ffb23e", sunDim: "#6b4416",
  teal: "#3fd1c1", red: "#ff4a36", redHot: "#ff7a66", tapeBrown: "#3a2c20", brass: "#c9a24a", brassDim: "#7d6126" };
const TEX = "mods/bladerunner2099-header/tex/";
const ART = "mods/bladerunner2099-header/art/";
const SIGN = "Big Shoulders";
const TYPE = "Courier Prime";
const DECO = "Josefin Sans";
const two = (n) => String(n).padStart(2, "0");
const ALCOVE = 0.6; // the alcove's height, as a share of its width
const RANK = { blocked: 0, working: 1, done: 2, idle: 3 };
const PHRASE = { working: "RECORDING", blocked: "WITNESS NEEDED", done: "SEALED", idle: "DORMANT" };
const TONE = { working: "amber", blocked: "red", done: "teal", idle: "dim" };
const tone = (st) => (st === "blocked" ? C.red : st === "working" ? C.sun : st === "done" ? C.teal : C.dust);
// The light in the bauble: two more swirls fade in and out over the first, out of step; quicker
// when blocked. [period of swirl b, period of swirl c, period of the halo on the wall]
const LIGHT = { working: [2600, 4100, 3400], blocked: [900, 1300, 1100] };
// The bauble moves only while the agent on show is the one in focus and is in a turn (working, or
// blocked on you). In focus: its terminal is the one with the keyboard (not `a.focused`, which
// stays on the last agent picked).
const alive = (a) => Boolean(a) && focused()?.terminal === a.address && (a.status === "working" || a.status === "blocked");
const rint = (a, b) => Math.round(a + Math.random() * (b - a));
const drawn = new Map();
const draw = (key, make) => {
  if (!drawn.has(key)) { if (drawn.size > 400) drawn.clear(); drawn.set(key, make()); }
  return drawn.get(key);
};
// The tape's waveform: WAVE_N bars, WAVE_H px at full swing. While the reels turn, the tape moves:
// every TAPE_MS the oldest bar leaves on the left and a new one comes in on the right.
const WAVE_N = 72, WAVE_H = 44, TAPE_MS = 90;
// A voice, said at random as it goes (Math.random, so no two stretches of tape are alike): words of
// one to four syllables, one of them stressed, a syllable a swell that rises quickly and falls away;
// words parted by short silences with a little room noise, now and then a longer pause for breath.
// next() gives one amplitude (0..1) at a time.
class Voice {
  constructor() { this.queue = []; this.loud = 0.8 + Math.random() * 0.2; }
  next() {
    if (!this.queue.length) this.say();
    return this.queue.shift();
  }
  say() {
    const r = Math.random, hiss = () => 0.03 + r() * 0.05, q = this.queue;
    // The speaker leans in and back: the loudness wanders a little from word to word.
    this.loud = Math.min(1, Math.max(0.55, this.loud + (r() - 0.5) * 0.25));
    const syllables = 1 + Math.floor(r() * 4), stress = Math.floor(r() * syllables);
    for (let y = 0; y < syllables; y++) {
      const width = 3 + Math.floor(r() * 5);
      const peak = ((y === stress ? 0.75 : 0.35) + r() * 0.25) * this.loud;
      for (let x = 0; x < width; x++) {
        const t = (x + 0.5) / width;
        const shape = t < 0.3 ? t / 0.3 : Math.pow(1 - (t - 0.3) / 0.7, 1.4);
        q.push(Math.min(1, hiss() + peak * shape * (0.7 + r() * 0.3)));
      }
    }
    const gap = r() < 0.12 ? 6 + Math.floor(r() * 7) : 1 + Math.floor(r() * 4);
    for (let g = 0; g < gap; g++) q.push(hiss());
  }
}
// Each agent's tape: what is on it now, and the voice that goes on saying the rest. Made the first
// time the agent is shown; it holds still (as it was left) while its reels don't turn.
const tapes = new Map();
function tapeOf(address) {
  let t = tapes.get(address);
  if (!t) {
    const voice = new Voice();
    t = { voice, bars: Array.from({ length: WAVE_N }, () => voice.next()) };
    if (tapes.size > 200) tapes.clear();
    tapes.set(address, t);
  }
  return t;
}
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const nameOf = (a) => [a.space_name, a.pane_name ?? a.program?.name ?? a.tab_name].filter(Boolean).join(" / ").toUpperCase();
// A cloth tag, stencilled, its end torn.
const tape = (text) => h_flex().flex_none().h(18).items_center()
  .child(div().flex_none().h(18).pl(7).pr(2).flex().items_center().rounded_l(1).bg("#c9b78e")
    .font_family("Saira Stencil One").text_size(11.5).line_height(1).text_color("#2a1f17").child(text))
  .child(svg(`${TEX}frayed.svg`).flex_none().w(15).h(18).text_color("#c9b78e"));

export default class Br2099Agents extends View {
  init() {
    this.side = 240;     // the alcove's side, measured
    this.pin = null;     // a bauble chosen by hand
  }

  // Which bauble is on show: one picked by hand, else one that is blocked, else the agent whose
  // terminal has the keyboard, else the last one picked.
  subject(list) {
    const here = list.find((a) => a.address === focused()?.terminal);
    // A hand pick lasts until the keyboard is in another agent's terminal.
    if (this.pin && here && here.address !== this.pin) this.pin = null;
    if (this.pin && list.some((a) => a.address === this.pin)) return list.find((a) => a.address === this.pin);
    return list.find((a) => a.status === "blocked") ?? here ?? list.find((a) => a.focused) ?? list[0] ?? null;
  }

  // The alcove and the bauble in it.
  alcove(a) {
    const S = this.side, zoom = settings().zoom ?? 1;
    const st = a?.status ?? "idle";
    const t = TONE[st] ?? "dim";
    const live = alive(a);
    // The alcove is 0.6 as tall as it is wide: the square niche picture is cropped to its middle
    // and lower part (the sun bar and the floor), and the bauble sits low in it.
    const AH = Math.round(S * ALCOVE), crop = Math.round(S * 0.3);
    const D = Math.round(AH * 0.7), left = Math.round((S - D) / 2), top = Math.round(AH * 0.56 - D / 2);
    const H = Math.round(D * 1.95), hl = Math.round((S - H) / 2), ht = Math.round(AH * 0.56 - H / 2);
    const [pb, pc, ph] = LIGHT[st] ?? LIGHT.working;
    const layer = (name) => image(`${ART}${name}.png`).absolute().top(top).left(left).w(D).h(D);
    return div().id("alcove").relative().w_full().h(AH).flex_none().overflow_hidden().rounded(2)
      .on_size_change((size, cx) => {
        const side = Math.round(size.width / zoom);
        if (side > 40 && Math.abs(side - this.side) > 1) { this.side = side; cx.notify(); }
      })
      .child(image(`${ART}niche.png`).absolute().top(-crop).left(0).w(S).h(S))
      .when(Boolean(a), (el) => el
        // The light it throws on the alcove wall.
        .child(image(`${TEX}halo-${t}.svg`).absolute().top(ht).left(hl).w(H).h(H)
          .when(live, (e) => e.loop("opacity", { from: 0.45, to: 1, period: ph, easing: "ease-in-out" }))
          .when(!live, (e) => e.opacity(st === "idle" ? 0.25 : 0.6)))
        // The cradle: a brass ring under it, and its shadow.
        .child(div().absolute().top(top + D - 7).left(Math.round(S / 2 - D * 0.34)).w(Math.round(D * 0.68)).h(12).rounded(6).bg("#000000").opacity(0.45))
        .child(div().absolute().top(top + D - 11).left(Math.round(S / 2 - D * 0.24)).w(Math.round(D * 0.48)).h(10).rounded(5).bg(C.brassDim).border(1).border_color(C.brass))
        .child(layer("bauble-base"))
        .child(layer(`glow-${t}-a`))
        .when(live, (e) => e
          .child(layer(`glow-${t}-b`).loop("opacity", { from: 0, to: 1, period: pb, easing: "ease-in-out" }))
          .child(layer(`glow-${t}-c`).loop("opacity", { from: 0.9, to: 0, period: pc, easing: "ease-in-out" })))
        .when(!live && st !== "idle", (e) => e.child(layer(`glow-${t}-b`).opacity(0.5)))
        .child(layer("bauble-sheen")))
      .when(!a, (el) => el.child(h_flex().absolute().top(0).left(0).w(S).h(AH).items_center().justify_center()
        .child(div().mt(Math.round(AH * 0.3)).font_family(TYPE).text_size(11).text_color(C.creamDim).child("NOTHING HELD"))));
  }

  // The figures under the alcove: steady, drawn per bauble and state (the room's numbers, not data).
  readouts(a) {
    if (!a) return div();
    const h = hash(`${a.address}:${a.status}`);
    const drift = ((h >>> 5) % 40) / 100 + (a.status === "blocked" ? 0.5 : 0);
    const fig = (k, v) => h_flex().gap(5).items_end()
      .child(div().font_family(SIGN).font_weight(700).text_size(11).line_height(1).text_color(C.dust).child(k))
      .child(div().font_family(TYPE).text_size(11.5).line_height(1).text_color(C.creamDim).child(v));
    return h_flex().flex_none().gap(12).items_end()
      .child(fig("REEL", String(hash(a.address) % 10000).padStart(4, "0"))).child(fig("DRIFT", drift.toFixed(2).replace(/^0/, "")));
  }

  // The recorder: two reels, and between them the voice on the tape, drawn as a speech waveform
  // (bars mirrored about a centre line: syllables swelling and fading, words with silences between).
  // Each agent has its own tape, said at random (see Voice). Working and in focus, the reels turn and
  // the tape runs past, right to left; otherwise it holds still where it stopped: amber working, red
  // and pulsing blocked, teal done, a faint flat line dormant.
  recorder(a, cx) {
    const st = a?.status ?? "idle";
    const live = alive(a), turning = live && st === "working";
    const reel = (id, ms) => div().id(id).relative().flex_none().w(46).h(46).rounded(23).bg(C.well).border(1).border_color(C.brassDim)
      .child(turning
        ? svg(`${TEX}reel.svg`).absolute().top(3).left(3).w(38).h(38).text_color("#d8c8a4").spin(ms)
        : svg(`${TEX}reel.svg`).absolute().top(3).left(3).w(38).h(38).text_color(st === "blocked" ? "#a8483a" : "#8c7a62"));
    const color = st === "blocked" ? C.red : st === "working" ? C.sun : st === "done" ? C.teal : C.dust;
    const t = tapeOf(a?.address ?? "");
    this.roll(turning ? a.address : null, cx);
    const quiet = st === "idle" || !a;
    const bars = t.bars.map((amp) => div().flex_1().min_w(1).rounded(1).bg(color)
      .h(Math.max(2, Math.round(2 + (quiet ? 0.12 : 1) * amp * (WAVE_H - 2)))));
    return h_flex().flex_none().h(62).px(10).gap(10).items_center().rounded(3).bg(C.shadow).border(1).border_color(C.edge)
      .child(reel("reel-l", 2600))
      .child(div().relative().flex_1().min_w(0).h(WAVE_H)
        // The centre line the voice swings about.
        .child(div().absolute().left(0).right(0).top(Math.floor(WAVE_H / 2)).h(1).bg(color).opacity(0.35))
        .child(h_flex().absolute().top(0).left(0).size_full().items_center().gap(1).overflow_hidden()
          .when(live && st === "blocked", (el) => el.loop("opacity", { from: 0.25, to: 1, period: 500 }))
          .when(!live && st !== "working" && st !== "blocked", (el) => el.opacity(quiet ? 0.6 : 0.85))
          .children(bars)))
      .child(reel("reel-r", 1900));
  }


  // Moves the tape of the agent whose reels turn (address; null: none). The timer stops when the
  // reels stop or the window is hidden, and the next render starts it again. A frame of tape costs a
  // redraw, but the reels turn only while the agent in the focused terminal is working, when its
  // own output is redrawing the window about as often.
  roll(address, cx) {
    this.rolling = address;
    if (!address || this.rollTask || herdrWindow()?.visible === false) return;
    this.rollTask = cx.timer.every(TAPE_MS, (later) => {
      if (!this.rolling || herdrWindow()?.visible === false) { this.rollTask?.cancel(); this.rollTask = null; return; }
      const t = tapeOf(this.rolling);
      t.bars.shift();
      t.bars.push(t.voice.next());
      later.notify();
    });
  }

  row(a, subject) {
    const st = a.status;
    const on = subject?.address === a.address;
    const retire = st === "idle" && Boolean(this.outdated?.has(a.address));
    const model = (shared("claude.models") ?? {})[a.address];
    return h_flex().id(`bauble-${a.address}`).flex_none().relative().h(42).pl(10).pr(10).gap(10).items_center().rounded(3)
      .cursor_pointer().when(on, (el) => el.bg(C.umberHi)).hover((s) => s.bg(C.umberHi))
      .on_click((_e, cx) => { this.pin = a.address; run("pane.focus", { pane: a.pane }); cx.notify(); })
      .when(on, (el) => el.child(div().absolute().left(0).top(9).w(3).h(24).rounded(1).bg(C.sun)))
      .child(div().flex_none().w(26).h(26)
        .when(st === "blocked", (el) => el.loop("opacity", draw(`lamp:${a.address}`, () => ({ from: 0.25, to: 1, period: rint(450, 600) }))))
        .child(image(`${ART}mini-bauble-${TONE[st] ?? "dim"}.png`).w(26).h(26)))
      .child(v_flex().flex_1().min_w(0).gap(3)
        .child(div().truncate().font_family(TYPE).text_size(13).line_height(1).text_color(st === "blocked" ? C.redHot : on || a.focused ? "#fff6e0" : C.cream).child(nameOf(a)))
        .child(div().truncate().font_family(TYPE).text_size(11).line_height(1).text_color(C.creamDim)
          .child(`No. ${two(hash(a.address) % 97)}${model ? ` · ${String(model).toUpperCase()}` : ""}`)))
      .child(retire
        ? div().flex_none().h(17).px(7).rounded(2).bg(C.cream).flex().items_center().font_family(SIGN).font_weight(700).text_size(11.5).text_color(C.shadow).child("RETIRE")
        : div().flex_none().font_family(SIGN).font_weight(700).text_size(12.5).text_color(st === "idle" ? C.creamDim : st === "blocked" ? C.redHot : tone(st))
          .when(st === "blocked", (el) => el.loop("opacity", { from: 0.3, to: 1, period: 500 })).child(PHRASE[st] ?? ""));
  }

  render(cx) {
    const list = [...agents()].sort((x, y) => (RANK[x.status] ?? 9) - (RANK[y.status] ?? 9));
    setAgentOrder(list.map((a) => a.address));
    this.outdated = new Set(shared("claude-restart.outdated") ?? []);
    const subject = this.subject(list);
    const index = subject ? list.indexOf(subject) + 1 : 0;
    const count = (s) => list.filter((a) => a.status === s).length;
    const stacked = shared("bladerunner2099.dock") === "stacked";
    const st = subject?.status ?? "idle";
    return v_flex().relative().size_full().min_h(0).px(12).pt(10).pb(10).gap(10).overflow_hidden()
      // The bay's wall: dark teal container steel (bay-teal.png, 600 x 1900, clipped).
      .child(image(`${ART}bay-teal.png`).absolute().top(0).left(0).w(600).h(1900))
      .child(h_flex().flex_none().items_center().px(2)
        .child(tape("MEMORY"))
        .child(div().flex_1())
        .child(div().font_family(TYPE).text_size(11).text_color(C.creamDim).child(`${two(index)} / ${two(list.length)}`)))
      .child(div().flex_none().px(2).font_family(DECO).font_weight(300).text_size(22).line_height(1).truncate()
        .text_color(st === "blocked" ? C.red : C.cream).child(subject ? nameOf(subject) : "—"))
      // The alcove. Stacked under the drawers (the booths' STACK key) there is no room for it: it is
      // left out there, and the state, figures and recorder stay.
      .when(!stacked, (el) => el.child(this.alcove(subject)))
      .child(h_flex().flex_none().px(2).justify_between().items_end().flex_wrap().gap(8)
        .child(div().font_family(SIGN).font_weight(800).text_size(17).line_height(1).text_color(tone(st))
          .when(st === "blocked" && alive(subject), (el) => el.loop("opacity", { from: 0.3, to: 1, period: 500 }))
          .child(subject ? PHRASE[st] ?? "" : ""))
        .child(this.readouts(subject)))
      // VITALS (the booths' key, ctrl-shift-i) shows or hides the recorder.
      .when(shared("bladerunner2099.vitals") !== false, (el) => el.child(this.recorder(subject, cx)))
      .child(div().flex_none().h(0).border_t(1).border_color(C.edge))
      .child(v_flex().id("baubles").flex_1().min_h(0).gap(2).p(4).rounded(3).bg("#0e0a07e6").overflow_y_scrollbar()
        .when(!list.length, (el) => el.child(div().pt(8).px(2).font_family(TYPE).text_size(11).text_color(C.dust).child("NO MEMORIES HELD")))
        .children(list.map((a) => this.row(a, subject))))
      .child(div().flex_none().px(2).whitespace_nowrap().overflow_hidden().font_family(TYPE).text_size(11).text_color(C.creamDim)
        .child(`${two(list.length)} HELD · ${two(count("working"))} RECORDING · ${two(count("blocked"))} WAITING`));
  }
}
