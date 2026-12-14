// Blade Runner 2099 records for the left bay of the `BladeRunner-2099` layout: the L.A.P.D.'s
// records, kept in a stack of shipping containers, one container per space.
//   [ RECORDS ]~                     17 FILES   (a stencilled cloth tag, its end torn)
//   ┌ 01 ┌───────────────────────┐  (o) ╤═╤ ┐   a container side: painted corrugated steel, rusted
//   │    │ HERDR-CONFIG        3 │          │   and scraped; a stencilled number, a brass holder
//   └────┴───────────────────────┘──────────┘   with a typed card (name, tab count), a jewel lamp
// Each container has its own faded paint (teal, oxide red, ochre, sky, rust orange, white, olive)
// and its own scars, both picked by the space's id, so a space keeps them. The shown space's
// container stands in the sun: bright paint, a white card; the others are in shade. Lamp: amber
// working, red blocked (strobing), teal done. The bay's own wall is dark oxide-red container steel
// with a bar of sun through a grating (art/bay-oxide.png).
// Under the drawers, shown or hidden with the VITALS key (ctrl-shift-i):
//   VENT     a load gauge for this machine (in WSL mode: the distro, where builds and tests run).
//            The fan turns faster and the heat climbs with the 1-minute load average per thread:
//            30 °C idle, 90 °C with every thread busy, and on past that with no ceiling. Read every
//            5 s while the window is visible (/proc/loadavg, or sysctl on a Mac).
// Click: show the space. Double-click: rename it. Right-click: the space menu.
// Drag any drawer to move it: it lifts out and follows the pointer, the others shift aside (they
// jump: transitions do not animate in this build) and an outlined slot shows where it lands. Near
// the list's top or bottom edge the list scrolls. A space stays among its own machine's spaces.
// (The drag code is vk-subjects' own; change both together.)

import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { spaces, run, openOverlay, settings, shared, exec, window as herdrWindow } from "herdr";

const C = { shadow: "#15100c", umber: "#1f1711", umberHi: "#2a1f17", edge: "#4a3a2a", well: "#0e0a07",
  cream: "#f1e6c8", creamDim: "#b8a684", dust: "#8c7a62", ink: "#2a1f17", paper: "#e9dcbb",
  cardSun: "#fff3d4", cardShade: "#a8977a", sun: "#ffb23e", teal: "#3fd1c1", red: "#ff4a36", inkRed: "#a01808",
  tapeBrown: "#3a2c20", canvas: "#c9b78e", brass: "#c9a24a", brassDim: "#7d6126" };
const TEX = "mods/bladerunner2099-header/tex/";
const ART = "mods/bladerunner2099-header/art/";
const SIGN = "Big Shoulders";
const TYPE = "Courier Prime";
const STENCIL = "Saira Stencil One";
// Container paints: [in the sun, in shade, edge in shade, stencil ink in the sun, stencil ink in shade].
// Each space is one container in the stack, its paint picked by its id, its scars by the same.
const PAINTS = [
  ["#6fb3aa", "#2f5a55", "#1c3835", "#12302c", "#7fb5ad"],   // teal
  ["#cf6a50", "#6a3226", "#421e17", "#3a1209", "#d08a76"],   // oxide red
  ["#e3b352", "#6b5222", "#433314", "#3a2a08", "#c9a45a"],   // ochre
  ["#86aacb", "#38516a", "#223445", "#132434", "#8fb0cc"],   // sky
  ["#e08a4a", "#6e4020", "#452713", "#3a1c08", "#d49a6c"],   // rust orange
  ["#ded5be", "#6a6455", "#423e35", "#2a261e", "#bdb49c"],   // white
  ["#9aa566", "#4a5230", "#2e331e", "#1e230c", "#a3ad78"]];  // olive
