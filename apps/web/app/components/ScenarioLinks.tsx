import Image from "next/image";
import { Link } from "../../i18n/navigation";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

type Item = { href: string; key: string; image: string; hasTag?: boolean };

// 全站共用的「案例與情境」入口，與首頁情境卡片、各情境頁一致
const ITEMS: Item[] = [
  { href: "/cases/elementary-school", key: "caseElementary", image: "/brand/scenario-school.png", hasTag: true },
  { href: "/scenarios/school", key: "school", image: "/brand/scenario-school.png" },
  { href: "/scenarios/seminar", key: "seminar", image: "/brand/scenario-seminar.png" },
  { href: "/scenarios/brand-event", key: "brandEvent", image: "/brand/scenario-expo.png" },
  { href: "/scenarios/community", key: "community", image: "/brand/scenario-community.png" },
  { href: "/scenarios/excel-list", key: "excelList", image: "/brand/scenario-excel.png" },
];

export async function ScenarioLinks({ exclude }: { exclude?: string }) {
  const t = await getTranslations("site");
  const items = ITEMS.filter((i) => i.href !== exclude);
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="group flex h-full items-center gap-4 rounded-2xl border border-charcoal/10 bg-white p-4 transition-[border-color,box-shadow] duration-300 hover:border-orange/40 hover:shadow-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange motion-reduce:transition-none"
          >
            <Image
              src={item.image}
              alt=""
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 object-contain transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <span className="min-w-0 flex-1">
              {item.hasTag ? <span className="block text-xs font-bold text-orange">{t(`links.${item.key}.tag`)}</span> : null}
              <span className="block text-base font-bold leading-snug text-charcoal">{t(`links.${item.key}.label`)}</span>
              <span className="mt-0.5 block text-sm leading-5 text-charcoal/60">{t(`links.${item.key}.note`)}</span>
            </span>
            <ArrowRight
              size={18}
              aria-hidden="true"
              className="shrink-0 text-charcoal/30 transition-[transform,color] duration-300 group-hover:translate-x-1 group-hover:text-orange motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
