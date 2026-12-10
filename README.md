# Aahan Upadhye · Portfolio

An interactive portfolio: a 3D particle "model" (Three.js) that morphs between data shapes as you scroll, with GSAP animations, live GitHub stats, filterable project case studies and a hidden terminal (press `` ` ``).

No build step: plain HTML, CSS and JS modules.

## Structure

```
index.html      page skeleton
css/style.css   all styling (colour tokens at the top)
js/data.js      ← ALL CONTENT LIVES HERE (bio, skills, projects, links)
js/scene.js     Three.js particle scene + shape morphs
js/main.js      rendering, scroll, GitHub API, theme, modal, terminal
js/contrib.js   GitHub contribution calendar
js/cursor.js    custom "object detector" cursor (mouse/trackpad only)
js/classifier.js   live NewsRankAI headline demo (runs in the browser)
scripts/train_news_model.py   retrains and exports assets/news-model.json
assets/contributions.json   saved copy of the calendar, used if the live one is unreachable
```

## Day and night

The switch in the top bar changes theme and remembers the choice. Night is the default. Day colours are the `:root[data-theme="day"]` block in `css/style.css`; the 3D particle colours are `THEMES` in `js/scene.js`.

## Headline classifier

TF-IDF (5000 features) + logistic regression on AG News, the same recipe as the NewsRankAI web app. On the 7,600-article test set it scores 90.5% accuracy (0.904 macro-F1). To retrain:

```bash
python3 scripts/train_news_model.py ~/Downloads/NEWSRANK_AI
```

## Contribution calendar

GitHub's own API needs a secret key for this, so the page reads [github-contributions-api](https://github.com/grubersjoe/github-contributions-api), a free public mirror of the profile calendar. Private-repo work only appears if "Private contributions" is switched on in the GitHub profile's contribution settings.

## Edit your content

Open `js/data.js` and search for `TODO`:
- **ZenSpace.AI**: confirm the year
- **Findr**: add the tech stack you used
- Replace the résumé by overwriting `assets/Aahan_Upadhye_Resume.pdf`
- Add more projects by copying an object in `projects` (tags: `llm`, `nlp`, `cv`, `fullstack`, `product`, `hackathon`)

## Run locally

ES modules don't load from `file://`, so serve the folder:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://localhost:8000

## Deploy free on GitHub Pages

1. Create a repo named **`ThunderTA.github.io`** and push these files to `main`.
2. Repo → Settings → Pages → Source: *Deploy from a branch* → `main` / root.
3. Live at https://thunderta.github.io in about a minute.

(Netlify or Vercel also work: drag-and-drop the folder, no config needed.)

## Terminal commands

`help`, `whoami`, `about`, `education`, `skills`, `projects`, `open <n>`, `github`, `contributions`, `classify <headline>`, `theme [day|night]`, `contact`, `resume`, `goto <section>`, `morph <shape>`, `neofetch`, `ls`, `cat`, `sudo hire-aahan`, `clear`, `exit`