// The steel over the paint: corrug.png and scar-N.png are 1000 x 96, drawn ROW_H high.
const SCARS = 8;
const STROBE = { from: 0.15, to: 1, period: 500 };
// The load gauge: the load averages and the thread count, on Linux (and WSL) or a Mac.
const LOAD_EVERY = 5000;
const LOAD_SH = "if [ -r /proc/loadavg ]; then cut -d' ' -f1-3 /proc/loadavg; else sysctl -n vm.loadavg | tr -d '{}'; fi; "
  + "getconf _NPROCESSORS_ONLN 2>/dev/null || sysctl -n hw.ncpu";
// Heat from load per thread: 30 °C idle, 90 °C with every thread busy, no ceiling.
const heatOf = (perThread) => Math.round(30 + 60 * perThread);
const moodOf = (perThread) => (perThread < 0.25 ? "ALL QUIET" : perThread < 0.75 ? "WORKING" : perThread < 1 ? "RUNNING HOT" : "OVERLOADED");

const two = (n) => String(n).padStart(2, "0");
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const lampOf = (status) => (status === "working" ? "amber" : status === "blocked" ? "red" : status === "done" ? "teal" : "off");
// Embossed label tape.
const tape = (text) => h_flex().flex_none().h(18).items_center()
  .child(div().flex_none().h(18).pl(7).pr(2).flex().items_center().rounded_l(1).bg(C.canvas)
    .font_family(STENCIL).text_size(11.5).line_height(1).text_color(C.ink).child(text))
  .child(svg(`${TEX}frayed.svg`).flex_none().w(15).h(18).text_color(C.canvas));

// Dragging. Event positions and measured sizes are window px; dividing by the zoom gives the px
// this script writes, which is what the scroll handle reports.
const ROW_H = 42;
const GAP = 4; // the list's gap
const SLOP = 4;
const EDGE = 24;
const SCROLL_EVERY = 140;
const zoom = () => Number(settings()?.zoom) || 1;
const machineOf = (s) => s?.machine ?? null;

export default class Br2099Spaces extends View {
  init(_props, cx) {
    this.scroll = ScrollHandle.new();
    // The machine's load: { one, five, fifteen, threads }, null until read, false if it can't be.
    this.load = null;
    this.sample(cx);
    cx.timer.every(LOAD_EVERY, (later) => { if (herdrWindow()?.visible !== false) this.sample(later); });
    // While a row is pressed: { id, grab, startY, y0, live, localY, to, ghostTop }.
    this.drag = null;
    // After a drop, until Herdr's order shows it: { id, to }.
    this.pending = null;
    this.scrollTask = null;
  }

  tops(order) {
    const out = new Map();
    let y = 0;
    for (const s of order) { out.set(s.id, y); y += ROW_H + GAP; }
    return out;
  }

  landed(list, d) {
    const rest = list.filter((s) => s.id !== d.id);
    const me = list.find((s) => s.id === d.id);
    if (me) rest.splice(d.to, 0, me);
    return rest;
  }

  // Where the dragged row lands, kept inside its machine's block (space.move can't leave it).
  target(list, d) {
    const me = list.find((s) => s.id === d.id);
    const others = list.filter((s) => s.id !== d.id);
    const from = list.indexOf(me);
    const tops = this.tops(list);
    let to = 0;
    list.forEach((s, k) => {
      const middle = tops.get(s.id) + ROW_H / 2;
      if (k < from ? d.ghostTop >= middle : k > from && d.ghostTop + ROW_H > middle) to++;
    });
    const mine = others.map((s, k) => (machineOf(s) === machineOf(me) ? k : -1)).filter((k) => k >= 0);
    if (mine.length === 0) return list.indexOf(me);
    return Math.min(Math.max(to, mine[0]), mine[mine.length - 1] + 1);
  }

  follow(d) {
    const list = spaces();
    if (!list.some((s) => s.id === d.id)) return false;
    const end = list.reduce((sum) => sum + ROW_H + GAP, -GAP) - ROW_H;
    d.ghostTop = Math.min(Math.max(d.localY + this.scroll.offset().y - d.grab, 0), Math.max(end, 0));
    d.to = this.target(list, d);
    return true;
  }

