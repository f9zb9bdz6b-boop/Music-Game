# Taal & Turntable — 2000s & 2010s Bollywood Song Duel

A two-player Bollywood song guessing game built with vanilla HTML, CSS, ES modules, Web Audio API, the iTunes Search API, and Firebase Firestore.

## Run Locally (Zero Build Step)

```bash
cd /Users/shlok/.gemini/antigravity/scratch/bollywood-vinyl-duel
python3 -m http.server 8000
```

Open `http://localhost:8000` in **two browser tabs** to test both players live in Local Test Mode.

## Connect to Firebase (Play on Two Phones Anywhere)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Click **Add app → Web (`</>`)**, register it, and copy the `firebaseConfig` object.
3. Paste those values into `src/firebaseConfig.js`.
4. In Firebase Console → **Build → Firestore Database**, click **Create database** (Standard edition, pick a region close to you, e.g. `asia-south1`).
5. Open the **Rules** tab in Firestore, paste the contents of `firestore.rules`, and click **Publish**.
6. Deploy anywhere static:
   - **GitHub Pages** (push to GitHub → Settings → Pages → Deploy from branch `main`, folder `/ (root)`).
   - **Firebase Hosting** (`npx firebase-tools deploy` if you install Node.js later).
   - **Vercel / Netlify** (import the GitHub repo as a static site — no build command needed).
