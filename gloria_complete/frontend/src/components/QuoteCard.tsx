import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"

interface QuoteCardProps {
  quote: string
  author: string
  initials: string
  delay?: number
}

export function QuoteCard({ quote, author, initials, delay = 0 }: QuoteCardProps) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.6, delay }}
      className="card p-8 hover-lift"
    >
      <blockquote className="text-lg text-gray-700 leading-relaxed mb-6">
        "{quote}"
      </blockquote>
      <div className="flex items-center">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mr-4">
          <span className="text-primary font-semibold">{initials}</span>
        </div>
        <div>
          <p className="font-medium text-gray-900">{author}</p>
        </div>
      </div>
    </motion.div>
  )
}