  press(w, e, cx) {
    cx.stop_propagation();
    if (e.click_count === 2) { run("space.rename", { id: w.id }); return; }
    const grab = (e.local_position?.y ?? 0) / zoom();
    const top = this.tops(spaces()).get(w.id) ?? 0;
    this.drag = { id: w.id, grab, startY: e.position.y, y0: top - this.scroll.offset().y + grab, live: false, localY: 0, to: 0, ghostTop: 0 };
  }

  move(e, cx) {
    const d = this.drag;
    if (!d) return;
    if (e.pressed_button !== "left") return this.cancel(cx);
    d.localY = d.y0 + (e.position.y - d.startY) / zoom();
    if (!d.live) {
      if (Math.abs(e.position.y - d.startY) / zoom() < SLOP) return undefined;
      d.live = true;
      this.scrollTask = cx.timer.every(SCROLL_EVERY, (later) => this.edgeScroll(later));
    }
    if (!this.follow(d)) return this.cancel(cx);
    cx.notify();
    return undefined;
  }

  release(cx) {
    const d = this.drag;
    if (!d) return;
    this.stopScroll();
    this.drag = null;
    const list = spaces();
    const from = list.findIndex((s) => s.id === d.id);
    if (from === -1) return cx.notify();
    if (!d.live) run("space.select", { id: d.id });
    else if (d.to !== from) {
      run("space.move", { id: d.id, index: d.to + 1 });
      const pending = { id: d.id, to: d.to };
      this.pending = pending;
      cx.timer.after(1500, (later) => { if (this.pending === pending) { this.pending = null; later.notify(); } });
    }
    return cx.notify();
  }

  cancel(cx) {
    this.stopScroll();
    this.drag = null;
    cx.notify();
  }

  stopScroll() {
    this.scrollTask?.cancel();
    this.scrollTask = null;
  }

  edgeScroll(cx) {
    const d = this.drag;
    if (!d?.live) return;
    const list = spaces();
    if (!this.follow(d)) return;
    const view = this.scroll.viewport_size().height;
    const offset = this.scroll.offset().y;
    const tops = this.tops(list);
    let reveal = -1;
    if (d.localY < EDGE) list.forEach((s, i) => { if (tops.get(s.id) < offset - 1) reveal = i; });
    else if (d.localY > view - EDGE) reveal = list.findIndex((s) => tops.get(s.id) + ROW_H > offset + view + 1);
    if (reveal >= 0) this.scroll.scroll_to_item(reveal);
    cx.notify();
  }

