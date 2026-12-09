# 🎭 KTMC Drama Portal · 戲劇學會系統

Bilingual (繁中/EN) drama club system: **Schedule (calendar) · Attendance · N/A submissions · Members & roles · Settings**.
Google sign-in + Firebase Realtime Database, static site on GitHub Pages. Follows the design/auth pattern of `ktmc-stu/name-label`.

## Roles 角色
| Capability | admin 管理員 | head 組長 | member 組員 |
|---|---|---|---|
| Schedule: view | ✅ | ✅ | ✅ |
| Schedule: add/edit/delete events | ✅ | — | — |
| Attendance: take / change | ✅ all depts | ✅ own dept only | — |
| Attendance: view | ✅ all | ✅ own dept | ✅ own records |
| N/A: submit / withdraw own | — | — | ✅ |
| N/A: view | ✅ all | ✅ own dept | ✅ own |
| N/A: approve / reject | ✅ | — | — |
| Members: whitelist, roles, departments | ✅ | view own dept | — |
| Settings / backup | ✅ | — | — |

Approving an N/A auto-marks that member **Excused 請假** for the event (unless already Present/Late).

## Setup 設定步驟
1. **Firebase project** — create (e.g. `ktmc-drama`) → add a **Web app** → copy config into `js/config.js`.
2. **Realtime Database** — create (asia-southeast1) → Rules → paste `database.rules.json` → Publish.
3. **Authentication** — Sign-in method → enable **Google**. Settings → Authorized domains → add `ktmc-stu.github.io` (and `localhost` for testing).
4. **Seed the first admin** — in the Database console, add under `drama/whitelist/` a key = your email with `.` → `,` (e.g. `you@gmail,com`):
   ```json
   { "email": "you@gmail.com", "role": "admin", "zhName": "陳大文", "enName": "Chan Tai Man", "class": "", "classNo": "", "department": "" }
   ```
5. **Deploy** — push to GitHub (e.g. `ktmc-stu/drama-portal`) → Settings → Pages → deploy from `main` → open `https://ktmc-stu.github.io/drama-portal/`.
6. Sign in with Google → Members → add heads/members (email must match their Google account) → Settings → departments (8 defaults auto-seed) → Schedule → add events.

## Data layout `/drama`
- `whitelist/{emailKey}` — authorized emails + profile + role (admin-only write; emailKey = email, `.`→`,`)
- `users/{uid}` — created/synced from whitelist at each Google login
- `events/{id}` — title, date, start/end, type, location, departments (`"all"` or `{deptId:true}`), notes
- `attendance/{eventId}/{uid}` — status: present/late/absent/excused, by, at
- `na/{id}` — uid, eventId, reason, status: pending/approved/rejected, review info
- `settings/departments/{id}` — `{zh, en}`

## Notes
- Role/department changes apply **live** (whitelist listener); removing a member locks them out immediately.
- You cannot edit/remove your own account (prevents lockout).
- Reusing the `name-label` Firebase project? Merge the `"drama"` block into its existing rules instead of replacing them.
- Export: per-event attendance CSV (Excel-friendly, BOM included) + full JSON backup in Settings.
