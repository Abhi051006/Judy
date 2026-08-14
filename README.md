# JUDY AI OS - Quantum Command Center

![JUDY AI OS Banner](https://ai.google.dev/static/site-assets/images/share-ais-513315318.png)

An ultra-intelligent, Stark JARVIS-style Quantum AI Operating System and Smart Home Command Center interface built with React 19, TypeScript, Three.js (WebGL), Tailwind CSS, Express, and Google Gemini 3.7.

---

## ⚡ Features

- **3D Stark HoloCore Visualizer**: Interactive 14,000-particle WebGL neural lattice with gyroscopic gimbals, acoustic ribbons, and real-time audio FFT reactivity.
- **Multimodal AI Vision Scan**: Gemini 3.7 vision surveillance & optical reconnaissance of live camera snapshots.
- **Voice & Command Engine**: JARVIS voice synth speech output and intelligent home automation execution engine.
- **Smart Ecosystem Control**: HVAC climate tuning, scene lighting, EV fleet charging (Tesla Model S Plaid), smart locks, HEPA purifiers, and perimeter drone defense.
- **Live Telemetry & Weather**: System telemetry and Open-Meteo weather integration.

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm** or **bun** / **yarn**

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Open `.env` and set your Google Gemini API key:
```env
GEMINI_API_KEY=your_google_gemini_api_key_here
PORT=3000
```

### 3. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 📦 Building & Production Launch

### Compile Frontend & Server Bundle
```bash
npm run build
```

### Start Production Server
```bash
npm start
```

---

## 🐙 Git Workflow & Push Instructions

### 1. Initialize Git Repository (First-Time Setup)
```bash
git init
git branch -M main
git add .
git commit -m "feat: initial commit for JUDY AI OS Quantum Command Center"
```

### 2. Push to GitHub / Remote Repository
```bash
git remote add origin https://github.com/YOUR_USERNAME/judy-ai-os.git
git push -u origin main
```

---

## 🌐 Deployment Options

### Option A: Render / Railway / Heroku (Node Express + Vite)
- **Build Command**: `npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: Add `GEMINI_API_KEY` in your platform's dashboard.

### Option B: Vercel / Netlify (Frontend SPA Mode)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Framework Preset**: Vite

---

## 📄 License
Distributed under the MIT License.
