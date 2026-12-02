# Letsdojo — AI Sales Coach & Voice QA Platform

End-to-end interactive platform showcasing Letsdojo's four core pillars for modern revenue teams (Sales Reps, Heads of Sales Enablement, and CROs/VPs of Sales).

## 4 Core Pillars
1. **AI Roleplay Studio (Pre-Call Training):** Interactive buyer simulations across Discovery, Pricing Objection, Enterprise CFO Pushback, and Competitive Displacement with live voice waveform animation, tactical moves, real-time coaching deltas, and confidence progression.
2. **100% Call Scoring (Post-Call Intelligence + ELG Sandbox):** Automated 0–100 playbook scoring, clickable dual-track audio waveform & coaching highlight scrubber, synced transcript, plus a shareable **Free Call-Scoring Link (ELG Mode)** that grades custom transcripts live.
3. **Live Call Copilot (In-Call HUD):** Streaming call simulator with 140ms STT simulation, injectable surprise buyer objections, real-time Coach Cues & Next Best Questions with 1-click delivery, and buyer sentiment progression (`Guarded → Hesitant → Curious → Interested → Demo Booked`).
4. **AI Voice Agent QA (Human + AI Parity):** Side-by-side comparison matrix and unified leaderboard evaluating Human AEs and AI Voice Agents on the exact same rubric, plus hallucination/drift alerts with 1-click guardrail patching.

## Run Locally
```bash
npm install
npm run dev
```
Runs at `http://localhost:5174` (isolated from `dojo-lead-radar` on `5173`). Works 100% offline with `localStorage` persistence.
