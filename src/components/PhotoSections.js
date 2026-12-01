import Image from "next/image";
import { LOOKBOOK } from "@/lib/config";
import LookbookSlider from "@/components/LookbookSlider";

function Photo({ photo, sizes }) {
  return (
    <div className="relative h-full overflow-hidden rounded-2xl bg-[#E5E5E5]">
      <Image
        src={photo.image_url}
        alt={photo.alt || LOOKBOOK.subtitle}
        fill
        sizes={sizes}
        className="object-cover"
        style={{ objectPosition: "50% 30%" }}
      />
    </div>
  );
}

// Foto model: 2 foto besar + galeri LOOKBOOK. Diatur dari admin > Foto Model.
export default function PhotoSections({ featured, lookbook }) {
  if (featured.length === 0 && lookbook.length === 0) return null;

  return (
    <section id="lookbook" className="mx-auto max-w-[1100px] scroll-mt-24 px-4 pb-24 pt-16 sm:px-6">
      {featured.length > 0 && (
        <div className={`grid aspect-[3/2] gap-3 sm:gap-5 ${featured.length > 1 ? "grid-cols-[2fr_1fr]" : "grid-cols-1"}`}>
          {featured.map((p, i) => (
            <Photo key={p.id} photo={p} sizes={i === 0 && featured.length > 1 ? "(min-width: 1100px) 700px, 66vw" : "(min-width: 1100px) 350px, 34vw"} />
          ))}
        </div>
      )}

      {lookbook.length > 0 && (
        <>
          <div className="mt-14 text-center font-heading uppercase leading-tight">
            <h2 className="text-[clamp(1.5rem,5vw,2.25rem)] font-bold tracking-[0.01em]">{LOOKBOOK.title}</h2>
            <p className="text-[clamp(0.85rem,2.4vw,1.1rem)] font-light">{LOOKBOOK.subtitle}</p>
          </div>
          <div className="mt-6">
            <LookbookSlider photos={lookbook} fallbackAlt={LOOKBOOK.subtitle} />
          </div>
        </>
      )}
    </section>
  );
}
