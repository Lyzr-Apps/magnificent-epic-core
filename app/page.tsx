'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MessageCircle, Send, X, Minimize2, ThumbsUp, ThumbsDown, History, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  text: string
  sender: 'customer' | 'agent'
  timestamp: Date
  sources?: string[]
  confidence?: number
  status?: 'sent' | 'delivered' | 'read'
  metadata?: Record<string, any>
}

interface Conversation {
  id: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
  status: 'active' | 'resolved'
}

interface EscalationData {
  email: string
  issue: string
  priority: string
}

const SAMPLE_KNOWLEDGE_BASE = [
  {
    id: 1,
    question: "What are your business hours?",
    answer: "Our customer support team is available 24/7 to assist you. However, our main office operates Monday-Friday from 9 AM to 6 PM EST. For urgent matters outside these hours, you can submit a ticket and we'll respond within 24 hours."
  },
  {
    id: 2,
    question: "How do I reset my password?",
    answer: "To reset your password: 1) Click 'Forgot Password' on the login page, 2) Enter your email address, 3) Check your email for a reset link, 4) Click the link and create a new password, 5) Sign in with your new password. The reset link expires after 24 hours for security."
  },
  {
    id: 3,
    question: "What's your refund policy?",
    answer: "We offer a 30-day money-back guarantee on all purchases. If you're not satisfied, contact our support team with your order number and reason for return. Once approved, refunds are processed within 5-7 business days. Shipping costs are non-refundable unless the item was defective."
  },
  {
    id: 4,
    question: "How long does shipping take?",
    answer: "Standard shipping typically takes 5-7 business days. Express shipping is available for 2-3 business days delivery. International orders may take 10-15 business days depending on the destination. You'll receive a tracking number via email once your order ships."
  },
  {
    id: 5,
    question: "Do you offer bulk discounts?",
    answer: "Yes! We offer volume discounts on orders over 10 units. Please contact our sales team at sales@company.com with your requirements, and we'll provide a custom quote. Bulk orders typically include free shipping and dedicated account support."
  }
]

