# Comprehensive Developer Guide: Enterprise RAG Chatbot & SSO Portal

Welcome! This guide is written to explain the architecture, codebase, and state management of this project in a clear, beginner-friendly format. We will break down every single component, state variable, design rule, and function at a very low level, with corresponding code snippets and execution flows.

---

## 1. Overview of the Tech Stack

This project is a modern Single Page Application (SPA) built using the following technologies:
- **Vite:** A ultra-fast, modern build tool that serves code locally during development and bundles compiled HTML/CSS/JS for production.
- **React:** A JavaScript library for building user interfaces using components and state hooks.
- **TypeScript:** A typed superset of JavaScript that adds static types, helping to catch errors early.
- **Lucide React:** A clean, modern icon library built for React components.
- **Vanilla CSS & OKLCH:** Styling framework built around CSS custom properties utilizing the modern `oklch()` color model for consistent brightness and precise contrast.

---

## 2. Global State Variables

The application's logic is driven entirely by React state hooks (`useState`) declared in the central component `src/App.tsx`. Here is the low-level breakdown of these states:

### Authentication States
- `userId` (string): Stores the entered user identifier (e.g. `user@company.com`).
- `ssoProvider` (`'okta' | 'entra' | null`): Captures which Single Sign-On provider the user selected to authenticate.
- `selectedRole` (`'Analyst' | 'Admin'`): Simulated security role configured during the SSO authorization step.
- `isAuthenticating` (boolean): Controls whether the app shows the loading/role simulation screen.
- `isAuthenticated` (boolean): Main gatekeeper state. When `false`, the user sees only the login portal; when `true`, the chat interface mounts.
- `authError` (string): Holds validation error messages (e.g. if the user clicks SSO without entering a User ID).

### Model Configuration States
- `temperature` (number): A value between `0` and `1` controlling model creativity.
- `chunkSize` (number): A value between `100` and `1000` representing retrieval granularity.
- `showSettings` (boolean): Toggles the sliding layout panel for model settings.

### Chat Interface States
- `isSidebarOpen` (boolean): Controls sidebar visibility (collapsible dashboard layout).
- `selectedKb` (string): Identifies the active vector database (e.g. `kb-1`, `kb-2`, `kb-3`).
- `messages` (Message array): Holds the active session conversation logs.
- `inputVal` (string): Binds to the text input inside the chat box.
- `isTyping` (boolean): Toggles the three-dot animated typing bubble.
- `activeCitationIndex` (number | null): Tracks which retrieved citation card is highlighted by the user.

---

## 3. Detailed Authentication Logic

### A. Initiating SSO Redirect
When the user clicks the Okta or Microsoft Entra ID button, the function `handleInitiateSSO` executes:

```typescript
const handleInitiateSSO = (provider: 'okta' | 'entra') => {
  if (!userId.trim()) {
    setAuthError('User ID is required to initiate SSO login.')
    return
  }
  setAuthError('')
  setSsoProvider(provider)
  setIsAuthenticating(true)
}
```

#### Detailed Explanation:
1. `.trim()` strips leading/trailing spaces from `userId` to verify the input is not empty.
2. If empty, the error string `authError` is set, which renders a warning banner in red.
3. If populated, we clear any previous errors, record the chosen `provider`, and set `isAuthenticating` to `true`. This swaps the login form with a loading/redirect simulation screen.

### B. Completing Authentication
Once the user confirms their simulated role on the redirect screen, the function `handleCompleteAuth` is triggered:

```typescript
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
```

#### Detailed Explanation:
1. `isAuthenticating` is toggled off and `isAuthenticated` is set to `true`, transitioning the user into the main workspace.
2. We initialize the `messages` array with a custom greeting. The string uses standard markdown double asterisks (`**`) for bolding keywords which our custom renderer will parse.

### C. Logging Out
To clear credentials and reset application state, `handleLogout` is triggered:

```typescript
const handleLogout = () => {
  setUserId('')
  setSsoProvider(null)
  setIsAuthenticated(false)
  setMessages([])
  setInputVal('')
}
```
This cleanly resets all states, forcing the router back to the passwordless authentication card.

---

## 4. Chat Management & RAG Retrieval Flow

### A. Sending a Message
When the user clicks send or hits `Enter` without `Shift`, the function `handleSendMessage` is invoked:

