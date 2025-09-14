import { motion } from "framer-motion"

interface BadgeRowProps {
  title: string
  badges: string[]
  className?: string
}

export function BadgeRow({ title, badges, className = "" }: BadgeRowProps) {
  return (
    <div className={`text-center ${className}`}>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-sm text-gray-500 mb-4"
      >
        {title}
      </motion.p>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="flex flex-wrap justify-center gap-3"
      >
        {badges.map((badge, index) => (
          <motion.div
            key={badge}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.3 + index * 0.1 }}
            className="px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full text-sm font-medium text-gray-600 border border-gray-200/50"
          >
            {badge}
          </motion.div>
        ))}
      </motion.div>
    </div>
  )
}
