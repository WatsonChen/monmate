import { SIGNUP_BONUS_CREDITS } from "@monmate/types";
import type { Translate } from "../components/RegistrationFieldsFieldset";

// 註冊贈點文案的單一來源：首頁價格區、FAQ、登入頁、價格頁都從這裡取，數字只在 @monmate/types 定義一次。
// 每位報名者 1 點，所以「100 點」剛好等於「第一場 100 人內免費」。
export { SIGNUP_BONUS_CREDITS };

/**
 * 全站統一的贈點文案。文字放在 messages/<locale>/common.json 的 signupBonus，
 * 呼叫端傳入 useTranslations("common") / getTranslations("common") 的結果。
 * - headline：註冊送 100 點，第一場 100 人內免費
 * - rules：與儲值點同池、可跨活動、不設到期
 * - exampleNote：費用範例的備註（範例以帳戶零餘額計算）
 */
export function signupBonusCopy(t: Translate) {
  const values = { credits: SIGNUP_BONUS_CREDITS };
  return {
    headline: t("signupBonus.headline", values),
    rules: t("signupBonus.rules", values),
    exampleNote: t("signupBonus.exampleNote", values)
  };
}
