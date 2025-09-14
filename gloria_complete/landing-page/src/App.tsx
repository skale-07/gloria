import { Navbar } from "@/components/Navbar"
import { Hero } from "@/sections/Hero"
import { Primer } from "@/sections/Primer"
import { HowItWorks } from "@/sections/HowItWorks"
import { Demo } from "@/sections/Demo"
import { WhyGloria } from "@/sections/WhyGloria"
import { Privacy } from "@/sections/Privacy"
import { Testimonials } from "@/sections/Testimonials"
import { FAQ } from "@/sections/FAQ"
import { CTASection } from "@/sections/CTASection"
import { Footer } from "@/sections/Footer"

function App() {
  return (
    <div className="min-h-screen bg-background">
      {/* Skip to content link for accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      
      <Navbar />
      
      <main id="main-content">
        <Hero />
        <Primer />
        <HowItWorks />
        <Demo />
        <WhyGloria />
        <Privacy />
        <Testimonials />
        <FAQ />
        <CTASection />
      </main>
      
      <Footer />
    </div>
  )
}

export default App
