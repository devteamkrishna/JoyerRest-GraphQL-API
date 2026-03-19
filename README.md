# 🚀 JoyerRest GraphQL API

A scalable and modern backend API built using NestJS, Fastify, and GraphQL, with integrated Supabase Authentication. This project supports REST, GraphQL, and webhook-based architectures.

---

## 📌 Overview

- REST + GraphQL APIs
- Fastify for high performance
- Supabase-based authentication
- Webhook support
- Modular NestJS architecture

---

## 🛠 Tech Stack

- Node.js 20+
- NestJS (TypeScript)
- Fastify
- GraphQL (Apollo Server)
- Supabase Auth
- TypeScript

---

## ⚙️ Prerequisites

- Node.js v20+
- npm or yarn
- Supabase project

---

## 📦 Installation

git clone <your-repo-url>
cd JoyerRest-GraphQL-API
npm install

cp .env.example .env

Update .env:

SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

---

## ▶️ Run Application

# Development
npm run start:dev

# Production
npm run build
npm run start:prod

---

## 🌐 API Endpoints

REST:
GET /api → Welcome message
GET /api/health → Health check

Auth:
POST /api/auth/signup → Register
POST /api/auth/signin → Login
POST /api/auth/signout → Logout (auth required)
POST /api/auth/verify → Verify token

Webhooks:
POST /api/webhooks/supabase
POST /api/webhooks/generic

GraphQL:
http://localhost:3000/graphql

Queries:
- hello (public)
- protectedHello (auth required)

Mutation:
- testMutation

---

## 🔑 GraphQL Auth

Authorization: Bearer <your_supabase_jwt_token>

---

## 📁 Structure

src/
├── auth/
├── graphql/
├── webhook/
├── app.module.ts
├── app.controller.ts
├── app.service.ts
└── main.ts

---

## 🧪 Development

npm run lint
npm run format
npm run test
npm run test:e2e

---

## 📈 Features

- REST + GraphQL support
- Supabase authentication
- Webhook system
- Fastify performance
- Scalable architecture

---

## 📄 License

MIT
