# BuildHTML skills

This repository holds independent agent skills. Install any of them.

| Skill | Produces | Use it for |
| --- | --- | --- |
| [explain-html](skills/explain-html/SKILL.md) | A written explanatory HTML document | Lecture notes, discussions, workflow and architecture reviews |
| [process-3d](skills/process-3d/SKILL.md) | An interactive 3D walkthrough in one offline HTML file | Showing how a physical process, machine or mechanism works, step by step |
| [guided-story](skills/guided-story/SKILL.md) | A guided 3D story in Korean, in one offline HTML file, with three reading depths | Explaining how a machine, process or system works one idea at a time, beside the part it is about |
| [guided-story-lite](skills/guided-story-lite/SKILL.md) | A compact single-depth guided 3D story in one offline HTML file | Building a guided story quickly on small or remote agents with no browser or GPU |
| [guided-story-edit](skills/guided-story-edit/SKILL.md) | Targeted edits and one-way merges on an existing guided-story HTML file | Fixing text, labels, views, notes, motion, close-ups or 3D parts on a finished page without opening the 1 MB HTML |

The sections below describe explain-html. [process-3d](#process-3d), [guided-story](#guided-story) and [guided-story-edit](#guided-story-edit) have their own sections at the end.

# explain-html

A portable agent skill for explanatory HTML documents that respect the reader's intelligence. It supports English and Korean, with lecture notes, interactive explanations, in-depth discussions, workflow reviews, and architecture reviews.

The default output is one offline HTML file with embedded styles and optional JavaScript. It needs no hosting or build step. The skill itself uses a plain `SKILL.md`, optional references, a starter, and a Python checker. Python is optional; the agent can inspect the basics manually.

## Research conclusions

The best fit is an independent explanation skill, informed by existing skills rather than a chain of dependencies:

| Candidate | What is useful | Why not use it unchanged |
| --- | --- | --- |
| [visual-explainer](https://github.com/nicobailon/visual-explainer/blob/main/plugins/visual-explainer/SKILL.md) | Visual structure and technical reviews | Current instructions emphasize figures and a renderer toolchain; sustained explanation needs more room. |
| [Community eli5](https://github.com/anthropics/claude-plugins-community/blob/main/eli5/skills/eli5/SKILL.md) | Accessible picture explanations | It optimizes for very simple explanations. Several unrelated skills use this name; the user's prior version is unknown. |
| [frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) | Deliberate visual design | It provides visual guidance, not a method for teaching mechanisms or reviewing evidence. |
| [web-artifacts-builder](https://github.com/anthropics/skills/blob/main/skills/web-artifacts-builder/SKILL.md) | Rich application artifacts | Its framework/build pipeline is unnecessary for most explanatory documents. |
| [korean-humanizer](https://github.com/dotoridot/korean-humanizer/blob/main/SKILL.md) | Meaning-preserving Korean editing | The inspected entrypoint excludes technical documents and prescribes a correction-report format. |
| [K-Humanizer](https://github.com/evergreentree97/K-Humanizer/blob/main/skills/k-humanizer/SKILL.md) | Preservation of conditions, uncertainty, and terminology | Useful editorial principles, but its customer-communication workflow is broader than this task needs. |

Sources were inspected on 2026-11-16; linked default branches can change. These are source comparisons, not measured rankings of model quality.

## Design

The skill separates **depth** from **presentation**. A document explains the mechanism, traces an example, exposes limits, and helps the reader apply the idea. The requested style decides how to present those elements. A short handout can be substantive; an interactive document still needs an argument.

Korean editing has its own reference with original technical examples. It specifies concrete technical headings and direct explanatory prose, with separate checks for vague contrasts, teaser headings, and presenter narration. It also covers clear actors, natural verb choices, stable terminology, and preserved claim scope. No external humanizer installation is needed. The first example failed the user's style requirement; the subsequent manual rewrite was also invalid as an example of skill performance. The evaluation procedure now preserves generated outputs unchanged and requires fresh generation after skill changes. See the validation record for results and limitations.

The entrypoint stays compact and routes to relevant references. Instructions use concrete outcomes and an explicit verification pass, without provider-specific tool names or dynamic prompt syntax. This follows the portable [Agent Skills format](https://agentskills.io/specification) and the concise, progressively disclosed, evaluation-driven approach in [Anthropic's authoring guidance](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices).

## Install and share

Copy the **entire** `skills/explain-html` folder, including its references, assets, scripts, and license. Choose one installation location. Avoid maintaining several same-named copies.

| Scope | Destination |
| --- | --- |
| Personal, shared by Claude Code and OpenCode | `~/.claude/skills/explain-html/` |
| One repository, shared by both | `<project>/.claude/skills/explain-html/` |
| OpenCode only, personal | `~/.config/opencode/skills/explain-html/` |
| OpenCode only, one repository | `<project>/.opencode/skills/explain-html/` |

Claude Code documents its personal/project locations; OpenCode documents compatibility discovery of `.claude/skills` as well as its own directories. Check local settings if skill discovery is disabled. [Claude Code installation](https://code.claude.com/docs/en/skills) · [OpenCode discovery](https://opencode.ai/docs/skills/)

From this repository, install a new personal copy with PowerShell:

```powershell
$skillTarget = Join-Path $HOME '.claude/skills/explain-html'
if (Test-Path -LiteralPath $skillTarget) { throw "Skill already exists: $skillTarget" }
New-Item -ItemType Directory -Force -Path (Split-Path $skillTarget) | Out-Null
Copy-Item -LiteralPath './skills/explain-html' -Destination $skillTarget -Recurse
```

Or on macOS/Linux:

```sh
mkdir -p "$HOME/.claude/skills"
if [ -e "$HOME/.claude/skills/explain-html" ]; then
  echo "explain-html already exists; compare it before updating."
else
  cp -R ./skills/explain-html "$HOME/.claude/skills/explain-html"
fi
```

For colleagues, share the `skills/explain-html` folder (for example from a GitHub zip download) and place it in one of the parent `skills` directories above. The resulting path must end in `explain-html/SKILL.md`. Alternatively, commit the skill folder under your team's `.claude/skills`. The package uses original instructions and assets; its MIT license permits sharing and modification with the notice retained.

## Use

In Claude Code:

```text
/explain-html Explain database isolation anomalies as lecture notes for backend engineers. English. Include a transaction trace and discuss when each anomaly matters. Save as isolation.html.
```

In OpenCode, ask the agent to load the named skill explicitly (do not depend on identical slash-command behavior):

```text
Load the explain-html skill. Create an offline interactive explanation of backpressure for backend engineers. Show what happens as arrival rate exceeds processing capacity. State the model's assumptions. Save as backpressure.html.
```

Korean examples:

```text
explain-html 스킬을 사용해 첨부한 설계 문서의 아키텍처를 검토해 줘.
독자는 백엔드 개발자야. 한국어로 작성하고, 정상 흐름과 장애 시나리오를
함께 설명해 줘. 현재 설계에서 확인한 사실과 개선 제안을 구분해 줘.
파일명은 architecture-review.html로 해 줘.
```

```text
explain-html 스킬로 이벤트 루프 강의 노트를 만들어 줘.
JavaScript 문법은 알지만 비동기 실행 순서는 헷갈리는 독자를 대상으로 해 줘.
코드 실행 순서를 단계별로 설명하고, 예상과 달라지는 예제도 넣어 줘.
차분한 흑백 스타일의 한국어 HTML 문서로 작성해 줘.
```

Useful preferences are audience, prerequisites, language, document style, length, visual direction, evidence sources, and destination. They are not mandatory form fields. The skill infers reasonable defaults and asks only for missing information that affects the result.

## Files and validation

- [Skill entrypoint](skills/explain-html/SKILL.md)
- [Korean editorial guide](skills/explain-html/references/korean-writing.md)
- [Document modes](skills/explain-html/references/document-modes.md)
- [HTML quality guide](skills/explain-html/references/html-quality.md)
- Examples: [initial English lecture notes](examples/en-timeout.html) and [skill-generated Korean explanation](examples/ko-queue.html). The Korean example is an unchanged output of a blind run of the skill.

Run the optional checker from any directory using resolved paths:

```text
python /path/to/explain-html/scripts/check_html.py /path/to/document.html
```

Run the checker tests from this repository:

```text
python -m unittest discover -s tests -v
```

The checker covers metadata, anchors, obvious nonembedded resources, and selected accessibility attributes. It does not execute JavaScript or establish factual accuracy, fluency, accessibility compliance, or good layout.

The package targets Claude Code and OpenCode structurally. GLM 5.3-family, Qwen-family, and Claude behavior must be evaluated on the exact model/provider configuration used by the team. No comparative model performance claim is made. Use the same prompts and rubric before and after changes; see the validation record for the checks actually run.

# process-3d

A second, independent skill. It turns a request such as "show me how this process works" into one offline HTML file with a rotatable 3D model, a guided camera that zooms to where each action happens, and narrated checkpoints the learner steps through. A hand-built EUV photomask simulator, made over many sessions, was the reference for the experience; this skill aims to get a first usable walkthrough in one run.

## How it works

The agent does not write 3D code. The skill ships a tested engine (WebGL with a software fallback, about 240 KB once inlined), and the agent writes a small scene description: objects, stages, cues, which objects the camera should frame, and the narration. A build script checks the scene and inlines everything into one page.

| Part | Role |
| --- | --- |
| [SKILL.md](skills/process-3d/SKILL.md) | Workflow: understand the request, research, storyboard, build stage by stage, check, hand off |
| [references/](skills/process-3d/references) | Scene format, storyboard and writing guide (English and Korean), research guide for folders and files, recipes |
| [assets/engine/](skills/process-3d/assets/engine) | Renderer, playback, camera, checker. The agent never edits these |
| [scripts/build.mjs](skills/process-3d/scripts/build.mjs) | Checks the scene, prints the report, writes the HTML. `build.py` is a fallback without checks |
| [examples/](skills/process-3d/examples) | Two complete scenes the agent reads: resist patterning (Korean) and injection molding (English) |

Three choices carry most of the weight for a model that is weaker than a frontier model and usually cannot look at its own output:

- **The camera is semantic.** The scene says `camera: { focus: ["nozzle", "wafer"], view: "iso" }` and the engine works out position and distance, so zooming to the right part does not depend on 3D arithmetic.
- **The build reports what a viewer would see.** For every cue it lists the objects in focus and in motion with their on-screen size and how much of each is hidden, and it warns in plain words: a focus object behind a housing, a spray hidden under a board, an action outside the frame, a camera that never moves. Each warning ends with a fix. `--ascii` prints a character picture of a cue.
- **One small file per stage, built after each one.** Output limits and long-range slips matter less, and errors point to a file, stage, cue and action.

## Install and use

Copy the whole `skills/process-3d` folder to one of the skill locations listed under [Install and share](#install-and-share), or download this repository as a zip from GitHub and take that folder. Node.js 18 or later is recommended on the machine that runs the agent, because the checks run in Node. Without it the Python fallback still builds the page, and scene errors are then listed on the page itself. No packages are installed and nothing is fetched at build time or at view time.

```text
process-3d 스킬을 써서 리튬이온 배터리 전극 제조 공정을 3D로 볼 수 있게 만들어 줘.
슬러리 믹싱, 코팅, 건조, 캘린더링까지 보여 주면 돼. 신입 엔지니어가 볼 거야.
```

```text
docs/ 폴더 안의 자료들을 살펴보고, 우리 웨이브 솔더링 공정을 신입 엔지니어가
이해할 수 있도록 3D로 설명하는 HTML을 만들어 줘.
```

```text
Load the process-3d skill. Show how a four-stroke petrol engine cylinder works. English.
I want to see the valves, the piston and the crank moving, and be able to look inside.
```

The agent leaves three things: `<name>.html`, a `<name>-scene/` folder with the scene files, and `brief.md` with the facts it used and its storyboard. Keep the scene folder for later changes; if it is lost, `node skills/process-3d/scripts/build.mjs --extract <name>.html <folder>` recovers it from the page.

Build or check a scene yourself:

```text
node skills/process-3d/scripts/build.mjs path/to/name-scene            # writes path/to/name.html
node skills/process-3d/scripts/build.mjs path/to/name-scene --check    # report only
node --test tests/process3d.test.mjs                                   # engine and build tests
```

## What it does not do

- Shapes are built from primitives (boxes, cylinders, tubes, lathed and extruded outlines, pipes) plus particles and beams. It will not reach the hand-drawn detail of the EUV simulator, and there are no textures or imported CAD models.
- Thin films and small features are drawn enlarged. Real values are carried by text, readouts and the layer panel.
- A belt or web cannot scroll; travelling marks stand in for it.
- The checker judges visibility and framing. It cannot judge whether the physics or the text is right. That still needs a reader who knows the process.

# guided-story

A third, independent skill. It produces pages of the kind and quality of the Korean [EUV](euv-guided-story-ko.html), [pellicle](pellicle-guided-story-ko.html) and [transformer](transformer-guided-story-ko.html) stories and a tour of an image-measurement workflow: a detailed three.js model of the subject fills the screen; the explanation advances one beat (one idea, one or two sentences) at a time in a note inside the 3D view, beside the part it describes and tied to it by a leader; the camera goes to that part and the model does what the sentence says; a side card holds only the chapter's brief; each clickable part has one chapter; detail that would crowd a beat lives in a deep dive (더 깊이 보기) that returns to it.

**Three reading depths in one page.** The reader picks one on the intro, switches at any time from the top bar without losing their place, and at the end of a level is offered the same tour one level deeper.

**Autoplay at the reader's speed.** 자동 재생 carries a speed (0.5×, 0.75×, 1×, 1.25×, 1.5×, 2×; or the `<` and `>` keys) that the page remembers. It divides each beat's reading time, but a beat whose motion is the point always stays long enough for that motion to play once.

| level | for | size in the reference pages |
| --- | --- | --- |
| 개요 | the big picture: every part and what it is for | 12–22 beats, about 4 minutes |
| 핵심 | every core concept; understanding, or an expert's recap | 51–61 beats in about 10 chapters, plus 4–10 optional deep dives |
| 상세 | every detail: rebuilding, reproducing, debugging or teaching the subject | the 핵심 path with the dives on it, plus a beat per detail: 100–170 beats |

## How it works

The skill was redesigned on 2026-12-01 after its first version produced a toy page, and on 2026-12-02 an agent stopped after its research notes for no reason (see [BUILDHTML-DECISIONS.md](BUILDHTML-DECISIONS.md)). It now rests on six things:

- **Worked examples at reference quality.** [examples/pellicle](skills/guided-story/examples/pellicle) is the pellicle story itself, rebuilt on the skill's engine and extended to three levels (17, 61 and 134 beats), with its research notes and storyboard. [examples/transformer](skills/guided-story/examples/transformer) is the transformer story on the same engine: the example for subjects that have no body of their own.
- **A stated, shown and measured bar.** [references/the-bar.md](skills/guided-story/references/the-bar.md) gives the reference pages' numbers; [references/gallery/](skills/guided-story/references/gallery) shows their beats; every build prints the page's scale beside the reference range and warns when the page is thin or when a beat shows the same picture as the one before.
- **Looking as one command.** [scripts/shots.mjs](skills/guided-story/scripts/shots.mjs) photographs every beat with any installed Chromium-based browser (no packages), lays the pictures out as contact sheets, and audits what each beat shows.
- **A scene kit taken from the reference pages**, and a scaffold that is a shelf of its parts rather than a small demo to copy.
- **An ordered process with gates:** research with confidence tags, a storyboard that says what the model shows for every beat, a block-out of the whole scene, then one chapter at a time taken to finish with pictures, then the deeper and the shallower level, then a whole-page review.
- **A loop that ends only at DONE.** [scripts/next.mjs](skills/guided-story/scripts/next.mjs) checks the folder against every gate (facts and sources, storyboard rows, beats, pictures of each chapter's current version, audits at four sizes, the accepted pages' scale, a log line per checkpoint) and names the one next action. The agent runs it, does that, runs it again; it stops early only when the user says so, when it needs the user's decision, or when a tool is missing. There is no handoff to write, because the folder is the state.

Checked by a blind run: a fresh agent given only the skill and one sentence produced [examples/guided-story-battery-ko.html](examples/guided-story-battery-ko.html) (lithium-ion battery; 11 chapters; 18, 67 and 145 beats; its unedited output, with [its source](examples/guided-story-battery-ko-src)). [examples/guided-story-pellicle-ko.html](examples/guided-story-pellicle-ko.html) is the three-level pellicle example, built.

| Part | Role |
| --- | --- |
| [SKILL.md](skills/guided-story/SKILL.md) | The bar, the rules, and the work in seven gated steps |
| [references/](skills/guided-story/references) | The bar and gallery, story design, depth levels, Korean writing, scene design and kit, file format, review |
| [examples/pellicle/](skills/guided-story/examples/pellicle) | A complete three-level topic: research, brief, content, scene, close-ups |
| [examples/transformer/](skills/guided-story/examples/transformer) | A complete topic about an abstract subject (a language model), at one level |
| [assets/engine/](skills/guided-story/assets/engine) | Page frame, scene kit, camera rig. The agent never edits these |
| [assets/scaffold/](skills/guided-story/assets/scaffold) | What a new topic starts from: every file and field in place, a shelf of kit parts, placeholder text |
| [scripts/next.mjs](skills/guided-story/scripts/next.mjs) | Where a topic stands and the next action, until DONE (exit code 0 when done, 1 when not; `--hook` for a stop hook) |
| [scripts/loop.mjs](skills/guided-story/scripts/loop.mjs) | For whoever runs the agent: restarts it with `next.mjs`'s output until DONE |
| [scripts/new.mjs](skills/guided-story/scripts/new.mjs) | Starts a topic folder and takes reference pictures of the worked example |
| [scripts/build.mjs](skills/guided-story/scripts/build.mjs) | Assembles the page, checks it, reports its scale |
| [scripts/shots.mjs](skills/guided-story/scripts/shots.mjs) | Pictures of every beat, contact sheets, audit; records what it photographed |

The build stops on a syntax error (reported at its file and line), on any beat whose anchor, director, view, emphasis set, close-up or value set the scene lacks, on a chapter missing a beat at some level, on a deep dive at 개요, and on hard Korean-style faults: narrator phrases (`살펴보겠습니다`, `알아봅시다`), questions to the reader, empty emphasis (`놀랍게도`, `쉽게 말해`), hype, `여러분`, exclamation marks; and on text lost when a file was written (a beat with no Hangul, `?` where a character should be). It warns on softer patterns, long beats, a card brief that repeats its first beat, a page under the reference scale, and beats that show the same picture twice. The lint rules were calibrated on the reference pages' accepted text.

## Install and use

Copy `skills/guided-story` to a skill location (see [Install and share](#install-and-share)). Node.js 18 or later runs the scripts; nothing is installed or fetched. `shots.mjs` needs Chrome, Edge or Chromium on the machine.

```text
guided-story 스킬로 EUV 스캐너의 레티클 스테이지가 어떻게 움직이는지 3D로 설명하는 페이지를 만들어 줘.
개요부터 상세까지 세 단계 깊이로.
```

```text
docs/ 폴더의 설계 문서를 바탕으로 우리 데이터 파이프라인을 guided-story로 설명해 줘. 신입 개발자가 볼 거야.
```

```text
node skills/guided-story/scripts/new.mjs path/to/name-src              # start a topic, take the reference pictures
node skills/guided-story/scripts/next.mjs path/to/name-src             # where it stands, the next action; DONE or NOT DONE
node skills/guided-story/scripts/build.mjs path/to/name-src            # writes path/to/name.html, prints its scale
node skills/guided-story/scripts/shots.mjs path/to/name.html           # pictures of every 핵심 beat, as contact sheets
node skills/guided-story/scripts/shots.mjs path/to/name.html --audit --level all
```

**Agents that stop early.** In blind runs with a small model (Claude Haiku), the agent stopped on its own after 10, 26 and 13 minutes with the page unfinished; better instructions changed how far it got, not whether it stopped. Pushed again with `next.mjs`'s output each time it stopped, as a stop hook does, it went on every time, from step 3 to the last step in three pushes. So for a weaker agent, run it inside an outer loop that does not ask the agent whether to continue:

- *Any agent with a non-interactive mode:* `loop.mjs` runs `next.mjs`, starts the agent with its whole output as the prompt, waits for it to end, and repeats until DONE. It stops early when the agent has changed nothing for two rounds (stuck, or waiting for an answer), or after twelve rounds.

  ```text
  node skills/guided-story/scripts/loop.mjs path/to/name-src --agent "<your agent's non-interactive command>" --request "<what you asked for>"
  ```

  The prompt goes to the command's standard input, and to a file whose path replaces `{prompt_file}` in the command. With Claude Code, for example: `--agent "claude -p --permission-mode acceptEdits"`. Give the agent the permissions it needs to edit files and run `node` in the folder without asking.
- *Claude Code, inside one session:* a `Stop` hook that runs `node skills/guided-story/scripts/next.mjs path/to/name-src --hook`. While the page is not done it exits with 2, which blocks the stop and hands `next.mjs`'s output to the agent; when the agent has changed nothing since the last blocked stop (it is stuck, or it has a question for you), it lets the stop through.

## What it does not do

- One 3D model per page, a story in Korean. Other languages would need the engine's interface text translated.
- The build and the audit check structure, scale and style patterns; they cannot judge whether the model reads as the real thing, or whether the facts and the Korean are right. The skill makes the agent look at pictures of every beat and read every level in order, but a reader who knows the subject is still the final check.
- A page at reference scale is long work for an agent (about a thousand lines of scene code and well over a hundred sentences).
- The EUV story and the measurement tour were not rebuilt on the engine; they keep their own sources. The measurement tour documents a private tool and is not shipped with the skill.

# guided-story-edit

A companion skill for editing an existing standalone guided-story HTML page (from `guided-story`, `guided-story-lite`, or older guided-story HTML pages) and for merging newer versions under a one-way transfer workflow (local PC -> remote).

## How it works

The agent never opens the ~1 MB HTML file directly. Instead, one CLI (`scripts/edit.mjs`) cuts out only the requested bit into a small `.txt` work file (1–80 lines) under `<page>-edit/`, verifies the edit in Node, updates all dependent copies (`<title>`, top bar, intro, `#st-static` text-only copy, and manifest), records the fix inside the page's manifest, and writes the page atomically.

- **Short transactions:** `find` -> `take` -> edit `.txt` -> `put` (plus `undo`, `drop`, `list`, optional `shot`).
- **Node scene check with no browser:** edits to camera views, notes, anchors, motion, close-ups, or 3D parts play the touched beats before and after in Node using the page's own inlined three.js and report camera framing, anchor screen visibility, and mesh changes by material group in plain words.
- **One-way merge:** `merge <page.html> [<new-file.html>]` starts from a newer HTML arriving from the local side, carries over fixes made on the remote by matching text, named entries, and code blocks (with 3-way line merge inside entries), drops fixes already present in the new version, and creates explicit `merge.*.txt` decision files wherever both sides changed the same thing. On the local side, `sent` and `since` track what changed since the last file sent, and `export` unpacks a skill-built page back into source files.

```text
node skills/guided-story-edit/scripts/edit.mjs find  path/to/page.html "검색어 또는 2-3"
node skills/guided-story-edit/scripts/edit.mjs take  path/to/page.html hose.3 text
node skills/guided-story-edit/scripts/edit.mjs put   path/to/page.html
node skills/guided-story-edit/scripts/edit.mjs merge path/to/page.html incoming/page.html
node --test tests/guided-story-edit.test.mjs
```

## Install and requirements

Copy `skills/guided-story-edit` (or unpack `dist/guided-story-edit.zip`) to a skill location. Requires Node.js 18 or later; no packages to install (bundles `acorn` 8.19.0, MIT, SHA-256 verified at load time). A Chromium-based browser is optional and only used by `shot`.
