# CampusFind — College Lost & Found Platform

A production-ready full-stack **College Lost & Found** application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Supabase** (PostgreSQL + Auth + Storage + Realtime), and **Google Maps JavaScript API**.

## Features

- **Role-Based Workflows (Student & Incharge)**
  - Student signup/login with college email & Student ID, plus protected Incharge registration via server-side `INCHARGE_ACCESS_CODE`.
  - **Lost & Found Reporting**: Visual color swatch selector + color name, brand/unique marks, category, campus zone + click-to-pin Google Maps coordinates, image upload to Supabase Storage, urgent flag, and `@Incharge` tagging + handover status (`With Finder` / `Submitted to Incharge Desk`).
  - **Nearby Alerts & Sightings**: Real-time alerts and `"I saw this / Found it"` sighting submissions.
  - **Claim & Handover Verification**: Claim verification prompts and Incharge-issued handover codes (`CF-XXXX`).
- **Master Incharge Console**
  - Unified dashboard for active Lost/Found reports, `@Incharge` tagged items, pending claims, and active alerts.
  - One-click **Broadcast Campus Alerts** (`Lost ID Card`, `Lost Laptop`, `Lost Keys`, or custom urgent alert).
  - **Smart Auto-Matching Engine**: Scores Lost ↔ Found matches by category, color, campus zone/distance, and keywords.
- **Gamification & Downloadable PDF Certificates**
  - Automatic Finder Points on verified handovers (`+25` base, `+15` `@Incharge` tag, `+15` urgent/high-value, `+10` rapid return `< 24h`).
  - Reputation tiers: `Campus Helper` (0–49), `Honest Scout` (50–149), `Campus Guardian` (150–299), `Campus Hero` (300+).
  - Milestone **Certificates of Appreciation** unlocked at `100`, `250`, and `500` points with one-click printable PDF download (`jsPDF`) and public verification ID lookup.

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql).

### 3. Configure `.env.local`
Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):
```bash
cp .env.example .env.local
```
Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only)*
- `NEXT_PUBLIC_MAP_API_KEY` *(Google Maps JavaScript API key)*
- `INCHARGE_ACCESS_CODE` *(server-only secret for registering Incharge accounts)*

### 4. Run Locally & Verify
```bash
npm run dev
npm run lint
npm run build
```

### 5. Deploy to Vercel
Add all variables from `.env.local` into **Vercel Project Settings → Environment Variables**, then deploy:
```bash
npx vercel --prod
```
