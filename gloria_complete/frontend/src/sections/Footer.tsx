import { motion } from "framer-motion"
import { Mail, Twitter, Linkedin, Github } from "lucide-react"

export function Footer() {
  const currentYear = new Date().getFullYear()

  const footerLinks = {
    Product: [
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Demo', href: '#demo' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Features', href: '#features' }
    ],
    Company: [
      { label: 'About', href: '#about' },
      { label: 'Privacy', href: '#privacy' },
      { label: 'Security', href: '#security' },
      { label: 'Careers', href: '#careers' }
    ],
    Support: [
      { label: 'Help Center', href: '#help' },
      { label: 'Contact', href: '#contact' },
      { label: 'FAQ', href: '#faq' },
      { label: 'Community', href: '#community' }
    ]
  }

  const socialLinks = [
    { icon: Twitter, href: 'https://twitter.com/gloria', label: 'Twitter' },
    { icon: Linkedin, href: 'https://linkedin.com/company/gloria', label: 'LinkedIn' },
    { icon: Github, href: 'https://github.com/gloria', label: 'GitHub' }
  ]

  return (
    <footer className="bg-gray-900 text-white">
      <div className="container py-16">
        <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-8">
          {/* Brand */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="lg:col-span-1"
          >
            <div className="font-serif text-2xl font-bold mb-4">Gloria</div>
            <p className="text-gray-400 leading-relaxed mb-6">
              A gentle home for your memories. Preserving, connecting, and sharing 
              life's most precious moments with empathy and care.
            </p>
            <div className="flex space-x-4">
              {socialLinks.map((social) => (
                <motion.a
                  key={social.label}
                  href={social.href}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
                  aria-label={social.label}
                >
                  <social.icon className="w-5 h-5" />
                </motion.a>
              ))}
            </div>
          </motion.div>

          {/* Links */}
          {Object.entries(footerLinks).map(([category, links], index) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true }}
            >
              <h3 className="font-semibold mb-4">{category}</h3>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        {/* Bottom Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          viewport={{ once: true }}
          className="mt-12 pt-8 border-t border-gray-800"
        >
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="text-gray-400 text-sm mb-4 md:mb-0">
              © {currentYear} Gloria. All rights reserved.
            </div>
            <div className="flex items-center space-x-6 text-sm text-gray-400">
              <a href="mailto:hello@gloria.app" className="flex items-center hover:text-white transition-colors">
                <Mail className="w-4 h-4 mr-2" />
                hello@gloria.app
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </footer>
  )
}
