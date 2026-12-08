# Persona AI

<div align="center">
  <img src="./public/home_page_ss.png" alt="Persona AI Home Page" width="100%" />

**Converse with your Idols — interactive, real-time AI conversations with distinct personalities.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%26%20Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini AI](https://img.shields.io/badge/Google-Gemini%20AI-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)

</div>

<br />

## ⚡ About The Project

**Persona AI** is an interactive AI chat application that lets you have real-time, personality-driven conversations with custom AI characters powered by **Google Gemini** and **Supabase**. Each persona comes with its own tone, language style, and tool-calling capabilities, including live **YouTube Data API v3** video recommendations embedded directly into chat responses.

Built with Next.js 16 (App Router), TypeScript, and Supabase PostgreSQL with Row Level Security (RLS), it delivers a responsive chat experience complete with multi-conversation management, seamless guest-to-permanent account upgrading, and real-time light/dark theming.

## 🚀 Key Features

- **🎭 Distinct AI Personas**:
  - **Analogy Tech Bro**: Explains software engineering, architecture, and system design concepts using clever real-world analogies.
  - **Angry Girlfriend**: Dramatic, suspicious, and funny persona that replies strictly in Bengali (Bangla script) and recommends gift/video ideas to cheer her up.
- **📺 Live YouTube Recommendations**: Uses Gemini function calling (`getYoutubeVideos`) backed by the official **YouTube Data API v3** to fetch and render real video cards with thumbnails directly in chat.
- **💬 Multi-Conversation Sidebar**: Create, switch, rename (with client-side change validation), filter by persona, clear, and delete conversations persisted in Supabase.
- **🛡️ Lazy Guest Mode & Triple-Guard Security**:
  - Browse personas and view greetings without creating unnecessary database records.
  - Guest accounts are created lazily only when the first message is sent and replied to, with a retry modal if delivery fails.
  - Protected by **HttpOnly cookies**, **database rate-limiting**, and **hardware/canvas device fingerprinting** (`device_hash`) to prevent duplicate guest abuse while keeping sign-in histories isolated.
- **🔐 Google OAuth & Email Authentication**: Sign in or upgrade an anonymous guest session into a permanent account via Google OAuth or Email/Password without losing existing guest chats.
- **📝 Rich Markdown & Code Highlighting**: Full GFM markdown rendering with syntax-highlighted code blocks and one-click copy support.
- **🎨 Theme-Aware UI & Live Toasts**: Dark and light theme support (`next-themes`) with real-time synchronized toast notifications (`react-toastify`), Framer Motion animations, and `react-icons`.

## 🛠️ Tech Stack

### Frontend

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router) & [React 19](https://react.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [Radix UI](https://www.radix-ui.com/) primitives
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [React Icons](https://react-icons.github.io/react-icons/)
- **Markdown & Code**: `react-markdown`, `remark-gfm`, `react-syntax-highlighter`
- **Notifications**: `react-toastify`

### Backend, AI & Database

- **AI SDK**: [Google GenAI SDK (`@google/genai`)](https://www.npmjs.com/package/@google/genai) with structured JSON schema output & function calling
- **Video Search**: [YouTube Data API v3](https://developers.google.com/youtube/v3)
- **Database & Auth**: [Supabase](https://supabase.com/) (PostgreSQL, Row Level Security, `@supabase/ssr`, Google OAuth & Anonymous Auth)
- **Validation**: [Zod](https://zod.dev/) & [React Hook Form](https://react-hook-form.com/)

## 📂 Project Structure

```bash
├── app/
│   ├── actions/
│   │   ├── chat.ts         # Server Actions for chats, messages, guest & device checks
│   │   └── yt/index.ts     # YouTube Data API v3 search integration
│   ├── api/
│   │   ├── chat/route.ts   # Gemini AI chat endpoint with tool calling & schema enforcement
│   │   └── test/route.ts   # API health/test route
│   ├── chat/page.tsx       # Main interactive chat interface
│   ├── layout.tsx          # Root layout, theme provider & toast container
│   └── page.tsx            # Landing page with persona selection cards
├── components/
│   ├── auth/               # AuthModal, GuestPromptModal, SendFailedModal
│   ├── chat/               # ChatSidebar (history, persona filters, rename/delete)
│   ├── common/             # Header, Footer, ThemeBtn, Button
│   └── ui/                 # Reusable UI primitives (Avatar, Button, Card, ConfirmDialog, etc.)
├── constants/              # App-wide constants
├── hooks/
│   └── useSupabaseChat.ts  # Core client state, session, persona switching & chat lifecycle
├── lib/utils/
│   ├── supabase/           # Browser & server/admin Supabase clients
│   ├── fingerprint.ts      # Hardware/WebGL/Canvas device fingerprinting utility
│   ├── toast.ts            # Theme-adaptive toast helper
│   └── cn.ts               # Tailwind class merge helper
├── public/                 # Static assets (persona avatars, logos, screenshots)
├── supabase/migrations/    # PostgreSQL schema, triggers, and RLS policies
└── types/                  # TypeScript database & app types
```

## 🧠 State Management & Flow

Persona AI manages chat state, authentication, and persona switching through the [`useSupabaseChat`](./hooks/useSupabaseChat.ts) custom hook, backed by **Next.js Server Actions** and the **`/api/chat`** route handler.

### Core Chat & Guest-to-User Flow

```mermaid
graph TD
    User[User Sends Message] --> AuthCheck{Authenticated?}
    AuthCheck -->|No| GuestModal[Prompt Guest or Sign In]
    GuestModal -->|Try as Guest| Eligibility[Verify Device Fingerprint & Limit]
    Eligibility -->|Allowed| CallAI[POST /api/chat]
    AuthCheck -->|Yes| CallAI

    subgraph AI & Tool Execution
    CallAI --> GeminiStep1[Gemini Generate Content + Tools]
    GeminiStep1 -->|Calls getYoutubeVideos| YTAPI[YouTube Data API v3]
    YTAPI -->|Verified Videos| GeminiStep2[Gemini Strict JSON Response]
    GeminiStep1 -->|No Tool Needed| GeminiStep2
    end

    GeminiStep2 -->|Success| CreateGuest{First Guest Msg?}
    CreateGuest -->|Yes| ProvisionGuest[Create Guest User & Save Chat in Supabase]
    CreateGuest -->|No| SaveMsg[Persist Messages in Supabase]
    ProvisionGuest --> UpdateUI[Render Reply & Video Cards]
    SaveMsg --> UpdateUI
    CallAI -->|Error| RetryModal[Show SendFailedModal]
```

## 💻 Getting Started

Follow these steps to set up the project locally on your machine.

### Prerequisites

- **Node.js** (v20 or higher recommended)
- **pnpm** (or npm)
- A **Supabase** project (with Email, Anonymous Sign-ins, and Google OAuth enabled)
- A **Google Gemini API** key
- A **YouTube Data API v3** key

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/Mohimkhan/Persona-AI.git
   cd Persona-AI
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   # or
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env.local` file in the root directory:

   ```env
   # Google Gemini AI
   GEMINI_API_KEY="your-gemini-api-key"
   MODEL="gemini-2.5-flash"

   # YouTube Data API v3
   YOUTUBE_API_KEY="your-youtube-data-api-v3-key"

   # Supabase
   NEXT_PUBLIC_SUPABASE_URL="https://your-project-ref.supabase.co"
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="your-supabase-anon-or-publishable-key"
   SUPABASE_SECRET_KEY="your-supabase-service-role-or-secret-key"
   ```

4. **Setup Database**
   Run the SQL migration in [`supabase/migrations/20261021_init_chat_schema.sql`](./supabase/migrations/20261021_init_chat_schema.sql) inside your Supabase SQL Editor (or via Supabase CLI) to create the `users`, `chats`, and `messages` tables, auth sync triggers, and RLS policies.

5. **Run the Application**

   ```bash
   pnpm dev
   # or
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) to view it in the browser.
