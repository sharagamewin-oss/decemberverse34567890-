
# DECEMBERVERSE

## Run it on your computer
1. Install Node.js 20+ (nodejs.org). 
2. In this folder: `npm install`
3. Copy `.env.example` to `.env` and fill in the 6 values (see Firebase step 5).
4. `npm run dev` and open the address it prints.

## Firebase setup — needs YOUR Google/Firebase account
1. 🔑 Go to console.firebase.google.com → **Add project** (free Spark plan is fine).
2. 🔑 **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save.**
3. 🔑 **Authentication → Settings → Authorized domains → Add domain:** `YOUR-GITHUB-USERNAME.github.io`
4. 🔑 **Build → Firestore Database → Create database** → pick a location → **Production mode**.
   Then open the **Rules** tab, delete everything, paste the contents of `firestore.rules`, click **Publish**.
5. 🔑 **Project settings (gear icon) → Your apps → Web (`</>`) → Register app.** Copy the 6 config values
   (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId) into `.env`.
6. 🔑 Later, when the browser console shows an error with a link to create an **index**, click the link and press Create.
7. 🔑 To become a moderator/admin: sign up on the site, then in **Authentication → Users** copy your **User UID**.
   In **Firestore → Start collection** `admins` → Document ID = that UID → add any field (e.g. `role` = `admin`).
   To approve a public wish later, open it in `wishes` and change `status` from `pending` to `approved`.

## GitHub setup — needs YOUR GitHub account
1. 🔑 Create a new repository. In `vite.config.js` make sure `base` is `'/YOUR-REPO-NAME/'` (slashes on both sides).
2. 🔑 Repo **Settings → Secrets and variables → Actions → New repository secret.** Add these 6, named exactly:
   `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
   `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
3. 🔑 Repo **Settings → Pages → Source: GitHub Actions.**
4. 🔑 Push the project to the `main` branch. Wait for the green check in the **Actions** tab; your site is at
   `https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPO-NAME/`.
