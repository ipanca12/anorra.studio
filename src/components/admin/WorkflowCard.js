/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

// Kartu ringkasan dengan ilustrasi (art: verify | truck | scooter | box | wait).
// Bisa berupa link (href) atau tombol (onClick).
export default function WorkflowCard({ label, value, art, href, onClick, active = false, highlight = false }) {
  const content = (
    <>
      <div className="min-w-0">
        <p className="text-[14px] font-medium leading-snug sm:text-[16px]">{label}</p>
        <p className={`mt-1.5 text-[34px] font-extrabold leading-none tabular-nums sm:text-[42px] ${highlight && value > 0 ? "text-sale" : ""}`}>{value}</p>
      </div>
      <img src={`/admin-art/${art}.png`} alt="" width={64} height={64} className="h-12 w-12 shrink-0 object-contain sm:h-16 sm:w-16" draggable={false} />
    </>
  );
  const cls = `flex w-full items-start justify-between gap-3 rounded-xl border bg-surface p-4 text-left shadow-card transition-all sm:p-5 ${
    active ? "border-ink" : "border-line"
  } ${href || onClick ? "hover:-translate-y-0.5" : ""}`;

  if (href) return <Link href={href} className={cls}>{content}</Link>;
  if (onClick) return <button type="button" onClick={onClick} aria-pressed={active} className={cls}>{content}</button>;
  return <div className={cls}>{content}</div>;
}
