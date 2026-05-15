# InspireWorks IVR Demo

A production-quality demo application for a multi-level Outbound IVR with OTP authentication, built using Node.js, Express, and the Plivo Voice API.

## Features
- **Outbound Calling** — Initiate calls to any phone number via a web UI
- **OTP Authentication** — Caller must enter a 4-digit OTP (birthdate in DDMM format) before accessing the IVR
- **Multi-level IVR** — Level 1: Language selection (English/Spanish) → Level 2: Play audio or connect to associate
- **Live Server Logs** — Real-time log streaming in the browser via SSE
- **Plivo XML** — All call flow logic uses Plivo XML elements (`<GetDigits>`, `<Speak>`, `<Play>`, `<Dial>`, `<Redirect>`)

## Prerequisites
- Node.js (v14+ recommended)
- A Plivo account with:
  - Auth ID
  - Auth Token
  - A purchased Plivo phone number
- [ngrok](https://ngrok.com/) installed to tunnel local endpoints

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   Copy the example `.env` file:
   ```bash
   cp .env.example .env
   ```
   Fill in your Plivo credentials in `.env`:
   - `PLIVO_AUTH_ID` — Your Plivo Auth ID
   - `PLIVO_AUTH_TOKEN` — Your Plivo Auth Token
   - `PLIVO_FROM_NUMBER` — Your purchased Plivo number (e.g. `+14692463987`)
   - `ASSOCIATE_PHONE_NUMBER` — Number to forward calls to when caller presses 2 in Level 2
   - `BASE_URL` — Your ngrok public URL (fill in after running ngrok)

3. **Set Your OTP**
   The OTP is hardcoded in `routes/ivr.js` (line 10) as your birthdate in DDMM format:
   ```js
   const OTP_CODE = '2011'; // March 15 → 1503
   ```
   Change this value to your own birthdate before the demo.

## Running Locally

1. **Start the Express Server**
   ```bash
   node server.js
   ```
   The server will run on port 3000 by default.

2. **Start ngrok**
   In a new terminal window, expose port 3000:
   ```bash
   ngrok http 3000
   ```
   Copy the forwarding URL (e.g., `https://abcdef123.ngrok-free.app`).

3. **Update BASE_URL**
   Paste the ngrok forwarding URL into your `.env` file for the `BASE_URL` variable. Restart your Node server so it picks up the new value.

## Testing the Flow

1. Open a browser and navigate to `http://localhost:3000`.
2. Enter the target phone number (in E.164 format, e.g., `+14155550123`) in the input field.
3. Click **Start Call**.
4. The target phone will ring. Answer it to begin the IVR.
5. **OTP Authentication**: Enter a wrong OTP first (e.g. `0000`) — the bot will re-prompt. Then enter the correct OTP (your DDMM birthdate).
6. **Level 1**: Press `1` for English or `2` for Spanish.
7. **Level 2**: Press `1` to hear an audio message, or `2` to be connected to an associate.

## Project Structure

```
inspireworks-ivr/
├── .env.example          # Environment variable template
├── .gitignore            # Ignores .env, node_modules
├── package.json          # Dependencies and scripts
├── server.js             # Express server with SSE log streaming
├── routes/
│   ├── call.js           # POST /call/initiate — outbound call
│   └── ivr.js            # All /ivr/* routes — OTP, Level 1, Level 2, Hangup
├── public/
│   └── index.html        # Frontend UI with live log panel
└── README.md
```

## IVR Flow Diagram

```text
Outbound Call Answered
      │
      ▼
  [OTP] Authentication
  ┌────────────────────────────┐
  │ Enter 4-digit OTP (DDMM)  │
  │ correct → proceed          │
  │ incorrect → re-prompt      │
  │ no input → hangup          │
  └────────────────────────────┘
      │
      ▼
  [Level 1] Language Selection
  ┌────────────────────────────┐
  │ 1 → English                │
  │ 2 → Spanish                │
  │ other → repeat             │
  └────────────────────────────┘
      │               │
    [en]            [es]
      │               │
      ▼               ▼
  [Level 2] Action Selection (localized)
  ┌────────────────────────────┐
  │ 1 → Play Audio + Hangup    │
  │ 2 → Dial Associate         │
  │ other → repeat             │
  └────────────────────────────┘
```

## Plivo Credentials Needed
- **Auth ID** — from Plivo console dashboard
- **Auth Token** — from Plivo console dashboard
- **Plivo Phone Number** — a purchased number for outbound calls
