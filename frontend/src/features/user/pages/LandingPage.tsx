import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import BannerCarousel from "../components/BannerCarousel";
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
  const { hash } = useLocation();
  const howRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.substring(1));
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [hash]);

  return (
    <div>
      <HomeHero onHowItWorks={() => howRef.current?.scrollIntoView({ behavior: "smooth" })} />
      <HomeStats />
      <BannerCarousel />
      <CombinedPoolSection />
      <HowItWorks ref={howRef} />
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
