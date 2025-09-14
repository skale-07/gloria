import { motion } from "framer-motion"
import { Button } from "../components/ui/button"
import { scrollToSection } from "../lib/utils"
import { useAnalytics } from "../lib/utils"
import { Mail } from "lucide-react"
import { useNavigate } from "react-router-dom"

export function CTASection() {
  const analytics = useAnalytics()
  const navigate = useNavigate()

  const handleDemoClick = () => {
    analytics.track('cta_clicked', { cta: 'try_demo', location: 'final_cta' })
    scrollToSection('demo')
  }

  const handleContactClick = () => {
    analytics.track('cta_clicked', { cta: 'contact_us', location: 'final_cta' })
    window.location.href = 'mailto:hello@gloria.app'
  }

  const handleGetStartedClick = () => {
    analytics.track('cta_clicked', { cta: 'get_started', location: 'final_cta' })
    navigate('/login')
  }

  return (
    <section className="section-spacing bg-gradient-to-br from-primary/5 to-secondary/5">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center max-w-4xl mx-auto"
        >
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-gray-900 mb-6"
          >
            Help us build the future of healthcare
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-xl text-gray-600 mb-8 leading-relaxed"
          >
            Gloria is currently in development as a pilot for human-centered healthcare. 
            Explore our prototype and join us in creating a system that preserves patient voice and dignity.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Button
              size="lg"
              onClick={handleGetStartedClick}
              className="text-lg px-8 py-4 hover-lift"
            >
              Get Started
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={handleContactClick}
              className="text-lg px-8 py-4 hover-lift"
            >
              <Mail className="w-5 h-5 mr-2" />
              Contact us
            </Button>
          </motion.div>

          {/* Development Status */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="mt-12 pt-8 border-t border-gray-200"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-primary mb-1">Pilot</div>
                <div className="text-sm text-gray-600">Prototype in development</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary mb-1">Research</div>
                <div className="text-sm text-gray-600">Based on clinical insights</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary mb-1">Open</div>
                <div className="text-sm text-gray-600">Community-driven vision</div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
