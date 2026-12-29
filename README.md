# 開局簿 Openbook Chess

免費、開放原始碼的西洋棋開局訓練 app。繁體中文與英文。可裝到手機主畫面，離線也能練習。

A free, open-source chess opening trainer in Traditional Chinese and English. Installs to your phone's home screen and works offline.

## 功能 Features

- **分析你的對局**：輸入 Chess.com 或 Lichess 帳號（只讀公開對局，不用密碼），看你最常下什麼開局、得分率多少、常在哪一步離開棋譜。也可以匯入 PGN 檔。
- **一步一步學**：20 個開局、94 條變化，自己的每一步都有中英文說明，最後還有中局計畫。
- **不看提示再走一次**，然後按間隔複習：1、3、7、16、35、80、180 天。走錯就明天再來。
- **綜合複習**：像實戰一樣從第一步開始，對手每輪換不同的應對，直到學過的變化都考過，再列出忘了哪幾條、忘在第幾步。
- **隨機抽考**：對手隨機選變化。
- **加入自己的變化**：貼上棋譜，或搜尋 3,800 多個有名稱的開局。
- 沒有廣告、帳號或追蹤。進度只存在你的裝置，可用文字備份與還原。

## 開發 Development

```sh
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # static site in dist/
```

It is a static site (Vite, Preact, TypeScript). There is no server.

## 新增或修改開局 Editing the openings

Each file in `content/` is one course. Write moves in normal notation, with explanations as `{English | 繁體中文}`:

```
## 1
id: qa5
name.en: Main line 3...Qa5
name.zh: 主線 3...Qa5
plan.en: What to do after the line ends.
plan.zh: 變化結束後的計畫。
1. e4 {Centre. | 佔中心。} d5 {Challenges e4. | 挑戰 e4。}
```

`npm run data` checks every file. It fails if a move is illegal, if one of the trained side's moves has no explanation, or if a line doesn't end on that side's move. Lines in the same course share explanations for the moves they have in common, so write each one once.

## 部署 Deploying

`.github/workflows/deploy.yml` tests, builds and publishes to GitHub Pages on every push to `main`. Turn it on once under **Settings → Pages → Source: GitHub Actions**. GitHub's free plan needs the repository to be public for this.

## 授權 Credits

- Code and opening explanations: MIT
- Opening names in `data/eco/`: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), CC0
- Pieces in `public/pieces/`: Colin M.L. Burnett ("cburnett"), taken from Lichess, which distributes them under GPLv2+
- Font: Schibsted Grotesk, SIL Open Font License
- Not affiliated with Chess.com or Lichess
