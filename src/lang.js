// 說話用英文配音，畫面上的字用中文。右上角的 EN 可以多顯示一行英文。
// 改台詞：各關卡寫英文，這裡補中文。`// @誰` 是配音要用誰的聲音。改完跑 tools/voice.py 重錄，tests/story.py 會檢查有沒有漏。
import { CLIPS } from './voices.js';
export const ZH = {
  // @man
  'You came.': '你來了。', "I'm Mr. Gu. That's my study.": '我姓顧，那是我的書房。', 'The photo is on the desk. Make the room match it.': '照片在桌上，照著擺就好。', 'Ignore the paper on the wall. It is for children.': '牆上那張規則不用管，小孩子玩的。', 'Put the gloves on first. They are in the cabinet.': '先把手套戴上，在櫃子裡。', 'The gloves. In the cabinet.': '手套，在櫃子裡。',
  'The photo. On the desk.': '照片，在桌上。', 'The chair.': '椅子。', 'One cup. Only one.': '杯子，一個就好。', "The lamp's on the wrong side.": '燈不是放那邊。', 'What shadow?': '什麼影子？', 'The floor, too.': '地上也收一收。',
  "There's a candle in the drawer.": '抽屜裡有蠟燭。', "Light it. It's not hard.": '點起來就好了。', 'Are you burning something?': '你在燒什麼？', 'What was that sound?': '那是什麼聲音？', '…': '……',
  'Does it match the photo?': '跟照片一樣了嗎？', 'Good.': '好。', 'Why did your light go out?': '你那邊燈怎麼滅了？',
  'Leave the door open.': '門不要關。', 'I said, leave it open.': '我說了，不要關。', 'Why do you keep closing it?': '你為什麼一直關門？', '…Open the door.': '……把門打開。',
  'Who was at the door?': '剛剛誰在門口？', '…Nobody lives upstairs.': '……樓上沒有人住。',
  "You're not finished.": '你還沒收好。', 'All done?': '收得差不多了吧？', "Good. I'm coming over.": '好，那我現在過去。', "…You've been here before.": '……你來過這裡。',
  '…My leg.': '……我的腳。', "Not the keys. …Don't go down there.": '鑰匙不要拿。……不要下去。', "I'm fine. I slipped.": '我沒事，踩空了。', 'No. Go back up. Finish the room.': '不用。你先上去，把房間收好。', "…Who's there?": '……誰在那裡？', 'Give me the report.': '報告給我。', "…He's not moving.": '……他不動了。', 'The detective comes tomorrow.': '偵探明天就來了。', 'It has to be clean tonight.': '今天晚上就要收好。', 
  "It's me. I fell. Open up.": '是我。我跌倒了，開門。', 'I knocked three times. Open it.': '我都敲三聲了，開門。', 'Good. You do as you are told.': '很好，你很聽話。',
  // @old
  'Tomorrow I tell them everything!': '我明天就全部說出去！', "It's open. Come in.": '門沒鎖，進來坐。', 'You should go home.': '你該回家了。',
  'Who sent you?': '誰叫你來的？', '…My daughter?': '……我女兒？', 'You cleaned for him all night. I thought you were his man.': '你幫他收了一個晚上，我以為你們是一夥的。', 'The phone is locked. He has the key.': '電話鎖著，鑰匙在他身上。', 'Look down there.': '你看下面。', 'There is a recording in there. He must not find it.': '書房裡有一捲錄音，不能讓他找到。',
  'Tell me what happened here tonight.': '你說說看，今天晚上這裡出了什麼事。', 'He found your card on my desk. He called you tonight, before she could.': '他在我桌上看到你的名片，今天晚上就先叫你來。', 'He saw my feet. He thinks I am a ghost.': '他看到我的腳，以為我是鬼。', 'I wrote those rules for my daughter. He never understood them.': '牆上的規則，是我以前寫給女兒玩的。他從來看不懂。',
  'He came in. I made tea.': '他進來，我先泡茶。', 'Then he took something from me.': '然後他搶走我一樣東西。', 'He pushed me.': '他推了我一把。', 'Something broke.': '有東西破了。', 'He dragged me out.': '他把我拖出去。', 'There is only one moon.': '月亮只有一個。', 'Now count again. The box.': '再數一次，盒子的號碼就不一樣了。',
  'Those things in your pocket. Put them in here.': '你口袋裡那幾樣，放進來吧。', 'Wait. Count the knocks.': '等一下，先數他敲幾聲。', 'She always knocks twice. I knock the third.': '我女兒從小敲兩聲，第三聲是我敲的。',
  // @woman
  "Dad? Finally. I've been calling since eight.": '爸？你終於接了，我八點就開始打。', "…You're not my father. Who is this?": '……你不是我爸。你是誰？', 'The detective? But we said tomorrow.': '徵信社？可是我們約的是明天。',
  'What was that noise?': '剛剛那是什麼聲音？', "I'll call the police.": '我來報警。', 'The roads are flooded. It will take them a while.': '路淹水了，他們要一陣子才會到。', 'Please. Find my father.': '拜託你，先找到我爸爸。',
  '…Dad?': '……爸？',
};
/** 偵探自己心裡想的，只有字，沒有聲音 */
export const ME = { voice: '電話裡的聲音。……顧先生？', help: '我去叫救護車。', gate: '鐵門鎖住了。救護的人上不來。', owner: '樓上往下看的就是他。他才是顧先生。', fuse: '開關被拉下來，保險絲也拿走了。', hush: '他聽到了。先把火遮住。', prints: '照這些腳印看，剛剛應該是這樣。', above: '聲音是從天花板的洞傳下來的。', told: '樓上有人叫我回家。', nobody: '沒有人。', sent2: '你女兒叫我來的。', locked: '轉盤上了鎖，打不出去，只能接。', bolted: '從裡面拴住了。', shelf: '推不開。裡面有人在翻東西。', strap: '這本扣著，打不開。', water: '花瓶的水還沒乾。', rain: '雨很大，警察還沒到。' };
let en = false; try { en = localStorage.getItem('third-knock-en') === '1'; } catch {}
export const enOn = () => en, setEn = (v) => { en = v; try { localStorage.setItem('third-knock-en', v ? '1' : '0'); } catch {} };
const LONG = {}; for (const [k, [, d]] of Object.entries(CLIPS)) LONG[k.slice(k.indexOf('|') + 1)] = d;
/** 一句話要留多久：配音講完，字也看得完 */
export const secs = (t) => Math.max((LONG[t] ?? 0) + .55, 1.2 + (ZH[t] ?? t).length * .16);
