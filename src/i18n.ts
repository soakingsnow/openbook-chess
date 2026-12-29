import type { Lang } from './types';
import { getState } from './lib/store';

const S = {
  home: ['今日', 'Today'], openings: ['開局', 'Openings'], games: ['我的對局', 'My games'], prefs: ['設定', 'Settings'],
  // home
  dueN: ['今天有 {n} 條要複習', '{n} due for review'],
  due1: ['今天有 1 條要複習', '1 line due for review'],
  startReview: ['開始複習', 'Start review'],
  learnNext: ['學一條新的', 'Learn something new'],
  learnThis: ['開始學這條', 'Learn this line'],
  allDone: ['今天的複習完成了', 'You are done for today'],
  nextUp: ['下一條', 'Up next'],
  welcome: ['記住你的開局', 'Remember your openings'],
  welcomeText: ['一步一步學，每一步都有說明，忘記之前再複習。完全免費，不用註冊。', 'Learn move by move, with a reason for each one, and review before you forget. Free, no account needed.'],
  connect: ['分析我的對局', 'Analyse my games'],
  connectText: ['輸入 Chess.com 或 Lichess 帳號，看看你最常下什麼開局。', 'Enter your Chess.com or Lichess username to see what you really play.'],
  pick: ['自己選開局', 'Choose an opening'],
  learned: ['已學會的變化', 'Lines learned'], streak: ['連續天數', 'Day streak'], today: ['今天練習', 'Trained today'],
  myOpenings: ['我在學的開局', 'My openings'],
  finishedAll: ['你在學的開局都學完了，再挑一個吧。', 'You have learned every line in your openings. Time to pick another.'],
  // openings
  asWhite: ['執白', 'As White'], asBlack: ['執黑', 'As Black'],
  level1: ['入門', 'Beginner'], level2: ['中級', 'Intermediate'], level3: ['進階', 'Advanced'],
  linesOf: ['{a}/{b} 條', '{a} of {b} lines'], playedN: ['你下過 {n} 盤，得分率 {p}%', 'Your games: {n}, scoring {p}%'],
  myLines: ['我的棋譜', 'My lines'], addLine: ['加入自己的變化', 'Add your own line'],
  addLineText: ['貼上棋譜，或從 3,800 多個有名稱的開局裡搜尋。', 'Paste moves, or search more than 3,800 named openings.'],
  // course
  learnNextLine: ['學下一條', 'Learn next line'], drill: ['隨機抽考（含還沒學的）', 'Surprise drill (any line)'],
  // mixed review
  mixed: ['綜合複習', 'Mixed review'], mixedN: ['綜合複習（{n} 條）', 'Mixed review ({n} lines)'],
  mixedText: ['像實戰一樣從第一步開始，對手每輪換不同的應對，直到你學過的 {n} 條都考過。不會先告訴你是哪一條。', 'Play from move one, as in a real game. The opponent answers differently each round until all {n} lines you learned are tested, without telling you which is which.'],
  mixedLocked: ['學會 2 條以上，就能用「綜合複習」混在一起考。', 'Learn two or more lines to unlock the mixed review.'],
  mixedPrompt: ['{c}：你學過 {n} 條，看看分不分得清', '{c}: you know {n} lines. Can you tell them apart?'],
  mixedNow: ['已學會 {n} 條，來一次綜合複習', 'You know {n} lines. Try a mixed review'],
  roundOf: ['第 {a}/{b} 輪', 'Round {a} of {b}'], secret: ['對手會怎麼走？', 'What will they play?'],
  alsoRight: ['{m} 也是你學過的走法，但這輪要走另一種。', '{m} is a move you learned too, but this round needs a different one.'],
  nextRound: ['下一個對手', 'Next opponent'], seeResults: ['看結果', 'See results'],
  remembered: ['{b} 條記住了 {a} 條', '{a} of {b} remembered'], rememberedAll: ['{b} 條全部記住！', 'All {b} remembered!'],
  missPlayed: ['第 {no} 步：你走了 {p}，應該是 {e}', 'Move {no}: you played {p}, it was {e}'], missHint: ['第 {no} 步：看了提示，應該是 {e}', 'Move {no}: you used a hint, it was {e}'],
  noMiss: ['每一步都對', 'Every move right'], retryMissed: ['再考忘記的（{n} 條）', 'Retest the missed ones ({n})'], relearn: ['重學', 'Relearn'],
  learn: ['學習', 'Learn'], quiz: ['測驗', 'Quiz me'], plan: ['接下來的計畫', 'The plan from here'],
  isNew: ['還沒學', 'Not started'], dueNow: ['該複習了', 'Due now'], dueIn: ['{n} 天後複習', 'Review in {n} days'], dueIn1: ['明天複習', 'Review tomorrow'],
  moves: ['每一步的說明', 'Every move explained'], back: ['返回', 'Back'], remove: ['刪除這條', 'Delete this line'],
  // trainer
  yourMove: ['輪到你走', 'Your move'], playArrow: ['照著箭頭走：{m}', 'Follow the arrow: {m}'], opponent: ['對手走 {m}', 'Opponent plays {m}'],
  youPlayed: ['你走了 {m}', 'You played {m}'], notThat: ['不是 {m}，再想想。', 'Not {m}. Try again.'],
  otherLine: ['{m} 是「{l}」的走法，這條要走別的。', '{m} belongs to “{l}”. This line wants another move.'],
  hint: ['提示', 'Hint'], hintPiece: ['要動的是標示的這個子。', 'It is the highlighted piece.'],
  learnMode: ['學習', 'Learning'], quizMode: ['測驗', 'Quiz'], drillMode: ['隨機抽考', 'Surprise drill'],
  randomLine: ['隨機變化', 'Surprise variation'],
  learnedNow: ['走完了。現在不看箭頭，自己走一次。', 'That is the whole line. Now play it without arrows.'],
  startQuiz: ['不看提示走一次', 'Play it from memory'], again: ['再走一次', 'Go again'], next: ['下一條', 'Next line'], finish: ['完成', 'Finish'],
  perfect: ['全對！', 'Perfect!'], mistakesN: ['有 {n} 次失誤', '{n} mistakes'], mistakes1: ['有 1 次失誤', '1 mistake'],
  reviewIn: ['{n} 天後再複習。', 'You will see it again in {n} days.'], reviewIn1: ['明天再複習一次。', 'You will see it again tomorrow.'],
  itWas: ['這是「{l}」。', 'That was “{l}”.'], left: ['剩 {n} 條', '{n} left'],
  browsing: ['正在看之前的局面', 'Looking at an earlier position'], resume: ['回到目前', 'Back to the game'], close: ['結束', 'Close'],
  nowIn: ['目前局面：{l}', 'This position: {l}'],
  // games
  gamesTitle: ['你實際都下什麼？', 'What do you actually play?'],
  gamesText: ['只讀取公開對局，不需要密碼。資料只存在這支手機裡。', 'Reads public games only, no password. Everything stays on this device.'],
  username: ['帳號名稱', 'username'], howMany: ['分析最近幾盤', 'Recent games to analyse'],
  analyse: ['開始分析', 'Analyse'], loading: ['已下載 {n} 盤…', '{n} games downloaded…'], analysing: ['分析中 {n}/{t}', 'Analysing {n} of {t}'],
  orPgn: ['或選擇 PGN 檔案', 'Or choose a PGN file'],
  err_notfound: ['{w} 找不到這個帳號，請檢查拼字。', '{w}: no such user. Check the spelling.'],
  err_busy: ['{w} 太忙了，請一分鐘後再試。', '{w} is busy. Try again in a minute.'],
  err_network: ['連不上 {w}，請檢查網路後再試。', 'Could not reach {w}. Check your connection and try again.'],
  ccFallback: ['Chess.com 有時會擋下自動連線。你可以先下載棋譜檔，再用「選擇 PGN 檔案」匯入：', 'Chess.com sometimes blocks automatic requests. You can download your games and load them with “choose a PGN file”:'],
  err_empty: ['{w} 沒有可分析的標準對局。', '{w}: no standard games to analyse.'],
  err_pgn: ['這個檔案裡沒有可讀的對局。', 'No readable games in this file.'],
  needName: ['請先輸入至少一個帳號。', 'Enter at least one username first.'],
  basedOn: ['根據 {n} 盤對局', 'Based on {n} games'], redo: ['更新對局', 'Update games'],
  scoreP: ['得分率 {p}%', '{p}% score'], gamesN: ['{n} 盤', 'Games: {n}'],
  slips: ['你常走偏的地方', 'Where you leave the book'],
  slipsText: ['這些局面你多次走了別的棋。不一定是錯，但值得比較一下。', 'Positions where you often choose something else. Not always wrong, but worth a look.'],
  slip: ['第 {no} 步你走 {p}（{n} 次），棋譜是 {e}', 'Move {no}: you played {p} {n} times, the book plays {e}'],
  practise: ['練這條', 'Practise it'], study: ['學這個開局', 'Study this opening'], showAll: ['顯示全部', 'Show all'], topOpenings: ['最常下的開局', 'Your most played openings'],
  // library
  search: ['搜尋開局名稱（英文）或 ECO 代碼', 'Search by opening name or ECO code'],
  paste: ['貼上棋譜，例如 1. e4 c5 2. Nf3', 'Paste moves, e.g. 1. e4 c5 2. Nf3'], lineName: ['變化名稱', 'Name of the line'],
  colour: ['你執哪一方', 'Your side'], white: ['白方', 'White'], black: ['黑方', 'Black'], add: ['加入', 'Add'], added: ['已加入「我的棋譜」。', 'Added to My lines.'],
  badMove: ['看不懂或不合法的走法：{m}', 'Unknown or illegal move: {m}'], tooShort: ['至少要有一步是你走的。', 'It needs at least one move for your side.'], noHits: ['找不到，試試英文名稱，例如 Najdorf。', 'Nothing found. Try a shorter name.'],
  // settings
  language: ['語言', 'Language'], theme: ['外觀', 'Appearance'], auto: ['跟隨系統', 'System'], light: ['淺色', 'Light'], dark: ['深色', 'Dark'],
  install: ['裝到手機主畫面', 'Put it on your home screen'],
  installIos: ['iPhone：用 Safari 打開，點「分享」，再點「加入主畫面」。', 'iPhone: open in Safari, tap Share, then Add to Home Screen.'],
  installAndroid: ['Android：用 Chrome 打開，點選單，再點「安裝應用程式」。', 'Android: open in Chrome, tap the menu, then Install app.'],
  installAfter: ['裝好之後沒有網路也能練習。', 'Once installed, training works offline.'],
  backup: ['備份', 'Backup'], backupText: ['進度只存在這台裝置。換手機前請先備份。', 'Your progress lives on this device only. Back it up before changing phones.'],
  copy: ['複製備份', 'Copy backup'], copied: ['已複製，請貼到安全的地方。', 'Copied. Paste it somewhere safe.'], copyFail: ['無法複製，請長按下方文字自行複製。', 'Could not copy. Select the text below instead.'],
  restore: ['還原備份', 'Restore'], restoreHint: ['在這裡貼上備份文字', 'Paste your backup text here'], restored: ['已還原。', 'Restored.'], badBackup: ['這不是有效的備份文字。', 'That is not a valid backup.'],
  reset: ['清除所有進度', 'Erase all progress'], resetSure: ['確定清除？無法復原', 'Really erase? This cannot be undone'],
  about: ['關於', 'About'],
  aboutText: ['免費、開放原始碼，沒有廣告，也不收集資料。開局名稱來自 Lichess 的公有領域資料庫，棋子由 Colin M.L. Burnett 繪製。', 'Free and open source, no ads, no tracking. Opening names come from the public-domain Lichess dataset; pieces drawn by Colin M.L. Burnett.'],
} satisfies Record<string, [string, string]>;

