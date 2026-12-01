import { BRAND_NAME, CONTACT, SOCIALS } from "@/lib/config";

// Catatan: sengaja TIDAK ada link ke /nugaduh di sini.
const icon = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, "aria-hidden": true };
const linkClass = "inline-flex items-center gap-2.5 text-[14px] hover:text-white";

export default function Footer() {
  return (
    <footer className="bg-[#111111] text-[#CCCCCC]">
      <div className="mx-auto flex max-w-[1100px] flex-col-reverse items-center gap-6 px-5 py-10 text-center sm:flex-row sm:justify-between sm:px-8 sm:text-left">
        <p className="text-[13px]">
          © {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
        </p>

        <ul className="flex flex-col items-center gap-3.5 sm:flex-row sm:gap-8">
          <li>
            <a href={`mailto:${CONTACT.email}`} className={linkClass}>
              <svg {...icon}>
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3.5 6.5L12 13l8.5-6.5" strokeLinejoin="round" />
              </svg>
              {CONTACT.email}
            </a>
          </li>
          {SOCIALS.instagram && (
            <li>
              <a href={SOCIALS.instagram} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${CONTACT.instagram}`} className={linkClass}>
                <svg {...icon}>
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                {CONTACT.instagram}
              </a>
            </li>
          )}
        </ul>
      </div>
    </footer>
  );
}
