# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: Supabase (username/password lookup) + express-session
- **AI**: OpenAI GPT-4o-mini

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── chatbot/            # React + Vite chatbot frontend
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Required Environment Secrets

Set these in the Secrets tab before running:
- `SUPABASE_URL` — Your Supabase project URL (https://xxxx.supabase.co)
- `SUPABASE_ANON_KEY` — Your Supabase anon/public key
- `OPENAI_API_KEY` — Your OpenAI API key (starts with sk-)
- `SESSION_SECRET` — Already set

## Supabase Users Table

Your Supabase database must have a `users` table with at least:
```sql
id       text  PRIMARY KEY
username text  UNIQUE NOT NULL
password text  NOT NULL
```

## Database Tables (local PostgreSQL)

- `chat_messages` — All messages (user + assistant) per session
- `chat_interactions` — Interaction events (understand, dont_understand, translate, tutor_request)
- `user_sessions` — Express session storage (auto-created)

## Features

- Login page with Supabase credential verification
- Chatbot powered by OpenAI GPT-4o-mini
- All chat messages recorded to the database
- After each AI response, 4 action buttons:
  - **I Understand** → records to DB
  - **I Don't Understand** → asks what they didn't understand, gets AI clarification, records to DB
  - **Translate to English** → translates the response with AI, records to DB
  - **Ask for a Tutor** → records the reason in DB (no AI prompt)

## Packages

### `artifacts/chatbot` (`@workspace/chatbot`)
React + Vite frontend. Pages: Login, Chat.

### `artifacts/api-server` (`@workspace/api-server`)
Express 5 API. Routes:
- `POST /api/auth/login` — verify user against Supabase
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/chat/message` — sends to OpenAI, saves to DB
- `GET /api/chat/history`
- `POST /api/interactions/understand`
- `POST /api/interactions/dont-understand` — AI clarification
- `POST /api/interactions/translate` — AI translation
- `POST /api/interactions/tutor` — records tutor request

### `lib/db` (`@workspace/db`)
Drizzle ORM. Schema in `src/schema/chat.ts`.

### `lib/api-spec` (`@workspace/api-spec`)
OpenAPI 3.1 spec. Run codegen: `pnpm --filter @workspace/api-spec run codegen`
