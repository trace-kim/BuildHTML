---
name: guided-story-lite
description: Build a guided 3D story in Korean as one offline HTML file, quickly and in small steps - a rotatable three.js model of a machine, process or structure, explained one or two sentences at a time in notes beside the part they describe, at one depth (핵심), 4-6 chapters. The light version of guided-story, made for agents with little compute or unstable sessions; no browser or GPU needed. Use when the user asks for a guided story or 3D explanation and wants it fast, or on a remote or small machine. Not for slide decks, plain articles, charts or dashboards.
license: MIT
---

# Guided story, lite

One HTML file that opens offline: a 3D model of the subject fills the screen, and the explanation advances
one **beat** (one idea, one or two sentences) at a time in a note beside the part it is about, while the camera
goes there and the model does what the sentence says. One depth, 4–6 chapters of 3–5 beats each.

The page is built from small files, each written and built on its own, so the work survives a session that
stops. Expect about an hour, not a day. `SKILL_DIR` is the folder holding this file.

## How to work (read this first)

1. **Small pieces.** Every file you write stays under ~150 lines. Write one file, build, fix, then the next.
   Never write two files in one step and never write the whole topic in one file.
2. **Files with the file tool.** Write and edit with your file-writing tool (Write / Edit), never through a
   shell (`echo`, `cat <<EOF`, `Set-Content`): shells break Korean text and backslashes.
3. **Build after every file**: `node SKILL_DIR/scripts/build.mjs <name>-src`. It checks the text, runs the
   3D scene in Node (every beat, no browser), and writes `<name>.html` only when there is no problem; the
   last good page stays in place. Fix what it names (file and line) before moving on.
4. **Read little.** Read SKILL.md, `references/reference.md`, `references/korean.md` and the example files
   named below. Do not read the engine (`assets/engine/`), `build.mjs`, or the built HTML: they are long and
   you need none of them.
5. **Resume, never restart.** If the topic folder exists, the session is a continuation: read its
   `notes.md`, list its files, build it, and carry on from the first missing or failing file.
6. **Research in proportion.** At most about five searches for the facts; general knowledge is fine for
   how a common machine works. Every number on the page has a source key or is marked as an example.
   Open every URL you put in SOURCES and check it says what you cite it for; never write one from memory.

## Steps

1. **Start.** `node SKILL_DIR/scripts/new.mjs <output folder>/<name>-src`, with the full path of the user's
   output folder (name in English, e.g. `/work/out/disc-brake-src`). It makes the folder, copies a starter that already builds, and builds it once.
2. **Read** `references/reference.md`, `references/korean.md`, then `example/notes.md`, `example/ch-1.js`
   and `example/scene-1.js`: one chapter and its station, the pattern for every pair you write.
3. **Plan: notes.md** (under 60 lines, replace every 견본 line): the answer in one sentence; the terms and the
   `- 쓰지 않는 말:` line; the facts with their source keys; the layout (1 unit = ? mm, where each station
   stands); the chapters with one line per beat saying what the model does in it. Show the plan to the user
   only if they asked to see it; otherwise go on.
4. **page.js**: title, h1, intro (two or three sentences), SOURCES. Build.
5. **For each chapter k, in order:**
   - `scene-k.js`: the station's parts, its states (DEF, RATE), director (DIRECT.id), motion (APPLY),
     view (VIEWS.id) and anchors. Build.
   - `ch-k.js`: the card and 3–5 beats, each with its own phase, and LOOPS for beats that move. Build.
   The starter's `ch-1.js` and `scene-1.js` are placeholders: overwrite them with your first chapter.
6. **draw.js** (optional): a close-up for a ratio, law or graph the model cannot show. Build.
7. **about.html**: what the page is based on; what is enlarged, simplified or an example; what the colours
   mean. Build: no warnings left.
8. **Look** (if a Chromium-based browser is on the machine):
   `node SKILL_DIR/scripts/shots.mjs <name>.html --cols 3` takes a picture of every beat in a few contact
   sheets. Open the sheets and check each beat: is the part the sentence names visible, not hidden behind
   another part, and doing what the sentence says? Fix the worst three things, build, shoot once more. If
   there is no browser, skip this step and say so when you hand over.
9. **Hand over**: the path of `<name>.html` and the build's summary lines. If you skipped step 8, say so
   plainly: "no pictures were taken; the page passed the build's checks only, so how it looks is unchecked".

## What good looks like

The example (`SKILL_DIR/example/`, a hydraulic bicycle disc brake: 4 chapters, 16 beats) is the bar. Build it
to see it: `node SKILL_DIR/scripts/build.mjs SKILL_DIR/example disc-brake.html`.

- Every beat shows something different: the model moves, the camera changes, names or a close-up appear.
  The sentence and the picture say the same thing at the same moment.
- Parts look made, not placeholder: bodies with mounts, joints and finishes, standing on the floor.
- What the story is about is in plain sight: see-through housings, nothing opaque in front of it.
- Natural Korean (korean.md): one idea a beat, one `==key phrase==`, terms in the form readers use.

## When something goes wrong

- **The build fails.** Read the first problem: it names the file, often the line. Fix that one file and
  build again. Do not rewrite other files.
- **The same error twice.** Make the station simpler (fewer parts, one motion) until it builds, then add back.
- **A motion looks wrong and there is no browser.** `build.mjs <name>-src --probe key1,key2` prints the
  eased values at 0.6, 2.5 and 6 s of every beat.
- **Running out of time.** A page with fewer chapters that builds cleanly is better than a half-written one:
  stop at a chapter boundary, build, hand over, and say what is left.
- **Fixing a finished page later.** If the user later asks for small text or picture fixes on an already-built
  standalone HTML file (with or without its `-src` folder), the separate `guided-story-edit` skill handles
  targeted edits directly on the HTML; it is not part of creating a new page here.

## Licence

The engine and scripts are MIT (LICENSE.txt). three.js r149 (MIT, `assets/vendor/three-LICENSE.txt`) is
inlined in every page; the build checks its hash.
