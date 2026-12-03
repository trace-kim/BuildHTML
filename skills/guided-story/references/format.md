# Format: the files and fields of a topic

`node scripts/new.mjs <name>-src` creates the folder with every file below in place (the scaffold), and
`examples/pellicle/` is a finished one.

## The topic folder

```
<name>-src/
  research.md   the facts, each with source and confidence (not built)
  brief.md      the plan: the picture, the chapters, the storyboard; and the log (not built)
  data.js       optional: numbers and pure helpers the text, the close-ups and the scene share
  page.js       PAGE: the page's own text and settings
  content.js    SOURCES, LOOPS, CHAPTERS
  deep.js       DEEP (deep dives), PARTS (clickable places)
  about.html    the body of the 근거와 한계 dialog
  style.css     optional: label classes of your own
  scene*.js     the model, joined in name order (scene-1.js, scene-2.js, …)
  direct.js     DEF, S, resetS, DIRECT
  apply.js      function apply(dt, all)
  views.js      VIEWS, MARK, HOOK.covers
  draw.js       DRAW: the close-ups
  labels.js     DATA: sets of names and values on the model
```

`node scripts/build.mjs <name>-src [out.html] [--strict] [--quiet]` joins them with the engine into one
page (default `<name>.html` beside the folder). `data.js`, `page.js`, `content.js` and `deep.js` are plain
data: the build also evaluates them alone, so no `THREE` and no scene names there. The scene files run
inside the scene function, after the kit. A problem stops the build; warnings do not, unless `--strict`.

`node scripts/next.mjs <name>-src` builds the page the same way, reads `research.md`, `brief.md` (its chapter
table, storyboard, deep-dive lines and log) and `<name>-shots/record.json`, and prints where the folder stands
and the next action, ending with `DONE: <name>` or `NOT DONE: …` (exit code 0 or 1).

## PAGE (page.js)

| field | meaning |
| --- | --- |
| `title` | `<title>` (required) |
| `description` | the search snippet (default: the intro) |
| `brand` | the top bar's name, short (default: h1) |
| `kicker` | the small line above the intro's title (default `3D 투어`) |
| `h1` | the intro's title (required) |
| `intro` | the intro's paragraph: what the subject is and what the tour covers (required; `**`/`==` allowed) |
| `flow`, `flowLabel` | the chips under the intro (default: the chapters' groups) |
| `how` | extra lines (HTML) for the intro's how-to-read list |
| `unit` | what a chapter is called: `단계` (a process) or `장` (a structure, a subject) |
| `levels` | the depth levels the page has, e.g. `[1, 2, 3]` (required) |
| `startLevel` | the level the intro starts on (default: the first; use 2 when the page has it) |
| `levelNames`, `levelHints` | override `{ 1: '개요', 2: '핵심', 3: '상세' }` and the chooser's one-line hints |
| `stage` | `{ bg, fog: [near, far], near, far, zoom: [closest, farthest], exposure, light }` for models much larger or smaller than 30 units |
| `scope` | `'small'` only when the user asked for a short page: turns the scale floors off |
| `canvasLabel` | the canvas's description for screen readers |
| `staticIntro` | the text-only version's opening paragraph |
| `nowrap` | a RegExp with one group: spans that must not break across lines |

## SOURCES and LOOPS (content.js)

- `SOURCES = { key: ['what the reader sees: author, title, year', 'https://…'] }`. Every source is cited by
  a chapter's or dive's `src`; the dialog lists them in the order of first use.
- `LOOPS = { 'director.phase': seconds }`: that phase's motion plays, rests `LOOP_REST` seconds (3.5; set
  `const LOOP_REST = …` to change) and plays again. It also times autoplay: a beat in that phase stays at
  least the motion's length plus 3 s at 1×, and at a faster speed (the reader's choice beside 자동 재생) at
  least the length plus 1 s (both up to 18 s), so the motion is always seen once.

## A chapter (CHAPTERS)

| field | meaning |
| --- | --- |
| `id` | letters and digits, starting with a letter; it makes the `#id.beat` link |
| `short` | its name on the strip and on buttons (2–8 characters) |
| `group` | the group it belongs to (the strip shows groups) |
| `place` | the part of the model it is about, as `proxy(place, …)` and `PARTS` name it; `null` for an opening or a recap |
| `name` | the card's title: a sentence that states the chapter's claim |
| `brief` | the card's text, or `{ 1: …, 2: … }` by level; never a repeat of beat 1 |
| `note` | what the drawing enlarges, simplifies or invents here |
| `io` | `null`, or `[what goes in, what comes out]` for a step of a process |
| `methods` | optional `[[what is chosen, the choices (default first)], …]` |
| `terms` | `[[term, meaning, levels?], …]`: the card's glossary |
| `more` | details behind the fold: strings, or `{ lv: '12', t: '…' }` to keep one out of a level |
| `links` | optional `[[label, url], …]` |
| `src` | source keys (`[]` when the text needs none) |
| `dir`, `ph`, `emph`, `view` | the defaults for its beats: director, phase, emphasis set, view |
| `beats` | the beats in reading order; per chapter the 개요 beats come first |

