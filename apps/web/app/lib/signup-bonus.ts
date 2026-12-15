import { SIGNUP_BONUS_CREDITS } from "@monmate/types";

// 註冊贈點文案的單一來源：首頁價格區、FAQ、登入頁、價格頁都從這裡取，數字只在 @monmate/types 定義一次。
// 每位報名者 1 點，所以「100 點」剛好等於「第一場 100 人內免費」。
export { SIGNUP_BONUS_CREDITS };

/** 全站統一的一句話：註冊送 100 點，第一場 100 人內免費 */
export const SIGNUP_BONUS_HEADLINE = `註冊送${SIGNUP_BONUS_CREDITS}點，第一場${SIGNUP_BONUS_CREDITS}人內免費`;

/** 贈點的規則說明：與儲值點同池、可跨活動、不設到期 */
export const SIGNUP_BONUS_RULES = `註冊贈點每個帳號一次，與購買的點數通用，可跨活動使用、不設到期；每位報名者 1 點（攜伴另計）。`;

/** 費用範例的備註：範例以帳戶零餘額計算，新帳號可先用贈點抵用 */
export const SIGNUP_BONUS_EXAMPLE_NOTE = `以上以帳戶沒有餘額計算；新帳號的 ${SIGNUP_BONUS_CREDITS} 點贈點可先抵用，不足的部分再購買方案。`;
