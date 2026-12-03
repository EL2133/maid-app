# Polish notes — Household Helper Communication

**Date:** 2026-10-29 (Asia/Hong_Kong)  
**Mode:** Operate · SCOPED_EXISTING_ALLOWED  
**Commands (conceptual):** distill → clarify → colorize → quieter → harden  
**Build:** `npm run build` passed after changes  
**Dev:** http://127.0.0.1:5173/ still serving (HTTP 200)

## Files changed

| File | Why |
|------|-----|
| `src/index.css` | Role canvas tints; `:focus-visible` + selection from teal/violet palette |
| `src/components/AppShell.tsx` | Role-tinted shell/nav/header; mark wordmark; quieter chrome |
| `src/components/DateStrip.tsx` | Signature day-rhythm strip — stronger selected + rest-day treatment |
| `src/components/ReportCard.tsx` | Soft confirm before skip / move-tomorrow replies |
| `src/screens/employer/Today.tsx` | TaskRow distilled — glance + 多謝; admin behind 「管理」 |
| `src/screens/employer/EmployerApp.tsx` | Quieter nav glyphs; mark in compact header |
| `src/screens/helper/Today.tsx` | Problem CTA shows short text label |
| `src/screens/helper/ProblemSheet.tsx` | Primary 3–4 reasons; 「其他…」 disclosure; voice as info line |
| `src/screens/helper/HelperApp.tsx` | Quieter nav glyphs |
| `src/screens/Login.tsx` | Flatter canvas; wordmark tile; less decorative emoji |
| `src/i18n.ts` | `moreReasons`, `voiceComingSoon`, `hasProblemShort` (zh/en/tl/id) |

## Before → after (by priority)

### P1a Distill — employer TaskRow
- **Before:** Slot select, ↑↓, 多謝/唔使做, 移除 all equal weight on every card.
- **After:** Status + title + step/slot glance; **多謝** only celebration CTA when done; reorder / slot / skip / restore / remove behind **管理** menu (Esc / click-outside). Features retained.

### P1b Clarify — ProblemSheet
- **Before:** All 7 reason tiles at once.
- **After:** Primary `supplies | unclear | cannot | time` (time omitted when no task); rest under **其他…**. Large targets kept.

### P1c Colorize + quieter
- **Before:** Neutral stone shell; white nav; emoji-heavy chrome; no focus system; DateStrip selected = flat teal fill.
- **After:** Subtle teal/violet canvas + chrome tint via `data-role` / `data-accent`; DateStrip as signature (shadowed selected day, amber rest idle, tabular day numbers, 「休息」 without palm emoji); nav uses short 今/庫/表/我 marks + 「家」 tile; `:focus-visible` rings from role palette. Ethics copy untouched.

### P2 Harden
- **Before:** Helper card 🙋 icon-only; disabled voice button looked broken; mutating quick replies one-tap.
- **After:** `🙋 {hasProblemShort}`; voice is non-interactive 「即將推出」 line; skip/tomorrow require soft confirm naming the consequence.

## Screenshots
None captured in this executor pass (no browser/computerUse). Parent should take after shots on employer Today (管理 menu), helper Today (有問題 label), ProblemSheet (其他…), Login, DateStrip selected/rest.
