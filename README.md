# Shedonist Resource

*Personal Sovereignty.*

A private, self-directed curriculum site: seven schools, sixteen modules, a month-by-month plan to April 2031, and a Sims-style panel (Wants, Fears, Aspiration points, Rewards and daily Needs).

Plain HTML, CSS and JavaScript. No build step, no server, no accounts other than GitHub.

## How the data works

This repository is **public** and contains **no personal content**. The curriculum and all progress live in a single file, `data.json`, in a separate **private** repository. The site reads and saves that file with a GitHub fine-grained token that is pasted in once per device and stored only in that browser.

- Every save is a commit in the private repo, so the full history is kept.
- Changes are saved on the device first, then synced (works offline; merges changes from two devices).
- **Settings & Backup** downloads a copy of `data.json` at any time.

## Run locally

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## Credits

Fonts (SIL Open Font License, see `fonts/`): Jost, Fira Mono, Mrs Saint Delafield, Cormorant Garamond.
Photos: [Unsplash](https://unsplash.com) (Unsplash License), loaded from Unsplash.
Design inspired by the Canva "Creative Portfolio Website in Opulence Era Style" template.
