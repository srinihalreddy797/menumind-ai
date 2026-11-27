import { AssistantPreview } from "@/components/landing/AssistantPreview";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { RestaurantDiscovery } from "@/components/landing/RestaurantDiscovery";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <Hero />
        <HowItWorks />
        <AssistantPreview />
        <RestaurantDiscovery />
      </main>
      <SiteFooter />
    </>
  );
}
