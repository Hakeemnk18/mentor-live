import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHero from "../ui/PageHero";
import { ArrowRight, Check } from "../ui/Icons";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  WHATSAPP_URL,
} from "../../../../shared/constants/contact";

export type LegalSection = {
  id: string;
  title: string;
  body: React.ReactNode;
};

type LegalLayoutProps = {
  title: string;
  intro: string;
  effectiveDate: string;
  /** A few key points, shown first so people get the main idea quickly */
  summary: string[];
  sections: LegalSection[];
  /** Link to the other legal page */
  other: { to: string; label: string };
};

/** Bullet list used inside legal sections. */
export const LegalList: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="m-0 p-0 list-none flex flex-col gap-3">
    {items.map((item, i) => (
      <li key={i} className="flex gap-3">
        <span className="mt-[9px] w-2 h-2 flex-shrink-0 rounded-full bg-ml-coral" aria-hidden />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

/** Shared layout for the Privacy Policy and Terms of Service pages: easy to scan and read. */
const LegalLayout: React.FC<LegalLayoutProps> = ({ title, intro, effectiveDate, summary, sections, other }) => {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | Mentor Live`;
    return () => {
      document.title = previous;
    };
  }, [title]);

  // highlight the section being read: the last one whose top has passed just below the header
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = 140;
      let current = sections[0]?.id ?? "";
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      // at the very bottom, the last section is the one being read
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1]?.id ?? current;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);

  return (
    <div className="bg-ml-page min-h-screen">
      <PageHero eyebrow="Mentor Live · Legal" title={title} sub={intro} />

      <div className="relative z-[2] max-w-[1100px] mx-auto px-5 -mt-[clamp(48px,5vw,64px)] pb-[clamp(56px,8vw,96px)]">
        {/* In short */}
        <div className="bg-white rounded-[24px] sm:rounded-[28px] shadow-[0_18px_40px_-24px_rgba(42,22,80,.35)] p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="m-0 font-display font-extrabold text-[20px] sm:text-[22px] text-ml-ink tracking-[-0.02em]">In short</h2>
            <span className="text-[13px] font-semibold text-ml-muted">Effective date: {effectiveDate}</span>
          </div>
          <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2">
            {summary.map((point) => (
              <li key={point} className="flex gap-3 items-start rounded-2xl bg-ml-lav/60 p-3.5 text-[15px] leading-relaxed text-ml-ink">
                <span className="mt-0.5 w-6 h-6 flex-shrink-0 rounded-full bg-ml-violet text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 lg:mt-10 flex gap-10 items-start">
          {/* Contents (desktop) */}
          <nav aria-label="On this page" className="hidden lg:block w-[250px] flex-shrink-0 sticky top-[96px]">
            <span className="block mb-3 text-xs font-extrabold tracking-[0.16em] text-ml-muted uppercase">On this page</span>
            <ol className="m-0 p-0 list-none flex flex-col gap-1 border-l-2 border-ml-line">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={`-ml-[2px] block border-l-2 pl-4 py-1.5 text-[14px] leading-snug transition-colors ${
                      active === s.id
                        ? "border-ml-coral text-ml-ink font-bold"
                        : "border-transparent text-ml-muted hover:text-ml-ink"
                    }`}
                  >
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* Sections */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            {sections.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-[96px] bg-white rounded-[22px] sm:rounded-[24px] border border-ml-line/70 p-5 sm:p-7"
              >
                <h2 className="m-0 mb-3 flex items-center gap-3 font-display font-extrabold text-[19px] sm:text-[21px] text-ml-ink tracking-[-0.02em]">
                  <span className="w-9 h-9 flex-shrink-0 rounded-xl bg-ml-lav text-ml-plum flex items-center justify-center text-[15px]">
                    {i + 1}
                  </span>
                  {s.title}
                </h2>
                <div className="text-[16px] leading-[1.75] text-ml-ink/85 flex flex-col gap-3">{s.body}</div>
              </section>
            ))}

            {/* Contact */}
            <div className="mt-2 rounded-[24px] bg-ml-hero text-white p-6 sm:p-8">
              <h2 className="m-0 font-display font-extrabold text-[22px] tracking-[-0.02em]">Questions? Talk to us</h2>
              <p className="m-0 mt-1.5 text-ml-soft text-[15px]">Mentor Live Support Team. We are happy to help.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={`tel:${CONTACT_PHONE_TEL}`}
                  className="inline-flex items-center h-11 px-5 rounded-full bg-ml-coral text-ml-deep font-extrabold text-[15px] hover:brightness-105 transition"
                >
                  Call {CONTACT_PHONE_DISPLAY}
                </a>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-white/30 bg-white/10 font-bold text-[15px] hover:bg-white/20 transition-colors"
                >
                  <span className="w-2 h-2 rounded-full bg-[#25D366]" aria-hidden />
                  WhatsApp
                </a>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex items-center h-11 px-5 rounded-full border border-white/30 bg-white/10 font-bold text-[15px] hover:bg-white/20 transition-colors break-all"
                >
                  {CONTACT_EMAIL}
                </a>
              </div>
            </div>

            <Link
              to={other.to}
              className="self-start inline-flex items-center gap-2 mt-2 font-extrabold text-[15px] text-ml-violet hover:text-ml-plum"
            >
              Read our {other.label}
              <ArrowRight />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LegalLayout;
