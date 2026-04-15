# Schedule Reader

An AI-powered React app that reads class schedule screenshots using Gemini's vision API.

## Features

- Upload a schedule screenshot or take a photo directly (mobile)
- Mobile-first layout with sticky CTA, safe-area support, and camera access

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Get a free Gemini API key

1. Go to [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click **Create API key** — it's free, no credit card needed

### 3. Set up your API key

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```
VITE_GEMINI_API_KEY=your_key_here
```

### 4. Run the dev server

```bash
npm run dev
```


