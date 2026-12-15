// 情境頁的「結構」設定（網址、插圖、試算人數、相關連結）。所有文字都在 messages/<locale>/scenarios.json，
// 以 id 取用；id 裡的連字號在訊息檔中換成底線（excel-list → excel_list）。
export const SCENARIO_IDS = ["school", "seminar", "excel-list", "brand-event", "community"] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

export type ScenarioConfig = {
  path: string;
  image: string;
  exampleHeadcounts: number[];
  /** 費用表多顯示「加購品牌客製化後」欄位 */
  showBranding?: boolean;
  /** 相關頁面的連結，順序與訊息檔 related 陣列一致 */
  relatedHrefs?: string[];
};

export const SCENARIOS: Record<ScenarioId, ScenarioConfig> = {
  school: {
    path: "/scenarios/school",
    image: "/brand/scenario-school.png",
    exampleHeadcounts: [50, 100, 300],
    relatedHrefs: ["/pricing", "/cases/elementary-school", "/scenarios/excel-list"],
  },
  seminar: {
    path: "/scenarios/seminar",
    image: "/brand/scenario-seminar.png",
    exampleHeadcounts: [50, 100, 300, 500],
    relatedHrefs: ["/scenarios/excel-list", "/pricing", "/guides/export-attendance-report", "/"],
  },
  "excel-list": {
    path: "/scenarios/excel-list",
    image: "/brand/scenario-excel.png",
    exampleHeadcounts: [50, 100, 300, 500, 1000],
    relatedHrefs: ["/pricing", "/scenarios/school", "/guides/offline-check-in"],
  },
  "brand-event": {
    path: "/scenarios/brand-event",
    image: "/brand/scenario-expo.png",
    exampleHeadcounts: [100, 300, 500, 1000],
    showBranding: true,
  },
  community: {
    path: "/scenarios/community",
    image: "/brand/scenario-community.png",
    exampleHeadcounts: [20, 50, 100, 200],
  },
};

export const scenarioMessageKey = (id: ScenarioId) => id.replace(/-/g, "_");
