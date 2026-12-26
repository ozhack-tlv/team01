import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isBusiness } from "@/lib/jobs";
import { Suspense } from "react";
import { BookingForm } from "@/app/bookings/forms";
import { replyReview } from "@/app/bookings/actions";
import { AdPlayer } from "@/components/AdPlayer";
import { ReportUser } from "@/components/ReportUser";
import { Shell } from "@/components/nearme";
import { getVideo } from "@/lib/videos";
import { isOnline, listMedia } from "@/lib/media";
import { toggleFavorite } from "@/app/favorites/actions";
import { isFavorite } from "@/lib/favorites";
import { achievementsOf, levelOf } from "@/lib/levels";
import { AppHeader, Avatar, Stars, TrustPill, VerifiedBadge } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { g, roleTitle } from "@/lib/gender";
import { todayIsrael } from "@/lib/bookings";
import { matchFor } from "@/lib/match";
import { getAnswers, getProvider, listReviews, type Review } from "@/lib/providers";
import { categoryById, days, list, providerQuestions, slotsFor, str } from "@/lib/survey";

export default function ProviderPage(props: PageProps<"/provider/[id]">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <ProfileContent params={props.params} />
      </Suspense>
    </Shell>
  );
}

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-3xl border border-white bg-white/85 p-6 shadow-lg shadow-violet-500/5">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const Chip = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded-full bg-violet-50 px-3.5 py-1.5 text-sm font-medium text-violet-700">{children}</span>
);

const reviewDate = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" });

