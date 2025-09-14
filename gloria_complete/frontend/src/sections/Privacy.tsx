import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"
import { SectionHeading } from "../components/SectionHeading"
import { Card, CardContent } from "../components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion"
import { 
  Lock, 
  Download, 
  Share2, 
  Trash2, 
  Shield,
  Eye,
  Key
} from "lucide-react"

export function Privacy() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const privacyFeatures = [
    {
      icon: <Lock className="w-5 h-5" />,
      title: "You own your memories",
      description: "Your data belongs to you. We're just the caretaker."
    },
    {
      icon: <Download className="w-5 h-5" />,
      title: "Export or delete anytime",
      description: "Download everything in standard formats, or delete it all with one click."
    },
    {
      icon: <Share2 className="w-5 h-5" />,
      title: "Private by default",
      description: "Share only what you choose, with granular control over who sees what."
    },
    {
      icon: <Shield className="w-5 h-5" />,
      title: "Encrypted everywhere",
      description: "End-to-end encryption in transit and at rest. Your memories are protected."
    }
  ]

  const faqItems = [
    {
      question: "Where is my data stored?",
      answer: "Your memories are encrypted and stored in secure cloud infrastructure with industry-leading security standards. You can choose to export your data at any time."
    },
    {
      question: "Can I share memories with family members?",
      answer: "Yes! Gloria includes flexible sharing options that let you choose exactly which memories to share and with whom. You maintain full control over your privacy settings."
    },
    {
      question: "What happens if I delete my account?",
      answer: "When you delete your account, all your data is permanently removed from our servers within 30 days. You'll receive a confirmation email once the deletion is complete."
    },
    {
      question: "Does Gloria use my memories for training?",
      answer: "No. Your personal memories are never used to train AI models or shared with third parties. Gloria processes your memories locally to provide insights, but the content remains private."
    },
    {
      question: "How can I export my memories?",
      answer: "You can export your memories in multiple formats including JSON, PDF, and plain text. This ensures you can take your data anywhere, even if you decide to stop using Gloria."
    }
  ]

  return (
    <section id="privacy" className="section-spacing bg-white">
      <div className="container">
        <SectionHeading
          eyebrow="Privacy & Safety"
          title="Your memories, your control"
          subtitle="Privacy isn't just a feature—it's fundamental to how Gloria works. Your memories deserve the highest level of protection and respect."
        />

        {/* Privacy Features Grid */}
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8 }}
          className="mt-16 grid md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {privacyFeatures.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="card p-6 text-center hover-lift"
            >
              <div className="flex justify-center mb-4">
                <div className="p-3 rounded-2xl bg-primary/10 text-primary">
                  {feature.icon}
                </div>
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-600">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Privacy Statement */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-16 max-w-4xl mx-auto"
        >
          <Card className="p-8">
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <div className="p-4 rounded-2xl bg-green-100 text-green-600">
                  <Eye className="w-8 h-8" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                Transparent by design
              </h3>
              <p className="text-lg text-gray-600 leading-relaxed">
                We believe privacy should be simple to understand and easy to control. 
                That's why we've built Gloria with transparency at its core—you always 
                know what's happening with your memories and have the power to change it.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 text-center">
              <div className="space-y-2">
                <Key className="w-6 h-6 text-primary mx-auto" />
                <h4 className="font-semibold text-gray-900">Zero-knowledge architecture</h4>
                <p className="text-sm text-gray-600">
                  We can't read your memories even if we wanted to
                </p>
              </div>
              <div className="space-y-2">
                <Shield className="w-6 h-6 text-primary mx-auto" />
                <h4 className="font-semibold text-gray-900">No data selling</h4>
                <p className="text-sm text-gray-600">
                  Your memories are never sold or shared with advertisers
                </p>
              </div>
              <div className="space-y-2">
                <Trash2 className="w-6 h-6 text-primary mx-auto" />
                <h4 className="font-semibold text-gray-900">Right to be forgotten</h4>
                <p className="text-sm text-gray-600">
                  Complete deletion guaranteed within 30 days
                </p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Privacy FAQ */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-16 max-w-3xl mx-auto"
        >
          <h3 className="text-2xl font-bold text-center text-gray-900 mb-8">
            Privacy FAQ
          </h3>
          <Accordion type="single" collapsible className="space-y-4">
            {faqItems.map((item, index) => (
              <AccordionItem key={index} value={`item-${index}`} className="card px-6">
                <AccordionTrigger className="text-left hover:no-underline">
                  <span className="font-medium">{item.question}</span>
                </AccordionTrigger>
                <AccordionContent className="text-gray-600 leading-relaxed">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  )
}
