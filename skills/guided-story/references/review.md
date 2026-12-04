# Review: looking at the page

A page is reviewed by looking at it and by reading it. The build and the audit catch broken things; they
cannot tell a finished model from a crude one or a clear sentence from a hollow one.

## Taking pictures

`scripts/shots.mjs` photographs beats with any Chromium-based browser on the machine (Chrome, Edge, or one
Playwright downloaded), one headless launch per picture, and lays them out as contact sheets.

```
node scripts/shots.mjs <page.html>                          every 핵심 beat and dive at 1440 × 900
node scripts/shots.mjs <page.html> --only duv,film          only these chapters or dives
node scripts/shots.mjs <page.html> --only duv --motion      also each looped beat in mid-motion
node scripts/shots.mjs <page.html> --level 3 --cols 3       상세, larger thumbnails
node scripts/shots.mjs <page.html> --size 390x844           a phone (a headless window is at least 500 px wide: it runs at 500 × 844, still the phone layout)
node scripts/shots.mjs <page.html> --intro                  the intro only
node scripts/shots.mjs <page.html> --audit --level all      no pictures: what each beat shows, as text
```

Pictures go to `<page>-shots/<size>-lv<level>/`: one PNG per beat (`012-duv.4.png`) and `sheet-NN.png`
with twelve thumbnails each. Read the sheets for composition and rhythm, and open single pictures to read
text and judge detail. The strip at the bottom left of each picture names the beat and its leader length,
and turns red with what the audit would report for it.

Without a Chromium-based browser, or with a browser tool of your own (Playwright and the like): serve the
folder over `http://127.0.0.1` if `file://` is blocked, open `<page>.html?shot=lv2/<id>.<beat>@6` (the page
jumps to that beat, plays six seconds of its motion and holds) and screenshot it; `?shot=_home` is the intro.
`window.lmStory` is the hook for scripted checks: `ids()`, `path()`, `level(n)`, `pick(id, beat)`,
`advance(seconds)`, `freeze(true)`, `detail()` (note, leader length, labels shown and hidden, missing
anchors, close-up errors), `state()` (including a scene error's message). Stop any server you started.

## When to look

- After the block-out: the intro and one picture per station.
- After each chapter: `--only <id> --motion`.
- After each level is written: the whole level.
- Before handing over: every level at 1440 × 900, and the audit at 1440 × 900, 1366 × 657, 1024 × 768 and
  390 × 844.

Put your sheets beside `references/gallery/` each time.

Every run notes in `<page>-shots/record.json` what it photographed or audited, and of which version: each
chapter and dive has a fingerprint per level (its card and its beats at that level), and the page has one.
`scripts/next.mjs` reads the record, so pictures of a chapter count only while the chapter is as it was when
they were taken, and the review's pictures and audits only while the page is. Then write what you saw in the
log of `brief.md`: the record shows that pictures were taken, the log that they were read.

## The questions to ask of every picture

1. **Can I tell what this is without reading?** Would someone who knows the subject recognise the part from
   its shape? If it is a box with a label, it is not built yet: go through its parts sheet with the checks in
   `modeling.md` section 5.
2. **Does the picture show what the sentence says?** Cover the note: does the model still say something?
   Uncover it: is the thing the sentence names the brightest, largest thing in view?
3. **Is it different from the picture before?** If only the text changed, the beat has no picture.
4. **Is the subject large?** It should fill most of the room the panels leave. A small model in a big dark
   field means the view is loose.
5. **Is the note beside its part?** A leader that crosses the screen means a loose view or an anchor in the
   wrong place.
6. **Is anything unexplained?** A shape, a colour, a line the text never accounts for reads as a mistake.
   Either explain it or remove it.
7. **Is anything broken?** Floating parts, flicker where two surfaces meet, a label on top of the action,
   labels cut off, a close-up with text too small to read, a leader passing through the subject.
8. **Does it belong beside the gallery?** Put the two sheets next to each other. Edges, surfaces, light,
   density of detail, how much each beat shows.

For a moving beat look at the `--motion` pictures as well: does the motion start from a sensible state,
is its middle readable, does it end on the picture the sentence describes?

If you cannot see images, answer what you can from the text: the audit (`--audit`) for questions 5 and 7,
the storyboard's "model shows" column against `direct.js` for questions 2 and 3, and each station's code
against its parts sheet and `modeling.md` section 5 for question 1. Say in the log that you checked this way.

## The audit

`shots.mjs --audit` visits every beat and lists, per beat: anchors the scene does not have (fix always),
close-ups that threw an error (fix always), names that found no room (move the label's side or anchor,
shorten it, or drop it; a set of parallel values half shown is worse than none), and leaders over 260 px
(tighten the view or move the anchor to the facing edge; a few long ones in wide comparison views are
normal). The reference pages' median leader is 60–125 px at 1440 × 900.

Run it at four sizes: 1440 × 900, 1366 × 657 (a common laptop), 1024 × 768 (the note moves into the side
card) and 390 × 844 (a phone: the note becomes a bottom sheet). Labels that fit on a desktop often do not on
a laptop.

## Reading

The built page carries its whole text for every level in a no-JavaScript version (search the HTML for
`sx-body`, or open the page with scripts disabled). For each level, in order:

- Read every beat aloud in your head as a native reader. Mark any sentence you would not say to a colleague.
- Read each beat with the one before it. Does it answer what the last one raised? Does it start the same way?
- Check each card: does the brief say something beat 1 does not?
- 개요: could a newcomer retell it? 핵심: is every part's mechanism there? 상세: is anything still "and so
  on"?
- Check every number against `research.md`.

Then go through `korean.md`'s table once more against the text. Check the terms too, against the term list in
`brief.md`. Look for a term the field writes in English that has turned into a translation or a Hangul
spelling: in a beat, a 3D label, a figure, a read-out or an aria label. Look for a term written two ways
(stage and 스테이지). Look for an English particle chosen by spelling, not sound (peak은 for peak가). The
build only finds the words on the list's last line.

## By hand

Open the page in a browser once and use it as a reader would: → and ← through a chapter, a deep dive and its
way back, the level switch in the middle of a chapter, the last beat's offer to go one level deeper, a click
on a part of the model and the chip that leads back, 자유 탐색, 자동 재생 for a few beats at 1× and again at
2× (the speed beside it; a beat with a motion still shows it once), drag and zoom then `R`, the glossary and
the 근거와 한계 dialog, a narrow window.

## Before handing over

- The build has no problems, and every warning is either fixed or one you can defend.
- The audit is clean, or each finding is a choice you can explain, at all four sizes.
- You have looked at a picture of every beat of every level.
- `brief.md`'s log says what was checked and what is still rough.
- `scripts/next.mjs` prints DONE.
- Any local server or browser you started is stopped.
