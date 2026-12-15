# 語系檔（messages）

多語系用 [next-intl](https://next-intl.dev)，語言為 `zh-TW`（預設）、`en`、`ja`、`ko`。

- 檔案：`messages/<locale>/<namespace>.json`，四個語言的檔名與 key 結構必須完全一致。
- 新增檔案：四個語言都要有，並在 `i18n/namespaces.ts` 的 `NAMESPACES` 登記。長篇內容（只在伺服器端元件使用）可再加進 `SERVER_ONLY_NAMESPACES`，就不會被送到瀏覽器。
- 檢查：`yarn workspace @monmate/web i18n:check`（檔案、key、`{變數}` 與 `<標籤>` 是否四語一致）。
- 網址：行銷頁（首頁、價格、關於、指南、案例、情境、條款）用前綴區分語言，繁中不帶前綴（`/pricing`），其他語言 `/en/pricing`、`/ja/pricing`、`/ko/pricing`。路由設定在 `i18n/routing.ts`，`proxy.ts` 的 matcher 與 `app/sitemap.ts` 要同步。
- 語言判斷：有前綴的網址一律照網址；沒有前綴的行銷頁依 cookie `NEXT_LOCALE`（切換器寫入），沒有 cookie 一律繁中，不看 `Accept-Language`。後台、活動報名／報到、工作人員頁面沒有前綴，語言由同一個 cookie（再來 `Accept-Language`）決定。
- SEO：各頁 metadata 用 `i18n/seo.ts` 的 `localizedAlternates()` 輸出 canonical 與 hreflang（含 x-default → 繁中）。條款頁只有繁中，其他語言 noindex 且 canonical 指向繁中，也不列入其他語言的 sitemap。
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
