# <page title>: brief

The plan of the page, written before any scene code and kept up to date. `examples/pellicle/brief.md` is a
finished one.

## 1. The answer and the reader

- The page answers: <one sentence a reader could repeat afterwards>.
- The reader: <who, what they already know, what they will do with it>.
- Levels: 개요, 핵심, 상세 (or which, and why).
- Based on: <the user's files / the web / own knowledge>; see research.md.
- Terms (references/korean.md, 용어): technical terms in English, in Latin letters, unless the field commonly
  writes them in Korean. Decide each while researching. Then list every word a reader would otherwise meet in a
  coined or translated form. The build stops if a word on the third line is left anywhere a reader sees text,
  so put a word there only if it is wrong everywhere on this page (`없음` if there are none).
  - 영어로: <terms the field writes in English, kept in Latin letters>
  - 한국어로: <terms the field commonly writes in Korean>
  - 쓰지 않는 말: <the coined or translated forms, each with the term it stands for in parentheses>

## 2. The picture

- What the 3D model is: <one paragraph: the stations or parts, how they are laid out, what moves through
  them, at what scales (and which spots are shown magnified)>.
- Archetype (references/modeling.md): <stations on a floor / a machine opened along its path / a stack of
  layers / lanes and lattices / a mix>.
- 1 unit = <…>. Enlarged or invented: <…>.
- Colours by meaning (one meaning each, across model, close-ups and labels): <…>.

One parts sheet per station: the parts a person who has seen the real thing would expect, from research.md
section 3, each with its real size, its finish (references/modeling.md) and what holds it, feeds it or joins it
to the next part. The heading names the places (chapter table) the station serves; `next.mjs` checks that
every place has a sheet with at least 6 parts. The reference stations have 10 to 30.

### Parts: <station> (<place ids>)

| part | real size → drawn | finish | held by / fed by / joined to | what it does in a beat |
|------|-------------------|--------|------------------------------|------------------------|
| <part> | <size> | <finish> | <…> | <…> |

## 3. Chapters

| # | id | group | place (clickable part) | the claim (the card's title, a sentence) | the question it answers |
|---|----|-------|------------------------|-------------------------------------------|-------------------------|
| 1 | | | | | |

## 4. Storyboard: 핵심

One row per beat, in every chapter. A beat without something new on the screen is not ready. Keep this form:
`next.mjs` counts the rows under each `### <n>. <chapter id>` heading and reads each deep dive from a line
``Deep dive `id` from beat N (K beats): …`` under its chapter.

### <n>. <chapter id>

| beat | the sentence says (one idea) | anchor (what the note points at) | the model shows (phase: what moves or changes) | view | names / values / close-up | term introduced |
|------|------------------------------|----------------------------------|-----------------------------------------------|------|---------------------------|-----------------|
| 1 | | | | | | |

Deep dive `<dive id>` from beat <N> (<K> beats): <its question, then its beats: a → b → c>.

## 5. 상세: what each chapter adds

Per chapter: the parameters, conditions, limits, failure cases, order of sub-steps and dated examples a
reader would otherwise have to look up, one beat each, with what the model or a close-up shows for it.

## 6. 개요: one or two beats per chapter

Written fresh for a reader who wants the map: what the part is for and what it hands on.

## 7. Log

One line per checkpoint, written when you pass it: what you looked at, what you fixed, what is still rough.
Each line starts with its key, for example `- duv: …` for the chapter duv. `next.mjs` names the line it
needs: `bar` (the reference pictures), `blockout`, one per chapter id, `dives`, `lv3`, `lv1`, `review`. The
log is not a to-do list: a line that says a checkpoint is not done yet does not count (`next.mjs` keeps
track of what is left).

