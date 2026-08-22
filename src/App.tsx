import { useState, useRef, useEffect } from 'react'
import {
  MessageSquare,
  Plus,
  Database,
  FileText,
  LogOut,
  User,
  Shield,
  ArrowRight,
  Compass,
  BookOpen,
  Send,
  Sliders,
  Menu,
  Download
} from 'lucide-react'
import './App.css'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  citations?: Citation[]
}

interface Citation {
  id: string
  index: number
  documentName: string
  relevance: string
  snippet: string
}

interface KnowledgeBase {
  id: string
  name: string
  badge: string
  icon: typeof Database | typeof FileText | typeof BookOpen
  description: string
}

function App() {
  // Authentication State
  const [userId, setUserId] = useState('')
  const [ssoProvider, setSsoProvider] = useState<'okta' | 'entra' | null>(null)
  const [selectedRole, setSelectedRole] = useState<'Analyst' | 'Admin'>('Analyst')
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authError, setAuthError] = useState('')

  // App Layout State
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [selectedKb, setSelectedKb] = useState<string>('kb-1')
  
  // Model Settings State
  const [temperature, setTemperature] = useState(0.2)
  const [chunkSize, setChunkSize] = useState(500)
  const [showSettings, setShowSettings] = useState(false)

  // Chat State
  const [messages, setMessages] = useState<Message[]>([])
  const [inputVal, setInputVal] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [activeCitationIndex, setActiveCitationIndex] = useState<number | null>(null)

  const chatEndRef = useRef<HTMLDivElement>(null)

  const knowledgeBases: KnowledgeBase[] = [
    {
      id: 'kb-1',
      name: 'Q3 Financial Data',
      badge: '2.4 MB',
      icon: Database,
      description: 'Contains Q3 corporate financial records, balance sheets, and operating reports.'
    },
    {
      id: 'kb-2',
      name: 'Customer Operations',
      badge: '124 docs',
      icon: BookOpen,
      description: 'Operational guidelines, refund policies, and customer onboarding manuals.'
    },
    {
      id: 'kb-3',
      name: 'SSO & Tech Specs',
      badge: 'v4.2',
      icon: FileText,
      description: 'Technical documentations for Okta integrations and Entra ID configuration.'
    }
  ]

  const suggestedPrompts = [
    {
      title: 'Analyze Q3 margins',
      desc: 'Based on Q3 financials, summarize operating margins.',
      prompt: 'Based on Q3 financials, summarize operating margins and primary drivers.',
      kbId: 'kb-1'
    },
    {
      title: 'Okta SSO implementation',
      desc: 'Retrieve parameters for configuring Okta SSO.',
      prompt: 'Retrieve the technical specifications and parameters for configuring Okta SSO flow.',
      kbId: 'kb-3'
    },
    {
      title: 'Refund policy guidelines',
      desc: 'Summarize guidelines for customer refunds.',
      prompt: 'What are the customer operations guidelines and exceptions for standard refund processes?',
      kbId: 'kb-2'
    },
    {
      title: 'Admin access levels',
      desc: 'List data access policies for Admin roles.',
      prompt: 'What are the access level privileges for User ID roles in database administration?',
      kbId: 'kb-3'
    }
  ]

  // Mock answers map matching prompts
  const mockResponses: Record<string, { answer: string; citations: Citation[] }> = {
    'margins': {
      answer: 'Based on the retrieved Q3 Financial Report, the operating margin for Q3 2026 reached **24.5%** [1]. This represents a sequential increase of **120 basis points** compared to Q2, driven primarily by operational efficiencies in cloud infrastructure allocation [2]. Sales and marketing expenditures stabilized at 15.2% of revenues, offsetting increased hardware R&D investments.',
      citations: [
        { id: 'c1', index: 1, documentName: 'Q3_Financial_Summary.pdf', relevance: '98%', snippet: 'Operating margin stabilized at 24.5% in Q3 2026, compared to 23.3% in Q2 2026, exceeding our guidance.' },
        { id: 'c2', index: 2, documentName: 'Infrastructure_Q3_Audit.xlsx', relevance: '89%', snippet: 'Cloud consolidation initiatives resulted in a $1.2M savings in hosting costs, directly optimizing operating expenses.' }
      ]
    },
    'sso': {
      answer: 'Okta SSO integration requires routing the authorization request to your tenant issuer URL `https://auth.company.okta.com/oauth2/default` [1]. The authorization code flow must include the `openid`, `profile`, and `email` scopes [2]. PKCE verification must be enabled to protect public client architectures.',
      citations: [
        { id: 'c3', index: 1, documentName: 'Okta_Integration_v4.2.pdf', relevance: '95%', snippet: 'Configure the authorization endpoint using the Okta default authorization server address: https://{yourOktaDomain}/oauth2/default/v1/authorize.' },
        { id: 'c4', index: 2, documentName: 'SSO_Scope_Requirements.md', relevance: '91%', snippet: 'SSO tokens must requestopenid and profile scope elements for matching the user role claims dynamically.' }
      ]
    },
    'refund': {
      answer: 'The Customer Operations manual defines standard refunds as processable within **5 to 7 business days** under original payment methods [1]. Exceptions requiring manager approval apply for transactions exceeding **$500**, or cases outside the standard **30-day post-purchase window** [2].',
      citations: [
        { id: 'c5', index: 1, documentName: 'Ops_Refund_Policy_2026.md', relevance: '96%', snippet: 'Standard refunds are automatically authorized if requested within 30 days. Processing turnaround is 5-7 business days.' },
        { id: 'c6', index: 2, documentName: 'Manager_Escalations.pdf', relevance: '87%', snippet: 'Transactions over $500.00 require dual-factor signoff from the Operations Manager to prevent chargeback liabilities.' }
      ]
    },
    'access': {
      answer: 'Under the Security Policies, the **Admin** role gains read/write access to all document indexes [1], whereas the **Analyst** role is limited to read operations and cannot modify data sources [2]. The passwordless login maps these roles dynamically via Okta/Entra ID groups during SSO assertion.',
      citations: [
        { id: 'c7', index: 1, documentName: 'Role_Access_Matrix.xlsx', relevance: '99%', snippet: 'Admin privileges cover: document ingestion, index modification, metadata editing, and system logs.' },
        { id: 'c8', index: 2, documentName: 'Analyst_Guardrails.md', relevance: '94%', snippet: 'Analysts possess read-only dashboard permissions. Ingestion pipelines and role assignment controls are disabled.' }
      ]
    }
  }

  // Scroll to bottom when messages change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  // Login handler
  const handleInitiateSSO = (provider: 'okta' | 'entra') => {
    if (!userId.trim()) {
      setAuthError('User ID is required to initiate SSO login.')
      return
    }
    setAuthError('')
    setSsoProvider(provider)
    setIsAuthenticating(true)
  }

  // Complete simulation
  const handleCompleteAuth = () => {
    setIsAuthenticating(false)
    setIsAuthenticated(true)
    // Seed initial greeting message
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: `Welcome **${userId}**! You are logged in with **${selectedRole}** privileges via **${ssoProvider === 'okta' ? 'Okta' : 'Microsoft Entra ID'}**.\n\nSelect a knowledge base from the sidebar and query documents. Answers will cite the source material.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ])
  }

  // Handle message submission
  const handleSendMessage = (text: string) => {
    if (!text.trim()) return

    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    setMessages(prev => [...prev, userMsg])
    setInputVal('')
    setIsTyping(true)
    setActiveCitationIndex(null)

    // Simulate RAG generation
    setTimeout(() => {
      // Find matching mock response
      let matchedResponse = {
        answer: "I couldn't locate specific documents in this knowledge base that directly answer your query. Try asking about Q3 margins, Okta integration, or refund policy rules.",
        citations: [] as Citation[]
      }

      const lowerText = text.toLowerCase()
      if (lowerText.includes('margin') || lowerText.includes('q3') || lowerText.includes('financial')) {
        matchedResponse = mockResponses.margins
      } else if (lowerText.includes('okta') || lowerText.includes('sso') || lowerText.includes('entra')) {
        matchedResponse = mockResponses.sso
      } else if (lowerText.includes('refund') || lowerText.includes('customer') || lowerText.includes('operations')) {
        matchedResponse = mockResponses.refund
      } else if (lowerText.includes('admin') || lowerText.includes('role') || lowerText.includes('access') || lowerText.includes('privilege')) {
        matchedResponse = mockResponses.access
      }

      const assistantMsg: Message = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: matchedResponse.answer,
        citations: matchedResponse.citations,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }

      setMessages(prev => [...prev, assistantMsg])
      setIsTyping(false)
    }, 1500)
  }

  // Logout handler
  const handleLogout = () => {
    setUserId('')
    setSsoProvider(null)
    setIsAuthenticated(false)
    setMessages([])
    setInputVal('')
  }

  // Export chat transcript handler
  const handleExportChat = () => {
    if (messages.length === 0) return
    const jsonStr = JSON.stringify(messages, null, 2)
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chat-transcript-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Format markdown helper for citation tags
  const renderMessageContent = (content: string, citations?: Citation[]) => {
    // Simple bold markdown conversion
    let formattedText: React.ReactNode[] = []
    let parts = content.split(/(\*\*.*?\*\*|\[\d+\])/g)

    parts.forEach((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        formattedText.push(<strong key={i}>{part.slice(2, -2)}</strong>)
      } else if (part.startsWith('[') && part.endsWith(']')) {
        const indexNum = parseInt(part.slice(1, -1), 10)
        formattedText.push(
          <button
            key={i}
            className="citation-tag"
            onClick={() => setActiveCitationIndex(indexNum)}
            title={`View Source Citation [${indexNum}]`}
          >
            {part}
          </button>
        )
      } else {
        formattedText.push(<span key={i}>{part}</span>)
      }
    })

    return (
      <div>
        <p style={{ whiteSpace: 'pre-line' }}>{formattedText}</p>
        
        {/* Render inline citations panel if user clicks a citation or message has citations */}
        {citations && citations.length > 0 && (
          <div className="citations-panel">
            <div className="citations-title">
              <Database size={13} className="kb-icon" />
              <span>Retrieved Citations & Context</span>
            </div>
            <div className="citations-list">
              {citations.map((cite) => {
                const isActive = activeCitationIndex === cite.index
                return (
                  <div 
                    key={cite.id} 
                    className="citation-card"
                    style={{
                      borderColor: isActive ? 'var(--accent)' : 'var(--border-color)',
                      backgroundColor: isActive ? 'var(--accent-muted)' : 'var(--canvas-bg)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div className="citation-card-header">
                      <span className="citation-index-badge">[{cite.index}]</span>
                      <span className="citation-doc-name">{cite.documentName}</span>
                      <span className="citation-relevance">{cite.relevance} Match</span>
                    </div>
                    <div className="citation-snippet">
                      "{cite.snippet}"
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )
  }

  // ==========================================
  // VIEW RENDER
  // ==========================================

  // Authentication flow view
  if (!isAuthenticated) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          {!isAuthenticating ? (
            <>
              <div className="auth-header">
                <div className="auth-logo">
                  <Shield size={24} />
                </div>
                <h1 className="auth-title">Enterprise RAG Portal</h1>
                <p className="auth-subtitle">Passwordless User Verification</p>
              </div>

              {authError && (
                <div 
                  style={{
                    backgroundColor: 'var(--error-bg)',
                    border: '1px solid var(--error)',
                    color: 'var(--error)',
                    padding: '10px 12px',
                    borderRadius: '6px',
                    fontSize: '13px',
                    marginBottom: '16px'
                  }}
                >
                  {authError}
                </div>
              )}

              <div className="auth-form-group">
                <label className="auth-label">USER IDENTIFIER / EMAIL</label>
                <div className="auth-input-wrapper">
                  <User size={16} className="auth-input-icon" />
                  <input
                    type="text"
                    className="auth-input"
                    placeholder="user@company.com"
                    value={userId}
                    onChange={(e) => {
                      setUserId(e.target.value)
                      if (authError) setAuthError('')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleInitiateSSO('okta')
                    }}
                  />
                </div>
              </div>

              <div className="auth-sso-section">
                <p className="sso-title">SELECT SINGLE SIGN-ON (SSO)</p>
                <div className="sso-button-list">
                  <button
                    className="sso-button"
                    onClick={() => handleInitiateSSO('okta')}
                    disabled={!userId.trim()}
                    style={{
                      borderColor: userId.trim() ? 'var(--okta-blue)' : 'var(--border-color-dark)',
                      color: userId.trim() ? 'var(--okta-blue)' : 'var(--ink-light)'
                    }}
                  >
                    <svg viewBox="0 0 24 24" className="sso-logo-icon" fill="currentColor">
                      <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm0 18c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6zm0-10c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4z" />
                    </svg>
                    <span>Authenticate with Okta</span>
                  </button>

                  <button
                    className="sso-button"
                    onClick={() => handleInitiateSSO('entra')}
                    disabled={!userId.trim()}
                    style={{
                      borderColor: userId.trim() ? 'var(--entra-id-blue)' : 'var(--border-color-dark)',
                      color: userId.trim() ? 'var(--entra-id-blue)' : 'var(--ink-light)'
                    }}
                  >
                    <svg viewBox="0 0 23 23" className="sso-logo-icon">
                      <path d="M0 0h11v11H0z" fill="#f25022"/>
                      <path d="M12 0h11v11H12z" fill="#7fba00"/>
                      <path d="M0 12h11v11H0z" fill="#00a4ef"/>
                      <path d="M12 12h11v11H12z" fill="#ffb900"/>
                    </svg>
                    <span>Sign in with Microsoft Entra ID</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="sso-loading-card">
              <div className={`auth-spinner ${ssoProvider}`}></div>
              <h2 className="sso-loading-title">SSO Authorization</h2>
              <p className="sso-loading-desc">
                Verifying token assertion for <strong style={{ color: 'var(--ink-base)' }}>{userId}</strong> via{' '}
                <strong>{ssoProvider === 'okta' ? 'Okta Portal' : 'Entra ID'}</strong>...
              </p>

              <div className="role-simulation-box">
                <div className="role-box-title">SIMULATED ENTERPRISE ROLE</div>
                <div className="role-option-list">
                  <div>
                    <input
                      type="radio"
                      id="role-analyst"
                      name="role-select"
                      className="role-radio-input"
                      checked={selectedRole === 'Analyst'}
                      onChange={() => setSelectedRole('Analyst')}
                    />
                    <label htmlFor="role-analyst" className="role-radio-label">
                      <User size={14} />
                      <span>Analyst</span>
                    </label>
                  </div>
                  
                  <div>
                    <input
                      type="radio"
                      id="role-admin"
                      name="role-select"
                      className="role-radio-input"
                      checked={selectedRole === 'Admin'}
                      onChange={() => setSelectedRole('Admin')}
                    />
                    <label htmlFor="role-admin" className="role-radio-label">
                      <Shield size={14} />
                      <span>Admin</span>
                    </label>
                  </div>
                </div>
              </div>

              <button
                className="sso-button"
                onClick={handleCompleteAuth}
                style={{
                  marginTop: '28px',
                  backgroundColor: 'var(--accent)',
                  color: 'white',
                  border: 'none'
                }}
              >
                <span>Confirm & Proceed</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Active Chat application view
  const currentKbObj = knowledgeBases.find(k => k.id === selectedKb)

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      {isSidebarOpen && (
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="sidebar-logo">
              <Database size={16} />
            </div>
            <span className="sidebar-app-name">Retrieval System</span>
          </div>

          <div className="sidebar-scroll-area">
            <div>
              <div className="sidebar-section-title">ACTIVE KNOWLEDGE SOURCES</div>
              <div className="kb-list">
                {knowledgeBases.map((kb) => {
                  const IconComponent = kb.icon
                  const isSelected = selectedKb === kb.id
                  return (
                    <div
                      key={kb.id}
                      className={`kb-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedKb(kb.id)}
                    >
                      <div className="kb-info">
                        <IconComponent size={16} className="kb-icon" />
                        <span className="kb-name">{kb.name}</span>
                      </div>
                      <span className="kb-badge">{kb.badge}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div>
              <div className="sidebar-section-title">SESSION LOGS</div>
              <div className="history-list">
                <div className="history-item active">
                  <MessageSquare size={14} />
                  <span>Current Chat Logs</span>
                </div>
              </div>
            </div>
          </div>

          <div className="sidebar-footer">
            <button 
              className="sidebar-btn-new-chat"
              onClick={() => {
                setMessages([
                  {
                    id: 'welcome',
                    role: 'assistant',
                    content: `Session cleared. Active Knowledge Source: **${currentKbObj?.name}**. Enter a query below.`,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  }
                ])
              }}
            >
              <Plus size={14} />
              <span>Clear Session</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--ink-light)', fontSize: '11px' }}>
              <Shield size={12} />
              <span>AES-256 Auth Channel Secure</span>
            </div>
          </div>
        </aside>
      )}

      {/* Main chat window */}
      <main className="chat-main">
        {/* Header */}
        <header className="app-header">
          <div className="header-title-section">
            <button
              className="sidebar-toggle-btn"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              aria-label="Toggle sidebar"
            >
              <Menu size={18} />
            </button>
            <span className="header-title">Enterprise Knowledge Assistant</span>
          </div>

          <div className="header-user-section">
            <div className="user-profile-pill">
              <div className="user-avatar-circle">
                {userId.slice(0, 2).toUpperCase()}
              </div>
              <div className="user-info-text">
                <span className="user-id-name">{userId}</span>
                <span className="user-role-badge">{selectedRole} Role</span>
              </div>
            </div>

            <button
              className="btn-logout"
              onClick={handleExportChat}
              title="Export Chat Transcript (JSON)"
              aria-label="Export Chat"
            >
              <Download size={16} />
            </button>

            <button
              className="btn-logout"
              onClick={handleLogout}
              title="Logout Session"
              aria-label="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Chat canvas */}
        <div className="chat-canvas">
          {messages.length <= 1 ? (
            <div className="chat-empty-state">
              <div className="empty-icon-wrapper">
                <Compass size={28} />
              </div>
              <h2 className="empty-title">Enterprise Document Search</h2>
              <p className="empty-subtitle">
                Currently connected to <strong style={{ color: 'var(--ink-base)' }}>{currentKbObj?.name}</strong>. {currentKbObj?.description}
              </p>

              <div className="suggested-prompts-grid">
                {suggestedPrompts.map((item, idx) => (
                  <div
                    key={idx}
                    className="suggested-prompt-card"
                    onClick={() => {
                      setSelectedKb(item.kbId)
                      setInputVal(item.prompt)
                    }}
                  >
                    <div className="prompt-card-title">{item.title}</div>
                    <div className="prompt-card-desc">{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`message-row ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === 'user' ? (
                    <User size={16} />
                  ) : (
                    <Database size={16} />
                  )}
                </div>
                <div className="message-content-wrapper">
                  <div className="message-bubble">
                    {msg.role === 'user' 
                      ? msg.content 
                      : renderMessageContent(msg.content, msg.citations)
                    }
                  </div>
                  <span className="message-meta">
                    {msg.role === 'user' ? 'You' : 'System Agent'} • {msg.timestamp}
                  </span>
                </div>
              </div>
            ))
          )}

          {isTyping && (
            <div className="message-row assistant">
              <div className="message-avatar">
                <Database size={16} />
              </div>
              <div className="message-content-wrapper">
                <div className="message-bubble typing-bubble">
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                </div>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input container */}
        <div className="chat-input-container">
          {showSettings && (
            <div className="model-settings-bar">
              <div className="settings-slider-group">
                <span>Temperature: <strong>{temperature}</strong></span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  className="settings-slider"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                />
              </div>
              <div className="settings-slider-group">
                <span>Max Chunk Size: <strong>{chunkSize}</strong></span>
                <input
                  type="range"
                  min="100"
                  max="1000"
                  step="100"
                  className="settings-slider"
                  value={chunkSize}
                  onChange={(e) => setChunkSize(parseInt(e.target.value, 10))}
                />
              </div>
            </div>
          )}

          <div className="chat-input-wrapper">
            <textarea
              className="chat-textarea"
              placeholder={`Send message referencing ${currentKbObj?.name}...`}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSendMessage(inputVal)
                }
              }}
            />
            <div className="chat-input-controls">
              <button
                className={`chat-control-btn ${showSettings ? 'active' : ''}`}
                onClick={() => setShowSettings(!showSettings)}
                title="Model Hyperparameters"
                style={{
                  color: showSettings ? 'var(--accent)' : 'var(--ink-light)'
                }}
              >
                <Sliders size={16} />
              </button>

              <button
                className="chat-control-btn send"
                disabled={!inputVal.trim()}
                onClick={() => handleSendMessage(inputVal)}
                title="Send Message"
              >
                <Send size={14} />
              </button>
            </div>
          </div>

          <div className="chat-input-footer-text">
            Retrieval-Augmented Generation relies on authorized vectors. Source citations are extracted dynamically.
          </div>
        </div>
      </main>
    </div>
  )
}

export default App

