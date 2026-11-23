# BuildHTML skills

This repository holds two independent agent skills. Install either one or both.

| Skill | Produces | Use it for |
| --- | --- | --- |
| [explain-html](skills/explain-html/SKILL.md) | A written explanatory HTML document | Lecture notes, discussions, workflow and architecture reviews |
| [process-3d](skills/process-3d/SKILL.md) | An interactive 3D walkthrough in one offline HTML file | Showing how a physical process, machine or mechanism works, step by step |

The sections below describe explain-html. [process-3d has its own section](#process-3d) at the end.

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