export default function CustomerSupportApp() {
  const [isOpen, setIsOpen] = useState(false)
  const [currentConversation, setCurrentConversation] = useState<Conversation>(() => ({
    id: `conv-${Date.now()}`,
    messages: [{
      id: 'welcome-msg',
      text: "Hi! I'm your customer support assistant. I'm here to help with any questions about our products or services. What can I assist you with today?",
      sender: 'agent',
      timestamp: new Date(),
      status: 'read'
    }],
    createdAt: new Date(),
    updatedAt: new Date(),
    status: 'active'
  }))
  const [conversationHistory, setConversationHistory] = useState<Conversation[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showEscalationForm, setShowEscalationForm] = useState(false)
  const [escalationData, setEscalationData] = useState<EscalationData>({ email: '', issue: '', priority: 'medium' })
  const [ratedMessages, setRatedMessages] = useState<Set<string>>(new Set())
  const [showHistory, setShowHistory] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [currentConversation.messages])

  const searchKnowledgeBase = (query: string): { answer: string; sources: string[]; confidence: number } | null => {
    const queryLower = query.toLowerCase()
    let bestMatch = null
    let highestScore = 0

    SAMPLE_KNOWLEDGE_BASE.forEach(item => {
      const questionScore = item.question.toLowerCase().includes(queryLower) ? 10 : 0
      const answerScore = item.answer.toLowerCase().split(' ').filter(word => queryLower.includes(word)).length
      const totalScore = questionScore + answerScore

      if (totalScore > highestScore) {
        highestScore = totalScore
        bestMatch = item
      }
    })

    if (bestMatch && highestScore > 2) {
      return {
        answer: bestMatch.answer,
        sources: [`FAQ: ${bestMatch.question}`],
        confidence: Math.min(0.95, 0.5 + (highestScore / 20))
      }
    }

    return null
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      text: inputValue,
      sender: 'customer',
      timestamp: new Date(),
      status: 'sent'
    }

    const updatedConversation = {
      ...currentConversation,
      messages: [...currentConversation.messages, userMessage],
      updatedAt: new Date()
    }
    setCurrentConversation(updatedConversation)
    setInputValue('')
    setIsLoading(true)

    setTimeout(() => {
      const kbResult = searchKnowledgeBase(inputValue)

      let agentMessage: Message
      if (kbResult) {
        agentMessage = {
          id: `msg-${Date.now()}-agent`,
          text: kbResult.answer,
          sender: 'agent',
          timestamp: new Date(),
          status: 'read',
          sources: kbResult.sources,
          confidence: kbResult.confidence,
          metadata: {
            processing_time: '1.2s',
            knowledge_base_searched: true,
            conversation_context_used: true
          }
        }
      } else {
        agentMessage = {
          id: `msg-${Date.now()}-agent`,
          text: "I couldn't find specific information about that in our knowledge base. Would you like me to connect you with our support team? They'll be able to provide more personalized assistance.",
          sender: 'agent',
          timestamp: new Date(),
          status: 'read',
          sources: [],
          confidence: 0.5,
          metadata: {
            processing_time: '0.8s',
            knowledge_base_searched: true,
            conversation_context_used: true
          }
        }
      }

      setCurrentConversation(prev => ({
        ...prev,
        messages: [...prev.messages, agentMessage],
        updatedAt: new Date()
      }))
      setIsLoading(false)
    }, 1500)
  }

  const handleEscalation = (e: React.FormEvent) => {
    e.preventDefault()
    if (!escalationData.email || !escalationData.issue) return

    const ticketId = `TICKET-${Date.now().toString().slice(-6)}`
    const escalationMessage: Message = {
      id: `msg-${Date.now()}-escalation`,
      text: `Thank you for reaching out. I've created support ticket ${ticketId} for you. Our support team will contact you at ${escalationData.email} within 24 hours to assist with your issue.`,
      sender: 'agent',
      timestamp: new Date(),
      status: 'read'
    }

    setCurrentConversation(prev => ({
      ...prev,
      messages: [...prev.messages, escalationMessage],
      updatedAt: new Date(),
      status: 'resolved'
    }))
    setShowEscalationForm(false)
    setEscalationData({ email: '', issue: '', priority: 'medium' })
  }

  const handleRateMessage = (messageId: string, rating: 'up' | 'down') => {
    setRatedMessages(prev => new Set(prev).add(messageId))
  }

  const saveConversation = () => {
    setConversationHistory(prev => [currentConversation, ...prev])
    setCurrentConversation({
      id: `conv-${Date.now()}`,
      messages: [{
        id: 'welcome-msg',
        text: "Hi! I'm your customer support assistant. I'm here to help with any questions about our products or services. What can I assist you with today?",
        sender: 'agent',
        timestamp: new Date(),
        status: 'read'
      }],
      createdAt: new Date(),
      updatedAt: new Date(),
      status: 'active'
    })
    setIsOpen(false)
  }

  const loadConversation = (conversation: Conversation) => {
    setCurrentConversation(conversation)
    setShowHistory(false)
  }

  const closeChat = () => {
    if (currentConversation.messages.length > 1) {
      saveConversation()
    } else {
      setIsOpen(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-2xl mx-auto">
        <Card className="p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Customer Support</h1>
          <p className="text-gray-600 mb-6">Open the chat widget in the bottom-right corner to get started</p>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h2 className="font-semibold text-gray-900 mb-3">How it works:</h2>
            <ul className="space-y-2 text-sm text-gray-700">
              <li>Click the chat icon in the bottom-right corner</li>
              <li>Ask any question about our products or services</li>
              <li>Our AI agent will search our knowledge base and provide answers instantly</li>
              <li>Rate responses with thumbs up or down</li>
              <li>Request escalation to human support if needed</li>
              <li>Access your chat history anytime</li>
            </ul>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Sample questions you can ask:</h3>
            <div className="grid grid-cols-1 gap-2">
              {SAMPLE_KNOWLEDGE_BASE.map(item => (
                <button
                  key={item.id}
                  onClick={() => {
                    setIsOpen(true)
                    setTimeout(() => {
                      setInputValue(item.question)
                    }, 300)
                  }}
                  className="text-left p-3 rounded-lg bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-300 transition-colors"
                >
                  <p className="text-sm text-blue-600 font-medium">{item.question}</p>
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {isOpen && (
        <div className="fixed bottom-20 right-8 w-96 max-h-screen md:max-h-96 shadow-2xl rounded-lg overflow-hidden bg-white flex flex-col z-50">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <MessageCircle size={20} />
              <span className="font-semibold">Customer Support</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="p-1 hover:bg-blue-500 rounded-lg transition-colors"
                title="Chat history"
              >
                <History size={18} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-blue-500 rounded-lg transition-colors"
              >
                <Minimize2 size={18} />
              </button>
              <button
                onClick={closeChat}
                className="p-1 hover:bg-blue-500 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {showHistory ? (
            <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
              <h3 className="font-semibold text-gray-900 mb-3">Chat History</h3>
              {conversationHistory.length === 0 ? (
                <p className="text-sm text-gray-500">No past conversations yet</p>
              ) : (
                <div className="space-y-2">
                  {conversationHistory.map(conv => (
                    <button
                      key={conv.id}
                      onClick={() => loadConversation(conv)}
                      className="w-full text-left p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                    >
                      <p className="text-xs text-gray-500">{conv.createdAt.toLocaleString()}</p>
                      <p className="text-sm text-gray-800 line-clamp-2">{conv.messages[1]?.text || 'Conversation'}</p>
                      <span className={cn(
                        'text-xs mt-1 inline-block px-2 py-1 rounded',
                        conv.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                      )}>
                        {conv.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 bg-gray-50 space-y-3">
                {currentConversation.messages.map(message => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex gap-2',
                      message.sender === 'customer' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-xs px-4 py-2 rounded-lg',
                        message.sender === 'customer'
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-gray-200 text-gray-900 rounded-bl-none'
                      )}
                    >
                      <p className="text-sm leading-relaxed">{message.text}</p>
                      <p className={cn(
                        'text-xs mt-1',
                        message.sender === 'customer' ? 'text-blue-100' : 'text-gray-600'
                      )}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-current opacity-70">
                          <p className="text-xs font-semibold mb-1">Sources:</p>
                          {message.sources.map((source, idx) => (
                            <p key={idx} className="text-xs">{source}</p>
                          ))}
                        </div>
                      )}
                    </div>
                    {message.sender === 'agent' && !ratedMessages.has(message.id) && (
                      <div className="flex gap-1 items-center">
                        <button
                          onClick={() => handleRateMessage(message.id, 'up')}
                          className="p-1 hover:bg-gray-300 rounded-lg transition-colors"
                          title="Helpful"
                        >
                          <ThumbsUp size={14} className="text-gray-600" />
                        </button>
                        <button
                          onClick={() => handleRateMessage(message.id, 'down')}
                          className="p-1 hover:bg-gray-300 rounded-lg transition-colors"
                          title="Not helpful"
                        >
                          <ThumbsDown size={14} className="text-gray-600" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-2">
                    <div className="bg-gray-200 text-gray-900 px-4 py-2 rounded-lg rounded-bl-none">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="border-t border-gray-200 p-4 bg-white">
                {currentConversation.status !== 'resolved' && (
                  <button
                    onClick={() => setShowEscalationForm(true)}
                    className="w-full text-sm text-blue-600 hover:text-blue-700 font-medium mb-3 py-1"
                  >
                    Talk to a human
                  </button>
                )}
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <Input
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    placeholder="Type your message..."
                    disabled={isLoading || currentConversation.status === 'resolved'}
                    className="flex-1 text-sm"
                  />
                  <Button
                    type="submit"
                    disabled={!inputValue.trim() || isLoading || currentConversation.status === 'resolved'}
                    className="bg-blue-600 hover:bg-blue-700"
                    size="sm"
                  >
                    <Send size={16} />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      )}

      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-8 right-8 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all animate-bounce z-40"
          title="Open chat"
        >
          <MessageCircle size={24} />
        </button>
      )}

      <Dialog open={showEscalationForm} onOpenChange={setShowEscalationForm}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>Connect with Support Team</DialogTitle>
          <DialogDescription>
            Please provide your information and describe your issue. Our team will get back to you within 24 hours.
          </DialogDescription>

          <form onSubmit={handleEscalation} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Email Address</label>
              <Input
                type="email"
                value={escalationData.email}
                onChange={e => setEscalationData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="your@email.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Priority Level</label>
              <Select value={escalationData.priority} onValueChange={value => setEscalationData(prev => ({ ...prev, priority: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Issue Description</label>
              <Textarea
                value={escalationData.issue}
                onChange={e => setEscalationData(prev => ({ ...prev, issue: e.target.value }))}
                placeholder="Please describe your issue..."
                maxLength={500}
                required
                className="resize-none"
                rows={4}
              />
              <p className="text-xs text-gray-500 mt-1">{escalationData.issue.length}/500</p>
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEscalationForm(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700"
                disabled={!escalationData.email || !escalationData.issue}
              >
                Submit Ticket
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