export type Key = keyof typeof S;
export function t(key: Key, vars: Record<string, string | number> = {}, lang: Lang = getState().lang): string {
  return S[key][lang === 'zh' ? 0 : 1].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
/** Picks "key1" for a count of one: t1('due', 'N', 3) */
export const tn = (one: Key, many: Key, n: number) => t(n === 1 ? one : many, { n });

const FAMILIES: Record<string, string> = {
  'Sicilian Defense': '西西里防禦', 'Ruy Lopez': '西班牙開局', 'French Defense': '法蘭西防禦', "Queen's Gambit Declined": '后翼棄兵拒絕',
  'Italian Game': '義大利開局', 'English Opening': '英國式開局', "King's Gambit Accepted": '接受王翼棄兵', "King's Gambit Declined": '拒絕王翼棄兵', "King's Gambit": '王翼棄兵',
  "King's Indian Defense": '王翼印度防禦', 'Caro-Kann Defense': '卡羅-卡恩防禦', 'Nimzo-Indian Defense': '尼姆佐-印度防禦',
  "Queen's Pawn Game": '后兵開局', 'Semi-Slav Defense': '半斯拉夫防禦', 'Dutch Defense': '荷蘭防禦', 'Benoni Defense': '別諾尼防禦',
  "Queen's Gambit Accepted": '接受后翼棄兵', 'Grünfeld Defense': '格林菲爾德防禦', 'Neo-Grünfeld Defense': '新格林菲爾德防禦', "Queen's Indian Defense": '后翼印度防禦',
  'Alekhine Defense': '阿廖欣防禦', 'Scotch Game': '蘇格蘭開局', 'Indian Defense': '印度防禦', 'Slav Defense': '斯拉夫防禦', "Petrov's Defense": '彼得羅夫防禦',
  'Four Knights Game': '四馬開局', 'Three Knights Opening': '三馬開局', 'Zukertort Opening': '祖克托特開局', 'Scandinavian Defense': '斯堪地那維亞防禦', 'Philidor Defense': '菲利多爾防禦',
  'Réti Opening': '列蒂開局', 'Nimzowitsch Defense': '尼姆佐維奇防禦', 'Vienna Game': '維也納開局', "Bishop's Opening": '象開局', 'Modern Defense': '現代防禦',
  "King's Pawn Game": '王兵開局', 'Van Geet Opening': '范吉特開局', 'Catalan Opening': '卡塔蘭開局', 'Pirc Defense': '皮爾茨防禦', 'Bird Opening': '伯德開局',
  'Tarrasch Defense': '塔拉什防禦', 'Polish Opening': '波蘭開局', 'Bogo-Indian Defense': '波哥-印度防禦', "King's Indian Attack": '王翼印度攻擊', 'Hungarian Opening': '匈牙利開局',
  'Grob Opening': '格羅布開局', 'Nimzo-Larsen Attack': '尼姆佐-拉爾森攻擊', 'Center Game': '中心開局', 'Blackmar-Diemer Gambit': '布萊克馬-迪默棄兵', 'Latvian Gambit': '拉脫維亞棄兵',
  'Ponziani Opening': '龐齊亞尼開局', 'Old Indian Defense': '古印度防禦', 'Rat Defense': '老鼠防禦', 'Trompowsky Attack': '特龍波夫斯基攻擊', 'Benko Gambit': '本科棄兵',
  'Englund Gambit': '恩格隆棄兵', 'Owen Defense': '歐文防禦', 'London System': '倫敦系統', 'Torre Attack': '托雷攻擊', 'Colle System': '科勒系統', 'Danish Gambit': '丹麥棄兵',
  'Elephant Gambit': '大象棄兵', "King's Knight Opening": '王翼馬開局', "King's Pawn Opening": '王兵開局', "Queen's Gambit": '后翼棄兵', 'Rapport-Jobava System': '拉波特-喬巴瓦系統',
  "Van't Kruijs Opening": '范特克魯斯開局', 'Mieses Opening': '米瑟斯開局', 'Other': '其他',
};
/** Opening names from the dataset: the family is translated, variation names stay in English. */
export function openingName(name: string, lang: Lang = getState().lang): string {
  if (lang === 'en') return name;
  const [family, ...rest] = name.split(': ');
  return [FAMILIES[family] ?? family, ...rest].join('：');
}
