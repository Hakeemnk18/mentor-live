import Bear, { type BearPose } from "./Bear";
import Reveal from "./Reveal";

type Props = {
  /** Small tag above the bubble, e.g. "STEP 1 OF 3" */
  tag: string;
  /** What the bear says */
  says: string;
  pose: BearPose;
  children: React.ReactNode;
  /** Phones: a short bear panel, so the form starts higher on the screen */
  compact?: boolean;
};

/** Page body with the talking bear on one side and a form on the other (Book Tutor, Book a Demo). */
const BearFormShell: React.FC<Props> = ({ tag, says, pose, children, compact = false }) => (
  <section className="relative overflow-hidden bg-[#F1ECFA] px-5 pt-[clamp(28px,6vw,80px)] pb-[clamp(48px,7vw,96px)] min-h-[85vh]">
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
      style={{ backgroundImage: "radial-gradient(rgba(109,53,217,.12) 1.5px,transparent 1.6px)", backgroundSize: "26px 26px" }}
    />
    <Reveal className="relative max-w-[1080px] mx-auto flex flex-wrap bg-white rounded-[38px] overflow-hidden shadow-[0_40px_80px_-40px_rgba(42,22,80,.5)]">
      {/* Bear panel */}
      <div
        className={`flex-[1_1_320px] bg-ml-hero text-white px-7 flex flex-col gap-5 relative overflow-hidden ${
          compact ? "pt-6 pb-6 lg:pt-8 lg:pb-0 lg:min-h-[380px]" : "pt-8 min-h-[340px] md:min-h-[380px]"
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute w-[420px] h-[420px] -right-[160px] -top-[180px] rounded-full"
          style={{ background: "radial-gradient(circle,rgba(146,98,245,.6),rgba(146,98,245,0) 65%)" }}
        />
        <span className="relative self-start px-3.5 py-[7px] rounded-full bg-ml-coral text-ml-deep text-xs font-extrabold tracking-[0.14em] whitespace-nowrap">
          {tag}
        </span>
        <div
          aria-live="polite"
          className="relative bg-white text-ml-deep rounded-[22px_22px_22px_6px] px-[18px] py-4 font-bold text-base leading-[1.45] shadow-[0_18px_40px_-14px_rgba(20,8,50,.6)] max-w-[300px]"
        >
          {says}
        </div>
        <div className={`relative mt-auto justify-center ${compact ? "hidden lg:flex" : "flex"}`}>
          <div
            aria-hidden="true"
            className="absolute left-[4%] right-[4%] -bottom-10 h-[100px] rounded-[50%]"
            style={{ background: "linear-gradient(180deg,#F1F7FF,#A9CBF5)" }}
          />
          <div className="relative w-[64%] max-w-[230px] mb-[22px] animate-ml-bob" style={{ animationDuration: "4s" }}>
            <Bear pose={pose} eager />
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex-[1.5_1_440px] min-w-0 p-[clamp(26px,4vw,48px)] flex flex-col gap-[26px]">{children}</div>
    </Reveal>
  </section>
);

export default BearFormShell;
