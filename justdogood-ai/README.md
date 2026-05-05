# ⚡ JustDoGood AI

> A free, multi-model AI assistant with smart routing, agent tools, and conversation memory.  
> Live at: **[justdogood.work](https://justdogood.work)**

---

## ✨ Features

| Feature | Details |
|--------|---------|
| 🤖 Multi-model routing | Auto-routes: coding→GPT-4o, long docs→Claude, simple→Llama 3.1 |
| 🔍 Web search | Live search via Serper.dev using `[search: query]` syntax |
| 📄 File reading | Upload PDF, TXT, MD, JSON — AI reads and analyzes them |
| 💻 Code execution | Safe JS sandbox with `[exec: \`\`\`js ... \`\`\`]` |
| 🗃️ Memory | All conversations stored in Supabase |
| 🛡️ Rate limiting | 20 free messages/day per IP |
| 🌙 Dark/Light mode | Persistent theme preference |
| 📡 Streaming | Real-time token streaming from all providers |
| 🔄 Fallback chain | Auto-falls back to Llama if premium APIs fail |

---

## 🏗️ Architecture

```
justdogood-ai/
├── app/
│   ├── page.tsx                    # Main page
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Global styles
│   └── api/
│       ├── chat/route.ts           # Main AI handler (streaming SSE)
│       ├── upload/route.ts         # File upload + parsing
│       ├── health/route.ts         # Health check
│       └── conversations/
│           ├── route.ts            # List/delete conversations
│           └── [id]/messages/      # Load conversation messages
├── components/
│   ├── types.ts                    # Shared TypeScript types
│   ├── Sidebar.tsx                 # Conversation history sidebar
│   ├── ChatWindow.tsx              # Main chat area
│   ├── MessageBubble.tsx           # Message with Markdown + syntax highlighting
│   ├── ChatInput.tsx               # Input with file upload
│   ├── WelcomeScreen.tsx           # Empty state with suggested prompts
│   └── UsageBanner.tsx             # Daily usage progress bar
└── lib/
    ├── router.ts                   # 🧠 Intent detection + model selection
    ├── tools.ts                    # 🔧 Web search, file reader, code executor
    ├── ai-clients.ts               # OpenAI, Anthropic, Together wrappers
    ├── supabase.ts                 # DB client + rate limiting helpers
    └── hash.ts                     # IP anonymization
```

---

## 🚀 Quick Start

### 1. Clone and install

```bash
git clone <your-repo>
cd justdogood-ai
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
# Fill in your API keys (see below)
```

### 3. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `supabase-schema.sql`
3. Copy your project URL and keys to `.env.local`

### 4. Run locally

```bash
npm run dev
# Open http://localhost:3000
```

---

## 🔑 Required API Keys

| Key | Where to get | Free tier |
|-----|-------------|-----------|
| `NEXT_PUBLIC_SUPABASE_URL` | supabase.com project settings | ✅ 500MB free |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | supabase.com → API | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | supabase.com → API | ✅ |
| `TOGETHER_API_KEY` | together.ai | ✅ $25 free credits |
| `OPENAI_API_KEY` | platform.openai.com | 💳 Pay-per-use |
| `ANTHROPIC_API_KEY` | console.anthropic.com | 💳 Pay-per-use |
| `SERPER_API_KEY` | serper.dev | ✅ 2500 searches free |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` | - |

> **Tip:** The app works with ONLY `TOGETHER_API_KEY` + Supabase for a fully free setup. OpenAI and Anthropic are only used for pro-tier routing.

---

## 🌐 Deploy to Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Set environment variables
vercel env add OPENAI_API_KEY
vercel env add ANTHROPIC_API_KEY
# ... add all keys from .env.example
```

Then in Vercel dashboard:
1. Go to **Project Settings → Domains**
2. Add `justdogood.work`
3. Update your domain's DNS to point to Vercel

---

## 🐳 Self-Host with Docker

```bash
# Copy and fill in environment variables
cp .env.example .env

# Build and run
docker compose up -d

# View logs
docker compose logs -f app
```

Make sure to set up nginx with SSL for production. Example nginx config:

```nginx
server {
    listen 443 ssl;
    server_name justdogood.work;
    
    ssl_certificate /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;
    
    location / {
        proxy_pass http://app:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # Required for SSE streaming
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
    }
}
```

---

## 🧠 AI Router Logic

```
User message
     │
     ├─ contextLength > 8000 chars? ──► Anthropic Claude (long context)
     │
     ├─ Contains code patterns?     ──► OpenAI GPT-4o (coding)
     │
     ├─ Simple query?               ──► OpenAI GPT-4o-mini (efficient)
     │
     └─ Default                     ──► OpenAI GPT-4o-mini

Free tier override: ALL queries ──► Together.ai Llama 3.1 8B

Fallback chain: OpenAI/Anthropic fails → Together Llama 3.1 → Mistral 7B
```

---

## 🔧 Agent Tool Syntax

| Tool | How to trigger | Example |
|------|---------------|---------|
| Web Search | `[search: query]` | `[search: latest AI news]` |
| Code Execute | `[exec: \`\`\`js code \`\`\`]` | See below |

```
[exec: ```js
const result = [1,2,3].map(x => x * 2);
console.log(result);
```]
```

---

## 📊 Rate Limiting

- **Free tier**: 20 messages/day per IP address
- **Reset**: Midnight UTC
- **Storage**: Supabase `usage_records` table
- **Bypass**: Implement user auth for per-user tracking

---

## 🔒 Security Notes

- API keys stored server-side only, never exposed to client
- IP addresses hashed with SHA-256 before storage
- Code execution sandbox blocks: require, import, process, eval, fetch, fs
- File uploads capped at 10MB
- All tool outputs limited to prevent context flooding

---

## 📝 License

MIT — free to use, modify, and deploy.
