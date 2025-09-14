import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"
import { SectionHeading } from "../components/SectionHeading"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion"

export function FAQ() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const faqItems = [
    {
      question: "How much does Gloria cost?",
      answer: "Gloria offers a free tier for individuals and families to get started. Premium plans are available for advanced features like enhanced AI analysis, unlimited storage, and family sharing tools. We believe everyone deserves access to memory preservation tools."
    },
    {
      question: "Who owns my memories and data?",
      answer: "You do. Always. Gloria operates on the principle that your memories belong to you. You can export, download, or delete your data at any time. We provide the tools, but the content is yours."
    },
    {
      question: "How do I add memories to Gloria?",
      answer: "You can add memories through voice recordings, typed notes, or by uploading existing documents and photos. Gloria supports multiple input methods to make it as easy as possible to capture your memories in the way that feels most natural to you."
    },
    {
      question: "Who can see my memories?",
      answer: "Only you, unless you choose to share them. Gloria is private by default. You can share specific memories or collections with family members, caregivers, or trusted individuals through granular sharing controls."
    },
    {
      question: "Can I export my memories?",
      answer: "Yes! You can export your memories in multiple formats including PDF, JSON, and plain text. This ensures you can take your data anywhere and maintain access even if you decide to stop using Gloria."
    },
    {
      question: "Is Gloria accessible for people with disabilities?",
      answer: "Absolutely. Gloria is designed with accessibility in mind, including screen reader compatibility, keyboard navigation, voice input options, and high contrast modes. We're committed to making memory preservation accessible to everyone."
    },
    {
      question: "How can I contact support?",
      answer: "You can reach our support team through email, chat, or our help center. We're here to help with any questions about using Gloria, technical issues, or concerns about your privacy and data."
    }
  ]

  return (
    <section id="faq" className="section-spacing bg-white">
      <div className="container">
        <SectionHeading
          eyebrow="FAQ"
          title="Frequently asked questions"
          subtitle="Everything you need to know about Gloria, from privacy to pricing to accessibility."
        />

        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8 }}
          className="mt-16 max-w-4xl mx-auto"
        >
          <Accordion type="single" collapsible className="space-y-4">
            {faqItems.map((item, index) => (
              <AccordionItem key={index} value={`item-${index}`} className="card px-6">
                <AccordionTrigger className="text-left hover:no-underline py-6">
                  <span className="font-medium text-lg">{item.question}</span>
                </AccordionTrigger>
                <AccordionContent className="text-gray-600 leading-relaxed pb-6">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>

        {/* Contact CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-16 text-center"
        >
          <div className="card p-8 max-w-2xl mx-auto">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              Still have questions?
            </h3>
            <p className="text-gray-600 mb-6">
              Our support team is here to help. We're committed to making sure 
              you have everything you need to get the most out of Gloria.
            </p>
            <a
              href="mailto:support@gloria.app"
              className="inline-flex items-center px-6 py-3 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors font-medium"
            >
              Contact Support
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