## A beat

| field | meaning |
| --- | --- |
| `t` | one or two sentences; `**term**` where a term is introduced; at most one `==key phrase==` |
| `at` | the anchor the note's leader points at (required) |
| `lv` | the levels it belongs to: `'1'`, `'23'`, `'3'`; none = every level. Only levels in `PAGE.levels` (a page with `levels: [1, 2]` uses `'2'`, not `'23'`) |
| `dir`, `ph`, `emph`, `view` | its own, when they differ from the chapter's. `emph: 'all'` keeps everything bright |
| `look` | names pinned to the model for this beat: `[text, anchor, side(s), class?, from second?, to second?]` |
| `data` | a set of names or live values (a `DATA` key) |
| `pic` | a close-up drawn in the note (a `DRAW` key) |
| `pb` | a number the close-up and the director read (`L.beat`, `g.pb`): the stage of a picture shared by several beats |
| `deep` | the deep dive this beat offers (a `DEEP` id); each dive is offered by exactly one beat |
| `side` | force the note's side (`n`, `s`, `e`, `w`); normally chosen from the view and the anchor |
| `lead` | rarely: the leader goes to this anchor instead of `at` |

`look` and `data` sides: one letter keeps that side of the anchor; several (`'es'`) are tried in order.
Classes: `is-num` (a value, no dot), `is-hot` (the one the beat is about), `is-dim`, `is-att` (sky),
`is-gold`, `is-bad`, `is-cat` (a group's name), `is-wrap` (two lines with `\n`), `is-tok`, `is-cut`,
`is-bar`, `is-id`, and the colours `is-violet`, `is-sky`, `is-mint`, `is-amber`, `is-pink`, `is-orange`.

## A deep dive (DEEP, deep.js)

A chapter's fields (`id`, `short`, `name`, `brief`, `note`, `terms`, `more`, `src`, `dir`, `ph`, `emph`,
`view`, `beats`) plus `label` (what its button says, a noun phrase such as `막 두께를 정하는 방법`), `lv`
(`'23'` or `'3'`; never 1) and optional `method: true` (a way of doing a step: the button then says 방법 자세히
보기). It takes its place, group and number from the beat that offers it, and cannot offer another dive.

## PARTS (deep.js)

`[place, marker label, accessible name, chapter id]` for every clickable place: the 자유 탐색 markers.
`MARK[place]` in `views.js` is where each marker sits. One chapter per place.

## The scene files

| name | file | what |
| --- | --- | --- |
| `EMPH` | scene | `{ set: [groups kept bright] }` |
| `DIM`, `DIMG` | scene | what other groups fade to (default 0.14) and per-group exceptions (`floor: 1`) |
| `DEF`, `S`, `resetS` | direct | the resting state, the live state, the reset |
| `DIRECT` | direct | `{ director(ph, st, ct) { … }, idle(t) { … } }` |
| `apply(dt, all)` | apply | a function declaration |
| `VIEWS`, `MARK` | views | see `scene.md`; `VIEWS.all` is required |
| `DRAW` | draw | `{ key(p, L) { … } }`; every entry is used by some beat |
| `DATA` | labels | `{ key: (L) => [[text, anchor, sides, class?], …] }`; every entry is used |

Anchors must be literal for the build to check them: `anc('name', …)`, `ancFn('name', …)`,
`ancEach('stem', N, …)` or `anc('stem' + i, …)`. Anchors made any other way are listed in
`const ANCHOR_NAMES = ['a', 'b'];`.

## about.html

The body of the 근거와 한계 dialog (the engine adds the title and the list of sources): what the explanation
rests on and its reference year, what the model keeps to scale and what it stretches, what was computed or
invented, what each colour means, that motion speeds are not real. `<h3>`, `<p>`, `<ul>`, and tables as
`<div class="st-tbl-wrap"><table class="st-tbl">…</table></div>`.

## Links into the page

`#id` and `#id.beat` (beat from 1) open a chapter or dive; `#lv3/id.beat` also sets the level; `#lv1` alone
picks the level on the intro. The page keeps its address in step with the reader.
