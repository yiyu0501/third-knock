// 暫停選單：設定、操作手冊、房子地圖、選關卡、關於遊戲、重來、回到標題。標題畫面也用同一套。
import { SET, put, reset } from './settings.js';
import { enOn, setEn } from './lang.js';
import { chalk, icon, lettering } from './chalk.js';
import { houseMap } from './map.js';

const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text) o.textContent = text; return o; };
/** 會改變進度的按鈕要按兩次，第二次才真的做 */
const twice = (b, warn, f) => { let armed = 0; const text = b.textContent; b.onclick = () => { if (armed) return f(); armed = setTimeout(() => { armed = 0; b.textContent = text; }, 4000); b.textContent = warn; }; };
const HELP = { mouse: [['走路', 'W A S D、方向鍵，或拖左下角的搖桿'], ['轉頭', '按住滑鼠拖'], ['拿起、打開、使用', '點一下，或按 E'], ['放大看', '按 F，或按放大鏡。再按一次放下'], ['蹲下', '按 C，或按眼睛'], ['筆記和規則', '按 N'], ['往後退、暫停', '按 Esc'], ['接手把', '左邊走路，右邊轉頭，A 拿，X 看，B 蹲下']],
  touch: [['走路', '左下角的搖桿'], ['轉頭', '手指在畫面上滑，滑過東西也不會碰到'], ['打開、使用', '點一下那樣東西'], ['拿起來', '按住不放，等圈圈畫滿。也可以對準以後按手'], ['放大看', '按放大鏡，再按一次放下'], ['蹲下', '按眼睛'], ['筆記和規則', '右上角的本子'], ['往後退', '左上角的箭頭']] };
const MADE = [['故事、設計', '作者和 AI 一起做的'], ['程式、畫面、音效', 'AI 照作者的想法寫的'], ['說話的聲音', '不是真人，是 AI 配音：Kokoro-82M、misaki（Apache License 2.0）'], ['人物的身體', '用 MakeHuman 的底子改的（CC0）'], ['3D 工具', 'three.js（MIT License）'], ['字型', 'Iansui、Noto Serif CJK（SIL Open Font License 1.1）']];

