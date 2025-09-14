import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"
import { SectionHeading } from "../components/SectionHeading"
import { IconCard } from "../components/IconCard"
import { 
  Shield, 
  Heart, 
  Download, 
  Users
} from "lucide-react"

export function WhyGloria() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const differentiators = [
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Patient Data Ownership",
      description: "Secure health wallet with granular sharing controls. Patients decide what to share, when, and with whom—ensuring dignity and autonomy."
    },
    {
      icon: <Heart className="w-6 h-6" />,
      title: "Human-Centered Design",
      description: "Built for neurodegenerative patients to remain active narrators of their care. Gentle, conversational AI that preserves voice and story."
    },
    {
      icon: <Download className="w-6 h-6" />,
      title: "Clinical Transformation",
      description: "Transforms fragmented reflections into structured insights that enrich care without adding paperwork. Reveals the person behind the diagnosis."
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "Ecosystem Bridge",
      description: "Connects patients, caregivers, and providers in ways traditional systems cannot. Fosters connection while providing clinical value."
    }
  ]

  return (
    <section id="why-gloria" className="section-spacing bg-gray-50">
      <div className="container">
        <SectionHeading
          eyebrow="Why Gloria"
          title="The pilot of a human-centered healthcare ecosystem"
          subtitle="Built on a larger vision of decentralized health, Gloria restores voice, strengthens bonds, and redefines care as something deeply human."
        />

        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8 }}
          className="mt-16 grid md:grid-cols-2 gap-8"
        >
          {differentiators.map((item, index) => (
            <IconCard
              key={item.title}
              icon={item.icon}
              title={item.title}
              description={item.description}
              delay={index * 0.1}
            />
          ))}
        </motion.div>

        {/* Additional Context */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-16 text-center max-w-4xl mx-auto"
        >
          <div className="card p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">
              More than a hackathon prototype
            </h3>
            <p className="text-lg text-gray-600 leading-relaxed mb-6">
              Gloria represents the pilot of a human-centered healthcare ecosystem. 
              By giving patients ownership of their stories and data, we're building 
              a future where care is deeply human and patients remain at the center 
              of their own healthcare journey.
            </p>
            <p className="text-gray-600 leading-relaxed">
              This isn't just about preserving memories—it's about restoring voice, 
              strengthening bonds, and creating a healthcare system that honors the 
              dignity and agency of every patient, especially those facing the 
              challenges of neurodegenerative conditions.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
