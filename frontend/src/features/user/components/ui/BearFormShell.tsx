import Bear, { type BearPose } from "./Bear";
import Reveal from "./Reveal";

type Props = {
  /** Small tag above the bubble, e.g. "STEP 1 OF 3" */
  tag: string;
  /** What the bear says */
  says: string;
  pose: BearPose;
  children: React.ReactNode;
};

/** Page body with the talking bear on one side and a form on the other (Book Tutor, Book a Demo). */
const BearFormShell: React.FC<Props> = ({ tag, says, pose, children }) => (
  <section className="relative overflow-hidden bg-[#F1ECFA] px-5 pt-[clamp(20px,3.5vw,44px)] pb-[clamp(40px,5vw,64px)]">
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
      style={{ backgroundImage: "radial-gradient(rgba(109,53,217,.12) 1.5px,transparent 1.6px)", backgroundSize: "26px 26px" }}
    />
    <Reveal className="relative max-w-[940px] mx-auto flex flex-col md:flex-row bg-white rounded-[30px] overflow-hidden shadow-[0_40px_80px_-40px_rgba(42,22,80,.5)]">
      {/* Bear panel: beside the form from tablets up; on phones a short strip, bubble and bear side by side */}
      <div
        className="md:flex-[1_1_0] min-w-0 bg-ml-hero text-white px-5 md:px-6 pt-5 md:pt-6 flex flex-col gap-3 md:gap-5 relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="absolute w-[420px] h-[420px] -right-[160px] -top-[180px] rounded-full"
          style={{ background: "radial-gradient(circle,rgba(146,98,245,.6),rgba(146,98,245,0) 65%)" }}
        />
        <span className="relative self-start px-3.5 py-[7px] rounded-full bg-ml-coral text-ml-deep text-xs font-extrabold tracking-[0.14em] whitespace-nowrap">
          {tag}
        </span>
        <div className="relative flex items-end gap-3 md:contents">
          <div
            aria-live="polite"
            className="relative flex-1 md:flex-none min-w-0 self-center md:self-start mb-4 md:mb-0 bg-white text-ml-deep rounded-[20px_20px_6px_20px] md:rounded-[22px_22px_22px_6px] px-4 py-3 md:px-[18px] md:py-4 font-bold text-[15px] md:text-base leading-[1.4] shadow-[0_18px_40px_-14px_rgba(20,8,50,.6)] max-w-[300px]"
          >
            {says}
          </div>
          <div className="relative ml-auto md:ml-0 md:mt-auto w-[104px] md:w-auto flex-shrink-0 flex justify-center">
            <div
              aria-hidden="true"
              className="absolute left-[4%] right-[4%] -bottom-10 h-[100px] rounded-[50%] hidden md:block"
              style={{ background: "linear-gradient(180deg,#F1F7FF,#A9CBF5)" }}
            />
            <div className="relative w-full md:w-[64%] max-w-[210px] mb-2 md:mb-[22px] animate-ml-bob" style={{ animationDuration: "4s" }}>
              <Bear pose={pose} eager />
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="md:flex-[1.5_1_0] min-w-0 p-[clamp(20px,3vw,34px)] flex flex-col gap-5">{children}</div>
    </Reveal>
  </section>
);

export default BearFormShell;
