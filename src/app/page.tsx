import { CtaSection } from "@/components/home/CtaSection";
import { FeaturedLevels } from "@/components/home/FeaturedLevels";
import { Hero } from "@/components/home/Hero";
import { OfferingsOverview } from "@/components/home/OfferingsOverview";
import { WhyUs } from "@/components/home/WhyUs";

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedLevels />
      <OfferingsOverview />
      <WhyUs />
      <CtaSection />
    </>
  );
}
