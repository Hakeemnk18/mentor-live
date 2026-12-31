import BookDemoLink from "../BookDemoLink";
import CtaLink from "../ui/CtaLink";
import Reveal from "../ui/Reveal";
import { useBusinessInfo } from "../../../../shared/utils/useBusinessInfo";
import Bear from "../ui/Bear";

const CtaSection: React.FC = () => {
  const business = useBusinessInfo();
  return (
  <section className="max-w-[1200px] mx-auto px-5 py-[clamp(72px,9vw,120px)]">
    <Reveal variant="zoom">
      <div className="relative rounded-[40px] bg-ml-plum text-white overflow-hidden p-[clamp(32px,5vw,64px)] flex flex-wrap gap-6 items-center">
        <div
          aria-hidden="true"
          className="absolute -right-[120px] -top-[120px] w-[420px] h-[420px] rounded-full"
          style={{ background: "radial-gradient(circle,rgba(146,98,245,.7),rgba(146,98,245,0) 65%)" }}
        />
        <Reveal stagger delay={200} className="relative flex-[1_1_420px] min-w-0 flex flex-col gap-5">
          <h2 className="m-0 font-display font-extrabold text-[clamp(38px,5.4vw,66px)] leading-none tracking-[-0.04em]">
            Ready to make
            <br />
            <span className="inline-block bg-ml-coral px-[0.14em] pb-[0.06em] rounded-[0.12em] mt-[0.08em]">learning fun</span>
          </h2>
          <p className="m-0 text-lg leading-relaxed text-ml-soft max-w-[28em]">
            Join Mentor Live and experience personalised online learning
          </p>
          <div className="flex flex-wrap gap-3 items-center">
            <CtaLink to="/book-tutor" size="lg">Book a Tutor</CtaLink>
            <BookDemoLink tone="white" size="lg" />
          </div>
          <a href={`tel:${business.phoneTel}`} className="self-start flex flex-col text-white hover:text-ml-peach transition-colors">
            <span className="text-xs font-bold text-ml-soft">Prefer to talk? Call us</span>
            <span className="font-extrabold text-xl tracking-[0.01em]">{business.phone}</span>
          </a>
        </Reveal>
        <div className="relative flex-[0_1_280px] min-w-[200px] flex justify-center">
          <div className="w-full max-w-[220px] animate-ml-bob" style={{ animationDuration: "3.6s" }}>
            <Bear pose="study" />
          </div>
        </div>
      </div>
    </Reveal>
  </section>
  );
};

export default CtaSection;
