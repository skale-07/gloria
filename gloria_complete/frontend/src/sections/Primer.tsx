import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"
import { SectionHeading } from "../components/SectionHeading"
import { IconCard } from "../components/IconCard"
import { Card, CardContent } from "../components/ui/card"
import { 
  Heart, 
  Link, 
  Clock,
  FileText,
  Users,
  Lightbulb
} from "lucide-react"

export function Primer() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const features = [
    {
      icon: <Heart className="w-6 h-6" />,
      title: "Patient Ownership",
      description: "Secure health wallet where patients control what data to share, ensuring dignity and autonomy in their care."
    },
    {
      icon: <Link className="w-6 h-6" />,
      title: "Family Connection",
      description: "Caregivers contribute photos and prompts, fostering connection and preserving family bonds during difficult times."
    },
    {
      icon: <Clock className="w-6 h-6" />,
      title: "Clinical Insights",
      description: "Doctors receive structured, thematic summaries that reveal the person behind the diagnosis, not just symptoms."
    }
  ]

  return (
    <section id="what-is-gloria" className="section-spacing bg-white">
      <div className="container">
        <SectionHeading
          eyebrow="What is Gloria?"
          title="Inspired by stories that matter"
          subtitle="Gloria was born from Nobel Laureate Dr. Martin Chalfie's grandmother—who lost her voice to disease but left behind a hidden journal. We ensure no patient's voice is silenced again."
        />

        <div className="mt-16 grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Column - Description */}
          <motion.div
            ref={ref}
            initial={{ opacity: 0, x: -50 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
            transition={{ duration: 0.8 }}
            className="space-y-6"
          >
            <p className="text-lg text-gray-600 leading-relaxed">
              Through gentle, conversational prompts, Gloria captures reflections, moods, 
              and daily logs, weaving them into a living web of memories and health data. 
              Patients maintain control in a secure, personal health wallet, deciding what 
              to share with caregivers and doctors.
            </p>
            <p className="text-lg text-gray-600 leading-relaxed">
              Gloria bridges patients, caregivers, and providers in ways traditional systems 
              cannot. Caregivers contribute photos and encouragement, while doctors receive 
              concise, thematic summaries that reveal the person behind the diagnosis.
            </p>
          </motion.div>

          {/* Right Column - Illustrative Cards */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 50 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="space-y-4"
          >
            {/* Stacked Cards Animation */}
            <div className="relative">
              <motion.div
                animate={{
                  rotate: [0, 2, 0],
                  y: [0, -5, 0],
                }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="absolute inset-0"
              >
                <Card className="p-6 bg-primary/5 border-primary/20">
                  <CardContent className="p-0">
                    <div className="flex items-center space-x-3 mb-3">
                      <FileText className="w-5 h-5 text-primary" />
                      <span className="font-medium text-gray-900">Memory Fragment</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      "Grandma always said, 'Never leave home without kindness in your pocket.'"
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                animate={{
                  rotate: [0, -1, 0],
                  y: [0, 3, 0],
                }}
                transition={{
                  duration: 8,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="relative z-10 ml-4 mt-4"
              >
                <Card className="p-6 bg-secondary/5 border-secondary/20">
                  <CardContent className="p-0">
                    <div className="flex items-center space-x-3 mb-3">
                      <Users className="w-5 h-5 text-secondary" />
                      <span className="font-medium text-gray-900">Connected Story</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      "This connects to your memory about helping strangers at the bus stop..."
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                animate={{
                  rotate: [0, 1, 0],
                  y: [0, -2, 0],
                }}
                transition={{
                  duration: 7,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="relative z-20 ml-8 mt-4"
              >
                <Card className="p-6 bg-accent/5 border-accent/20">
                  <CardContent className="p-0">
                    <div className="flex items-center space-x-3 mb-3">
                      <Lightbulb className="w-5 h-5 text-accent" />
                      <span className="font-medium text-gray-900">Living Narrative</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      "Your grandmother's wisdom continues to guide your actions today..."
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Feature Cards */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-20 grid md:grid-cols-3 gap-8"
        >
          {features.map((feature, index) => (
            <IconCard
              key={feature.title}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
              delay={index * 0.1}
            />
          ))}
        </motion.div>
      </div>
    </section>
  )
}
