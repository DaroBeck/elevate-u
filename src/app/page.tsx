import { CtaSection } from "@/components/home/CtaSection";
import { FeaturedLevels } from "@/components/home/FeaturedLevels";
import { Hero } from "@/components/home/Hero";
import { OfferingsOverview } from "@/components/home/OfferingsOverview";
import { StartPractising } from "@/components/home/StartPractising";
import { WhyUs } from "@/components/home/WhyUs";

// Today's question changes daily.
export const revalidate = 3600;

const today = () => Math.floor(Date.now() / 864e5);

export default function Home() {
  const day = today();
  return (
    <>
      <Hero />
      <StartPractising day={day} />
      <FeaturedLevels />
      <OfferingsOverview />
      <WhyUs />
      <CtaSection />
    </>
  );
}
