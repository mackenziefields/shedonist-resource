# Shedonist Resource

*Personal Sovereignty.*

A private, self-directed curriculum site: seven schools, one course per school each month (each split into four weekly modules), a Harada-method goal chart, a private evidence ledger, capacity modes, and a Sims-style panel (Wants, Fears, Aspiration points, Rewards and daily Needs).

Plain HTML, CSS and JavaScript. No build step, no server, no accounts other than GitHub.

## How the data works

This repository is **public** and contains **no personal content**. The curriculum and all progress live in a single file, `data.json`, in a separate **private** repository. The site reads and saves that file with a GitHub fine-grained token that is pasted in once per device and stored only in that browser.

- Every save is a commit in the private repo, so the full history is kept.
- Changes are saved on the device first, then synced (works offline; merges changes from two devices).
- **Settings & Backup** downloads a copy of `data.json` at any time.
- Data format 3 (`js/schema.js`): courses → four weekly modules → assignments. Older data is upgraded in the browser without losing anything, and merges between devices work down to single assignments.

## Run locally

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## Credits

Fonts (SIL Open Font License, see `fonts/`): Old Standard TT, Jost, Courier Prime, Monsieur La Doulaise.
