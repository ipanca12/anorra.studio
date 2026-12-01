import { ABOUT_TEXT, BRAND_NAME } from "@/lib/config";

export const metadata = { title: "About Us" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16 sm:py-24">
      <h1 className="text-center font-display text-5xl sm:text-6xl">{BRAND_NAME}</h1>
      <div className="mx-auto mb-10 mt-6 h-0.5 w-16 bg-ink" />
      <div className="space-y-5 text-[16px] leading-8 text-[#333]">
        {ABOUT_TEXT.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
  );
}
