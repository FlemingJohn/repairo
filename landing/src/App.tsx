import { AppliancesSection } from "./components/AppliancesSection";
import { HeroSection } from "./components/HeroSection";
import { HowItWorksSection } from "./components/HowItWorksSection";
import { SafetySection } from "./components/SafetySection";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { VideoHelpSection } from "./components/VideoHelpSection";

export function App() {
  return (
    <div className="page">
      <div className="hero-background">
        <SiteHeader />
        <main>
          <HeroSection />
        </main>
      </div>
      <HowItWorksSection />
      <VideoHelpSection />
      <AppliancesSection />
      <SafetySection />
      <SiteFooter />
    </div>
  );
}
