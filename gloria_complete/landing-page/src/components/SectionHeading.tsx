import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"

interface SectionHeadingProps {
  eyebrow: string
  title: string
  subtitle?: string
  className?: string
}

export function SectionHeading({ eyebrow, title, subtitle, className = "" }: SectionHeadingProps) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  return (
    <div ref={ref} className={`text-center max-w-3xl mx-auto ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 0.6 }}
        className="space-y-4"
      >
        <p className="text-sm font-medium text-primary uppercase tracking-wider">
          {eyebrow}
        </p>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-gray-900">
          {title}
        </h2>
        {subtitle && (
          <p className="text-lg text-gray-600 leading-relaxed">
            {subtitle}
          </p>
        )}
      </motion.div>
    </div>
  )
}
