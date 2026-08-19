import { useState, useRef, useEffect } from 'react'

const PULSE_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981']

function DNAHelix({ className }) {
  return (
    <svg className={className} viewBox="0 0 40 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 10 Q20 30 32 25 Q20 45 8 40 Q20 60 32 55 Q20 75 8 70 Q20 90 32 85 Q20 105 8 100" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.3"/>
      <path d="M32 10 Q20 30 8 25 Q20 45 32 40 Q20 60 8 55 Q20 75 32 70 Q20 90 8 85 Q20 105 32 100" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.3"/>
      {[25, 40, 55, 70, 85].map((y, i) => (
        <line key={i} x1="12" y1={y} x2="28" y2={y} stroke="currentColor" strokeWidth="1" opacity="0.15"/>
      ))}
    </svg>
  )
}

function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [ingested, setIngested] = useState([])
  const [activeTab, setActiveTab] = useState('chat')
  const chatEnd = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!input.trim()) return
    const q = input
    setMessages(prev => [...prev, { role: 'user', text: q }])
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', text: data.answer || 'I could not find relevant information in the indexed papers.' }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', text: 'Connection to the pipeline failed. Is the RocketRide engine running?' }])
    }
    setLoading(false)
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    try {
      await fetch('/api/ingest', { method: 'POST', body: formData })
      setIngested(prev => [...prev, { name: file.name, size: (file.size / 1024).toFixed(0) + ' KB', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }])
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
    } catch {
      console.error('Ingest failed')
    }
    setUploading(false)
  }

  const exampleQueries = [
    'What CNN architectures achieve the highest accuracy on BreakHis?',
    'How does transfer learning improve breast cancer detection?',
    'Compare U-Net and ResNet for histopathological segmentation',
  ]

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-[#e2e8f0] font-[system-ui]" style={{ fontFamily: "'Inter', 'SF Pro Display', system-ui, sans-serif" }}>

      {/* Ambient background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-blue-600/[0.04] blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-purple-600/[0.03] blur-[100px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-white/[0.06]">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-blue-500/20">
              M
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">MedQuery</h1>
              <p className="text-[11px] text-[#64748b] tracking-wide uppercase">Research Paper Intelligence</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-white/[0.04] rounded-lg p-0.5 border border-white/[0.06]">
              <button
                onClick={() => setActiveTab('chat')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeTab === 'chat' ? 'bg-white/[0.08] text-white shadow-sm' : 'text-[#64748b] hover:text-[#94a3b8]'}`}
              >
                Query
              </button>
              <button
                onClick={() => setActiveTab('library')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeTab === 'library' ? 'bg-white/[0.08] text-white shadow-sm' : 'text-[#64748b] hover:text-[#94a3b8]'}`}
              >
                Library ({ingested.length})
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-5xl mx-auto flex flex-col h-[calc(100vh-69px)]">

        {activeTab === 'library' ? (
          /* Library Tab */
          <div className="flex-1 overflow-y-auto px-6 py-8">
            {/* Upload area */}
            <div
              onClick={() => fileRef.current?.click()}
              className="border border-dashed border-white/[0.08] hover:border-blue-500/40 rounded-2xl p-8 text-center cursor-pointer transition-all hover:bg-white/[0.01] group"
            >
              <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L8 8m4-4l4 4M4 20h16" />
                </svg>
              </div>
              <p className="text-sm text-[#94a3b8] font-medium">Drop a research paper here</p>
              <p className="text-xs text-[#475569] mt-1">PDF, TXT, or DOCX up to 50 MB</p>
              <input ref={fileRef} type="file" accept=".pdf,.txt,.doc,.docx" className="hidden" onChange={e => setFile(e.target.files[0])} />
            </div>

            {file && (
              <div className="mt-4 flex items-center justify-between bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <span className="text-xs text-purple-400 font-mono">{file.name.split('.').pop().toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="text-sm text-white">{file.name}</p>
                    <p className="text-xs text-[#475569]">{(file.size / 1024).toFixed(0)} KB</p>
                  </div>
                </div>
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 rounded-lg text-xs font-medium text-white transition"
                >
                  {uploading ? 'Indexing...' : 'Index Paper'}
                </button>
              </div>
            )}

            {/* Indexed papers list */}
            {ingested.length > 0 && (
              <div className="mt-8">
                <h3 className="text-xs text-[#475569] uppercase tracking-widest mb-4">Indexed Papers</h3>
                <div className="space-y-2">
                  {ingested.map((doc, i) => (
                    <div key={i} className="flex items-center justify-between bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                        <span className="text-sm text-[#e2e8f0]">{doc.name}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-[#475569]">{doc.size}</span>
                        <span className="text-xs text-[#475569]">{doc.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ingested.length === 0 && !file && (
              <div className="mt-16 text-center">
                <DNAHelix className="w-10 h-24 mx-auto text-blue-400 mb-4 opacity-40" />
                <p className="text-sm text-[#475569]">Your research library is empty</p>
                <p className="text-xs text-[#334155] mt-1">Index papers to start querying them with AI</p>
              </div>
            )}
          </div>
        ) : (
          /* Chat Tab */
          <>
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full">
                  <div className="relative mb-8">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-600/20 border border-white/[0.06] flex items-center justify-center">
                      <DNAHelix className="w-8 h-20 text-blue-300" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-[#0a0e1a] flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  </div>
                  <h2 className="text-xl font-semibold text-white mb-2">What would you like to know?</h2>
                  <p className="text-sm text-[#64748b] mb-8 max-w-md text-center">
                    Query your indexed research papers using natural language. Answers are grounded in the documents you uploaded.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl">
                    {exampleQueries.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => { setInput(q); }}
                        className="text-left px-4 py-3 bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] hover:border-blue-500/30 rounded-xl text-xs text-[#94a3b8] hover:text-white transition-all"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-[fadeIn_0.3s_ease]`}>
                  <div className={`max-w-[75%] ${msg.role === 'user' ? '' : 'flex gap-3'}`}>
                    {msg.role === 'assistant' && (
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-md shadow-blue-500/10">
                        <span className="text-[10px] font-bold text-white">M</span>
                      </div>
                    )}
                    <div className={`px-4 py-3 rounded-2xl ${
                      msg.role === 'user'
                        ? 'bg-blue-600/90 text-white rounded-br-md'
                        : 'bg-white/[0.04] border border-white/[0.06] text-[#e2e8f0] rounded-bl-md'
                    }`}>
                      <p className="text-[13px] leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="flex gap-3">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-md shadow-blue-500/10">
                      <span className="text-[10px] font-bold text-white">M</span>
                    </div>
                    <div className="bg-white/[0.04] border border-white/[0.06] px-4 py-3 rounded-2xl rounded-bl-md">
                      <div className="flex items-center gap-2">
                        <div className="flex gap-1">
                          {[0, 1, 2].map(i => (
                            <div key={i} className="w-1.5 h-1.5 bg-blue-400/60 rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                          ))}
                        </div>
                        <span className="text-xs text-[#475569]">Searching papers</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEnd} />
            </div>

            {/* Input */}
            <div className="px-6 py-4 border-t border-white/[0.04]">
              <div className="flex gap-2 items-center bg-white/[0.03] border border-white/[0.06] focus-within:border-blue-500/40 rounded-xl px-4 transition-colors">
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  placeholder="Ask a question about your research papers..."
                  className="flex-1 py-3.5 bg-transparent text-sm focus:outline-none placeholder:text-[#334155]"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || loading}
                  className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-white/[0.04] disabled:text-[#334155] text-white transition-all"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              <div className="flex items-center justify-center gap-2 mt-3">
                <span className="text-[10px] text-[#1e293b]">Built by Jaya Krishna Gobbilla</span>
                <span className="text-[10px] text-[#1e293b]">·</span>
                <span className="text-[10px] text-[#1e293b]">Powered by RocketRide</span>
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}

export default App
