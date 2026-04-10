'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getUser, logout } from '@/lib/auth'
import { api } from '@/lib/api'
import type { User } from '@/lib/auth'

// ─────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface Thread {
  id: number        // real integer ID from backend
  title: string
}

// ─────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────

const SUGGESTED_PROMPTS = [
  'How can I improve cash flow in my business?',
  'Why is my team not taking ownership?',
  'How do I increase profits without discounting?',
  'What systems should I build first as a founder?',
]

// ─────────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────────

export default function ChatPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [threads, setThreads] = useState<Thread[]>([])
  const [activeThreadId, setActiveThreadId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Record<number, Message[]>>({})
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // ── Auth guard ───────────────────────────────────────────────
  useEffect(() => {
    const u = getUser()
    if (!u) {
      router.replace('/login')
    } else {
      setUser(u)
    }
  }, [router])

  // ── Load threads from backend on mount ───────────────────────
  useEffect(() => {
    if (!user) return
    api.getThreads()
      .then(data => {
        setThreads(data.map(t => ({ id: t.id, title: t.title })))
      })
      .catch(() => {
        // Backend not running — start with empty thread list, that's fine
      })
  }, [user])

  // ── Auto-scroll to latest message ───────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, activeThreadId, loading])

  // ── Auto-resize textarea ─────────────────────────────────────
  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'
  }, [input])

  const activeMessages = activeThreadId !== null ? (messages[activeThreadId] ?? []) : []

  // ── Create a new thread (real API) ───────────────────────────
  async function createNewThread(): Promise<number | null> {
    try {
      const thread = await api.createThread('New Chat')
      const newThread: Thread = { id: thread.id, title: thread.title }
      setThreads(prev => [newThread, ...prev])
      setActiveThreadId(thread.id)
      setMessages(prev => ({ ...prev, [thread.id]: [] }))
      return thread.id
    } catch {
      return null
    }
  }

  // ── Auto-title thread from first message ─────────────────────
  async function autoTitleThread(threadId: number, firstMessage: string) {
    const title = firstMessage.length > 42
      ? firstMessage.slice(0, 42).trim() + '…'
      : firstMessage
    setThreads(prev => prev.map(t => t.id === threadId ? { ...t, title } : t))
    // Update title in backend too (fire and forget)
    api.renameThread(threadId, title).catch(() => {})
  }

  // ── Delete a thread ───────────────────────────────────────────
  async function deleteThread(threadId: number, e: React.MouseEvent) {
    e.stopPropagation()
    setThreads(prev => prev.filter(t => t.id !== threadId))
    setMessages(prev => { const n = { ...prev }; delete n[threadId]; return n })
    if (activeThreadId === threadId) setActiveThreadId(null)
    api.deleteThread(threadId).catch(() => {})
  }

  // ── Send a message (real backend) ────────────────────────────
  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return

    // Get or create thread
    let threadId = activeThreadId
    if (threadId === null) {
      threadId = await createNewThread()
      if (threadId === null) return  // backend not running
    }

    const userMsg: Message = { id: `u_${Date.now()}`, role: 'user', content: text }
    setMessages(prev => ({ ...prev, [threadId!]: [...(prev[threadId!] ?? []), userMsg] }))
    setInput('')
    setLoading(true)

    // Auto-title on first message in this thread
    const currentMsgs = messages[threadId] ?? []
    if (currentMsgs.length === 0) {
      autoTitleThread(threadId, text)
    }

    try {
      // ── Real API call to FastAPI /chat ──────────────────────
      const response = await api.chat(text, threadId)
      const assistantMsg: Message = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: response.answer,
      }
      setMessages(prev => ({ ...prev, [threadId!]: [...(prev[threadId!] ?? []), assistantMsg] }))
    } catch (err: unknown) {
      const errorText = err instanceof Error ? err.message : 'Something went wrong'
      const errMsg: Message = {
        id: `err_${Date.now()}`,
        role: 'assistant',
        content: `⚠️ ${errorText}\n\nMake sure the backend is running: \`uvicorn main:app --reload\``,
      }
      setMessages(prev => ({ ...prev, [threadId!]: [...(prev[threadId!] ?? []), errMsg] }))
    } finally {
      setLoading(false)
    }
  }, [activeThreadId, loading, messages])

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  if (!user) return null

  return (
    <div className="flex h-screen bg-white overflow-hidden">

      {/* ── SIDEBAR ───────────────────────────────────────────── */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-0'
        } bg-gray-900 flex flex-col flex-shrink-0 transition-all duration-300 overflow-hidden`}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-800">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-xs">B</span>
          </div>
          <span className="text-base font-bold text-white tracking-tight truncate">
            BLU<span className="text-blue-400">go</span>
          </span>
        </div>

        {/* New Chat button */}
        <div className="px-3 pt-4 pb-2">
          <button
            onClick={() => createNewThread()}
            className="w-full flex items-center gap-2 px-3 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Chat
          </button>
        </div>

        {/* Thread list */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-2 py-2">
          {threads.length === 0 ? (
            <p className="text-xs text-gray-500 text-center px-4 py-4">
              Your conversations will appear here
            </p>
          ) : (
            <ul className="space-y-0.5">
              {threads.map(thread => (
                <li key={thread.id}>
                  <button
                    onClick={() => setActiveThreadId(thread.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left transition-colors group ${
                      activeThreadId === thread.id
                        ? 'bg-gray-700 text-white'
                        : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                    }`}
                  >
                    <span className="text-sm truncate flex-1">{thread.title}</span>
                    <span
                      onClick={(e) => deleteThread(thread.id, e)}
                      className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition-opacity p-0.5 rounded cursor-pointer"
                      title="Delete thread"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* User info at bottom */}
        <div className="border-t border-gray-800 px-4 py-4 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-medium text-white truncate">{user.name}</p>
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={() => { logout(); router.push('/') }}
            className="w-full text-left text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            Log out
          </button>
          <p className="text-xs text-gray-600 pt-1 border-t border-gray-800">
            Powered by <span className="text-gray-400 font-medium">Rahul Jain</span>
          </p>
        </div>
      </aside>

      {/* ── MAIN AREA ────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col min-w-0">

        {/* Top header */}
        <header className="flex-shrink-0 bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(p => !p)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
              </svg>
            </button>
            <div>
              <h1 className="text-base font-semibold text-gray-900">BLUgo Business Advisor</h1>
              <p className="text-xs text-gray-400">Powered by Rahul Jain's Coaching Systems</p>
            </div>
          </div>

          <button
            onClick={() => createNewThread()}
            className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Chat
          </button>
        </header>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto">

          {/* Empty state */}
          {activeMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center px-4 py-16">
              <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center mb-5 shadow-lg">
                <span className="text-white font-extrabold text-xl">B</span>
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                Hello, {user.name.split(' ')[0]}
              </h2>
              <p className="text-gray-500 text-sm text-center max-w-sm mb-10 leading-relaxed">
                I'm BLUgo — your AI business advisor, built on Rahul Jain's proven
                coaching frameworks. Ask me anything about your business.
              </p>

              <div className="grid sm:grid-cols-2 gap-3 w-full max-w-lg">
                {SUGGESTED_PROMPTS.map(prompt => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="text-left px-4 py-3.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-600 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50 transition-all leading-snug"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
              {activeMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                      <span className="text-white font-bold text-xs">B</span>
                    </div>
                  )}

                  <div
                    className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                    }`}
                  >
                    {msg.content.split('\n').map((line, i) => {
                      const parts = line.split(/\*\*(.*?)\*\*/g)
                      return (
                        <p key={i} className={i > 0 ? 'mt-2' : ''}>
                          {parts.map((part, j) =>
                            j % 2 === 1
                              ? <strong key={j} className="font-semibold">{part}</strong>
                              : part
                          )}
                        </p>
                      )
                    })}
                  </div>

                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold text-gray-600">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
              ))}

              {/* Loading dots */}
              {loading && (
                <div className="flex gap-3 justify-start">
                  <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm">
                    <span className="text-white font-bold text-xs">B</span>
                  </div>
                  <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* ── INPUT BAR ── */}
        <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 sm:px-6 py-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-end gap-3 bg-white border border-gray-300 rounded-xl px-4 py-3 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all shadow-sm">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask your business question…"
                rows={1}
                disabled={loading}
                className="flex-1 resize-none text-sm text-gray-900 placeholder-gray-400 bg-transparent focus:outline-none leading-relaxed min-h-[24px] max-h-[160px]"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className="flex-shrink-0 w-9 h-9 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 text-white disabled:text-gray-400 rounded-lg flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
            <p className="text-xs text-gray-400 text-center mt-2">
              Enter to send · Shift + Enter for new line
            </p>
          </div>
        </div>

      </main>
    </div>
  )
}
