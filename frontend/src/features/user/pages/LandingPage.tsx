import { useRef } from "react";
import BannerCarousel from "../components/BannerCarousel";
import DemoBanner from "../components/DemoBanner";
import HomeHero from "../components/home/HomeHero";
import HomeStats from "../components/home/HomeStats";
import CombinedPoolSection from "../components/home/CombinedPoolSection";
import HowItWorks from "../components/home/HowItWorks";
import FacultySection from "../components/home/FacultySection";
import FacultyRegisterSection from "../components/home/FacultyRegisterSection";
import TestimonialSection from "../components/home/TestimonialSection";
import BlogSection from "../components/home/BlogSection";
import CtaSection from "../components/home/CtaSection";
import SocialSection from "../components/home/SocialSection";

const LandingPage: React.FC = () => {
  const howRef = useRef<HTMLElement>(null);

  return (
    <div>
      <HomeHero onHowItWorks={() => howRef.current?.scrollIntoView({ behavior: "smooth" })} />
      <HomeStats />
      <BannerCarousel />
      <CombinedPoolSection />
      <HowItWorks ref={howRef} />
      <DemoBanner className="max-w-[1200px] mx-auto px-5 pt-[clamp(48px,6vw,80px)]" />
      <FacultySection />
      <FacultyRegisterSection />
      <TestimonialSection />
      <BlogSection />
      <SocialSection />
      <CtaSection />
    </div>
  );
};

export default LandingPage;
