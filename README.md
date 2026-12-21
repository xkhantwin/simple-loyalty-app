# Simple Loyalty App

Run both React apps on localhost with Firebase Authentication and Cloud Firestore. Changes in this mode persist in the connected project. No Cloud Functions are needed.

See the [coding guide](CODING.md) for the folder structure and a walkthrough of checkout.

For a clean local demo without a Firebase project, run `npm ci` and `npm run demo` with Node 24.12 or later. See [demo accounts](#optional-offline-demo). If Firebase is already configured, run `npm run dev` and skip project setup.

## Firebase development

1. Use Node 24.12 or later (see `.nvmrc`) and run `npm ci`.
2. Enable email/password authentication and a default Firestore database. Register a web app. In an ignored `.env.local`, set `VITE_FIREBASE_CONFIG` to a single-line JSON object with the web app's apiKey, projectId, authDomain and appId. These client values are visible to browsers. Never put a service account in this variable.
3. For a new project, review and publish `firestore.rules` using `firebase deploy --only firestore:rules --project YOUR_PROJECT_ID`. Check for existing rules before deploying.
4. Once per new project, place the Admin SDK file at `../.secrets/firebase-admin.json` outside this repository or set GOOGLE_APPLICATION_CREDENTIALS to an external path. Run `npm run setup-owner`. The initial owner details go to `owner.txt` next to that file. Set OWNER_EMAIL to a reachable address before setup if you need password recovery. The default is a test mailbox. The app needs no private key at runtime.
5. Run `npm run dev`. Open the [wallet](http://localhost:5289/) and [admin panel](http://localhost:5289/admin) in separate tabs. Sign up as a customer. Sign in as owner to add team accounts and manage the rate. The initial rate is 1 point earned per 1,000 MMK paid. Each point spent covers 1 MMK.
6. Tap Scan wallet and show the customer's QR on another screen. Enter the bill and agreed points. Record once after payment. Check History and the updated wallet.

The customer mapping links a Firebase UID to a random wallet ID. Roles live in staff documents. Only the owner can assign staff and admin access. Creating a team login uses a separate in-memory Auth instance so the owner stays signed in. Checkout writes the receipt and balance in one Firestore transaction. Security Rules validate both writes.

## Tests

| Command | What it checks |
| --- | --- |
| `npm run test:unit` | Earn, spend, rounding and invalid amounts. |
| `npm test` | Unit tests, then the isolated mock API and Playwright suite on port 5297. Install Chromium once with `npx playwright install chromium`. |
| `npm run test-rules` | Firestore access and atomic checkout using a local emulator on 127.0.0.1 port 8199 with `firestore.rules` loaded. Uses project `demo-loyalty`. |
| `npm run lint` and `npm run format:check` | ESLint, React Hooks and Prettier checks. |
| `npm run build` | TypeScript checks and a production bundle in `dist/`. |

For a visual comparison, run `SHOTS=.local/screens npm test`. The screenshots mask random QR codes, receipt IDs and timestamps. The simulated camera still scans the actual test QR code.

## Optional offline demo

Run `npm run demo`. The following accounts, data and reset instructions apply only to mock mode on port 5288.

Open [Customer wallet](http://localhost:5288/) and [Admin Panel](http://localhost:5288/admin). Use **Demo accounts** or enter the email below with the shared fictional password **Demo1234**.

| Email | Tools |
| --- | --- |
| may@example.test | May’s wallet |
| staff@example.test | Checkout |
| admin@example.test | Checkout, Settings and History |
| owner@example.test | All admin tools plus Users and local reset |

Only customers can sign up. Use an unused test email, a fictional name and a password with 8–128 characters. **Users → Add user** creates a staff or admin account. Changing the role beside a name revokes that user’s sessions immediately. The next session check returns them to login. Use **Log out** to switch accounts.

## Try a purchase

1. Log in as May and Owner. Fresh demo data starts at zero points and 500 MMK per point.
2. Save 1,000 in Settings. Open Checkout and tap **Scan wallet**. With no camera, open **Try a demo wallet** and choose May.
3. Record a 10,000 MMK purchase after payment. Check that May sees 10 points if starting at zero.
4. Tap **Scan next**. Record a 4,005 MMK purchase with 5 points used. Verify 4,000 MMK paid, 4 points earned and 9 remaining. Open History to check both receipts.

Use fictional data only. No money is processed. **Owner → Settings → Reset demo** deletes all local accounts and purchases and restores the original four demo users. For normal testing, leave existing data alone.

The mock server keeps salted password hashes, wallets and receipts in `.local/db.json`. Sessions expire when the server restarts. Pending transactions are stored per operator in the same tab. Check the original receipt before retrying and stop on mismatches.
