# Dwaar — society gate + grocery demo

Resident app + society admin panel, live-synced.

- **Figma (all screens):** https://www.figma.com/design/zDPii0EC4PuwJzP5Yv4Frk
- **Live demo:** deployed on Vercel from `main` (every push redeploys)
 Front-end only for now (mock data in the browser).

```
npm install
npm run dev        # http://localhost:5173  (desktop: phone + admin side by side)
npm run build      # dist/index.html — one self-contained file
```

## 2-minute demo script
1. Log in as a new number → add a flat → **Approval pending**. In Admin → Resident approvals, approve → the app unlocks live.
2. Log in with 9876543210 (any OTP). Pre-approve a guest → copy the passcode → Admin → Gate desk → enter the code → guest is inside.
3. Admin → Gate desk → log a walk-in delivery for A-302 → the resident's phone shows Approve / Deny.
4. Resident → Shop → order → Admin → Shop · Orders → Mark packed → **Send rider** → the rider appears pre-approved at the gate and on the resident's Home.
5. Resident → Security alert → a red banner appears in Admin.

See CLAUDE.md for architecture and next steps.
