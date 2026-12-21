# Simple Loyalty App coding guide

The customer wallet at `/` and the team portal at `/admin` share one React application. Start at [src/main.tsx](src/main.tsx) and [src/App.tsx](src/App.tsx). The route and existing session keys live in [src/portal.ts](src/portal.ts).

## Where a change belongs

| Folder | Responsibility |
| --- | --- |
| [src/models](src/models) | Define accounts, wallets and receipts. Keep point calculations pure and independent of React. |
| [src/views](src/views) | Render customer, admin and login screens. Put controls used by multiple screens in `shared`. |
| [src/controllers](src/controllers) | Use a React hook per workflow. Handle input, loading, retries and subscriptions here. |
| [src/services](src/services) | Keep the shared API contract in `api.ts`. Select Firebase or the local mock in `index.ts`. |
| [server/mock](server/mock) | Serve mock HTTP calls and persist fictional data. Only mock mode registers the plugin. |
| [src/styles](src/styles) | Keep the stylesheet import order in `main.tsx`. Base rules come first, then checkout, accounts and navigation. |
| [src/utils](src/utils) | Format numbers and translate technical errors into messages users can act on. |
| [scripts](scripts) | Run trusted setup tasks from the terminal. Keep private keys outside the repository. |
| [tests](tests) | Check the calculation, mock API, browser flows and Firestore rules. |

Use descriptive names, PascalCase for components and `use` prefixes for hooks. Keep one source of truth for each calculation. Extract a shared component when a second screen needs the same behavior.

## Trace a checkout

1. [Checkout](src/views/admin/Checkout.tsx) opens the scanner only after a tap. [useCamera](src/controllers/useCamera.ts) stops the camera after a scan or when the view closes.
2. [useEntry](src/controllers/useEntry.ts) checks the current wallet and rate. [calculate](src/models/loyalty.ts) computes the preview. Each spent point covers one MMK. Only the remaining MMK earns points, rounded down.
3. [useCheckout](src/controllers/useCheckout.ts) keeps the original sale ID while a paid purchase is unresolved. Retry looks up that ID before attempting another write.
4. [Firebase transactions](src/services/firebase/transactions.ts) save the receipt and wallet together. [Firestore rules](firestore.rules) independently enforce permissions, arithmetic and paired writes. Hiding a button alone cannot enforce access.
5. [useWallet](src/controllers/useWallet.ts) receives the changed balance through [useLive](src/controllers/useLive.ts). The QR encodes only the wallet identifier.

## Before sharing a change

Run `npm run lint`, `npm run format:check`, `npm test` and `npm run build`. Use `npm run format` to apply Prettier. When a rule changes, run `npm run test-rules` against the local emulator. Check both routes and narrow screens. Review staged files for credentials and local data before pushing.
