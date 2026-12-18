import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function BrandLogo({ href = "/", subtitle = false }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm transition-transform group-hover:scale-[1.03]">
        <ShieldCheck className="h-5 w-5 text-emerald-400" />
      </div>
      <div className="flex flex-col">
        <span className="text-[15px] font-semibold tracking-tight text-slate-900">
          DealCheck <span className="text-emerald-600">PK</span>
        </span>
        {subtitle && (
          <span className="text-[11px] text-slate-500 leading-none">
            Used-Market Scam Auditor
          </span>
        )}
      </div>
    </Link>
  );
}
