// 對外聯絡信箱：全站只在這裡定義，頁尾、關於、條款等處都從這裡取用
export const CONTACT_EMAIL = "contact@monmate.tw";

// 站內共用的內容清單：資源總覽頁、頁尾與各頁的「延伸閱讀」都用這份，避免標題與連結各處不一致。
// 標題與說明在 messages/<locale>/site.json 的 guides.<key>。
export const GUIDES = [
  { href: "/guides/offline-check-in", key: "offlineCheckIn" },
  { href: "/guides/export-attendance-report", key: "exportReport" }
] as const;
