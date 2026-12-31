import { Link } from "react-router-dom";
import CtaLink from "../ui/CtaLink";
import Reveal from "../ui/Reveal";
import Bear from "../ui/Bear";

const STEPS = [
  { title: "Tell us about you", text: "Your subjects, classes, fees and class times" },
  { title: "Confirm your phone", text: "A 6-digit code, so we know it is really you" },
  { title: "Go live after review", text: "Our team checks every request before your profile appears" },
];

/** Landing-page call to action for tutors. Links to the public sign-up page. */
const FacultyRegisterSection: React.FC = () => (
  <section
    id="register-as-tutor"
    aria-labelledby="register-as-tutor-title"
    className="max-w-[1200px] mx-auto px-4 sm:px-5 py-[clamp(56px,8vw,104px)]"
  >
    <Reveal variant="zoom">
      <div className="relative isolate overflow-hidden rounded-[32px] sm:rounded-[40px] bg-ml-night text-white p-[clamp(24px,5vw,60px)] flex flex-wrap gap-8 items-center">
        {/* soft glows, decorative only */}
        <div
          aria-hidden="true"
          className="absolute -right-[140px] -top-[140px] w-[420px] h-[420px] rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle,rgba(146,98,245,.7),rgba(146,98,245,0) 65%)" }}
        />
        <div
          aria-hidden="true"
          className="absolute -left-[160px] -bottom-[180px] w-[440px] h-[440px] rounded-full pointer-events-none animate-ml-float"
          style={{ background: "radial-gradient(circle,rgba(255,107,94,.35),rgba(255,107,94,0) 65%)" }}
        />

        <div className="relative flex-[1_1_420px] min-w-0 flex flex-col gap-5">
          <Reveal>
            <p className="m-0 text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-ml-peach">
              For tutors
            </p>
          </Reveal>

          <Reveal delay={80}>
            <h2
              id="register-as-tutor-title"
              className="m-0 font-display font-extrabold text-[clamp(34px,5vw,60px)] leading-[0.98] tracking-[-0.04em]"
            >
              Teach what you love,
              <br />
              <span className="inline-block bg-ml-coral text-ml-deep px-[0.14em] pb-[0.04em] rounded-[0.12em] mt-[0.08em] -rotate-[1.5deg]">
                on your terms
              </span>
            </h2>
          </Reveal>

          <Reveal delay={140}>
            <p className="m-0 text-base sm:text-lg leading-relaxed text-ml-soft max-w-[30em]">
              Register as a tutor on Mentor Live. Choose your subjects, fees and class times, and
              reach students who are looking for a teacher like you.
            </p>
          </Reveal>

          <Reveal stagger delay={180} className="flex flex-col gap-3">
            {STEPS.map((step, index) => (
              <div
                key={step.title}
                className="flex gap-3 items-start rounded-2xl bg-white/[0.06] border border-white/10 p-3 sm:p-4"
              >
                <span className="h-9 w-9 shrink-0 rounded-full bg-ml-coral text-ml-deep font-extrabold grid place-items-center">
                  {index + 1}
                </span>
                <span className="flex flex-col min-w-0">
                  <span className="font-bold text-[15px] sm:text-base">{step.title}</span>
                  <span className="text-sm text-ml-soft">{step.text}</span>
                </span>
              </div>
            ))}
          </Reveal>

          <Reveal delay={260}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <Link
                to="/join-as-faculty"
                className="group ml-cta-ring relative w-full sm:w-auto h-14 px-8 rounded-full bg-ml-coral text-ml-deep font-extrabold text-[17px] inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_14px_30px_-12px_rgba(255,107,94,.9)] transition-transform duration-200 hover:-translate-y-[3px] hover:text-ml-deep active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ml-peach/60"
              >
                Register as a tutor
                <span
                  aria-hidden="true"
                  className="inline-block text-xl transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
              <CtaLink to="/faculty-login" tone="ghost" size="lg" className="w-full sm:w-auto">
                Faculty Login
              </CtaLink>
            </div>
            <p className="m-0 mt-3 text-sm text-ml-soft">Free to apply. Takes about 5 minutes.</p>
          </Reveal>
        </div>

        <div className="relative flex-[0_1_240px] min-w-[180px] hidden sm:flex justify-center">
          <div className="w-full max-w-[220px] animate-ml-bob" style={{ animationDuration: "3.6s" }}>
            <Bear pose="guide" />
          </div>
        </div>
      </div>
    </Reveal>
  </section>
);

export default FacultyRegisterSection;
