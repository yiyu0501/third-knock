// 玩家的設定。改了馬上生效，存在這台裝置上。
const KEY = 'third-knock-settings', BASE = { master: .8, sfx: 1, voice: 1, amb: .8, text: 1, shade: false, sens: 1, invert: false, invertX: false, bright: 1, calm: false, hint: 2, grip: .35 };
export const SET = { ...BASE }; try { const v = JSON.parse(localStorage.getItem(KEY)) ?? {}; for (const k of Object.keys(BASE)) if (typeof v[k] === typeof BASE[k]) SET[k] = v[k]; } catch {}
const subs = []; export const onSet = (f) => { subs.push(f); f(); };
export const put = (k, v) => { SET[k] = v; try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch {} for (const f of subs) f(); };
export const reset = () => { for (const k of Object.keys(BASE)) SET[k] = BASE[k]; put('master', BASE.master); };
/** 提示要等多久才出現：關、少、一般、多 */
export const patience = () => [Infinity, 2.4, 1, .4][SET.hint];
