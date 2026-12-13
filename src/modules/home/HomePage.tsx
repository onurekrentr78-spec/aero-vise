import { FaqSection } from './FaqSection';
import { FooterSection } from './FooterSection';
import { HeroSection } from './HeroSection';
import { HowItWorksSection } from './HowItWorksSection';
import { UnifiedModelSection } from './UnifiedModelSection';

/**
 * Modular Home Page composition (--ANA SAYFA + 2. Sayfa + SSS + İletişim).
 * Each section can be developed, reordered, or replaced independently.
 */
export function HomePage() {
  return (
    <main>
      <HeroSection />
      <HowItWorksSection />
      <UnifiedModelSection />
      <FaqSection />
      <FooterSection />
    </main>
  );
}
