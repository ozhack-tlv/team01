import Link from "next/link";
import { VerifiedBadge } from "@/components/providers";
import { kmLabel } from "@/lib/geo";
import type { Job } from "@/lib/jobs";

export function JobCard({ job, km, status }: { job: Job; km?: number | null; status?: string }) {
  return (
    <Link href={`/jobs/${job.id}`} className="block rounded-3xl border border-white bg-white/80 p-5 shadow-lg shadow-violet-500/5 transition hover:-translate-y-0.5 hover:shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-extrabold">{job.title}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>{job.businessName}{job.businessType ? ` · ${job.businessType}` : ""}</span>
            {job.verified && <VerifiedBadge />}
          </p>
        </div>
        <span className="shrink-0 rounded-2xl bg-emerald-50 px-3 py-1.5 text-lg font-extrabold text-emerald-700">{job.pay > 0 ? `₪${job.pay}/שעה` : "לפי הסכמה"}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-violet-50 px-2.5 py-1 text-violet-700">מגיל {job.minAge}</span>
        {job.city && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">📍 {job.city}{job.neighborhood ? `, ${job.neighborhood}` : ""}</span>}
        {typeof km === "number" && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{kmLabel(km)}</span>}
        {job.days && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{job.days}</span>}
        {job.hours && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{job.hours}</span>}
        {status && <span className="rounded-full bg-fuchsia-100 px-2.5 py-1 text-fuchsia-700">{status}</span>}
      </div>
    </Link>
  );
}