function ReviewItem({ r, canReply }: { r: Review; canReply: boolean }) {
  const subs = [
    ["מקצועיות", r.professionalism],
    ["תקשורת", r.communication],
    ["מחיר", r.price],
    ["דייקנות", r.punctuality],
  ].filter(([, v]) => v !== null) as [string, number][];
  return (
    <article className="border-b border-slate-100 pb-5 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="font-bold">{r.reviewerName}</span>
          <Stars value={r.rating} className="text-lg" />
        </div>
        <span className="text-sm text-slate-500">{reviewDate.format(new Date(r.createdAt))}</span>
      </div>
      {r.comment && <p className="mt-2 leading-7 text-slate-700">{r.comment}</p>}
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        <span className={`rounded-full px-2.5 py-1 font-semibold ${r.recommend ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          {r.recommend ? "👍 ממליץ/ה" : "👎 לא ממליץ/ה"}
        </span>
        {subs.map(([label, v]) => (
          <span key={label} className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{label} {v}/5</span>
        ))}
      </div>
      {r.reply ? (
        <div className="mt-3 rounded-2xl bg-violet-50 p-4 text-sm">
          <p className="font-semibold text-violet-700">תגובת נותן השירות</p>
          <p className="mt-1 text-slate-700">{r.reply}</p>
        </div>
      ) : (
        canReply && (
          <form action={replyReview} className="mt-3 flex gap-2">
            <input type="hidden" name="reviewId" value={r.id} />
            <input name="reply" required maxLength={1000} placeholder="כתבו תגובה..." className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2" />
            <button className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white">תגובה</button>
          </form>
        )
      )}
    </article>
  );
}

async function ProfileContent({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const p = await getProvider(Number(id));
  if (!p) {
    if (await isBusiness(Number(id))) redirect(`/jobs/b/${Number(id)}`);
    notFound();
  }
  const reviews = await listReviews(p.id);
  const video = await getVideo(p.id);
  const media = await listMedia(p.id);
  const online = isOnline(p.lastSeen, p.isDemo, p.id);
  const level = levelOf(p.completedJobs);
  const achievements = achievementsOf(p);
  const fav = user.role === "customer" ? await isFavorite(user.id, p.id) : false;
  const match = user.role === "customer" ? matchFor(await getAnswers(user.id), p.a, p.trust, p.avgRating, p.reviewCount, p.gender) : null;

  const profession = str(p.a, "profession");
  const cat = categoryById(profession);
  const place = [str(p.a, "city"), str(p.a, "neighborhood")].filter(Boolean).join(", ");
  const activeDays = list(p.a, "days");
  const isOwner = user.id === p.id;
  const specifics = providerQuestions(profession)
    .map((q) => {
      const v = p.a[`${profession}.${q.id}`];
      return { label: q.label, value: Array.isArray(v) ? v : v ? [v] : [] };
    })
    .filter((s) => s.value.length > 0);
  const joined = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" }).format(new Date(p.createdAt));
  const recommendPct = reviews.length ? Math.round((reviews.filter((r) => r.recommend).length / reviews.length) * 100) : 0;

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-2">
        <Link href="/search" className="text-sm font-semibold text-violet-600 hover:underline">← חזרה לחיפוש</Link>

        <div className="mt-4 flex animate-fade-up flex-col gap-6 rounded-3xl border border-white bg-white/85 p-6 shadow-2xl shadow-violet-500/10 sm:flex-row sm:items-center sm:p-8">
          <Avatar p={p} size="xl" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-extrabold sm:text-4xl">
                {p.firstName} {p.lastName}
              </h1>
              {p.verified && <VerifiedBadge />}
            </div>
            <p className="mt-1 text-lg text-violet-600">{cat ? `${cat.emoji} ${roleTitle(profession, p.gender)}` : "נותן שירות"}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {p.reviewCount > 0 ? (
                <a href="#reviews" className="flex items-center gap-2 font-semibold">
                  <Stars value={p.avgRating} className="text-xl" /> {p.avgRating.toFixed(1)}
                  <span className="font-normal text-slate-500">({p.reviewCount} ביקורות)</span>
                </a>
              ) : (
                <span className="text-slate-500">עדיין אין ביקורות</span>
              )}
              <TrustPill score={p.trust.score} />
              {online && <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">🟢 {g("מחובר/ת", p.gender)} עכשיו</span>}
              <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-700">{level.emoji} רמה: {level.name}</span>
              {user.role === "customer" && (
                <form action={toggleFavorite.bind(null, p.id)}>
                  <button aria-pressed={fav} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-semibold hover:bg-rose-50">{fav ? "❤️ במועדפים" : "🤍 הוספה למועדפים"}</button>
                </form>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-sm text-slate-600">
              {place && <span className="rounded-full bg-slate-100 px-3 py-1">📍 {place}</span>}
              {str(p.a, "age") && <span className="rounded-full bg-slate-100 px-3 py-1">גיל {str(p.a, "age")}</span>}
              {str(p.a, "mode") && <span className="rounded-full bg-slate-100 px-3 py-1">{str(p.a, "mode")}</span>}
              <span className="rounded-full bg-slate-100 px-3 py-1">{g("הצטרף/ה", p.gender)} ב{joined}</span>
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-indigo-50 to-fuchsia-50 p-5 text-center sm:min-w-44">
            <div className="text-3xl font-extrabold">{str(p.a, "price") === "0" ? "בחינם" : `₪${str(p.a, "price") || "—"}`}</div>
            {str(p.a, "price") !== "0" && <div className="text-slate-500">לשעה</div>}
            {user.role === "customer" && !isOwner ? (
              <a href="#book" className="mt-4 block w-full rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-4 py-2.5 font-semibold text-white shadow-md">
                הזמנה
              </a>
            ) : (
              <p className="mt-3 text-xs text-slate-500">{isOwner ? "זה הפרופיל שלכם" : "הזמנות פתוחות ללקוחות"}</p>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-6 lg:col-span-2">
            {match && (
              <Section title={`${match.percent}% התאמה אליכם`}>
                <ul className="flex flex-col gap-2 text-slate-700">
                  {match.reasons.map((r) => (
                    <li key={r} className="flex gap-2"><span className="text-emerald-600">✓</span> {r}</li>
                  ))}
                </ul>
              </Section>
            )}

            {video ? (
              <Section title="סרטון היכרות">
                <AdPlayer script={video.script} />
                {isOwner && (
                  <p className="mt-4 text-center text-sm">
                    <Link href="/studio" className="font-semibold text-violet-600 hover:underline">עריכת הסרטון</Link>
                  </p>
                )}
              </Section>
            ) : (
              isOwner && (
                <Section title="סרטון היכרות">
                  <p className="text-slate-600">צרו סרטון פרסומת קצר בעברית, עם כתוביות וקריינות, שיופיע כאן.</p>
                  <Link href="/studio" className="mt-4 inline-block rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-5 py-2.5 font-semibold text-white">ליצירת סרטון 🎬</Link>
                </Section>
              )
            )}

            <Section title="קצת עליי">
              <p className="whitespace-pre-line leading-8 text-slate-700">{str(p.a, "bio") || "עדיין לא נכתב תיאור."}</p>
            </Section>

            {specifics.length > 0 && (
              <Section title="מה אני מציע">
                <div className="flex flex-col gap-5">
                  {specifics.map((s) => (
                    <div key={s.label}>
                      <p className="mb-2 text-sm text-slate-500">{s.label}</p>
                      <div className="flex flex-wrap gap-2">
                        {s.value.map((v) => (
                          <Chip key={v}>{v}</Chip>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {user.role === "customer" && (
              <Link href={`/chat/${p.id}`} className="inline-flex w-fit items-center gap-2 rounded-2xl border border-violet-200 bg-white px-5 py-3 font-semibold text-violet-700 shadow hover:bg-violet-50">💬 שלחו הודעה</Link>
            )}

            {user.role === "customer" && !isOwner && (
              <Section id="book" title="הזמנת שירות">
                <BookingForm providerId={p.id} slots={slotsFor(str(p.a, "hours"))} days={activeDays} min={todayIsrael()} />
              </Section>
            )}

            <Section id="reviews" title={`ביקורות${reviews.length ? ` (${reviews.length})` : ""}`}>
              {reviews.length === 0 ? (
                <p className="text-slate-500">עדיין אין ביקורות. הביקורת הראשונה תופיע כאן אחרי שיעור ראשון.</p>
              ) : (
                <div className="flex flex-col gap-5">
                  <p className="text-sm text-slate-500">{recommendPct}% מהלקוחות ממליצים</p>
                  {reviews.map((r) => (
                    <ReviewItem key={r.id} r={r} canReply={isOwner} />
                  ))}
                </div>
              )}
            </Section>
          </div>

          <div className="flex flex-col gap-6">
            {media.length > 0 && (
              <Section title="גלריה ומסמכים">
                <div className="grid grid-cols-3 gap-2">
                  {media.filter((m) => m.isImage).map((m) => (
                    <a key={m.id} href={`/api/files/${m.fileId}`} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/files/${m.fileId}`} alt={m.title} className="aspect-square w-full rounded-xl object-cover" />
                    </a>
                  ))}
                </div>
                <ul className="mt-3 flex flex-col gap-1.5">
                  {media.filter((m) => !m.isImage).map((m) => (
                    <li key={m.id}>
                      <a href={`/api/files/${m.fileId}`} target="_blank" rel="noreferrer" className="font-semibold text-violet-700 hover:underline">
                        📄 {{ resume: "קורות חיים", certificate: "תעודה", portfolio: "עבודה", gallery: "קובץ" }[m.kind]}: {m.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            {achievements.length > 0 && (
              <Section title="הישגים">
                <ul className="flex flex-wrap gap-2">
                  {achievements.map((a) => (
                    <li key={a.label} className="rounded-full bg-violet-50 px-3 py-1.5 text-sm font-semibold text-violet-700">{a.emoji} {a.label}</li>
                  ))}
                </ul>
              </Section>
            )}
            <Section title="ציון אמון">
              <div className="flex items-end gap-2">
                <span className="text-5xl font-extrabold">{p.trust.score}</span>
                <span className="pb-1.5 text-slate-500">/ 100 · {p.trust.level}</span>
              </div>
              <div className="mt-4 flex flex-col gap-3">
                {p.trust.parts.map((t) => (
                  <div key={t.key}>
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>{t.label}</span>
                      <span>{Math.round(t.value)}/{t.max}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500" style={{ width: `${(t.value / t.max) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-slate-500">{p.completedJobs} שיעורים ועבודות שהושלמו</p>
            </Section>

            <Section title="פרטים">
              <dl className="flex flex-col gap-3 text-slate-700">
                {[
                  ["ניסיון", str(p.a, "experience")],
                  ["שפות", list(p.a, "languages").join(", ")],
                  ["אזור עבודה", str(p.a, "workArea")],
                ]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-sm text-slate-500">{k}</dt>
                      <dd className="font-medium">{v}</dd>
                    </div>
                  ))}
              </dl>
            </Section>

            <Section title="זמינות">
              <div className="flex flex-wrap gap-2">
                {days.map((d) => (
                  <span
                    key={d}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold ${activeDays.includes(d) ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-500"}`}
                  >
                    {d}
                  </span>
                ))}
              </div>
              {str(p.a, "hours") && <p className="mt-4 text-slate-600">שעות: {str(p.a, "hours")}</p>}
            </Section>
            {user.role === "customer" && <ReportUser userId={p.id} label={`דיווח על ${p.firstName}`} source="פרופיל" />}
          </div>
        </div>
      </main>
    </>
  );
}
