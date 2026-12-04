# 家務好溝通 · Household Helper Communication — v1.5

**試用（手機 / 電腦都可以打開）：** https://el2133.github.io/maid-app/

A responsive demo web app (phone / iPad / desktop) to help employers (僱主) and domestic helpers (工人姐姐) communicate **what needs doing today and how to do it**: today's tasks, step-by-step demo videos, a flexible timetable, and a two-way「有問題」button.
Tone: **guidance and communication, not surveillance.**

Stack: Vite + React 19 + TypeScript + Tailwind CSS v4 frontend on GitHub Pages, plus a Cloudflare Worker API with D1 (accounts, sessions, household data, invites) and R2 (step videos).

## Run

```bash
cd helper-app
npm install
npm run dev        # http://localhost:5173  (also on your LAN IP, so you can open it on a phone or iPad)
npm run build      # type-check + production build to dist/
npm run preview    # serve the built app
```

Requires Node 20.19+ (or 22+).

## Backend

- API: `https://maid-app-api.elaw3033.workers.dev` (Cloudflare Workers, free plan)
- D1 database: `maid-app` — accounts, sessions, invites, household JSON
- R2 bucket: `maid-app-media` — uploaded step videos
- The frontend talks to the API with a bearer session token in the `Authorization` header (no cross-site cookies). Video playback uses the same token as a `t` query parameter.
- Worker source: `worker/index.js`. Schema: `worker/schema.sql`. Wrangler config: `wrangler.jsonc`.

## Demo tips

- Before picking a role, 登入 or 開戶 with a **typed Google email** (not official Google sign-in — the server does not verify the mailbox with Google) or with email + password. Passwords are stored as salted PBKDF2 hashes on the server. This device keeps a session token in `localStorage`, so a refresh stays signed in. 登出 clears the session and the chosen role.
- After an employer signs in, pick the employer role to enter the employer app. On **我的**, use **邀請工人姐姐** to get a 6-digit code and invite link (both expire after 5 minutes; tap the refresh button beside the code to issue a new pair and immediately invalidate the old ones). The invite link uses the public app URL, `https://el2133.github.io/maid-app/#/join/<token>`.
- A helper joins from the sign-in page by entering the code, or by opening the invite link (`#/join/<token>`). They do **not** need an email account. After a valid invite they pick a language (English / Tagalog / Bahasa Indonesia / 中文), then go straight to the helper 今日 screen — no employer/helper role picker. That device stays signed in as the helper across refresh. Later expiry of the invite does **not** log them out. If they sign out, clear site data, or use a new device, they need a currently valid invite.
- **Employer computer and helper phone share the same household.** Task edits, timetable changes, problem reports, and uploaded step videos sync through the API (the app polls every few seconds). If the API is unreachable, the app shows a clear error or offline banner instead of silently keeping a separate local copy.
- **Refreshing keeps your data.** To start over, use 「重設示範資料」 on the role-picker screen or the employer's 我的 page. That resets tasks and timetable only — it does **not** delete accounts.
- A new household is seeded with "Law 家" demo tasks unless the employer name replaces it: 3 tasks today (洗衫, 抹客廳窗, 煮晚飯) in three time slots, plus 帶 Lucky 散步 in the task library. The window task already has an open「缺少用品」report. Sunday is the rest day.


## v1.1 upgrades (functional)
- **多謝全部** on employer Today; helper sees「多謝咗你」on thanked tasks.
- Reply snackbar with **撤銷** after skip / 改聽日 / free-text reply.
- **複製上個工作日** · **設為／套用平日預設** (`weekdayPlan` in localStorage).
- Soft **自上一次打開** banners; helper **waiting for reply** cards.
- Problem sheet: quick note chips (voice stub removed).
See `.impeccable/critique/v1.1-upgrades.md`.

## v1.2
- Shared save toasts: 任務庫儲存／加入／刪除；時間表儲存／預設／休息日；今日 thank／plan／reply+undo.
- Employer free-text replies: curated ZH→EN/TL/ID phrase map + helper TTS read-aloud (`HelperReplyBody`).

## v1.3
- Device-local **登入 / 開戶** before the role picker: Google email (local only, no official Google OAuth) or email + password. Session persists in `localStorage`. 「重設示範資料」 does not delete accounts.

## v1.4
- **邀請工人姐姐** on the employer's 我的 page: 6-digit code + invite link, 5-minute shared expiry, small refresh button beside the code, countdown / expired state. Refresh issues a new code and link and invalidates the previous pair. Invites are not single-use within the 5 minutes.
- Helpers join with the code on the sign-in page or via `#/join/<token>`, pick a language, then land on 今日 with the role locked to helper. An expired or replaced code/link shows a clear error. An already-joined helper stays signed in after the invite expires.

## v1.5
- Cloudflare Worker + D1 + R2 backend, so the employer computer and the helper phone share the same household. Invite codes and links work across devices.
- Session tokens are stored in the browser and sent as `Authorization: Bearer` (GitHub Pages and workers.dev are different sites, so cookies are not used).
- Invite-code guesses are rate-limited. Passwords use salted PBKDF2. Uploaded step videos go to R2 and can be played on the helper's phone.
- If the API is unreachable, the app shows a clear banner or error rather than silently splitting data.
- Limitation: typed Google email is still not official Google OAuth and is not verified by Google. R2 free storage starts at 10 GB.

## Screens

URLs are hash routes, so deep links work on any device.

### Shared
| Route | Screen |
|---|---|
| `#/` | Auth (登入 / 開戶) if not signed in; otherwise role picker, helper language picker, signed-in email + 登出, reset demo data (does not delete accounts) |

