import { AppliancesSection } from "./components/AppliancesSection";
import { HeroSection } from "./components/HeroSection";
import { HowItWorksSection } from "./components/HowItWorksSection";
import { Reveal } from "./components/Reveal";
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
      <Reveal>
        <SafetySection />
      </Reveal>
      <Reveal>
        <HowItWorksSection />
      </Reveal>
      <Reveal>
        <VideoHelpSection />
      </Reveal>
      <Reveal>
        <AppliancesSection />
      </Reveal>
      <SiteFooter />
    </div>
  );
}
