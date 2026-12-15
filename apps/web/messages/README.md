# 語系檔（messages）

多語系用 [next-intl](https://next-intl.dev)，語言為 `zh-TW`（預設）、`en`、`ja`、`ko`。

- 檔案：`messages/<locale>/<namespace>.json`，四個語言的檔名與 key 結構必須完全一致。
- 新增檔案：四個語言都要有，並在 `i18n/namespaces.ts` 的 `NAMESPACES` 登記。長篇內容（只在伺服器端元件使用）可再加進 `SERVER_ONLY_NAMESPACES`，就不會被送到瀏覽器。
- 檢查：`yarn workspace @monmate/web i18n:check`（檔案、key、`{變數}` 與 `<標籤>` 是否四語一致）。
- 語言判斷：cookie `NEXT_LOCALE`（使用者選過就以它為準）→ 瀏覽器 `Accept-Language` → 繁體中文。沒有網址前綴。
- 日期與金額：日期用 `app/lib/eventDate.ts`（活動一律以台灣時間顯示），金額一律是新台幣，語言只影響千分位等格式。

## 用語對照（翻譯請保持一致）

| 繁中 | English | 日本語 | 한국어 |
| --- | --- | --- | --- |
| 活動 | event | イベント | 행사 |
| 報到 | check-in | 受付 | 체크인 |
| 報名 | registration | 登録 | 등록 |
| 主辦方 | organizer | 主催者 | 주최자 |
| 工作人員 | staff | スタッフ | 스태프 |
| 名單 | guest list | 名簿 | 명단 |
| 攜伴 | plus-ones | 同伴者 | 동반 인원 |
| 點數 | credits | ポイント | 포인트 |
| 後台 | dashboard | 管理画面 | 관리자 페이지 |
| 問卷 | survey | アンケート | 설문 |

## 尚未翻譯／刻意保留

- `/privacy`、`/refund` 法律條款只有繁體中文版，其他語言會顯示說明（`common.legalZhOnly`）。
- 後端回傳的訊息（錯誤訊息、方案名稱、匯入警告、簡訊、Email）目前仍是中文。
