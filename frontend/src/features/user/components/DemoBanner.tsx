import BookDemoLink from "./BookDemoLink";
import Bear from "./ui/Bear";
import CtaLink from "./ui/CtaLink";
import { ArrowRight } from "./ui/Icons";
import Reveal from "./ui/Reveal";
import type { DemoContext } from "../../../shared/utils/demoLink";

type Props = {
  context?: DemoContext;
  className?: string;
};

/** Wide "try a demo class" strip, placed between sections. */
const DemoBanner: React.FC<Props> = ({ context, className = "" }) => (
  <Reveal variant="zoom" className={className}>
    <div className="relative overflow-hidden rounded-[32px] bg-ml-rose px-[clamp(22px,4vw,48px)] py-[clamp(26px,3.4vw,40px)] flex flex-wrap items-center gap-x-8 gap-y-5">
      <div className="hidden sm:block flex-[0_0_120px] w-[120px] -my-3">
        <Bear pose="phone" />
      </div>
      <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-2">
        <h2 className="m-0 font-display font-extrabold text-[clamp(26px,3.4vw,40px)] leading-[1.05] tracking-[-0.03em] text-ml-deep">
          Not sure yet? Try a demo class.
        </h2>
        <p className="m-0 text-base leading-relaxed text-ml-body max-w-[34em]">
          Choose your syllabus, class and subject. We'll call you to fix a time that suits you.
        </p>
      </div>
      <div className="w-full sm:w-auto flex flex-col sm:flex-row gap-3">
        <BookDemoLink context={context}>
          Book a Demo
          <ArrowRight className="w-[18px] h-[18px]" />
        </BookDemoLink>
        <CtaLink to="/book-tutor" tone="outline">Book a Tutor</CtaLink>
      </div>
    </div>
  </Reveal>
);

export default DemoBanner;
