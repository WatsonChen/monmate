import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// 行銷頁之間的連結、導向用這組；連到後台／活動頁等沒有前綴的頁面，請用 next/link 或 <a>。
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
