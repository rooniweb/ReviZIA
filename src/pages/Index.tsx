import Navbar from "@/components/layout/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import ProblemSection from "@/components/landing/ProblemSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import PremiumSection from "@/components/landing/PremiumSection";
import CTASection from "@/components/landing/CTASection";
import Footer from "@/components/layout/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <ProblemSection />
      <div id="features">
        <FeaturesSection />
      </div>
      <div id="premium">
        <PremiumSection />
      </div>
      <CTASection />
      <Footer />
    </div>
  );
};

export default Index;