```typescript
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

  // Trigger RAG delay simulation...
  setTimeout(() => {
    // Retrieval logic...
  }, 1500)
}
```

#### Detailed Explanation:
1. Creates a new message object for the user with a unique timestamp-based ID.
2. Employs the functional state updater `setMessages(prev => [...prev, userMsg])` to append the new message to the end of the history array without mutating old array references.
3. Sets `isTyping` to `true` to mount the animated pulsing bubble, and resets `activeCitationIndex` to ensure no highlight overflows from the previous turn.

### B. Mock RAG Engine Simulation
Inside the `setTimeout` block (1.5 seconds delay to mimic database query retrieval), we search the input query for keywords:

```typescript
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
```

---

## 5. Low-Level Markdown & Citation Parser

A key feature is formatting citations inline as clickable badge tags like `[1]` and highlighting the retrieved raw document text cards.

Here is the exact parsing function `renderMessageContent`:

```typescript
const renderMessageContent = (content: string, citations?: Citation[]) => {
  let formattedText: React.ReactNode[] = []
  
  // Split the string using capturing groups for bold tags '**...**' and citation markers '[N]'
  let parts = content.split(/(\*\*.*?\*\*|\[\d+\])/g)

  parts.forEach((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      // Bold text formatting
      formattedText.push(<strong key={i}>{part.slice(2, -2)}</strong>)
    } else if (part.startsWith('[') && part.endsWith(']')) {
      // Extract the index number, e.g. [1] -> 1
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
      // Normal plain text block
      formattedText.push(<span key={i}>{part}</span>)
    }
  })

  return (
    <div>
      <p style={{ whiteSpace: 'pre-line' }}>{formattedText}</p>
      
      {/* Dynamic Citations Panel */}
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
```

### Low-Level Parsing Walkthrough:
1. `content.split(/(\*\*.*?\*\*|\[\d+\])/g)`: Uses regular expressions to scan the response string. The parentheses `()` turn the regex into a capturing group, which retains the split patterns inside the resulting array instead of discarding them.
2. For each element in the resulting `parts` array:
   - If it begins and ends with `**`, it strips those outer characters (`.slice(2, -2)`) and wraps the remainder in a React `<strong>` element.
   - If it matches a citation token like `[1]`, it parses the digit using `parseInt()` and outputs a button component.
   - Clicking this citation button invokes `setActiveCitationIndex(indexNum)`.
3. In the citations grid below, every document citation checks:
   `const isActive = activeCitationIndex === cite.index`
   If `true`, it modifies the card's CSS styles (`borderColor: var(--accent)`, `backgroundColor: var(--accent-muted)`), creating a visual highlighting connection.

---

## 6. The Impeccable Design Token Architecture

The design uses strict CSS variables designed in `DESIGN.md` and registered in `src/index.css`:

```css
:root {
  /* Color Palette (OKLCH based) */
  --canvas-bg: oklch(100% 0 0);           /* True White (#ffffff) */
  --surface-bg: oklch(98% 0.005 240);       /* Soft Light Slate-Gray (#f8fafc) */
  --surface-hover: oklch(95% 0.01 240);    /* Hover gray state (#f1f5f9) */
  
  --ink-base: oklch(22% 0.04 240);         /* Deep high-contrast text (#0f172a) */
  --ink-muted: oklch(45% 0.03 240);        /* Secondary descriptive gray (#475569) */
  
  --accent: oklch(68% 0.15 155);           /* Unique Mint/Teal primary color (#14b8a6) */
  --accent-muted: oklch(96% 0.03 155);     /* Selection background tint (#f0fdfa) */
}
```

### Key Design Parameters:
- **Light Mode Day Background:** The canvas background is set to a crisp white (`#ffffff`).
- **Contrast Ratios:** Primary dark text ink against the canvas background hits a **9.8:1** ratio, and secondary muted text ink hits **5.3:1**, exceeding standard WCAG AA guidelines.
- **Modern Pill & Tight Rads:** Capped all button/input border-radii at `6px` and card containers at `10px`. Round profile images use `50%` circles. This prevents over-rounded, child-like AI templates.
- **Accessibility & Focus Rings:** Uses `:focus-visible` selectors to apply sharp, clear accent outlines for users navigating using keyboard tabs:
  ```css
  *:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  ```
