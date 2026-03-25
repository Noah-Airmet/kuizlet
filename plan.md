# Kuizlet - Flashcard App Plan

## Tech Stack
- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Supabase (Postgres DB + Auth with Google OAuth)
- Vercel deployment

## Database Schema
- **profiles** — id (uuid, FK auth.users), display_name, avatar_url, created_at
- **decks** — id, user_id (FK profiles), title, description, created_at, updated_at
- **cards** — id, deck_id (FK decks), front, back, position, created_at
- **card_progress** — id, user_id, card_id, confidence (0-3), last_seen_at, next_review_at

## Pages
- `/` — landing → redirect to /dashboard if logged in
- `/login` — Google sign-in
- `/dashboard` — list user's decks, create new
- `/decks/[id]` — view/edit deck & cards
- `/decks/[id]/study` — flashcard mode (flip, know/don't know, recursive)
- `/decks/[id]/learn` — multiple choice mode (recursive, simple spaced repetition)

## Study Mode Logic
- Show card (front or back based on setting)
- User flips, then marks "Got it" or "Still learning"
- After going through all cards, repeat only "Still learning" cards
- Continue until all cards marked "Got it" or user exits

## Learn Mode Logic
- Multiple choice: show prompt (front), pick from 4 answers (1 correct + 3 random from same deck)
- Simple confidence formula: correct → confidence++, wrong → confidence = 0
- Cards shown inversely proportional to confidence (high confidence = shown less)
- Round ends when all cards reach confidence ≥ 2
- "Still learning" cards cycle back more frequently

## Build Order
1. Scaffold Next.js + Tailwind + Supabase client
2. Supabase migration (tables + RLS policies)
3. Auth flow (Google OAuth)
4. Dashboard (list/create decks)
5. Deck page (view/edit/add cards)
6. Study mode
7. Learn mode
8. Deploy to Vercel