  // A drawer front.
  row(w, i, look = {}) {
    const on = w.active || look.ghost;
    const dragging = this.drag?.live;
    const blocked = w.status === "blocked";
    const tabs = w.tabs?.length ?? 0;
    const k = hash(w.id);
    const [sun, shade, deep, inkSun, inkShade] = PAINTS[k % PAINTS.length];
    const steelW = Math.ceil(ROW_H * 1000 / 96);
    return h_flex().id(`${look.ghost ? "ghost" : "row"}-${w.id}`).relative().flex_none().h(ROW_H).pl(8).pr(6).gap(7).items_center().rounded(2).overflow_hidden()
      .bg(on ? sun : shade).border(1).border_color(look.ghost ? C.cream : on ? "#fff3d4" : deep)
      .when(!look.ghost, (el) => el
        .on_mouse_down("left", (e, cx) => this.press(w, e, cx))
        .on_mouse_down("right", () => openOverlay({ mod: "menu", kind: "popup", width: 200, height: 260, props: { tab: "space", target: { id: w.id } } })))
      .when(!look.ghost && dragging, (el) => el.top(look.shift ?? 0))
      .when(!look.ghost && !dragging && !on, (el) => el.cursor_pointer().hover((s) => s.bg(inkShade)))
      .when(look.ghost, (el) => el.cursor_grabbing().opacity(0.96).shadow_lg())
      // The steel: corrugation (two lengths of it, end to end), then this container's rust and scrapes.
      .child(image(`${ART}corrug.png`).absolute().top(0).left(0).w(steelW).h(ROW_H).opacity(on ? 1 : 0.7))
      .child(image(`${ART}corrug.png`).absolute().top(0).left(steelW).w(steelW).h(ROW_H).opacity(on ? 1 : 0.7))
      .child(image(`${ART}scar-${k % SCARS}.png`).absolute().top(-4).left(-((k >> 3) % 3) * 20).w(Math.ceil((ROW_H + 8) * 1000 / 96)).h(ROW_H + 8).opacity(on ? 1 : 0.5))
      .child(div().flex_none().w(26).font_family(STENCIL).text_size(16).line_height(1).text_color(on ? inkSun : inkShade).child(two(i + 1)))
      // The brass holder and its card.
      .child(h_flex().flex_1().min_w(0).h(26).px(7).gap(6).items_center().rounded(2)
        .bg(on ? C.cardSun : C.cardShade).border(2).border_color(on ? C.brass : C.brassDim)
        .child(div().flex_1().min_w(0).truncate().font_family(TYPE).text_size(13).line_height(1).text_color(blocked ? C.inkRed : C.ink).child(w.name.toUpperCase()))
        .child(div().flex_none().font_family(TYPE).text_size(11).line_height(1).text_color(on ? C.dust : "#5c4d3a").child(String(Math.min(tabs, 99)))))
      .child(div().flex_none().w(20).h(20).when(blocked, (el) => el.loop("opacity", STROBE)).child(image(`${TEX}lamp-${lampOf(w.status)}.svg`).w(20).h(20)))
      .child(image(`${TEX}pull.svg`).flex_none().w(30).h(14).opacity(on ? 1 : 0.6));
  }

  slot(w, shift) {
    return div().id(`slot-${w.id}`).flex_none().h(ROW_H).relative().top(shift).rounded(3).border(1).border_dashed().border_color(C.creamDim);
  }

  drawers(list) {
    const d = this.drag?.live ? this.drag : null;
    let rows;
    if (d) {
      const order = this.landed(list, d);
      const from = this.tops(list), to = this.tops(order);
      const shift = (s) => to.get(s.id) - from.get(s.id);
      const number = (s) => order.findIndex((o) => o.id === s.id) + 1;
      rows = list.map((w) => (w.id === d.id ? this.slot(w, shift(w)) : this.row(w, number(w) - 1, { shift: shift(w) })));
      const me = list.find((s) => s.id === d.id);
      if (me) rows.push(div().absolute().left(0).right(0).top(d.ghostTop).child(this.row(me, d.to, { ghost: true })));
    } else {
      rows = list.map((w, i) => this.row(w, i));
    }
    return v_flex().flex_1().min_h(0).gap(8)
      .child(h_flex().flex_none().items_center().px(2)
        .child(tape("RECORDS"))
        .child(div().flex_1())
        .child(div().flex_none().font_family(TYPE).text_size(11).text_color(C.creamDim).child(`${two(list.length)} FILE${list.length === 1 ? "" : "S"}`)))
      .child(v_flex().id("drawer").relative().flex_1().min_h(0).gap(GAP).overflow_y_scrollbar().track_scroll(this.scroll)
        .on_size_change((_size, cx) => { if (this.activeAt >= 0 && !this.drag?.live) { this.scroll.scroll_to_item(this.activeAt); cx.notify(); } })
        .on_window_mouse_move((e, cx) => this.move(e, cx))
        .on_window_mouse_up("left", (_e, cx) => this.release(cx))
        .children(rows))
      // An empty card holder: open a new file.
      .child(h_flex().id("new-file").flex_none().h(30).px(10).items_center().rounded(3).cursor_pointer()
        .border(1).border_dashed().border_color(C.edge)
        .font_family(TYPE).text_size(11.5).text_color(C.dust).hover((s) => s.text_color(C.cream).border_color(C.creamDim))
        .on_click(() => run("space.new")).child("+ OPEN A FILE"));
  }

