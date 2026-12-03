# Depth levels: 개요, 핵심, 상세

A page has one, two or all three levels (`PAGE.levels`). Build all three unless the user asks for fewer:
reading 개요 first and then going deeper is the point of having them. The reader picks a level on the intro,
switches at any time from the top bar, and at the end of a level the last button offers the same tour one
level deeper.

## What each level is for

| level | the reader | they leave able to | shape |
| --- | --- | --- | --- |
| 1 개요 (brief) | deciding whether this matters, or getting the map before the detail | say what the whole thing is for, name its parts in order and what each does | every chapter, 1–2 beats each (3 at most), no deep dives, few terms. 12–22 beats, about 4 minutes |
| 2 핵심 (advanced) | wants to understand it; or an expert recapping | explain how each part works and why it is built that way | every chapter, 4–8 beats each; deep dives as optional branches. 50–60 beats and 4–10 dives |
| 3 상세 (reverse engineering) | will rebuild, reproduce, debug or teach it | answer the questions a practitioner asks: how big, how many, under what condition, what fails, since when | the 핵심 path with every dive on it, plus a beat for each detail. About twice 핵심: 100–170 beats |

Other words a user may use: "간단히", "큰 그림만" → 개요; "제대로 이해할 수 있게", "전문가용 복습" → 핵심;
"하나도 빠짐없이", "재현할 수 있을 만큼", "역설계 수준" → 상세.

The test for each level:

- **개요**: a reader who stops here can explain the subject to a colleague in a minute, in the right order,
  with no statement they would have to unlearn later.
- **핵심**: for every part, the reader can answer "what does it do, how, and why this way?"
- **상세**: nothing is "and so on". Every step, parameter, condition, limit and exception that the research
  holds is in a beat of its own, where it happens.

No level has longer beats. 상세 is longer because it has more beats.

## The order to write them

1. **핵심 first**, as the trunk (`lv: '23'`): the mechanism of every part, with the deep dives (`lv: '23'`)
   holding the "how exactly" behind single beats. Build, look, and read it as a whole before going on.
2. **상세 second** (`lv: '3'`). Go through each chapter with the research notes and ask what a person
   rebuilding or operating this would still have to look up. Each answer is a beat, placed right after the
   핵심 beat it elaborates:
   - a size, a range, a typical value ("프레임의 높이는 5~10 mm 범위에서 정하며, 6.35 mm가 흔합니다");
   - a condition and what happens when it fails;
   - a limit and the reason for it;
   - an exception or an alternative design;
   - a measured result, dated and attributed ("2017년의 보고에서 … 0.17 nm 이하였고");
   - who makes it, since when; what came before.
   Keep the 핵심 beats as they are: 상세 adds, it does not reword. Give each new beat something to show: a
   label with the value on the part, a stage of a close-up, a state of the model. A topic of its own becomes
   a 상세-only dive (`lv: '3'`). Details that 상세 now tells in beats can be kept out of 상세's fold
   (`more: [{ lv: '12', t: '…' }]`).
3. **개요 last** (`lv: '1'`), written fresh. It is not the first sentence of each 핵심 chapter. For each
   chapter: what is this part for, and what does it hand on, in words a newcomer has. One or two beats, each
   on the picture that shows the chapter best (often not the chapter's first view). A term appears only if
   the beat cannot do without it, and is then introduced there too.

A beat good for every level (an opening statement, a recap) has no `lv` and is shared. Keep those few: the
build warns when most of 개요 is shared beats.

## One chapter at three levels

From `examples/pellicle/content.js`, the chapter "EUV 빛은 막을 두 번 지나고, 막은 진공 속에서 열을 견뎌야
합니다":

**개요 (2 beats)**

1. EUV 마스크는 빛을 반사하는 거울이어서, 빛은 펠리클 막을 ==들어갈 때와 나올 때 두 번== 지납니다. 한 번에
   90%를 통과시키는 막이라도 두 번 지나면 81%만 남습니다.
2. EUV는 거의 모든 물질에 흡수되므로 막은 수십 nm로 얇아야 합니다. 흡수한 빛은 열이 되는데, 진공에 가까운
   노광기 안에서 ==막은 적외선을 내보내야만 식습니다==.

**핵심 (8 beats, one dive)**: the mirror and its 6° beam → two passes → 0.9 × 0.9 = 81% → tens of nm over
110 × 144 mm → heat leaves only as infrared (dive: how the temperature settles) → hydrogen radicals etch →
the membrane bulges with pressure → the four demands together.

**상세 (핵심 + 7 beats + the dive in line)**, each new beat after the one it elaborates:

- after the mirror: every mirror of the scanner loses about 30%, so each % the membrane takes is costly;
- after 81%: early membranes at 85% left 72%, and were estimated to cost 11–20% of throughput;
- after "tens of nm": transmission must be uniform within 0.4%; reflectance under 0.04% (0.005% in a 2021
  prototype) (a close-up of the four conditions, one row lit per beat);
- after the heat: the heat load ASML gave, 2.8 W/cm² at 125 W and 5 W/cm² at 250 W;
- after the bulge: under 0.5 mm at 2 Pa, and why pre-tension matters for size;
- at the end: research from 2004, first product 2016, production in 2018 began without pellicles.

## What the engine does with levels

- A chapter is at every level and must have at least one beat at each (the build fails otherwise).
- In a chapter's `beats` list, the 개요 beats come first, then the 핵심 and 상세 beats in reading order.
  Switching level keeps the beat when the new level has it; going deeper otherwise starts the chapter at its
  first beat; going shallower goes to the last beat of the new level at or before the one being read.
- A deep dive is never at 개요. At 핵심 it is an optional branch (autoplay passes it by); at 상세 it is on the
  path, with a way to skip it.
- A card can differ by level: `brief: { 1: '…', 2: '…' }` (상세 takes 2's). At 개요 the card lists only the
  terms its beats use.
- Links carry the level: `#lv3/euv.2`. The text-only version has the three levels behind radio buttons.
- The build prints each level's beats and reading time, and the intro shows them on the level cards.
