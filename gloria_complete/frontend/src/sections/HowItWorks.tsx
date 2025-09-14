import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"
import { SectionHeading } from "../components/SectionHeading"
import { IconCard } from "../components/IconCard"
import { 
  Upload, 
  Brain, 
  Share2,
  ArrowRight
} from "lucide-react"

export function HowItWorks() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const steps = [
    {
      number: "01",
      icon: <Upload className="w-8 h-8" />,
      title: "Add Memories",
      description: "Upload notes, voice recordings, or type fragments about people, places, and moments that matter to you.",
      details: "Whether it's a quick voice note about your grandmother's cooking or a written memory about your childhood home, every fragment helps build your story."
    },
    {
      number: "02",
      icon: <Brain className="w-8 h-8" />,
      title: "Gloria Connects",
      description: "Gloria finds patterns, themes, and connections between your memories, creating a rich tapestry of your life.",
      details: "She identifies recurring themes, connects people across different memories, and helps you see the bigger picture of your life's narrative."
    },
    {
      number: "03",
      icon: <Share2 className="w-8 h-8" />,
      title: "Share & Reflect",
      description: "Generate warm narratives, create timelines, and get gentle prompts for deeper reflection and sharing.",
      details: "Create beautiful stories to share with family, generate timelines of important events, and receive thoughtful prompts that encourage deeper exploration of your memories."
    }
  ]

  return (
    <section id="how-it-works" className="section-spacing bg-gray-50">
      <div className="container">
        <SectionHeading
          eyebrow="How it works"
          title="Three simple steps to preserve your story"
          subtitle="Gloria makes it easy to capture, connect, and share your most precious memories."
        />

        <div className="mt-16 space-y-16">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              ref={ref}
              initial={{ opacity: 0, y: 50 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
              transition={{ duration: 0.8, delay: index * 0.2 }}
              className={`grid lg:grid-cols-2 gap-12 items-center ${
                index % 2 === 1 ? 'lg:grid-flow-col-dense' : ''
              }`}
            >
              {/* Content */}
              <div className={`space-y-6 ${index % 2 === 1 ? 'lg:col-start-2' : ''}`}>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary">
                    {step.icon}
                  </div>
                  <div>
                    <span className="text-sm font-medium text-primary uppercase tracking-wider">
                      Step {step.number}
                    </span>
                    <h3 className="text-2xl font-bold text-gray-900">
                      {step.title}
                    </h3>
                  </div>
                </div>
                
                <p className="text-lg text-gray-600 leading-relaxed">
                  {step.description}
                </p>
                
                <p className="text-gray-500 leading-relaxed">
                  {step.details}
                </p>
              </div>

              {/* Visual/Icon */}
              <div className={`${index % 2 === 1 ? 'lg:col-start-1' : ''}`}>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  transition={{ duration: 0.3 }}
                  className="card p-12 text-center hover-lift"
                >
                  <div className="flex justify-center mb-6">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-primary">
                      {step.icon}
                    </div>
                  </div>
                  <div className="text-6xl font-bold text-primary/20 mb-4">
                    {step.number}
                  </div>
                  <h4 className="text-xl font-semibold text-gray-900 mb-2">
                    {step.title}
                  </h4>
                  <p className="text-gray-600">
                    {step.description}
                  </p>
                </motion.div>
              </div>

              {/* Arrow (except for last step) */}
              {index < steps.length - 1 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                  transition={{ duration: 0.8, delay: index * 0.2 + 0.4 }}
                  className="hidden lg:block absolute left-1/2 transform -translate-x-1/2 mt-8"
                >
                  <div className="w-12 h-12 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center">
                    <ArrowRight className="w-6 h-6 text-gray-400" />
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
