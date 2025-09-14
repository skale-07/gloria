import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useAnalytics } from "../lib/utils"
import { SectionHeading } from "../components/SectionHeading"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Badge } from "../components/ui/badge"
import { Send, Sparkles, CheckCircle } from "lucide-react"

export function Demo() {
  const analytics = useAnalytics()
  const [memoryInput, setMemoryInput] = useState("")
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedStory, setGeneratedStory] = useState("")
  const [hasSubmitted, setHasSubmitted] = useState(false)

  const availableTags = ["Childhood", "Relationships", "Traditions", "Wisdom"]
  
  const demoMemoryPack = [
    "Dusty baseball diamond at Roosevelt Elementary.",
    "Maria's voice calling us in for dinner.",
    "Tamales every December with the grandkids.",
    "Never leave home without kindness in your pocket."
  ]

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    )
  }

  const handleSubmit = async () => {
    if (!memoryInput.trim()) return

    setIsGenerating(true)
    analytics.track('demo_submitted', { 
      memoryLength: memoryInput.length,
      selectedTags: selectedTags.length
    })

    // Simulate AI processing
    setTimeout(() => {
      const story = generateMockStory(memoryInput, selectedTags)
      setGeneratedStory(story)
      setIsGenerating(false)
      setHasSubmitted(true)
    }, 2000)
  }

  const generateMockStory = (input: string, tags: string[]) => {
    const baseStories = {
      "Dusty baseball diamond at Roosevelt Elementary.": "The worn leather of your childhood baseball glove still holds the memory of those endless summer afternoons at Roosevelt Elementary. The diamond, with its patchy grass and chalk lines that never stayed straight, was where you learned that sometimes the best memories come from the simplest places. Your friends' laughter echoes across that field even now, a reminder that joy can be found in the most ordinary moments.",
      
      "Maria's voice calling us in for dinner.": "Maria's voice, warm and familiar, cutting through the neighborhood noise to call everyone home for dinner. That voice carried more than words—it carried love, belonging, and the promise of stories shared around the table. Even years later, you can still hear the way she'd stretch out 'dinner' into two syllables, making it sound like an invitation to something sacred.",
      
      "Tamales every December with the grandkids.": "December wouldn't be December without the kitchen filled with the smell of masa and the sound of laughter as the grandkids learned to fold tamales. Each one a little different, each one made with love and the hope that traditions would carry forward. The sticky fingers, the flour-covered aprons, and the stories told between batches—these are the moments that bind families across generations.",
      
      "Never leave home without kindness in your pocket.": "Those words, passed down like a precious heirloom, have guided countless small decisions and shaped countless interactions. Kindness in your pocket—always available, never heavy, and capable of changing someone's entire day. This simple wisdom has become your north star, a reminder that the most powerful thing you can carry isn't something you buy, but something you choose."
    }

    // Try to match exact input first
    if (baseStories[input as keyof typeof baseStories]) {
      return baseStories[input as keyof typeof baseStories]
    }

    // Generate based on tags and input
    const tagContext = tags.length > 0 ? ` (related to ${tags.join(", ")})` : ""
    return `"${input}"${tagContext} - This memory fragment holds within it the essence of a moment that shaped who you are. Gloria would help you explore the connections between this memory and others in your collection, finding patterns and themes that reveal the deeper story of your life. Through gentle prompts and thoughtful reflection, you'd discover how this single moment connects to the larger tapestry of your experiences.`
  }

  const resetDemo = () => {
    setMemoryInput("")
    setSelectedTags([])
    setGeneratedStory("")
    setHasSubmitted(false)
    setIsGenerating(false)
  }

  return (
    <section id="demo" className="section-spacing bg-white">
      <div className="container">
        <SectionHeading
          eyebrow="Live Demo"
          title="See Gloria in action"
          subtitle="Try our interactive demo and watch how Gloria transforms memory fragments into meaningful stories."
        />

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mt-16 max-w-4xl mx-auto"
        >
          <Card className="p-8">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl mb-4">Add a memory fragment</CardTitle>
              <p className="text-gray-600">
                Try one of these examples or add your own memory fragment
              </p>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Example Memory Pack */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-gray-700">Example memory fragments:</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {demoMemoryPack.map((memory, index) => (
                    <motion.button
                      key={index}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setMemoryInput(memory)}
                      className="p-3 text-left text-sm bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200 hover:border-gray-300"
                    >
                      "{memory}"
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Memory Input */}
              <div className="space-y-4">
                <Input
                  placeholder="Type your memory fragment here..."
                  value={memoryInput}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMemoryInput(e.target.value)}
                  className="text-lg py-3"
                />

                {/* Tag Selection */}
                <div className="space-y-3">
                  <p className="text-sm font-medium text-gray-700">Add context tags (optional):</p>
                  <div className="flex flex-wrap gap-2">
                    {availableTags.map((tag) => (
                      <Badge
                        key={tag}
                        variant={selectedTags.includes(tag) ? "default" : "outline"}
                        className="cursor-pointer hover:bg-primary/10 transition-colors"
                        onClick={() => toggleTag(tag)}
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Submit Button */}
                <Button
                  onClick={handleSubmit}
                  disabled={!memoryInput.trim() || isGenerating}
                  size="lg"
                  className="w-full text-lg py-3"
                >
                  {isGenerating ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="mr-2"
                      >
                        <Sparkles className="w-5 h-5" />
                      </motion.div>
                      Gloria is thinking...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Generate Story
                    </>
                  )}
                </Button>
              </div>

              {/* Generated Story */}
              <AnimatePresence>
                {generatedStory && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                    className="mt-8 p-6 bg-gradient-to-br from-primary/5 to-secondary/5 rounded-2xl border border-primary/20"
                  >
                    <div className="flex items-center mb-4">
                      <CheckCircle className="w-6 h-6 text-primary mr-2" />
                      <h3 className="text-lg font-semibold text-gray-900">Generated Story</h3>
                    </div>
                    <p className="text-gray-700 leading-relaxed italic">
                      {generatedStory}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Reset Button */}
              {hasSubmitted && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1 }}
                  className="text-center"
                >
                  <Button
                    variant="outline"
                    onClick={resetDemo}
                    size="sm"
                  >
                    Try Another Memory
                  </Button>
                </motion.div>
              )}

              {/* Disclosure */}
              <div className="text-center pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-500">
                  <strong>This is a simulation.</strong> No data is stored. 
                  In the real Gloria app, your memories are processed privately and securely.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  )
}