/** hooks：{ me（玩家在房子的哪裡）, doors（選關卡的四扇門）, resume, restart, title, tap, playing, level, touch, wipe } */
export function setupMenu(box, hooks) {
  let page = null; const stack = []; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  const show = (name) => { page = name; box.hidden = false; const p = el('div', 'page at-' + name); PAGES[name](p); box.replaceChildren(p); (p.querySelector('[data-first]') ?? p.querySelector('button'))?.focus({ preventScroll: true }); };
  const go = (name) => { hooks.tap(); stack.push(page); show(name); }, back = () => { hooks.tap(); const p = stack.pop(); p ? show(p) : close(); };
  const close = () => { if (box.hidden) return; box.hidden = true; page = null; stack.length = 0; hooks.closed(); };
  const head = (p, t) => { const h = el('h2'); h.setAttribute('aria-label', t); h.append(lettering(t, innerHeight < 480 ? 26 : 38)); p.append(h); }, word = (t, f) => { const b = el('button', 'word', t); if (f) b.onclick = f; return b; };
  const foot = (p) => { const b = word('回上一頁', back); b.className += ' foot'; p.append(b); };
  const row = (p, name, ...c) => { const r = el('div', 'set'); r.append(el('span', 'name', name), ...c); p.append(r); return r; };
  const slide = (p, name, k, min, max) => { const i = el('input'), v = el('span', 'val'); i.type = 'range'; i.min = min; i.max = max; i.step = .05; i.value = SET[k]; i.setAttribute('aria-label', name); i.dataset.set = k; const say = () => { v.textContent = Math.round(SET[k] * 100); i.style.setProperty('--at', (SET[k] - min) / (max - min) * 100 + '%'); }; say(); i.oninput = () => { put(k, +i.value); say(); }; i.onchange = () => hooks.sample(k); row(p, name, i, v); };
  const pick = (p, name, list, now, f) => { const g = el('div', 'pick'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', name); list.forEach(([t, v]) => { const b = el('button', now() === v ? 'on' : '', t); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', now() === v); b.onclick = () => { hooks.tap(); f(v); [...g.children].forEach((c, i) => { const on = now() === list[i][1]; c.className = on ? 'on' : ''; c.setAttribute('aria-checked', on); }); }; g.append(b); }); row(p, name, g); };
  const choose = (p, name, k, list) => pick(p, name, list, () => SET[k], (v) => put(k, v));
  const PAGES = {
    pause(p) {
      head(p, '暫停'); const c = word('回到遊戲', close); c.dataset.first = 1; const again = word('這一關重來'); twice(again, '再按一次，這一關從頭開始', hooks.restart); const t = word('回到標題'); twice(t, '再按一次。會記住你玩到第' + '一二三四'[hooks.level() - 1] + '關', hooks.title);
      p.append(c, word('設定', () => go('set')), word('房子地圖', () => go('map')), word('操作手冊', () => go('help')), again, t, el('p', 'small', '每一關開始的時候會自動記住。'));
    },
    set(p) {
      head(p, '設定'); const a = el('div', 'cols'), l = el('div'), r = el('div'); a.append(l, r); p.append(a);
      slide(l, '全部音量', 'master', 0, 1); slide(l, '音效', 'sfx', 0, 1); slide(l, '說話', 'voice', 0, 1); slide(l, '背景聲', 'amb', 0, 1); slide(l, '亮度', 'bright', .7, 1.8); slide(l, '轉頭快慢', 'sens', .4, 2.2);
      pick(r, '字幕', [['中文', false], ['中文加英文', true]], enOn, (v) => { setEn(v); hooks.en(); }); choose(r, '字的大小', 'text', [['小', 1], ['中', 1.25], ['大', 1.5]]); choose(r, '字幕底色', 'shade', [['沒有', false], ['黑色', true]]); choose(r, '提示', 'hint', [['關', 0], ['少', 1], ['一般', 2], ['多', 3]].map(([t, v]) => [t, v])); hooks.touch && choose(r, '拿東西要按', 'grip', [['短', .2], ['一般', .35], ['久', .6]]); choose(r, '閃光', 'calm', [['照原本', false], ['少一點', true]]); choose(r, '上下轉頭', 'invert', [['一般', false], ['相反', true]]); choose(r, '左右轉頭', 'invertX', [['一般', false], ['相反', true]]);
      if (document.fullscreenEnabled) pick(r, '全部畫面', [['關', false], ['開', true]], () => !!document.fullscreenElement, (v) => { const q = v ? document.documentElement.requestFullscreen() : document.exitFullscreen(); q?.then?.(() => page === 'set' && show('set')).catch(() => {}); });
      p.append(word('全部變回原本', () => { hooks.tap(); reset(); setEn(false); hooks.en(); show('set'); })); foot(p);
    },
    map(p) { head(p, '房子地圖'); p.append(houseMap({ me: hooks.me(), tap: hooks.tap }), el('p', 'small', '左右拖，可以轉。')); foot(p); },
    levels(p) { head(p, '選關卡'); const d = el('div'); d.id = 'doors'; d.append(...hooks.doors()); p.append(d, el('p', 'small', '選一扇門，敲三下。')); foot(p); },
    help(p) { head(p, '操作手冊'); const t = el('dl'); for (const [a, b] of HELP[hooks.touch ? 'touch' : 'mouse']) t.append(el('dt', '', a), el('dd', '', b)); p.append(t, el('p', 'small', '停下來一會兒，會有東西亮起來，那就是可以碰的。')); foot(p); },
    made(p) { head(p, '關於遊戲'); const t = el('dl'); for (const [a, b] of MADE) t.append(el('dt', '', a), el('dd', '', b)); const w = word('忘掉我玩過的'); twice(w, '再按一次，結局和筆記都會不見', hooks.wipe); p.append(t, w); foot(p); },
  };
  box.addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; const f = [...box.querySelectorAll('button,input')], a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } });
  /** 手把在選單裡：上下換一個，左右調，A 按下 */
  const nudge = (dx, dy, ok) => { const f = [...box.querySelectorAll('button,input')], i = f.indexOf(document.activeElement); if (dy) f[(i + dy + f.length) % f.length].focus(); const n = document.activeElement; if (dx && n.type === 'range') { n.value = +n.value + dx * .05; n.oninput(); } else if (dx) f[(i + dx + f.length) % f.length].focus(); if (ok && n.type !== 'range') n.click(); };
  return { open: (name) => { stack.length = 0; show(name); }, close, back, nudge, get on() { return !box.hidden; } };
}
export const menuIcon = () => chalk(60, 60, (x) => x.stroke(new Path2D('M14 20c10-1 22 1 32 0M14 31c9 1 23-1 32 0M14 42c11-1 21 1 32 0')), { line: 3 });
