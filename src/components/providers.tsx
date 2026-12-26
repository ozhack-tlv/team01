import Link from "next/link";
import { signOut, switchAccount } from "@/app/auth-actions";
import { NearMeLogo } from "@/components/nearme";
import { otherAccounts, type CurrentUser } from "@/lib/auth";
import { g } from "@/lib/gender";
import { TabIdentity } from "@/components/TabIdentity";
import { MenuDrawer, type MenuItem } from "@/components/MenuDrawer";
import { getNotifications } from "@/lib/notifications";
import { isBusiness } from "@/lib/jobs";
import { kmLabel } from "@/lib/geo";
import { pendingCountFor } from "@/lib/bookings";
import type { Match } from "@/lib/match";
import type { Provider } from "@/lib/providers";
import { categories, categoryById, str, type Answers } from "@/lib/survey";

const gradients = [
  "from-indigo-500 to-violet-500",
  "from-violet-500 to-fuchsia-500",
  "from-sky-500 to-indigo-500",
  "from-fuchsia-500 to-rose-500",
  "from-emerald-500 to-sky-500",
  "from-amber-500 to-rose-500",
];

export function Avatar({ p, size = "md" }: { p: Pick<Provider, "id" | "firstName" | "lastName"> & { a?: Answers; avatarId?: number | null }; size?: "md" | "xl" }) {
  const cat = p.a ? categoryById(str(p.a, "profession")) : undefined;
  const idx = cat ? categories.findIndex((c) => c.id === cat.id) : p.id;
  return (
    <div className="relative shrink-0">
      <div
        className={`grid place-items-center rounded-3xl bg-gradient-to-br font-extrabold text-white shadow-lg shadow-violet-500/20 ${gradients[idx % gradients.length]} ${size === "xl" ? "h-28 w-28 text-4xl" : "h-14 w-14 text-xl"}`}
      >
        {p.avatarId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/files/${p.avatarId}`} alt="" className="h-full w-full rounded-3xl object-cover" />
        ) : (
          <>
            {p.firstName.slice(0, 1)}
            {p.lastName.slice(0, 1)}
          </>
        )}
      </div>
      {cat && (
        <span aria-hidden className={`absolute -bottom-1.5 -end-1.5 grid place-items-center rounded-full bg-white shadow-md ${size === "xl" ? "h-10 w-10 text-2xl" : "h-7 w-7 text-base"}`}>
          {cat.emoji}
        </span>
      )}
    </div>
  );
}

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span className={className} aria-label={`${value.toFixed(1)} מתוך 5`}>
      <span className="text-amber-400">{"★".repeat(full)}</span>
      <span className="text-slate-300">{"★".repeat(5 - full)}</span>
    </span>
  );
}

export function VerifiedBadge() {
  return (
    <span title="זהות מאומתת" className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
      ✔ מאומת
    </span>
  );
}

export function TrustPill({ score }: { score: number }) {
  const color = score >= 85 ? "bg-emerald-50 text-emerald-700" : score >= 70 ? "bg-violet-50 text-violet-700" : score >= 50 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${color}`}>🛡️ אמון {score}</span>;
}

export async function AppHeader({ user }: { user: CurrentUser }) {
  let pending = 0;
  let unread = 0;
  try {
    unread = (await getNotifications(user.id, user.role)).length;
  } catch {
    unread = 0;
  }
  if (user.role === "provider") {
    try {
      pending = await pendingCountFor(user.id);
    } catch {
      pending = 0;
    }
  }
  const others = await otherAccounts(user.id);
  const isBiz = user.role === "provider" ? await isBusiness(user.id).catch(() => false) : false;
  const link = "rounded-xl px-3 py-2 text-slate-600 hover:bg-white/70";
  const items: MenuItem[] = [
    { href: "/home", label: "בית", icon: "🏠" },
    { href: "/search", label: "חיפוש", icon: "🔍" },
    { href: "/map", label: "מפה", icon: "🗺️" },
    { href: "/chat", label: "הודעות", icon: "💬" },
    { href: "/notifications", label: "התראות", icon: "🔔", badge: unread },
    { href: "/bookings", label: "הזמנות", icon: "📅", badge: pending },
    { href: "/calendar", label: "יומן", icon: "🗓️" },
    ...(user.role === "customer" ? [{ href: "/favorites", label: "מועדפים", icon: "❤️" }, { href: "/jobs", label: "עבודות", icon: "💼" }, { href: "/sos", label: "צריך עכשיו", icon: "🚨" }, { href: "/learn", label: "מסלול למידה", icon: "🎯" }] : []),
    ...(user.isAdmin ? [{ href: "/admin", label: "ניהול ובטיחות", icon: "🛡️" }] : []),
    ...(isBiz ? [{ href: "/jobs/mine", label: "המשרות שלי", icon: "💼" }] : []),
    { href: "/homework", label: "שיעורי בית", icon: "📚" },
    { href: "/dashboard", label: "לוח בקרה", icon: "📊" },
    { href: "/account", label: "החשבון שלי", icon: "⚙️" },
    ...(user.role === "provider"
      ? [
          { href: "/studio", label: "סרטון פרסומת", icon: "🎬" },
          { href: isBiz ? `/jobs/b/${user.id}` : `/provider/${user.id}`, label: isBiz ? "דף העסק" : "הפרופיל שלי", icon: "👤" },
        ]
      : []),
  ];
  return (
    <header className="flex items-center justify-between gap-3 px-6 py-5">
      <TabIdentity userId={user.id} />
      <NearMeLogo />
      <nav aria-label="ניווט ראשי" className="flex items-center gap-1 text-base font-semibold">
        <Link href="/home" className={`${link} hidden sm:inline-flex`}>בית</Link>
        <Link href="/search" className={link}>חיפוש</Link>
        <Link href="/notifications" aria-label={`התראות${unread > 0 ? `, ${unread} חדשות` : ""}`} className={`${link} inline-flex items-center gap-1.5`}>
          🔔
          {unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-600 px-1.5 text-xs font-bold text-white">{unread}</span>}
        </Link>
        <MenuDrawer items={items} name={user.firstName} signOut={signOut} others={others} switchAccount={switchAccount} />
      </nav>
    </header>
  );
}

export function MatchBadge({ percent }: { percent: number }) {
  return (
    <span className="rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
      {percent}% התאמה
    </span>
  );
}

export function ProviderCard({ p, match, km }: { p: Provider; match?: Match | null; km?: number | null }) {
  const cat = categoryById(str(p.a, "profession"));
  const price = str(p.a, "price");
  const place = [str(p.a, "city"), str(p.a, "neighborhood")].filter(Boolean).join(", ");
  return (
    <Link
      href={`/provider/${p.id}`}
      className="group flex flex-col gap-4 rounded-3xl border border-white bg-white/85 p-5 shadow-lg shadow-violet-500/5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-500/15"
    >
      <div className="flex items-center gap-4">
        <Avatar p={p} />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold">
            {p.firstName} {p.lastName}
          </h3>
          <p className="text-sm text-violet-600">{cat ? `${cat.emoji} ${cat.label}` : "נותן שירות"}</p>
        </div>
      </div>
      {match && (
        <div className="flex flex-col gap-1.5">
          <div><MatchBadge percent={match.percent} /></div>
          <p className="text-xs text-slate-500">{match.reasons.slice(1, 3).join(" · ")}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {p.reviewCount > 0 ? (
          <span className="text-sm font-semibold">
            <span className="text-amber-400">★</span> {p.avgRating.toFixed(1)} <span className="font-normal text-slate-500">({p.reviewCount})</span>
          </span>
        ) : (
          <span className="text-sm text-slate-500">{g("חדש/ה", p.gender)}</span>
        )}
        <TrustPill score={p.trust.score} />
        {p.verified && <VerifiedBadge />}
      </div>
      <p className="line-clamp-2 min-h-12 text-slate-600">{str(p.a, "bio") || "אין עדיין תיאור."}</p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {place && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">📍 {place}</span>}
        {km !== null && km !== undefined && <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">{kmLabel(km)}</span>}
        {str(p.a, "mode") && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{str(p.a, "mode")}</span>}
        {Number(price) === 0 && price && <span className="ms-auto font-bold text-emerald-700">בחינם</span>}
        {Number(price) > 0 && <span className="ms-auto font-bold text-slate-900">₪{price} <span className="font-normal text-slate-500">לשעה</span></span>}
      </div>
    </Link>
  );
}

export const providerText = (p: Provider) =>
  [p.firstName, p.lastName, p.username, ...Object.values(p.a).map((v) => (Array.isArray(v) ? v.join(" ") : v)), categoryById(str(p.a, "profession"))?.label ?? ""]
    .join(" ")
    .toLowerCase();
