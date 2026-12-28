/* Built copy of packages/inspector/dist/index.js, wrapped so it loads from a plain <script>. */
window.initInspector = (() => {
function Ot(t, e) {
  return e.force ? !0 : t === "localhost" || t === "127.0.0.1" || t.endsWith(".local");
}
const Dt = {
  toggle: "KeyR",
  pin: "KeyP",
  styles: "KeyS",
  parent: "BracketLeft",
  child: "BracketRight"
}, ot = { action: null, consume: !1 };
function Xt(t, e, n = {}) {
  const o = { ...Dt, ...n };
  return Kt(t.target) ? ot : t.code === "AltLeft" || t.code === "AltRight" ? { action: t.type === "keydown" ? "altDown" : "altUp", consume: !1 } : t.code === "ShiftLeft" || t.code === "ShiftRight" ? { action: t.type === "keydown" ? "shiftDown" : "shiftUp", consume: !1 } : t.type !== "keydown" ? ot : t.altKey && t.code === o.toggle ? { action: "toggle", consume: !0 } : e.active ? t.altKey && t.code === o.pin ? { action: "pin", consume: !0 } : t.altKey && t.code === o.styles ? { action: "styles", consume: !0 } : t.altKey ? ot : t.code === o.parent ? { action: "parent", consume: !0 } : t.code === o.child ? { action: "child", consume: !0 } : ot : ot;
}
function Kt(t) {
  return t instanceof Element ? t.matches("input, textarea, select") ? !0 : t.isContentEditable === !0 || !!t.closest('[contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]') : !1;
}
function Ut(t = document) {
  var n, o;
  const e = "[data-annotation-popup]";
  return !!(t.querySelector(e) || (o = (n = t.querySelector("agentation-toolbar")) == null ? void 0 : n.shadowRoot) != null && o.querySelector(e));
}
function jt() {
  var e;
  let t = document.activeElement;
  for (; (e = t == null ? void 0 : t.shadowRoot) != null && e.activeElement; ) t = t.shadowRoot.activeElement;
  return t;
}
const Ft = () => ({
  active: !1,
  hovered: null,
  backdrop: null,
  pinned: null,
  altHeld: !1,
  shiftHeld: !1,
  panelHover: !1,
  buttonHover: !1,
  showPanel: !0,
  depth: 0
}), yt = (t) => t.active ? { ...Ft(), showPanel: t.showPanel, buttonHover: t.buttonHover } : { active: !0 };
function $t(t) {
  let e = t;
  const n = /* @__PURE__ */ new Set();
  return {
    get: () => e,
    set(o) {
      e = { ...e, ...o }, n.forEach((r) => r(e));
    },
    subscribe(o) {
      return n.add(o), () => n.delete(o);
    }
  };
}
const Vt = "redlines";
function Lt() {
  try {
    const t = JSON.parse(localStorage.getItem(Vt) ?? "{}");
    return t && typeof t == "object" ? t : {};
  } catch {
    return {};
  }
}
function Ct(t) {
  try {
    localStorage.setItem(Vt, JSON.stringify({ ...Lt(), ...t }));
  } catch {
  }
}
function _t(t, e) {
  const n = (r) => {
    const s = r.composedPath()[0] ?? r.target, { action: b, consume: d } = Xt({ code: r.code, altKey: r.altKey, type: r.type, target: s }, t.get(), e);
    d && (r.preventDefault(), r.stopPropagation());
    const f = t.get();
    switch (b) {
      case "toggle":
        t.set(yt(f));
        break;
      case "altDown":
        f.altHeld || t.set({ altHeld: !0 });
        break;
      case "altUp":
        t.set({ altHeld: !1 });
        break;
      case "shiftDown":
        f.shiftHeld || t.set({ shiftHeld: !0 });
        break;
      case "shiftUp":
        t.set({ shiftHeld: !1 });
        break;
      case "pin":
        t.set({ pinned: f.pinned ? null : f.hovered });
        break;
      case "styles":
        t.set({ showPanel: !f.showPanel }), Ct({ panel: !f.showPanel });
        break;
      case "parent":
        t.set({ depth: f.depth + 1 });
        break;
      case "child":
        t.set({ depth: Math.max(0, f.depth - 1) });
        break;
    }
  }, o = () => (t.get().altHeld || t.get().shiftHeld) && t.set({ altHeld: !1, shiftHeld: !1 });
  return window.addEventListener("keydown", n, !0), window.addEventListener("keyup", n, !0), window.addEventListener("blur", o), () => {
    window.removeEventListener("keydown", n, !0), window.removeEventListener("keyup", n, !0), window.removeEventListener("blur", o);
  };
}
const It = () => window.__agentation_freeze, xt = (t) => {
  var e;
  return (((e = It()) == null ? void 0 : e.origRAF) ?? requestAnimationFrame)(t);
}, Et = (t, e) => {
  var n;
  return (((n = It()) == null ? void 0 : n.origSetTimeout) ?? setTimeout)(t, e);
};
function te(t, e = xt, n = cancelAnimationFrame) {
  let o = null;
  return {
    schedule() {
      o === null && (o = e(() => {
        o = null, t();
      }));
    },
    destroy() {
      o !== null && n(o), o = null;
    }
  };
}
const Mt = {
  outlines: 99990,
  // behind everything Agentation draws
  panels: 99999
  // our panel and button: in front of the markers, behind the toolbar
}, ee = "agentation-toolbar, [data-agentation-toolbar]", ne = [
  "all: initial",
  "position: fixed",
  "inset: 0",
  "width: 100vw",
  "height: 100vh",
  "max-width: none",
  "max-height: none",
  "margin: 0",
  "padding: 0",
  "border: 0",
  "background: transparent",
  "overflow: visible",
  "pointer-events: none",
  // the layer itself never catches the mouse
  "z-index: 2147483647"
  // fallback for browsers without popover support
].join(";"), oe = `
  :host { all: initial; }
  * { box-sizing: border-box; }
  .rl { font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: #e5e7eb; }
`;
function re() {
  const t = document.createElement("redlines-root");
  t.setAttribute("style", ne), t.setAttribute("data-feedback-toolbar", "");
  const e = typeof t.showPopover == "function";
  e && t.setAttribute("popover", "manual");
  const n = t.attachShadow({ mode: "open" }), o = document.createElement("style");
  o.textContent = oe, n.appendChild(o), document.documentElement.appendChild(t);
  const r = () => {
    const l = document.querySelectorAll("dialog");
    for (let a = l.length - 1; a >= 0; a--) if (l[a].matches(":modal")) return l[a];
    return null;
  }, s = () => {
    const l = r() ?? document.documentElement;
    t.parentNode !== l && (l.appendChild(t), b || f());
  };
  let b = !1;
  const d = (l) => {
    const u = !(e && (!!(l != null && l.closest(":popover-open, dialog:modal")) || !!r())) && !!document.querySelector(ee);
    u !== b && (b = u, t.style.display = b ? "contents" : "block", b ? e && t.matches(":popover-open") && t.hidePopover() : f());
  }, f = () => {
    e && t.isConnected && !t.matches(":popover-open") && t.showPopover();
  }, y = () => {
    !e || !t.isConnected || b || (t.matches(":popover-open") && t.hidePopover(), t.showPopover());
  };
  f();
  const p = (l) => {
    l.target !== t && (s(), l.newState === "open" && y());
  };
  document.addEventListener("toggle", p, !0);
  const m = new MutationObserver((l) => {
    l.some((a) => a.target !== t) && (s(), l.some((a) => {
      var u, i;
      return a.target !== t && ((i = (u = a.target).hasAttribute) == null ? void 0 : i.call(u, "open"));
    }) && y());
  });
  return m.observe(document.documentElement, { attributes: !0, attributeFilter: ["open"], subtree: !0 }), {
    host: t,
    shadow: n,
    layerFor: d,
    destroy() {
      document.removeEventListener("toggle", p, !0), m.disconnect(), t.remove();
    }
  };
}
const ut = (t, e) => e.left >= t.left && e.top >= t.top && e.right <= t.right && e.bottom <= t.bottom, J = (t, e) => (t + e) / 2, j = (t, e, n) => ({ x1: Math.min(e, n), y1: t, x2: Math.max(e, n), y2: t, label: Math.round(Math.abs(n - e)) }), $ = (t, e, n) => ({ x1: t, y1: Math.min(e, n), x2: t, y2: Math.max(e, n), label: Math.round(Math.abs(n - e)) }), Pt = (t) => ({ ...t, label: 0, dashed: !0 });
function ie(t, e) {
  const n = [];
  if (ut(t, e) || ut(e, t)) {
    const [a, u] = ut(t, e) ? [t, e] : [e, t], i = J(u.left, u.right), c = J(u.top, u.bottom);
    return n.push($(i, a.top, u.top), $(i, u.bottom, a.bottom)), n.push(j(c, a.left, u.left), j(c, u.right, a.right)), n.filter((v) => v.label > 0);
  }
  const o = e.left < t.right && e.right > t.left, r = e.top < t.bottom && e.bottom > t.top;
  if (o && r) {
    const a = J(e.left, e.right), u = J(e.top, e.bottom);
    return n.push(j(u, t.left, e.left), j(u, t.right, e.right)), n.push($(a, t.top, e.top), $(a, t.bottom, e.bottom)), n.filter((i) => i.label > 0);
  }
  const s = e.left >= t.right, b = e.top >= t.bottom, d = s ? t.right : t.left, f = s ? e.left : e.right, y = b ? t.bottom : t.top, p = b ? e.top : e.bottom;
  if (r)
    return n.push(j(J(Math.max(t.top, e.top), Math.min(t.bottom, e.bottom)), d, f)), n.filter((a) => a.label > 0);
  if (o)
    return n.push($(J(Math.max(t.left, e.left), Math.min(t.right, e.right)), y, p)), n.filter((a) => a.label > 0);
  const m = J(e.left, e.right), l = J(e.top, e.bottom);
  return n.push(j(l, d, f), $(m, y, p)), n.push(Pt($(d, y, l)), Pt(j(y, d, m))), n.filter((a) => a.dashed || a.label > 0);
}
function se(t, e) {
  const n = e(t);
  if (!n) return t.parentElement;
  for (let o = t.parentElement; o; o = o.parentElement) {
    const r = e(o);
    if (r && (r.left < n.left || r.top < n.top || r.right > n.right || r.bottom > n.bottom)) return o;
  }
  return null;
}
function ae(t) {
  if (getComputedStyle(t).display === "contents") return null;
  const { left: e, top: n, right: o, bottom: r } = t.getBoundingClientRect();
  return { left: e, top: n, right: o, bottom: r };
}
function le(t, e) {
  if (!t.active || !t.hovered || !(t.altHeld || lt(t))) return null;
  const n = e(t.hovered);
  if (!n) return null;
  const o = t.pinned && t.pinned.isConnected && t.pinned !== t.hovered ? t.pinned : null;
  if (o) {
    const l = e(o);
    if (l) {
      const a = (c, v) => c.left <= v.left && c.top <= v.top && c.right >= v.right && c.bottom >= v.bottom, u = a(l, n) ? pt(o, l) : l, i = a(n, l) ? pt(t.hovered, n) : n;
      return { ref: l, target: n, lines: ie(u, i), neighbours: [] };
    }
  }
  if (t.shiftHeld && t.altHeld) {
    const { lines: l, neighbours: a } = de(t.hovered, n, e);
    return { ref: null, target: n, lines: l, neighbours: a };
  }
  const r = Tt(t.hovered);
  let s = se(t.hovered, e);
  r && (!s || !r.contains(s)) && (s = null);
  const b = s ? e(s) : r ? ce() : null;
  if (!b) return null;
  const d = s ? pt(s, b) : b, f = n, y = (f.left + f.right) / 2, p = (f.top + f.bottom) / 2, m = [X(f.right, p, d.right, p), X(d.left, p, f.left, p), X(y, d.top, y, f.top), X(y, f.bottom, y, d.bottom)].filter((l) => l.label > 0);
  return { ref: b, target: n, lines: m, neighbours: [] };
}
const X = (t, e, n, o) => ({
  x1: Math.min(t, n),
  y1: Math.min(e, o),
  x2: Math.max(t, n),
  y2: Math.max(e, o),
  label: Math.round(Math.abs(n - t) + Math.abs(o - e))
});
function Tt(t) {
  for (let e = t; e; e = e.parentElement)
    try {
      if (e.matches(":modal, :popover-open")) return e;
    } catch {
      return null;
    }
  return null;
}
const ce = () => ({ left: 0, top: 0, right: document.documentElement.clientWidth, bottom: document.documentElement.clientHeight }), lt = (t) => !!t.pinned && t.pinned.isConnected;
function pt(t, e) {
  const n = getComputedStyle(t), o = (r) => parseFloat(n.getPropertyValue(`border-${r}-width`)) || 0;
  return { left: e.left + o("left"), right: e.right - o("right"), top: e.top + o("top"), bottom: e.bottom - o("bottom") };
}
function de(t, e, n) {
  const o = Tt(t);
  let r = t;
  for (; r !== o && r.parentElement && r.parentElement !== document.body && ue(n(r.parentElement), e); ) r = r.parentElement;
  const s = r !== o && r.parentElement ? Array.from(r.parentElement.children).filter((i) => i !== r) : [];
  let b = null, d = null, f = null, y = null;
  for (const i of s) {
    const c = n(i);
    if (!c) continue;
    const v = c.top < e.bottom && c.bottom > e.top, L = c.left < e.right && c.right > e.left;
    v && c.left >= e.right && (!d || c.left - e.right < d.gap) && (d = { gap: c.left - e.right, r: c }), v && c.right <= e.left && (!b || e.left - c.right < b.gap) && (b = { gap: e.left - c.right, r: c }), L && c.top >= e.bottom && (!y || c.top - e.bottom < y.gap) && (y = { gap: c.top - e.bottom, r: c }), L && c.bottom <= e.top && (!f || e.top - c.bottom < f.gap) && (f = { gap: e.top - c.bottom, r: c });
  }
  const p = [], m = [], l = (i) => (Math.max(i.top, e.top) + Math.min(i.bottom, e.bottom)) / 2, a = (i) => (Math.max(i.left, e.left) + Math.min(i.right, e.right)) / 2, u = (i, c) => {
    !i || Math.round(i.gap) <= 0 || (p.push(c(i.r)), m.push(i.r));
  };
  return u(d, (i) => X(e.right, l(i), i.left, l(i))), u(b, (i) => X(i.right, l(i), e.left, l(i))), u(y, (i) => X(a(i), e.bottom, a(i), i.top)), u(f, (i) => X(a(i), i.bottom, a(i), e.top)), { lines: p, neighbours: m };
}
const ue = (t, e) => !!t && Math.abs(t.left - e.left) < 0.5 && Math.abs(t.top - e.top) < 0.5 && Math.abs(t.right - e.right) < 0.5 && Math.abs(t.bottom - e.bottom) < 0.5;
function Zt(t) {
  return [...t.childNodes].some((e) => e.nodeType === Node.TEXT_NODE && e.textContent.trim() !== "");
}
function pe(t) {
  const e = t.filter((n) => n.right - n.left > 0 && n.bottom - n.top > 0);
  return e.length === 0 ? null : {
    left: Math.min(...e.map((n) => n.left)),
    top: Math.min(...e.map((n) => n.top)),
    right: Math.max(...e.map((n) => n.right)),
    bottom: Math.max(...e.map((n) => n.bottom))
  };
}
function he(t, e, n) {
  return n.startsWith("inline") && !n.includes("block") && !n.includes("flex") && !n.includes("grid") ? t : { left: t.left, right: t.right, top: e.top, bottom: e.bottom };
}
function fe(t) {
  if (!Zt(t)) return null;
  const e = document.createRange();
  e.selectNodeContents(t);
  const n = pe([...e.getClientRects()]);
  if (!n) return null;
  const o = getComputedStyle(t), r = t.getBoundingClientRect(), s = (d) => parseFloat(o.getPropertyValue(d)) || 0, b = {
    left: r.left + s("border-left-width") + s("padding-left"),
    right: r.right - s("border-right-width") - s("padding-right"),
    top: r.top + s("border-top-width") + s("padding-top"),
    bottom: r.bottom - s("border-bottom-width") - s("padding-bottom")
  };
  return he(n, b, o.display);
}
const F = {
  outline: "#0D99FF",
  // element outline + size label (Figma's selection blue)
  text: "#7DD3FC",
  // thin outline around the words of text
  padding: "rgba(16, 185, 129, 0.22)",
  // green, like DevTools
  margin: "rgba(249, 115, 22, 0.20)",
  // orange, like DevTools
  pinned: "#9747FF",
  // pinned element (purple, so it never looks like hover or a measurement)
  red: "#F24822"
  // distance lines and labels (Figma's redline colour)
};
function me(t, e, n, o, r = 1, s = 1) {
  const b = (u) => ({ top: u.top * s, bottom: u.bottom * s, left: u.left * r, right: u.right * r }), d = b(e), f = b(n), y = b(o), p = { left: t.left + y.left, top: t.top + y.top, right: t.right - y.right, bottom: t.bottom - y.bottom }, m = [
    { left: p.left, top: p.top, right: p.right, bottom: p.top + d.top },
    { left: p.left, top: p.bottom - d.bottom, right: p.right, bottom: p.bottom },
    { left: p.left, top: p.top + d.top, right: p.left + d.left, bottom: p.bottom - d.bottom },
    { left: p.right - d.right, top: p.top + d.top, right: p.right, bottom: p.bottom - d.bottom }
  ], l = [
    { left: t.left, top: t.top - f.top, right: t.right, bottom: t.top },
    { left: t.left, top: t.bottom, right: t.right, bottom: t.bottom + f.bottom },
    { left: t.left - f.left, top: t.top - f.top, right: t.left, bottom: t.bottom + f.bottom },
    { left: t.right, top: t.top - f.top, right: t.right + f.right, bottom: t.bottom + f.bottom }
  ], a = (u) => u.right - u.left > 0 && u.bottom - u.top > 0;
  return { padding: m.filter(a), margin: l.filter(a) };
}
const ge = `
  .layer, .layer * { position: fixed; pointer-events: none; box-sizing: border-box; }
  .layer { z-index: ${Mt.outlines}; }
  .outline { border: 1px solid ${F.outline}; }
  .text { border: 1px dashed ${F.text}; }
  .pad { background: ${F.padding}; }
  .mar { background: ${F.margin}; }
  .size {
    padding: 2px 6px; border-radius: 4px; white-space: nowrap;
    background: ${F.outline}; color: #fff;
    font: 600 11px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .pinned { border: 2px solid ${F.pinned}; }
  .pinned > i { position: absolute; width: 6px; height: 6px; background: #fff; border: 1px solid ${F.pinned}; } /* corner squares, centred on the border */
  .pinned > i:nth-child(1) { left: -4px; top: -4px; } .pinned > i:nth-child(2) { right: -4px; top: -4px; }
  .pinned > i:nth-child(3) { left: -4px; bottom: -4px; } .pinned > i:nth-child(4) { right: -4px; bottom: -4px; }
  .ref { border: 1px solid ${F.red}; }
  .line { background: ${F.red}; }
  .line.dashed { background: none; border: 0 dashed ${F.red}; }
  .line.dashed.h { border-top-width: 1px; }
  .line.dashed.v { border-left-width: 1px; }
  .pill {
    padding: 1px 5px; border-radius: 4px; white-space: nowrap;
    background: ${F.red}; color: #fff;
    font: 600 11px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  [hidden] { display: none !important; }
`, ht = (t, e) => {
  const n = (o) => parseFloat(t.getPropertyValue(e === "border" ? `border-${o}-width` : `${e}-${o}`)) || 0;
  return { top: n("top"), right: n("right"), bottom: n("bottom"), left: n("left") };
}, Z = (t, e) => {
  t.style.left = `${e.left}px`, t.style.top = `${e.top}px`, t.style.width = `${e.right - e.left}px`, t.style.height = `${e.bottom - e.top}px`;
};
function be(t) {
  const e = document.createElement("style");
  e.textContent = ge;
  const n = document.createElement("div");
  n.className = "layer";
  const o = (h) => {
    const A = document.createElement("div");
    return A.className = h, n.append(A), A;
  }, r = [0, 1, 2, 3].map(() => o("pad")), s = [0, 1, 2, 3].map(() => o("mar")), b = o("pinned");
  b.append(...[0, 1, 2, 3].map(() => document.createElement("i")));
  const d = o("ref"), f = o("outline"), y = o("text"), p = o("size"), m = [], l = [], a = (h) => m[h] ?? (m[h] = o("line")), u = (h) => l[h] ?? (l[h] = o("pill")), i = [], c = (h) => i[h] ?? (i[h] = o("ref"));
  t.append(e, n);
  const v = () => n.hidden = !0;
  function L(h) {
    const A = h.hovered;
    if (!h.active || !A || !A.isConnected) return v();
    const g = A.getBoundingClientRect();
    if (g.width === 0 && g.height === 0 && !(h.pinned && h.pinned.isConnected)) return v();
    const M = { left: g.left, top: g.top, right: g.right, bottom: g.bottom }, P = getComputedStyle(A), x = A, w = x.offsetWidth ? g.width / x.offsetWidth : 1, E = x.offsetHeight ? g.height / x.offsetHeight : 1, S = me(M, ht(P, "padding"), ht(P, "margin"), ht(P, "border"), w, E), B = fe(A), R = innerWidth, K = innerHeight, z = h.pinned && h.pinned.isConnected ? h.pinned.getBoundingClientRect() : null, Q = le(h, ae);
    n.hidden = !1, Z(f, M);
    const C = !Q;
    r.forEach((H, Y) => C && S.padding[Y] ? (Z(H, S.padding[Y]), H.hidden = !1) : H.hidden = !0), s.forEach((H, Y) => C && S.margin[Y] ? (Z(H, S.margin[Y]), H.hidden = !1) : H.hidden = !0), z ? (Z(b, { left: z.left - 1, top: z.top - 1, right: z.right + 1, bottom: z.bottom + 1 }), b.hidden = !1) : b.hidden = !0, Q != null && Q.ref && !(h.pinned && h.pinned.isConnected && h.pinned !== A) ? (Z(d, Q.ref), d.hidden = !1) : d.hidden = !0;
    const N = (Q == null ? void 0 : Q.neighbours) ?? [];
    N.forEach((H, Y) => (Z(c(Y), H), c(Y).hidden = !1));
    for (let H = N.length; H < i.length; H++) i[H].hidden = !0;
    k(Q ? Q.lines : []), B && (B.left > M.left + 0.5 || B.right < M.right - 0.5 || B.top > M.top + 0.5 || B.bottom < M.bottom - 0.5) ? (Z(y, B), y.hidden = !1) : y.hidden = !0, p.textContent = `${Math.round(g.width)} × ${Math.round(g.height)}`, p.style.width = "", p.style.height = "";
    const D = p.offsetWidth || 80, G = p.offsetHeight || 18;
    let T = M.bottom + 6;
    T + G > K && (T = M.top - G - 6), T < 0 && (T = Math.min(M.bottom, K) - G - 6);
    const Jt = Math.min(Math.max(4, (M.left + M.right) / 2 - D / 2), R - D - 4);
    p.style.left = `${Jt}px`, p.style.top = `${T}px`;
  }
  function k(h) {
    let A = 0;
    h.forEach((g, M) => {
      const P = a(M), x = g.y1 === g.y2;
      if (P.className = `line ${x ? "h" : "v"}${g.dashed ? " dashed" : ""}`, P.hidden = !1, x ? Z(P, { left: g.x1, top: g.y1 - 0.5, right: g.x2, bottom: g.y1 + 0.5 }) : Z(P, { left: g.x1 - 0.5, top: g.y1, right: g.x1 + 0.5, bottom: g.y2 }), g.dashed) return;
      const w = u(A++);
      w.hidden = !1, w.textContent = `${g.label}`;
      const E = w.offsetWidth || 24, S = w.offsetHeight || 16, B = (g.x1 + g.x2) / 2, R = (g.y1 + g.y2) / 2, K = x ? g.x2 - g.x1 < E + 4 : g.y2 - g.y1 < S + 4, z = x ? B - E / 2 : K ? B + 4 : B - E / 2, Q = x && K ? R - S - 4 : R - S / 2;
      w.style.left = `${z}px`, w.style.top = `${Q}px`;
    });
    for (let g = h.length; g < m.length; g++) m[g].hidden = !0;
    for (let g = A; g < l.length; g++) l[g].hidden = !0;
  }
  return v(), {
    render: L,
    clear: v,
    destroy() {
      n.remove(), e.remove();
    }
  };
}
const U = (t) => Math.round(Math.max(0, Math.min(255, t))).toString(16).padStart(2, "0").toUpperCase();
function it(t) {
  const e = t.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
  if (e) {
    const n = e[4] === void 0 ? 1 : e[4].endsWith("%") ? parseFloat(e[4]) / 100 : parseFloat(e[4]);
    return `#${U(+e[1])}${U(+e[2])}${U(+e[3])}${n < 1 ? U(n * 255) : ""}`;
  }
  return we(t) ?? t;
}
let O;
function we(t) {
  try {
    if (O === void 0 && (O = document.createElement("canvas").getContext("2d", { willReadFrequently: !0 })), !O) return null;
    O.clearRect(0, 0, 1, 1), O.fillStyle = "#000", O.fillStyle = t, O.fillRect(0, 0, 1, 1);
    const [e, n, o, r] = O.getImageData(0, 0, 1, 1).data;
    return `#${U(e)}${U(n)}${U(o)}${r < 255 ? U(r) : ""}`;
  } catch {
    return null;
  }
}
const ye = (t) => t.replace(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^)]*\)/g, (e) => it(e)), xe = /* @__PURE__ */ new Set(["-apple-system", "blinkmacsystemfont", "system-ui", "ui-sans-serif"]), ve = { mac: "SF Pro (system)", windows: "Segoe UI (system)", other: "System font" }, St = {
  "sans-serif": "Default sans-serif",
  serif: "Default serif",
  monospace: "Default monospace",
  cursive: "Default cursive",
  fantasy: "Default fantasy"
}, ke = (t) => t.split(",").map((e) => e.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
function Le(t, e, n) {
  const o = ke(t);
  for (const r of o) {
    const s = r.toLowerCase();
    if (xe.has(s)) return ve[n];
    if (St[s]) return St[s];
    if (e(r)) return r;
  }
  return o[0] ?? "";
}
const ft = /* @__PURE__ */ new Map();
let _;
function Ce(t) {
  if (ft.has(t)) return ft.get(t);
  if (_ === void 0)
    try {
      _ = document.createElement("canvas").getContext("2d");
    } catch {
      _ = null;
    }
  if (!_) return !0;
  const e = "mmmmmmmmmmlliWW@#0123456789", n = (s) => (_.font = `72px ${s}`, _.measureText(e).width), o = `"${t.replace(/"/g, "")}"`, r = ["monospace", "serif", "sans-serif"].some((s) => n(`${o}, ${s}`) !== n(s));
  return ft.set(t, r), r;
}
const Ee = () => {
  const t = typeof navigator > "u" ? "" : navigator.userAgent;
  return /Mac|iPhone|iPad/.test(t) ? "mac" : /Windows/.test(t) ? "windows" : "other";
}, mt = (t) => Math.round(parseFloat(t) || 0);
function st(t) {
  const e = /^(#[0-9A-F]{6})([0-9A-F]{2})$/.exec(t);
  return e ? `${e[1]} ${Math.round(parseInt(e[2], 16) / 255 * 100)}%` : t;
}
const Me = 1e7;
function Ae(t) {
  const [e, n, o, r] = t.map((s) => s >= Me ? "infinity" : `${Math.round(s)}`);
  return e === n && n === o && o === r ? `${e}` : e === o && n === r ? `${e} ${n}` : `${e} ${n} ${o} ${r}`;
}
const Pe = {
  div: "Container",
  span: "Inline text",
  p: "Paragraph",
  h1: "Heading 1",
  h2: "Heading 2",
  h3: "Heading 3",
  h4: "Heading 4",
  h5: "Heading 5",
  h6: "Heading 6",
  a: "Link",
  button: "Button",
  img: "Image",
  svg: "Icon / vector",
  video: "Video",
  input: "Text field",
  textarea: "Text area",
  select: "Dropdown",
  label: "Label",
  form: "Form",
  ul: "List",
  ol: "Numbered list",
  li: "List item",
  section: "Section",
  header: "Header",
  footer: "Footer",
  nav: "Navigation",
  main: "Main content",
  article: "Article",
  aside: "Sidebar",
  dialog: "Dialog",
  table: "Table",
  strong: "Bold text",
  em: "Italic text"
};
function Se(t, e) {
  const n = e.map((o) => Math.round(o));
  return n.every((o) => o === 0) ? { label: t, value: "0" } : { label: t, value: n.join(" "), sides: n };
}
function We(t) {
  const e = t.tagName.toLowerCase(), n = Pe[e];
  return n ? { label: "Element", value: e, note: n } : { label: "Element", value: e };
}
function Be(t, e, n, o) {
  const r = (x) => e.getPropertyValue(x).trim(), s = r("display"), b = [], d = (x, w) => {
    const E = w.filter((S) => S !== null);
    E.length && b.push({ title: x, rows: E });
  }, f = (x, w) => w === null ? null : { label: x, value: w }, y = (...x) => {
    if (!o) return;
    const w = x.map((E) => o(E));
    return w[0] && w.every((E) => E === w[0]) ? w[0] : void 0;
  }, p = (x, w) => x && w && x.value !== "0" ? { ...x, token: w } : x, m = ["top", "right", "bottom", "left"], l = (x, w) => {
    const E = Se(x, L(w));
    if (!o || E.value === "0") return E;
    const S = m.map((R) => o(`${w}-${R}`));
    if (!S.some(Boolean)) return E;
    const B = E.sides;
    return S.every((R) => R && R === S[0]) && B.every((R) => R === B[0]) ? { label: x, value: `${B[0]}`, token: S[0] } : { ...E, sideNames: S };
  };
  if (d("", [
    We(t)
    // Size isn't listed here: the blue label next to the element already shows it.
  ]), Zt(t)) {
    const x = r("letter-spacing");
    d("Typography", [
      p(f("Font", Le(r("font-family"), Ce, Ee())), y("font-family")),
      p(f("Size", `${mt(r("font-size"))}`), y("font-size")),
      p(f("Weight", r("font-weight")), y("font-weight")),
      p(f("Color", st(it(r("color")))), y("color")),
      p(f("Letter spacing", x === "normal" || parseFloat(x) === 0 ? null : `${Math.round(parseFloat(x) * 100) / 100}`), y("letter-spacing"))
    ]);
  }
  const a = /flex|grid/.test(s), u = (x) => x === "normal" ? 0 : mt(x), i = u(r("row-gap")), c = u(r("column-gap")), v = i === c ? `${i}` : `${i} ${c}`, L = (x) => ["top", "right", "bottom", "left"].map((w) => parseFloat(r(`${x}-${w}`)) || 0);
  d("Spacing", [
    l("Padding", "padding"),
    l("Margin", "margin"),
    p(f("Gap", !a || v === "0" ? null : v), y("row-gap", "column-gap"))
    // space between children (Figma auto-layout gap)
  ]);
  const k = mt(r("border-top-width")), h = r("border-top-style"), A = ["top-left", "top-right", "bottom-right", "bottom-left"].map((x) => parseFloat(r(`border-${x}-radius`)) || 0), g = it(r("background-color")), M = r("box-shadow") === "none" ? "" : ye(r("box-shadow")).split(/,\s*(?=#)/).filter((x) => !/#[0-9A-F]{6}00\b/.test(x)).join(", "), P = parseFloat(r("opacity"));
  return d("Appearance", [
    p(f("Background", /^#[0-9A-F]{6}00$/.test(g) || r("background-color") === "transparent" ? null : st(g)), y("background-color")),
    p(f("Radius", A.every((x) => Math.round(x) === 0) ? null : Ae(A)), y(...["top-left", "top-right", "bottom-right", "bottom-left"].map((x) => `border-${x}-radius`))),
    f("Border", k === 0 || h === "none" ? null : `${k} ${h} ${st(it(r("border-top-color")))}`),
    p(f("Shadow", M === "" ? null : M), y("box-shadow")),
    p(f("Opacity", isNaN(P) || P === 1 ? null : `${Math.round(P * 100)}%`), y("opacity"))
  ]), b;
}
const Ne = {
  "padding-top": [["padding", "box", 0], ["padding-block", "pair", 0]],
  "padding-right": [["padding", "box", 1], ["padding-inline", "pair", 1]],
  "padding-bottom": [["padding", "box", 2], ["padding-block", "pair", 1]],
  "padding-left": [["padding", "box", 3], ["padding-inline", "pair", 0]],
  "margin-top": [["margin", "box", 0], ["margin-block", "pair", 0]],
  "margin-right": [["margin", "box", 1], ["margin-inline", "pair", 1]],
  "margin-bottom": [["margin", "box", 2], ["margin-block", "pair", 1]],
  "margin-left": [["margin", "box", 3], ["margin-inline", "pair", 0]],
  "border-top-left-radius": [["border-radius", "box", 0]],
  "border-top-right-radius": [["border-radius", "box", 1]],
  "border-bottom-right-radius": [["border-radius", "box", 2]],
  "border-bottom-left-radius": [["border-radius", "box", 3]],
  "row-gap": [["gap", "pair", 0]],
  "column-gap": [["gap", "pair", 1]],
  "background-color": [["background", "pair", -1]]
  // only when the whole shorthand is one var()
}, Wt = {
  "padding-left": "padding-inline-start",
  "padding-right": "padding-inline-end",
  "padding-top": "padding-block-start",
  "padding-bottom": "padding-block-end",
  "margin-left": "margin-inline-start",
  "margin-right": "margin-inline-end",
  "margin-top": "margin-block-start",
  "margin-bottom": "margin-block-end"
}, Re = /* @__PURE__ */ new Set(["color", "font-family", "font-size", "font-weight", "letter-spacing"]);
function Qe(t) {
  const e = [];
  let n = 0, o = "";
  for (const r of t.trim())
    r === "(" && n++, r === ")" && n--, /\s/.test(r) && n === 0 ? (o && e.push(o), o = "") : o += r;
  return o && e.push(o), e;
}
function Bt(t) {
  const e = [];
  let n = 0, o = "";
  for (const r of t)
    (r === "(" || r === "[") && n++, (r === ")" || r === "]") && n--, r === "," && n === 0 ? (e.push(o.trim()), o = "") : o += r;
  return o.trim() && e.push(o.trim()), e;
}
function qe(t) {
  let e = 0, n = 0;
  for (let o = 0; o < t.length; o++) {
    const r = t[o];
    r === "(" || r === "[" ? e++ : r === ")" || r === "]" ? e-- : e === 0 && /[\s>+~]/.test(r) && t[o - 1] !== "\\" && (n = o + 1);
  }
  return t.slice(n);
}
const vt = (t) => t.replace(/\\([0-9a-fA-F]{1,6}\s?|.)/g, (e, n) => /^[0-9a-fA-F]/.test(n) && n.trim().length > 1 ? String.fromCodePoint(parseInt(n, 16)) : n);
function gt(t) {
  const e = qe(t), n = [];
  for (const r of e.matchAll(/\.((?:\\.|[\w-])+)/g)) n.push("." + vt(r[1]));
  for (const r of e.matchAll(/#((?:\\.|[\w-])+)/g)) n.push("#" + vt(r[1]));
  const o = /^([a-zA-Z][\w-]*)/.exec(e);
  return o && n.push(o[1].toLowerCase()), n;
}
function ze(t, e) {
  for (let n = 0; n < t.length; n++) if (t[n] !== e[n]) return t[n] > e[n];
  return !1;
}
function He(t) {
  const e = t.replace(/:where\([^)]*\)/g, "").replace(/::[\w-]+(\([^)]*\))?/g, ""), n = (e.match(/#(?:\\.|[\w-])+/g) || []).length, o = (e.match(/\.(?:\\.|[\w-])+|\[[^\]]*\]|:(?!is\(|not\(|where\()[\w-]+/g) || []).length, r = (e.match(/(?:^|[\s>+~(,])[a-zA-Z][\w-]*/g) || []).length;
  return n * 1e6 + o * 1e3 + r;
}
function De(t = document) {
  let e = null, n = [];
  const o = /* @__PURE__ */ new Map();
  let r = !1;
  function s() {
    var u;
    e = /* @__PURE__ */ new Map(), n = [], o.clear();
    let m = 0;
    const l = (i) => (o.has(i) || o.set(i, o.size), o.get(i)), a = (i, c, v, L) => {
      var k;
      for (const h of Array.from(i))
        if (h instanceof CSSStyleRule) {
          const A = Bt(h.selectorText), g = c ? A.map((x) => x.includes("&") ? x.replace(/&/g, `:is(${c})`) : `:is(${c}) ${x}`) : A, M = { style: h.style, parts: g, media: v, layer: L, order: m++ }, P = new Set(g.flatMap(gt));
          (P.size === 0 || g.some((x) => gt(x).length === 0)) && n.push(M);
          for (const x of P) (e.get(x) ?? e.set(x, []).get(x)).push(M);
          (k = h.cssRules) != null && k.length && a(h.cssRules, g.join(", "), v, L);
        } else if (c && "style" in h && !("selectorText" in h)) {
          const A = Bt(c), g = { style: h.style, parts: A, media: v, layer: L, order: m++ }, M = new Set(A.flatMap(gt));
          M.size === 0 && n.push(g);
          for (const P of M) (e.get(P) ?? e.set(P, []).get(P)).push(g);
        } else typeof CSSMediaRule < "u" && h instanceof CSSMediaRule ? a(h.cssRules, c, [...v, h.media.mediaText], L) : typeof CSSLayerStatementRule < "u" && h instanceof CSSLayerStatementRule ? h.nameList.forEach(l) : typeof CSSLayerBlockRule < "u" && h instanceof CSSLayerBlockRule ? a(h.cssRules, c, v, l(h.name)) : "cssRules" in h && h.cssRules && a(h.cssRules, c, v, L);
    };
    r = !1;
    for (const i of Array.from(t.styleSheets)) {
      let c;
      try {
        c = i.cssRules;
      } catch {
        continue;
      }
      if (a(c, null, [], 1e6), !r) {
        const v = ((u = i.ownerNode) == null ? void 0 : u.textContent) ?? "";
        r = /tailwindcss v\d/.test(v) || v.includes("--tw-") || Array.from(c).some((L) => L.cssText.includes("--tw-"));
      }
    }
  }
  const b = typeof MutationObserver < "u" ? new MutationObserver(() => e = null) : null;
  b == null || b.observe(t.head ?? t.documentElement, { childList: !0, subtree: !0, characterData: !0 });
  function d(m, l) {
    const a = m.getPropertyValue(l) || (Wt[l] ? m.getPropertyValue(Wt[l]) : "");
    if (a) return { text: a.trim(), important: m.getPropertyPriority(l) === "important" };
    for (const [u, i, c] of Ne[l] ?? []) {
      const v = m.getPropertyValue(u);
      if (!v) continue;
      const L = Qe(v);
      let k;
      if (c === -1 ? k = L.length === 1 ? L[0] : void 0 : i === "pair" ? k = L[Math.min(c, L.length - 1)] : k = [L[0], L[1] ?? L[0], L[2] ?? L[0], L[3] ?? L[1] ?? L[0]][c], k) return { text: k, important: m.getPropertyPriority(u) === "important" };
    }
    return null;
  }
  function f(m, l) {
    var k;
    e || s();
    const a = m.style ? d(m.style, l) : null, u = [m.tagName.toLowerCase(), ...m.id ? ["#" + m.id] : [], ...Array.from(m.classList).map((h) => "." + h)], i = /* @__PURE__ */ new Set(), c = { best: null }, v = (h) => {
      if (i.has(h)) return;
      i.add(h);
      const A = d(h.style, l);
      if (!A || typeof matchMedia == "function" && !h.media.every((P) => matchMedia(P).matches)) return;
      let g = -1;
      for (const P of h.parts)
        try {
          m.matches(P) && (g = Math.max(g, He(P)));
        } catch {
        }
      if (g < 0) return;
      const M = [A.important ? 1 : 0, h.layer, g, h.order];
      (!c.best || ze(M, c.best.rank)) && (c.best = { text: A.text, rank: M, entry: h });
    };
    for (const h of u) (k = e.get(h)) == null || k.forEach(v);
    n.forEach(v);
    const L = c.best;
    return a && !(L && L.rank[0] === 1 && !a.important) ? { text: a.text, entry: null } : L ? { text: L.text, entry: L.entry } : null;
  }
  function y(m, l) {
    if (!r || !l) return null;
    for (const a of l.parts) {
      const u = [...a.matchAll(/\.((?:\\.|[\w-])+)/g)].map((i) => vt(i[1]));
      if (u.length === 1 && !/(^|[^\\])#/.test(a) && m.classList.contains(u[0]))
        try {
          if (m.matches(a)) return u[0];
        } catch {
        }
    }
    return null;
  }
  function p(m, l) {
    let a = m;
    for (; a; ) {
      const u = f(a, l), i = (u == null ? void 0 : u.text) ?? null;
      if (u && i !== "inherit") {
        const c = y(a, u.entry);
        if (c) return c;
        const v = /^var\(\s*--([\w-]+)\s*(?:,[^)]*)?\)$/.exec(i);
        return v ? v[1] : null;
      }
      if (!Re.has(l) && i !== "inherit") return null;
      a = a.parentElement;
    }
    return null;
  }
  return { lookup: p, destroy: () => b == null ? void 0 : b.disconnect() };
}
const rt = { left: 20, bottom: 20, aboveButtons: 124 };
function Nt(t, e, n, o = 8) {
  if (t.right - t.left === 0 && t.bottom - t.top === 0) return { x: rt.left, y: n.h - rt.bottom - e.h, docked: !0 };
  const r = Math.max(o, Math.min(t.left, n.w - e.w - o));
  if (t.bottom + o + e.h <= n.h) return { x: r, y: t.bottom + o, docked: !1 };
  if (t.top - o - e.h >= 0) return { x: r, y: t.top - o - e.h, docked: !1 };
  const s = Math.max(o, Math.min(t.top, n.h - e.h - o));
  if (t.right + o + e.w <= n.w) return { x: t.right + o, y: s, docked: !1 };
  if (t.left - o - e.w >= 0) return { x: t.left - o - e.w, y: s, docked: !1 };
  const b = [
    { x: rt.left, y: n.h - rt.bottom - e.h },
    { x: n.w - e.w - o, y: Math.max(o, n.h - e.h - rt.aboveButtons) },
    { x: n.w - e.w - o, y: o },
    { x: o, y: o }
  ], d = (y) => Math.max(0, Math.min(y.x + e.w, t.right) - Math.max(y.x, t.left)) * Math.max(0, Math.min(y.y + e.h, t.bottom) - Math.max(y.y, t.top));
  return { ...b.reduce((y, p) => d(p) < d(y) ? p : y), docked: !0 };
}
const Ke = "data:font/woff2;base64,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", At = '"redlines-mono"', Rt = "redlines-font";
function Fe() {
  if (typeof document > "u" || document.getElementById(Rt)) return () => {
  };
  const t = document.createElement("style");
  return t.id = Rt, t.textContent = `@font-face { font-family: ${At}; src: url(${Ke}) format('woff2'); font-weight: 100 900; font-display: swap; }`, document.head.append(t), () => t.remove();
}
const Ve = `
  .panel {
    position: fixed; z-index: ${Mt.panels}; pointer-events: auto; width: max-content; min-width: 294px; max-width: min(384px, calc(100vw - 40px)); max-height: 70vh; overflow: auto;
    background: #121214; color: #E4E4E7; border-radius: 12px; padding-bottom: 4px;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 24px 48px -16px rgba(0,0,0,.7);
    /* One shared set of columns: labels are at least 114px and grow to fit the longest label shown. */
    display: grid; grid-template-columns: minmax(114px, max-content) minmax(0, 1fr); align-content: start;
    font: 400 13px/1 ${At}, ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums;
  }
  .panel.docked { pointer-events: none; }
  .head, .band, .foot { grid-column: 1 / -1; }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 12px 14px; }
  .name { color: #8B8B94; }
  .band { height: 32px; display: flex; align-items: center; padding: 0 14px; background: #252322;
          color: #fff; font-weight: 400; }
  .row { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; border-top: 1px solid #222226; }
  .band + .row { border-top: 0; }
  .row > * { padding: 9.5px 14px; min-width: 0; }
  .label { color: #8B8B94; border-right: 1px solid #222226; white-space: nowrap; }
  /* If a name and its value don't both fit, the value moves under the name (names aren't cut off). */
  .value { display: flex; flex-wrap: wrap; column-gap: 6px; row-gap: 4px; align-items: center; min-width: 0; white-space: nowrap; line-height: 1.3; margin: -2px 0; }
  /* Last resort: a name longer than the whole column shortens with "…". */
  .token { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .bracket { flex: none; color: #8B8B94; }
  /* Padding/margin: one group per direction, 20px apart; groups that are 0 are left out. */
  /* If both groups don't fit on one line, the second one moves to its own line. */
  /* If one group has two lines, the other lines up with its first line. */
  .axes { display: flex; flex-wrap: wrap; align-items: flex-start; column-gap: 20px; row-gap: 8px; min-width: 0; }
  .axis { display: inline-flex; align-items: center; column-gap: 6px; min-width: 0; }
  .axis svg { flex: none; margin: -2px; } /* 16px icon around a 12px box: take up only the box */
  .axis.split { align-items: flex-start; }
  .axis.split svg { margin-top: .5px; } /* line up with the first line */
  .sides { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .side { display: flex; column-gap: 6px; min-width: 0; }
  /* A shadow with several layers: the name, then a small table with one line per layer. */
  .stack { flex-direction: column; align-items: flex-start; gap: 8px; }
  .layers { border-collapse: collapse; font-size: 12px; }
  .layers th { padding: 0 12px 4px 0; color: #8B8B94; font-weight: 400; text-align: left; }
  .layers td { padding: 2px 12px 2px 0; white-space: nowrap; }
  .layers th:last-child, .layers td:last-child { padding-right: 0; }
  .foot { display: none; } /* Pin shortcut hidden for now, as in design 1.2 */
  .foot .keyname { margin-right: 8px; }
  kbd { font-family: inherit; font-weight: 500; font-size: 10px; line-height: 1; min-width: 20px; height: 20px; padding: 0 5px; margin-left: 4px; border-radius: 4px;
        display: inline-flex; align-items: center; justify-content: center; background: rgba(255,255,255,.07); color: #A1A1AA; }
  kbd.opt { font-size: 14px; }
`, tt = (t) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2" stroke="#8B8B94"/><path d="${t}" stroke="#8B8B94" stroke-linecap="round"/></svg>`, Ie = {
  y: tt("M4.5 4.5H11.5M4.5 11.5H11.5"),
  x: tt("M4.5 4.5V11.5M11.5 4.5V11.5"),
  top: tt("M4.5 4.5H11.5"),
  bottom: tt("M4.5 11.5H11.5"),
  left: tt("M4.5 4.5V11.5"),
  right: tt("M11.5 4.5V11.5")
}, q = {
  wide: "M13.5 6C13.5 5.17157 12.8284 4.5 12 4.5H4C3.17157 4.5 2.5 5.17157 2.5 6V10C2.5 10.8284 3.17157 11.5 4 11.5H12C12.8284 11.5 13.5 10.8284 13.5 10V6ZM14.5 10C14.5 11.3807 13.3807 12.5 12 12.5H4C2.61929 12.5 1.5 11.3807 1.5 10V6C1.5 4.61929 2.61929 3.5 4 3.5H12C13.3807 3.5 14.5 4.61929 14.5 6V10Z",
  tall: "M6 2.5C5.17157 2.5 4.5 3.17157 4.5 4L4.5 12C4.5 12.8284 5.17157 13.5 6 13.5L10 13.5C10.8284 13.5 11.5 12.8284 11.5 12L11.5 4C11.5 3.17157 10.8284 2.5 10 2.5L6 2.5ZM10 1.5C11.3807 1.5 12.5 2.61929 12.5 4L12.5 12C12.5 13.3807 11.3807 14.5 10 14.5L6 14.5C4.61929 14.5 3.5 13.3807 3.5 12L3.5 4C3.5 2.61929 4.61929 1.5 6 1.5L10 1.5Z",
  top: "M14 1.5C14.2761 1.5 14.5 1.72386 14.5 2C14.5 2.27614 14.2761 2.5 14 2.5H2C1.72386 2.5 1.5 2.27614 1.5 2C1.5 1.72386 1.72386 1.5 2 1.5H14Z",
  bottom: "M14 13.5C14.2761 13.5 14.5 13.7239 14.5 14C14.5 14.2761 14.2761 14.5 14 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14C1.5 13.7239 1.72386 13.5 2 13.5H14Z",
  left: "M1.5 2C1.5 1.72386 1.72386 1.5 2 1.5C2.27614 1.5 2.5 1.72386 2.5 2L2.5 14C2.5 14.2761 2.27614 14.5 2 14.5C1.72386 14.5 1.5 14.2761 1.5 14L1.5 2Z",
  right: "M13.5 2C13.5 1.72386 13.7239 1.5 14 1.5C14.2761 1.5 14.5 1.72386 14.5 2L14.5 14C14.5 14.2761 14.2761 14.5 14 14.5C13.7239 14.5 13.5 14.2761 13.5 14L13.5 2Z"
}, et = (...t) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">${t.map((e) => `<path d="${e}" fill="#8B8B94"/>`).join("")}</svg>`, Te = {
  y: et(q.wide, q.top, q.bottom),
  x: et(q.left, q.tall, q.right),
  top: et(q.wide, q.top),
  bottom: et(q.wide, q.bottom),
  left: et(q.left, q.tall),
  right: et(q.tall, q.right)
}, Gt = () => typeof navigator < "u" && /Mac|iPhone|iPad/.test(navigator.userAgent), V = (t) => t.replace(/[&<>"]/g, (e) => `&#${e.charCodeAt(0)};`);
function Ze(t) {
  const e = t.trim().split(/\s+/), n = e.find((r) => r.startsWith("#")) ?? "", o = e.filter((r) => /^-?[\d.]+(px)?$/.test(r)).map((r) => r.replace(/px$/, ""));
  for (; o.length < 4; ) o.push("0");
  return [...o.slice(0, 4), st(n) + (e.includes("inset") ? " inset" : "")];
}
function Ge(t) {
  const e = ["X", "Y", "Blur", "Spread", "Color"].map((o) => `<th>${o}</th>`).join(""), n = t.map((o) => `<tr>${Ze(o).map((r) => `<td>${V(r)}</td>`).join("")}</tr>`).join("");
  return `<table class="layers"><tr>${e}</tr>${n}</table>`;
}
const Qt = (t, e) => t === e ? `${t}` : `${t}, ${e}`, Ye = (t, e) => t && e ? t === e ? t : `${t}, ${e}` : t ?? e ?? "";
function Je(t, e, n) {
  const [o, r, s, b] = t, d = n === "Padding" ? Ie : Te, f = (m, l) => `<span class="token">${V(m)}</span><span class="bracket">(${l})</span>`, y = (m, l, a, u, i, c, v) => {
    if (!a) return `<span class="axis">${c}${u ? f(u, l) : l}</span>`;
    if (!l) return `<span class="axis">${v}${i ? f(i, a) : a}</span>`;
    if (u && i && u !== i) return `<span class="axis split">${m}<span class="sides"><span class="side">${f(u, l)}</span><span class="side">${f(i, a)}</span></span></span>`;
    const L = Ye(u, i);
    return `<span class="axis">${m}${L ? f(L, Qt(l, a)) : Qt(l, a)}</span>`;
  };
  return `<span class="value"><span class="axes">${[
    !o && !s ? "" : y(d.y, o, s, e[0], e[2], d.top, d.bottom),
    !b && !r ? "" : y(d.x, b, r, e[3], e[1], d.left, d.right)
  ].join("")}</span></span>`;
}
const qt = (t) => t.label === "Padding" || t.label === "Margin";
function Oe(t) {
  const e = t.label === "Shadow" ? t.value.split(/,\s*(?=#)/) : [];
  return e.length > 1 ? `<span class="value stack">${t.token ? `<span class="token">${V(t.token)}</span>` : ""}${Ge(e)}</span>` : `<span class="value">${t.token ? `<span class="token">${V(t.token)}</span><span class="bracket">(${V(t.value)})</span>` : V(t.value)}</span>`;
}
function Xe(t, e) {
  const n = document.createElement("style");
  n.textContent = Ve;
  const o = document.createElement("div");
  o.className = "panel", o.hidden = !0, t.append(n, o);
  const r = Fe();
  let s = null, b = null;
  const d = De();
  o.addEventListener("pointerenter", () => e.set({ panelHover: !0 })), o.addEventListener("pointerleave", () => e.set({ panelHover: !1 }));
  for (const p of ["pointerdown", "mousedown", "mouseup", "click"]) o.addEventListener(p, (m) => m.stopPropagation());
  function f(p, m) {
    const [l, ...a] = Be(p, getComputedStyle(p), m, (c) => d.lookup(p, c)), u = l.rows[0], i = Gt() ? '<kbd class="opt">⌥</kbd>' : "<kbd>Alt</kbd>";
    o.innerHTML = `<div class="head"><span class="tag">${V(u.value)}</span>${u.note ? `<span class="name">${V(u.note)}</span>` : ""}</div>` + a.map((c) => ({ ...c, rows: c.rows.filter((v) => !(qt(v) && v.value === "0")) })).filter((c) => c.rows.length > 0).map(
      (c, v, L) => (
        // Temporary: with only one section, skip its title
        (L.length > 1 ? `<div class="band">${c.title}</div>` : "") + c.rows.map((k) => {
          const h = qt(k) ? Je(k.sides ?? Array(4).fill(Number(k.value)), k.sideNames ?? Array(4).fill(k.token), k.label) : Oe(k);
          return `<div class="row"><span class="label">${k.label}</span>${h}</div>`;
        }).join("")
      )
    ).join("") + `<div class="foot"><span class="keyname">Pin</span>${i}<kbd>P</kbd></div>`;
  }
  function y(p) {
    const m = getComputedStyle(p, "::backdrop").getPropertyValue("background-color"), l = Array.from(p.classList).find((i) => /(^|:)backdrop:bg-/.test(i)), a = st(it(m)), u = l ? `<span class="value"><span class="token">${V(l)}</span><span class="bracket">(${V(a)})</span></span>` : `<span class="value">${V(a)}</span>`;
    o.innerHTML = `<div class="head"><span class="tag">dialog::backdrop</span><span class="name">Dialog backdrop</span></div><div class="band">Appearance</div><div class="row"><span class="label">Background</span>${u}</div>`;
  }
  return {
    /** Mouse on a dialog's dark backdrop. */
    backdrop(p, m) {
      if (!m) return this.update(null, null, !1);
      b !== p && (y(p), b = p, s = null), o.hidden = !1;
      const { x: l, y: a, docked: u } = Nt({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }, { w: o.offsetWidth, h: o.offsetHeight }, { w: innerWidth, h: innerHeight }, 30);
      o.classList.toggle("docked", u), o.style.left = `${l}px`, o.style.top = `${a}px`;
    },
    /** Called once per frame with the hovered element and its box (or null). */
    update(p, m, l) {
      if (!l || !p || !m) {
        o.hidden = !0, s = null, b = null, e.get().panelHover && e.set({ panelHover: !1 });
        return;
      }
      p !== s && (f(p, m), s = p, b = null), o.hidden = !1;
      const { x: a, y: u, docked: i } = Nt(m, { w: o.offsetWidth, h: o.offsetHeight }, { w: innerWidth, h: innerHeight }, 30);
      o.classList.toggle("docked", i), o.style.left = `${a}px`, o.style.top = `${u}px`;
    },
    destroy() {
      d.destroy(), r(), o.remove(), n.remove();
    }
  };
}
const Ue = ["[data-agentation-portal]", "agentation-toolbar"];
function je(t, e, n, o) {
  for (const r of document.elementsFromPoint(t, e))
    if (!(r === n || n.contains(r)) && !o.some((s) => r.closest(s))) {
      if (r.tagName === "DIALOG") {
        const s = r.getBoundingClientRect();
        if (t < s.left || t > s.right || e < s.top || e > s.bottom) return null;
      }
      return r;
    }
  return null;
}
function $e(t, e, n, o) {
  for (const r of document.elementsFromPoint(t, e)) {
    if (r === n || n.contains(r) || o.some((b) => r.closest(b))) continue;
    if (r.tagName !== "DIALOG") return null;
    const s = r.getBoundingClientRect();
    return t < s.left || t > s.right || e < s.top || e > s.bottom ? r : null;
  }
  return null;
}
function _e(t, e) {
  let n = t;
  for (let o = 0; o < e && n !== document.body && n.parentElement; o++) n = n.parentElement;
  return n;
}
function tn(t) {
  let e = 0;
  for (let n = t; n !== document.body && n.parentElement; n = n.parentElement) e++;
  return e;
}
function en(t, e, n) {
  const o = be(t.shadow), r = Xe(t.shadow, e);
  let s = -1, b = -1, d = null, f = null, y = null;
  const p = new ResizeObserver(() => l.schedule()), l = te(() => {
    const k = e.get();
    if (!k.active)
      return d = null, t.layerFor(null), r.update(null, null, !1), o.clear();
    if (!k.panelHover) {
      const x = s < 0 || k.buttonHover ? null : je(s, b, t.host, n);
      let w = k.depth;
      x !== d && (d = x, w = 0), d && (w = Math.min(w, tn(d)));
      const E = d ? _e(d, w) : null, S = !x && s >= 0 && !k.buttonHover ? $e(s, b, t.host, n) : null;
      (E !== k.hovered || w !== k.depth || S !== k.backdrop) && e.set({ hovered: E, depth: w, backdrop: S });
    }
    const { hovered: h, pinned: A } = e.get();
    t.layerFor(h), (h !== f || A !== y) && (p.disconnect(), h && p.observe(h), A && p.observe(A), f = h, y = A);
    const g = e.get();
    if (Kt(jt()) || Ut())
      return r.update(null, null, !1), o.clear();
    if (o.render(g), !g.hovered && g.backdrop) {
      r.backdrop(g.backdrop, g.showPanel && !g.altHeld && !lt(g));
      return;
    }
    const M = g.hovered, P = M != null && M.isConnected ? M.getBoundingClientRect() : null;
    r.update(M, P && { left: P.left, top: P.top, right: P.right, bottom: P.bottom }, g.active && g.showPanel && !g.altHeld && !lt(g));
  }), a = (k) => {
    s = k.clientX, b = k.clientY;
    const h = e.get();
    (h.buttonHover || h.panelHover) && !k.composedPath().includes(t.host) && e.set({ buttonHover: !1, panelHover: !1 }), l.schedule();
  }, u = () => {
    s = b = -1, l.schedule();
  }, i = () => l.schedule();
  let c;
  const v = () => {
    l.schedule(), clearTimeout(c), c = Et(i, 100);
  };
  window.addEventListener("pointermove", a, { passive: !0 }), document.documentElement.addEventListener("pointerleave", u), window.addEventListener("scroll", v, { capture: !0, passive: !0 }), window.addEventListener("resize", i), window.addEventListener("focusin", i, !0), window.addEventListener("focusout", i, !0);
  const L = e.subscribe(i);
  return {
    destroy() {
      window.removeEventListener("pointermove", a), document.documentElement.removeEventListener("pointerleave", u), window.removeEventListener("scroll", v, !0), clearTimeout(c), window.removeEventListener("resize", i), window.removeEventListener("focusin", i, !0), window.removeEventListener("focusout", i, !0), L(), p.disconnect(), l.destroy(), o.destroy(), r.destroy();
    }
  };
}
const W = 44, ct = 24, I = 8, Yt = 24, nn = 60, on = 500, dt = (t, e, n = 0) => ({
  x: Math.min(Math.max(n, t.x), Math.max(n, e.w - W - n)),
  y: Math.min(Math.max(n, t.y), Math.max(n, e.h - W - n))
});
function rn(t, e) {
  const n = t.top - I - W;
  return dt({ x: t.right - W, y: n >= I ? n : t.bottom + I }, e);
}
function sn(t, e) {
  const n = e.w - t.x - W, o = e.h - t.y - W;
  return { ...t.x <= n ? { left: t.x } : { right: n }, ...t.y <= o ? { top: t.y } : { bottom: o } };
}
function an(t, e) {
  return dt({ x: t.left ?? e.w - W - (t.right ?? ct), y: t.top ?? e.h - W - (t.bottom ?? ct) }, e, Yt);
}
function zt() {
  var e, n;
  const t = "[data-agentation-toolbar], [data-feedback-toolbar]:not(redlines-root)";
  return ((n = (e = document.querySelector("agentation-toolbar")) == null ? void 0 : e.shadowRoot) == null ? void 0 : n.querySelector(t)) ?? document.querySelector(t);
}
function bt(t, e, n) {
  var o, r, s;
  for (let b of ((o = document.elementsFromPoint) == null ? void 0 : o.call(document, t, e)) ?? [])
    if (b !== n) {
      for (let d = (r = b.shadowRoot) == null ? void 0 : r.elementFromPoint(t, e); d && d !== b; d = (s = b.shadowRoot) == null ? void 0 : s.elementFromPoint(t, e)) b = d;
      for (let d = b; d; d = d.parentElement ?? (d.getRootNode().host || null)) {
        if (getComputedStyle(d).position !== "fixed") continue;
        const f = d.getBoundingClientRect();
        if (f.width && f.width <= 360 && f.height <= 160) return f;
        break;
      }
    }
  return null;
}
function ln(t, e, n, o) {
  const r = () => ({ w: innerWidth, h: innerHeight });
  let s = Lt().spot ?? null, b = { x: 0, y: 0 }, d = null, f = !1, y = 0, p = 0;
  function m() {
    const w = r(), E = { x: w.w - ct - W, y: w.h - ct - W };
    for (let S = 0; S < 4; S++) {
      const B = bt(E.x + W / 2, E.y + W / 2, n) ?? bt(E.x + W / 2, E.y + W - 2, n) ?? bt(E.x + W / 2, E.y + 2, n);
      if (!B || B.top - I - W < 0) break;
      E.y = B.top - I - W;
    }
    return dt(E, w);
  }
  function l() {
    const w = zt(), E = w == null ? void 0 : w.getBoundingClientRect();
    return !w || !(E != null && E.height) ? m() : rn(E, r());
  }
  function a(w) {
    b = w, t.style.left = `${w.x}px`, t.style.top = `${w.y}px`, o.onPlace(w);
  }
  function u() {
    d || a(s ? an(s, r()) : l());
  }
  const i = () => {
    A(), u(), y = performance.now() < p ? xt(i) : 0;
  }, c = () => {
    p = performance.now() + on, y || (y = xt(i));
  }, v = new MutationObserver(c), L = new MutationObserver(c);
  let k = null, h = null;
  function A() {
    var E;
    document.body !== k && (v.disconnect(), v.observe(document.documentElement, { childList: !0 }), k = document.body, k && v.observe(k, { childList: !0 }));
    const w = ((E = document.querySelector("agentation-toolbar")) == null ? void 0 : E.shadowRoot) ?? zt();
    w !== h && (L.disconnect(), h = w, h && L.observe(h, { childList: !0, subtree: !0, attributes: !0, attributeFilter: ["style", "class", "aria-hidden"] }));
  }
  const g = (w) => {
    w.button === 0 && (d = { x: w.clientX, y: w.clientY, from: b }, f = !1);
  }, M = (w) => {
    var z;
    if (!d) return;
    const E = w.clientX - d.x, S = w.clientY - d.y;
    if (!f && Math.hypot(E, S) < 4) return;
    f || (z = e.setPointerCapture) == null || z.call(e, w.pointerId), f = !0, t.classList.add("dragging");
    const B = r(), R = dt({ x: d.from.x + E, y: d.from.y + S }, B, Yt), K = o.reach();
    a({ x: Math.max(K.left, Math.min(R.x, B.w - W - K.right)), y: R.y });
  }, P = () => {
    if (d) {
      if (d = null, t.classList.remove("dragging"), f) {
        const w = l();
        s = Math.hypot(b.x - w.x, b.y - w.y) <= nn ? null : sn(b, r()), Ct({ spot: s });
      }
      c();
    }
  };
  e.addEventListener("pointerdown", g), window.addEventListener("pointermove", M, !0), window.addEventListener("pointerup", P, !0), window.addEventListener("pointercancel", P, !0), window.addEventListener("resize", c), window.addEventListener("load", c);
  const x = [1e3, 3e3].map((w) => Et(c, w));
  return A(), u(), {
    /** Was the last press a drag? Asking clears it. */
    wasDragged() {
      const w = f;
      return f = !1, w;
    },
    destroy() {
      cancelAnimationFrame(y), x.forEach(clearTimeout), v.disconnect(), L.disconnect(), window.removeEventListener("pointermove", M, !0), window.removeEventListener("pointerup", P, !0), window.removeEventListener("pointercancel", P, !0), window.removeEventListener("resize", c), window.removeEventListener("load", c);
    }
  };
}
const at = 136, kt = 312, Ht = 350, wt = `${At}, ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace`, cn = `
  .ui { position: fixed; z-index: ${Mt.panels}; width: ${W}px; height: ${W}px; color: #F5F5F5; font: 400 13px/18px ${wt}; }
  .ui button { font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0; cursor: pointer; }
  .ui button:focus-visible { outline: 2px solid #60A5FA; outline-offset: -2px; }
  .ui svg { display: block; flex: none; }
  .bar, .settings, .tip { background: #000; box-shadow: 0 0 0 1px rgba(255,255,255,.1), 0 8px 24px -6px rgba(0,0,0,.4); pointer-events: auto; }

  /* Closed, the bar is just the round button; open, it widens and the other buttons appear. */
  .bar { position: absolute; top: 0; width: ${W}px; height: ${W}px; border-radius: ${W / 2}px; overflow: hidden; touch-action: none; transition: width .26s cubic-bezier(.23,1,.32,1), background .15s; }
  .ui.right .bar { right: 0; } .ui.left .bar { left: 0; }
  .ui.on .bar { width: ${at}px; }
  .ui:not(.on) .bar:hover { background: #2A2A2A; } /* closed: the whole button reacts */
  .bar > * { position: absolute; }
  .bar button { display: grid; place-items: center; border-radius: 50%; transition: background .15s, transform .16s cubic-bezier(.23,1,.32,1); }
  .ui .inspect { right: 0; top: 0; width: ${W}px; height: ${W}px; }
  .styles, .shortcuts, .close { top: 6px; width: 32px; height: 32px; } .styles { left: 6px; } .shortcuts { left: 46px; } .close { left: 98px; }
  .ui.on .bar button:hover { background: #3A3A3A; }
  .styles[aria-pressed="true"], .ui.open .shortcuts { background: #3A3A3A; }
  .ui.on .bar .styles.paused { opacity: .4; }
  .ui.on .bar button:active { transform: scale(.9); } .ui:not(.on) .bar:active { transform: scale(.94); }
  .divider { left: 88px; top: 12px; width: 1px; height: 20px; background: #525252; }
  /* Opening and closing: the buttons stay pinned to the edge the bar grows from, so the bar uncovers them instead of
     sliding them in. They blur and fade in step with the bar (same length and curve), and the round button's icon
     cross-fades with the × in the same spot. */
  .ui.right .styles { left: auto; right: 98px; } .ui.right .shortcuts { left: auto; right: 58px; } .ui.right .close { left: auto; right: 6px; } .ui.right .divider { left: auto; right: 47px; }
  .bar > :is(.inspect, .styles, .shortcuts, .close, .divider) { transition: opacity .26s cubic-bezier(.23,1,.32,1), filter .26s cubic-bezier(.23,1,.32,1), transform .26s cubic-bezier(.23,1,.32,1), background .15s; }
  .ui:not(.on) :is(.styles, .shortcuts, .close, .divider), .ui.on .inspect { opacity: 0; filter: blur(3px); transform: scale(.9); pointer-events: none; }
  .ui.dragging .bar, .ui.dragging .bar button { cursor: grabbing; }

  .settings { position: absolute; width: ${kt}px; border-radius: 16px; overflow: hidden; opacity: 0; visibility: hidden; transform: scale(.93);
              transition: opacity .14s cubic-bezier(.23,1,.32,1), transform .14s cubic-bezier(.23,1,.32,1), visibility 0s .14s; }
  .ui.open .settings { opacity: 1; visibility: visible; transform: none; transition-duration: .2s, .2s, 0s; transition-delay: 0s; }
  .ui.up .settings, .ui.up .tip { bottom: calc(100% + ${I}px); } .ui.down .settings, .ui.down .tip { top: calc(100% + ${I}px); }
  .keys { padding: 14px 16px 11px; }
  .keys .title { margin-bottom: 6px; color: #fff; }
  .key { display: flex; align-items: center; gap: 4px; height: 30px; color: #8B8B94; } /* labels: the same grey as in the properties panel */
  .key > :first-child { flex: 1; }
  .version { display: flex; align-items: center; height: 44px; padding: 0 16px; border-top: 1px solid #262626; color: #8B8B94; }
  .version code { margin-left: auto; font: 500 12px/1 ${wt}; color: #8B8B94; }
  .hold { font-size: 12px; color: #8B8B94; margin-right: 4px; }
  .ui kbd { all: unset; box-sizing: border-box; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 5px; text-align: center; font: 500 12px/20px ${wt}; background: #262626; color: #E5E5E5; }
  .ui kbd.sym { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; } /* ⌥ and ⇧ are too small in the mono font */

  .tip { pointer-events: none; position: absolute; display: flex; align-items: center; gap: 4px; height: 30px; padding: 0 9px; border-radius: 8px; background: #000; color: #E4E4E7; font-size: 12px; white-space: nowrap; pointer-events: none;
         opacity: 0; transform: scale(.97); transform-origin: 50% 100%; transition: opacity .125s cubic-bezier(.23,1,.32,1), transform .125s cubic-bezier(.23,1,.32,1); }
  .tip.show { opacity: 1; transform: none; } .tip.instant { transition-duration: 0s; } .ui.open .tip, .ui.dragging .tip { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { .ui *, .ui *::after { transition: none; } }
`, dn = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="4" width="8" height="16" rx="1.77778" stroke-width="1.5" stroke="currentColor"/><path d="M20 4H16" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M20 20H16" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><line x1="4.75" y1="8.58203" x2="6.80556" y2="8.58203" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="4.75" y1="12.1406" x2="6.80556" y2="12.1406" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="4.75" y1="15.6953" x2="6.80556" y2="15.6953" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="18.0508" y1="4.75" x2="18.0508" y2="19.25" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/></svg>', un = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><line x1="4.25" y1="15.75" x2="4.25" y2="19.25" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="19.25" y1="15.75" x2="19.25" y2="19.25" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="4" y1="17.75" x2="18.5" y2="17.75" stroke-width="1.5" stroke="currentColor"/><rect x="13.4902" y="6.29297" width="5.75987" height="5.75987" rx="0.822839" stroke-width="1.5" stroke="currentColor"/><path d="M7.30957 5.39648C7.56774 5.41247 7.81053 5.55866 7.93457 5.80664L10.9209 11.7793C11.1059 12.1497 10.9562 12.5999 10.5859 12.7852C10.2156 12.9703 9.76546 12.8204 9.58008 12.4502L8.85547 11.001H5.82812C5.77061 11.001 5.71493 10.9927 5.66113 10.9805L4.92676 12.4502C4.74145 12.8204 4.29127 12.9703 3.9209 12.7852C3.5505 12.6 3.39992 12.1497 3.58496 11.7793L6.57129 5.80664C6.69507 5.55908 6.93767 5.41297 7.19531 5.39648C7.21457 5.39471 7.23372 5.39481 7.25293 5.39453C7.27182 5.39479 7.29064 5.39478 7.30957 5.39648ZM6.40137 9.50098H8.10547L7.25293 7.79688L6.40137 9.50098Z" fill="currentColor"/></svg>', pn = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6.60156" width="18" height="10.8" rx="1.8" stroke-width="1.5" stroke="currentColor"/><line x1="8.25" y1="13.9492" x2="15.75" y2="13.9492" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><circle cx="6.30078" cy="10.3008" r="1" fill="currentColor"/><circle cx="10.1016" cy="10.3008" r="1" fill="currentColor"/><circle cx="13.9004" cy="10.3008" r="1" fill="currentColor"/><circle cx="17.7012" cy="10.3008" r="1" fill="currentColor"/></svg>', hn = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M17 7L7 17" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M7 7L17 17" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></svg>';
function nt(t) {
  return { BracketLeft: "[", BracketRight: "]", Escape: "Esc" }[t] ?? t.replace(/^(Key|Digit)/, "");
}
function fn(t, e, n) {
  const o = { ...Dt, ...n }, r = (...C) => C.map((N) => `<kbd${/[⌥⇧]/.test(N) ? ' class="sym"' : ""}>${N}</kbd>`).join(""), [s, b] = Gt() ? ["⌥", "⇧"] : ["Alt", "Shift"], d = r(s, nt(o.toggle)), f = '<span class="hold">hold</span>', y = [
    ["Redlines on/off", d],
    ["Styles on/off", r(s, nt(o.styles))],
    ["Distance to parent", `${f}${r(s)}`],
    ["Distance to siblings", `${f}${r(s, b)}`],
    ["Pin/unpin element", r(s, nt(o.pin))],
    ["Parent element", r(nt(o.parent))],
    ["Child element", r(nt(o.child))]
  ], p = document.createElement("style");
  p.textContent = cn;
  const m = document.createElement("div");
  m.className = "ui", m.innerHTML = `
    <div class="bar">
      <button class="inspect" type="button" aria-label="Turn on redlines">${dn}</button>
      <button class="styles" type="button" aria-label="Styles">${un}</button>
      <button class="shortcuts" type="button" aria-label="Shortcuts">${pn}</button>
      <span class="divider"></span>
      <button class="close" type="button" aria-label="Turn off redlines">${hn}</button>
    </div>
    <div class="tip"></div>
    <div class="settings">
      <div class="keys">
        <div class="title">Shortcuts</div>
        ${y.map(([C, N]) => `<div class="key"><span>${C}</span>${N}</div>`).join("")}
      </div>
      <div class="version"><span>Version</span><code>v0.1.1</code></div>
    </div>`, t.append(p, m);
  const l = (C) => m.querySelector(C), [a, u, i, c, v, L, k] = [".bar", ".inspect", ".styles", ".shortcuts", ".close", ".settings", ".tip"].map(l);
  let h = !1;
  const A = () => {
    const C = e.get();
    C.active || (h = !1), m.classList.toggle("on", C.active), m.classList.toggle("open", h), c.setAttribute("aria-expanded", String(h));
    for (const N of [i, c, v]) N.toggleAttribute("inert", !C.active);
    u.toggleAttribute("inert", C.active), i.setAttribute("aria-pressed", String(C.showPanel)), i.classList.toggle("paused", C.showPanel && lt(C));
  }, g = (C) => {
    h = C, A();
  };
  let M = "right";
  const P = () => e.get().active ? at - W : 0, x = ln(m, a, t.host, {
    reach: () => ({ left: M === "right" ? P() : 0, right: M === "left" ? P() : 0 }),
    onPlace({ x: C, y: N }) {
      const D = M === "right" ? C + W >= at : C + at <= innerWidth;
      (!e.get().active || !D) && (M = C + W / 2 > innerWidth / 2 ? "right" : "left"), m.classList.toggle("right", M === "right"), m.classList.toggle("left", M === "left"), m.classList.toggle("up", N >= Ht), m.classList.toggle("down", N < Ht);
      const G = M === "right" ? C + W - kt : C;
      L.style.left = `${Math.max(I, Math.min(G, innerWidth - kt - I)) - C}px`;
    }
  });
  a.addEventListener("click", (C) => {
    if (x.wasDragged()) return;
    const N = (D) => D.contains(C.target);
    if (!e.get().active) e.set(yt(e.get()));
    else if (N(c)) g(!h);
    else if (N(i)) {
      const D = !e.get().showPanel;
      e.set({ showPanel: D }), Ct({ panel: D });
    } else N(v) && (e.set(yt(e.get())), t.activeElement && u.focus());
  }), a.addEventListener("mousedown", (C) => C.preventDefault());
  const w = /* @__PURE__ */ new Map([[u, `Redlines ${d}`], [i, `Styles ${r(s, nt(o.styles))}`], [c, "Shortcuts"], [v, "Close"]]);
  let E = null, S = 0, B = -1e9;
  const R = (C) => {
    if (C === E) return;
    clearTimeout(S);
    const N = performance.now() - B < 300 || k.classList.contains("show");
    if (k.classList.remove("show"), E = C, !C) return;
    const D = () => {
      k.innerHTML = w.get(C);
      const G = C.getBoundingClientRect(), T = m.getBoundingClientRect();
      k.style.left = `${Math.max(I - T.left, Math.min(G.left + G.width / 2 - k.offsetWidth / 2 - T.left, innerWidth - I - k.offsetWidth - T.left))}px`, k.classList.toggle("instant", N), k.classList.add("show"), B = performance.now();
    };
    N ? D() : S = Number(Et(D, 400));
  };
  a.addEventListener("pointerover", (C) => {
    const N = C.target.closest("button");
    R(e.get().active ? N && N !== u ? N : null : u);
  }), a.addEventListener("pointerleave", () => {
    R(null), B = performance.now();
  }), a.addEventListener("pointerdown", () => {
    R(null), B = -1e9;
  }), m.addEventListener("pointerenter", () => e.set({ buttonHover: !0 })), m.addEventListener("pointerleave", () => e.set({ buttonHover: !1 }));
  for (const C of ["pointerdown", "mousedown", "mouseup", "click"]) m.addEventListener(C, (N) => N.stopPropagation());
  const K = (C) => h && !C.composedPath().includes(m) && g(!1), z = (C) => {
    !h || C.code !== "Escape" || (C.preventDefault(), C.stopImmediatePropagation(), t.activeElement && c.focus(), g(!1));
  };
  window.addEventListener("pointerdown", K, !0), window.addEventListener("keydown", z, !0);
  const Q = e.subscribe(A);
  return A(), {
    destroy() {
      Q(), x.destroy(), window.removeEventListener("pointerdown", K, !0), window.removeEventListener("keydown", z, !0), m.remove(), p.remove();
    }
  };
}
function mn(t = {}) {
  if (!Ot(location.hostname, t)) return { destroy() {
  } };
  const e = $t({ ...Ft(), showPanel: Lt().panel !== !1 }), n = re(), o = _t(e, t.shortcuts), r = en(n, e, [...Ue, ...t.ignore ?? []]), s = fn(n.shadow, e, t.shortcuts);
  return {
    destroy() {
      r.destroy(), o(), s.destroy(), n.destroy();
    }
  };
}
return mn;
})();
