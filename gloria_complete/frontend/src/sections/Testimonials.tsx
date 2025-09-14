import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"
import { SectionHeading } from "../components/SectionHeading"
import { IconCard } from "../components/IconCard"
import { 
  Heart, 
  Shield, 
  Users, 
  Lightbulb
} from "lucide-react"

export function Testimonials() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const vision = [
    {
      icon: <Heart className="w-6 h-6" />,
      title: "Preserve Voice",
      description: "Ensuring no patient's voice is silenced, inspired by the hidden journal of Dr. Martin Chalfie's grandmother."
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Secure Ownership",
      description: "Patients control their data through granular sharing controls in a secure health wallet."
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "Strengthen Bonds",
      description: "Fostering connection between patients, caregivers, and families during challenging times."
    },
    {
      icon: <Lightbulb className="w-6 h-6" />,
      title: "Transform Care",
      description: "Providing clinicians with structured insights that reveal the person behind the diagnosis."
    }
  ]

  return (
    <section className="section-spacing bg-gray-50">
      <div className="container">
        <SectionHeading
          eyebrow="Our Vision"
          title="Building the future of human-centered healthcare"
          subtitle="Gloria is more than a prototype—it's the foundation for a healthcare ecosystem that honors dignity, preserves voice, and strengthens human connection."
        />

        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8 }}
          className="mt-16 grid md:grid-cols-2 gap-8"
        >
          {vision.map((item, index) => (
            <IconCard
              key={item.title}
              icon={item.icon}
              title={item.title}
              description={item.description}
              delay={index * 0.1}
            />
          ))}
        </motion.div>

        {/* Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-16 text-center max-w-2xl mx-auto"
        >
          <div className="card p-8">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              Join us in redefining care
            </h3>
            <p className="text-gray-600 leading-relaxed">
              We're building Gloria as a pilot for decentralized, patient-centered healthcare. 
              Help us create a future where every patient's voice is heard and their dignity is preserved.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
