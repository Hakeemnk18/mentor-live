import Bear from "../../user/components/ui/Bear";
import "./faculty-success.css";

/* Confetti pieces: horizontal drift, spin, colour and start delay (all fixed, so the burst looks the same each time) */
const CONFETTI = [
  { left: "8%", dx: "-30px", rot: "260deg", color: "#FF6B5E", delay: 0 },
  { left: "16%", dx: "18px", rot: "-200deg", color: "#FFD447", delay: 120 },
  { left: "24%", dx: "-14px", rot: "320deg", color: "#9262F5", delay: 60 },
  { left: "33%", dx: "24px", rot: "180deg", color: "#2FBF8F", delay: 220 },
  { left: "42%", dx: "-8px", rot: "400deg", color: "#FF6B5E", delay: 40 },
  { left: "51%", dx: "12px", rot: "-260deg", color: "#FFB020", delay: 180 },
  { left: "60%", dx: "-22px", rot: "300deg", color: "#9262F5", delay: 100 },
  { left: "69%", dx: "16px", rot: "220deg", color: "#FFD447", delay: 260 },
  { left: "78%", dx: "-18px", rot: "-340deg", color: "#2FBF8F", delay: 80 },
  { left: "87%", dx: "26px", rot: "280deg", color: "#FF6B5E", delay: 200 },
  { left: "94%", dx: "-10px", rot: "360deg", color: "#FFB020", delay: 140 },
];

/* What happens next, in order */
const NEXT_STEPS = [
  "Our team reviews your profile and subjects.",
  "We email you at the address you gave, once the review is done.",
  "If approved, your profile goes live for students.",
];

/**
 * Shown after a tutor sends the faculty request: the mascot celebrates, a check badge draws in,
 * a short confetti burst plays once, and the text cascades in. Decorative motion is off
 * when the visitor prefers reduced motion (see faculty-success.css).
 */
export default function FacultySubmittedPanel({
  email,
  onHome,
}: {
  /** The address the tutor gave; shown so they know where the reply goes. */
  email?: string;
  onHome: () => void;
}) {
  return (
    <div className="relative overflow-hidden px-6 sm:px-10 py-10 sm:py-12 text-center">
      {/* confetti burst (decorative) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-full">
        {CONFETTI.map((c, i) => (
          <span
            key={i}
            className="ml-confetti-piece"
            style={{
              left: c.left,
              background: c.color,
              animationDelay: `${c.delay}ms`,
              ["--ml-dx" as string]: c.dx,
              ["--ml-rot" as string]: c.rot,
            }}
          />
        ))}
      </div>

      {/* mascot on a soft glow */}
      <div className="relative mx-auto w-[168px] h-[168px] flex items-center justify-center">
        <span
          aria-hidden="true"
          className="ml-success-glow absolute inset-0 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(146,98,245,.35), rgba(146,98,245,0) 68%)" }}
        />
        <div className="ml-success-bear relative w-[132px]">
          <div className="animate-ml-bob" style={{ animationDuration: "3.2s" }}>
            <Bear pose="celebrate" eager />
          </div>
        </div>
        {/* check badge, drawn in after the mascot arrives */}
        <span className="ml-success-badge absolute right-1 top-3 grid place-items-center h-11 w-11 rounded-full bg-[#2FBF8F] shadow-[0_10px_20px_-8px_rgba(47,191,143,.9)]">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path className="ml-success-tick" d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </div>

      <div className="ml-stagger ml-in mt-6 space-y-3">
        <h2 className="m-0 text-2xl sm:text-[28px] font-bold text-[#2A1650]">Thank you, your request is in</h2>
        <p className="m-0 text-[15px] text-gray-500">
          We will email you once our team has reviewed it{email ? <> at <span className="font-semibold text-[#2A1650]">{email}</span></> : null}.
        </p>

        <ol className="m-0 mx-auto mt-5 max-w-sm list-none p-0 text-left space-y-2.5">
          {NEXT_STEPS.map((text, i) => (
            <li key={text} className="flex items-start gap-3 rounded-xl bg-[#FAF8FE] border border-[#EFE9FA] px-3.5 py-2.5 text-sm text-[#2A1650]">
              <span className="grid place-items-center h-6 w-6 flex-shrink-0 rounded-full bg-[#6D35D9] text-white text-xs font-bold">{i + 1}</span>
              <span className="pt-0.5">{text}</span>
            </li>
          ))}
        </ol>

        <div className="pt-4">
          <button
            type="button"
            onClick={onHome}
            className="cursor-pointer h-12 px-7 rounded-full text-[15px] font-bold text-white bg-[#FF6B5E] hover:bg-[#f25a4d] shadow-[0_10px_24px_-12px_rgba(255,107,94,.9)] transition-colors"
          >
            Back to home
          </button>
        </div>
      </div>
    </div>
  );
}
