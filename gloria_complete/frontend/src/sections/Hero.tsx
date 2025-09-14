import { motion } from "framer-motion"
import { Button } from "../components/ui/button"
import { BadgeRow } from "../components/BadgeRow"
import { scrollToSection } from "../lib/utils"
import { useAnalytics } from "../lib/utils"
import { useNavigate } from "react-router-dom"

export function Hero() {
  const analytics = useAnalytics()
  const navigate = useNavigate()

  const handleDemoClick = () => {
    analytics.track('cta_clicked', { cta: 'try_demo', location: 'hero' })
    scrollToSection('demo')
  }

  const handleHowItWorksClick = () => {
    analytics.track('cta_clicked', { cta: 'see_how_it_works', location: 'hero' })
    scrollToSection('how-it-works')
  }

  const handleLoginClick = () => {
    analytics.track('cta_clicked', { cta: 'login', location: 'hero' })
    navigate('/login')
  }

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 gradient-bg" />
      
      {/* Animated Background Shapes */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            y: [0, -20, 0],
            rotate: [0, 5, 0],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-20 left-10 w-32 h-32 bg-primary/10 rounded-full blur-xl"
        />
        <motion.div
          animate={{
            y: [0, 20, 0],
            rotate: [0, -5, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute bottom-20 right-10 w-40 h-40 bg-secondary/10 rounded-full blur-xl"
        />
        <motion.div
          animate={{
            y: [0, -15, 0],
            x: [0, 10, 0],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-1/2 right-1/4 w-24 h-24 bg-accent/10 rounded-full blur-lg"
        />
      </div>

      <div className="container relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          {/* Main Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold font-serif text-gray-900 mb-6 leading-tight"
          >
            Your Voice,{" "}
            <span className="text-primary">Never Silenced</span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xl sm:text-2xl text-gray-600 mb-8 leading-relaxed max-w-3xl mx-auto"
          >
            Gloria empowers neurodegenerative patients to remain the active narrators of their healthcare through gentle, conversational AI that preserves your story.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12"
          >
            <Button
              size="lg"
              onClick={handleLoginClick}
              className="text-lg px-8 py-4 hover-lift"
            >
              Get Started
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={handleDemoClick}
              className="text-lg px-8 py-4 hover-lift"
            >
              Try the demo
            </Button>
          </motion.div>

          {/* Trusted By */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
          >
            <BadgeRow
              title="Built for the future of human-centered healthcare"
              badges={[
                "Neurodegenerative Care",
                "Family Connection",
                "Clinical Insights",
                "Patient Dignity"
              ]}
            />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