  async sample(cx) {
    let next = false;
    try {
      const r = await exec("sh", ["-c", LOAD_SH], { timeout: 3000 });
      const [loads, cpus] = String(r?.stdout ?? "").trim().split("\n");
      const [one, five, fifteen] = (loads ?? "").trim().split(/\s+/).map(Number);
      const threads = parseInt(cpus, 10);
      if ([one, five, fifteen].every(Number.isFinite) && threads > 0) next = { one, five, fifteen, threads };
    } catch { next = false; }
    const was = this.load;
    this.load = next;
    if (JSON.stringify(was) !== JSON.stringify(next)) cx.notify();
  }

  // The machine's load as a fan and the heat it fights.
  vent() {
    const L = this.load;
    const per = L ? L.one / L.threads : 0;
    const hot = per >= 0.75;
    // One turn in 7 s idle, quicker with load: 1.75 s at a quarter, about 0.5 s with every thread busy.
    const period = L ? Math.max(250, Math.round(7000 / (1 + 12 * per))) : 7000;
    const fig = (x) => x.toFixed(2);
    return v_flex().flex_none().gap(6)
      .child(h_flex().flex_none().items_center().px(2)
        .child(tape("VENT"))
        .child(div().flex_1())
        .child(div().flex_none().font_family(TYPE).text_size(11).text_color(hot ? C.red : C.creamDim)
          .child(L ? moodOf(per) : L === null ? "READING…" : "NO READING")))
      .child(h_flex().flex_none().h(104).px(10).gap(14).items_center().rounded(3).bg(C.shadow).border(1).border_color(hot ? C.red : C.edge)
        .child(div().relative().flex_none().w(88).h(88)
          .child(image(`${TEX}guard.svg`).absolute().top(0).left(0).w(88).h(88))
          .child(svg(`${TEX}fan.svg`).absolute().top(6).left(6).w(76).h(76).text_color("#e8d9b8d9").spin(period)))
        .child(v_flex().flex_1().min_w(0).gap(2)
          .child(h_flex().items_start().gap(2)
            .child(div().font_family(SIGN).font_weight(800).text_size(40).line_height(1).text_color(hot ? C.red : C.sun)
              .when(per >= 1, (el) => el.loop("opacity", STROBE)).child(L ? String(heatOf(per)) : "--"))
            .child(div().mt(2).font_family(SIGN).font_weight(700).text_size(16).line_height(1).text_color(C.creamDim).child("°C")))
          .child(div().whitespace_nowrap().font_family(TYPE).text_size(11).text_color(C.cream)
            .child(L ? `LOAD ${fig(L.one)} / ${L.threads}` : "LOAD --"))
          .child(div().mt(2).whitespace_nowrap().font_family(TYPE).text_size(11).text_color(C.creamDim)
            .child(L ? `5M ${fig(L.five)} · 15M ${fig(L.fifteen)}` : ""))));
  }


  render() {
    let list = spaces();
    const p = this.pending;
    if (p) {
      const at = list.findIndex((s) => s.id === p.id);
      if (at === -1 || at === p.to) this.pending = null;
      else list = this.landed(list, p);
    }
    this.activeAt = list.findIndex((w) => w.active);
    const active = list[this.activeAt]?.id;
    if (!this.drag?.live && (active !== this.revealed || this.activeAt !== this.revealedAt)) {
      this.revealed = active;
      this.revealedAt = this.activeAt;
      if (this.activeAt >= 0) this.scroll.scroll_to_item(this.activeAt);
    }
    return v_flex().relative().size_full().min_h(0).p(10).gap(12).overflow_hidden()
      // The bay's wall: dark oxide-red container steel (bay-oxide.png, 560 x 1900, clipped).
      .child(image(`${ART}bay-oxide.png`).absolute().top(0).left(0).w(560).h(1900))
      .child(this.drawers(list))
      // VITALS (the booths' key, ctrl-shift-i) shows or hides the fan.
      .when(shared("bladerunner2099.vitals") !== false, (el) => el.child(this.vent()))
  }
}