### Employer (僱主) — teal
| Route | Screen |
|---|---|
| `#/e/today` | **今日進度**: 7-day date strip (rest days marked 🌴), progress ("今日仲有 X 樣"), tasks grouped by time slot (change slot, reorder ↑↓, 今日唔使做, remove, 👍 多謝), **需要你回覆** with quick replies (跳過 / 我買返 / 我遲啲示範 / 改聽日做, or free text), recent conversations, and a gentle hint when a day has too many tasks |
| (sheet) | **加入事項**: pick a slot, then add from the task library or create a new task |
| `#/e/tasks`, `#/e/tasks/:id` | **任務庫 + step editor**: list on the left and editor on the right on iPad/desktop; separate screens on phone. Icon, title, description, estimated time, optional EN/TL/ID translations, ordered steps (add / reorder / delete). Each step takes a **video URL** (YouTube, Vimeo or a direct .mp4) or a **record/upload** (`accept="video/*" capture`, which opens the camera on phones). The upload progress is simulated and it warns about clips over 60 s. There's a privacy note. Shortcuts: `N` = new task, `⌘/Ctrl+S` = save |
| `#/e/schedule` | **時間表**: week overview (desktop/iPad landscape), per-day flexible slots (emoji, label, optional approximate start/end) edited with forms, set as daily default or reset to default, and rest-day picker |
| `#/e/me` | Employer profile, helper profile + invite code (stub), "communication not surveillance" principles, switch role, reset |

### Helper (工人姐姐) — violet, big touch targets, translated UI
| Route | Screen |
|---|---|
| `#/h/today` | **今天**: big task cards grouped by slot (current slot highlighted 「而家」), status + progress, Start/Continue ▶, 🙋 button on every card, employer replies ("Ethan 回覆咗…"), rest-day screen. **iPad landscape / desktop = 家務屏**: list on the left, current task on the right |
| `#/h/task/:id` | **Task detail**: description, step list with large checkboxes (tick directly), open a step, 🙋 有問題 |
| `#/h/task/:id/step/:n` | **Step view (video first)**: full-width video, step dots, large text with 🌐 translated / show original, 🔊 read aloud (browser TTS, when a voice exists), **✓ 完成此步** (auto-advances) + **🙋 有問題**, prev/next, 🎉 finish screen |
| (sheet) | **有問題** report: pick a reason (7 icons), optional note, voice message stub, then send →「已話俾 Ethan 知 ✓ 你可以先做其他嘢」 |
| `#/h/schedule` | Read-only timeline of today's slots (current slot highlighted, "times are approximate") + this week (rest days) |
| `#/h/me` | Language picker, text size (A/A/A), 💬 tell my employer (not tied to a task), my reports (withdraw / resolved / see replies), **僱主睇到乜嘢** transparency page, switch role |

## Responsive breakpoints (feature design §1.3)
- **< 600px (phone):** bottom tab bar, single column, sticky bottom CTAs, floating 「＋ 加入事項」
- **600–1023px (iPad portrait):** left navigation rail, list–detail in the task library
- **≥ 1024px (iPad landscape / desktop):** expanded sidebar, two-column layouts (plan | replies, library | editor, helper list | step), week view

## Data model (simplified from the feature design §8)
`Household(restDays, members[role, uiLang])` → `TaskTemplate…` → `DayTask…`; `TimetableSlot`; `ProblemReport…`; **`weekdayPlan[{templateId, slotId?}]`** (recurring weekday checklist).
Statuses are derived: all steps done → 做好咗, open report → 有問題, some steps done → 進行中. Completion time is kept only as 上午/下午/傍晚 (no timestamps shown).

## Demo limitations / stubs
- No backend, official Google OAuth, push notifications, PWA/offline, or real cross-device sync. Login and helper invites are a device-local demo (accounts and invite codes stay in that browser). A helper on another phone cannot join the household created on the employer's computer until there is a server. Live task sync only works between tabs in the same browser.
- Uploaded videos are previewable only in the same session. After a refresh only the file name is kept (shown as a placeholder card).
- Machine translation is a stub: seed content includes hand-written EN/TL/ID; new content falls back to the Chinese original with a "translation coming soon" label (employers can type translations manually). Helper UI strings are demo translations and need native-speaker review.
- Optional photos in reports are still UI stubs; voice stub replaced by quick note chips in v1.1.
- Sample videos are public CC0 clips from MDN (they need internet access to play).

## Project layout
```
src/
  main.tsx, App.tsx          # entry + account gate + role-based routing
  router.ts                  # tiny hash router
  auth.ts, AuthProvider.tsx  # device-local accounts + employer/helper sessions (SHA-256 passwords, no server)
  invite.ts                  # 6-digit / link invites with 5-minute expiry (localStorage only)
  store.tsx                  # React context + localStorage persistence + cross-tab sync
  seed.ts                    # sample household / tasks / steps / report
  i18n.ts                    # helper UI strings (zh/en/tl/id), statuses, reasons, quick replies, TTS
  types.ts, util.ts
  components/                # AppShell (tabs/rail/sidebar), DateStrip, ReportCard, ui primitives
  screens/Auth.tsx           # helper invite-code entry + employer 登入 / 開戶
  screens/JoinInvite.tsx     # invite link: language picker or expired/invalid state
  screens/Login.tsx          # role picker after employer sign-in
  screens/employer/          # EmployerApp, Today, Library (+ step editor), Schedule, Me
  screens/helper/            # HelperApp, Today (家務屏), TaskDetail, StepView, ProblemSheet, Schedule, Me
```
