# The bar: what a finished guided story is

Read this first, with the pictures in `gallery/` open. Everything else in the skill is how to get here.

## The reference pages, measured

Four pages set the standard. Their sources were measured the same way the build measures yours (it prints
the comparison on every run).

| | EUV scanner | pellicle | transformer | image-measurement pipeline |
| --- | --- | --- | --- | --- |
| what the model is | a machine opened along the light's path | stations on a floor, two spots magnified | lanes and layers of a network, one sentence run through it | a stack of plates, one per step, the data changing on each |
| depth (as the user placed it) | between 개요 and 핵심 | 핵심 | between 핵심 and 상세 | between 핵심 and 상세 |
| chapters | 11 | 10 | 11 | 10 |
| beats on the path | 11 stops, a paragraph and two close-ups each | 61 (4–8 a chapter) | 51 (3–7) | 60 (3–12) |
| deep dives (beats) | none | 4 (20) | 6 (27) | 10 (49) |
| characters in a beat, median (longest) | paragraph | 84 (124) | 76 (108) | 93 (146) |
| beats with a ==key phrase== | | 81% | 90% | 78% |
| beats with a close-up | 22 | 28 | 36 | 44 |
| camera views | one per stop and close-up | 29 | 25 | 35 |
| model states (director phases used) | | 64 | 57 | 104 |
| beats that show the same picture as the one before | | 2 of 67 | 0 of 61 | 0 of 89 |
| scene code, lines | about 1,500 | 1,140 | 1,720 | 2,010 |
| close-up code, lines | | 370 | 940 | 940 |

`examples/pellicle/` is the pellicle page on this skill's engine, extended to three levels: 17, 61 and 134
beats. With the kit, its scene code is about 950 lines. `examples/transformer/` is the transformer page on
the same engine, at its one level (51 beats, 6 dives; about 1,650 lines of scene code).

Three numbers say most of it:

- **About ten chapters and fifty to sixty 핵심 beats.** A reader spends ten to twelve minutes at 핵심. A page
  with four chapters and fifteen beats is an outline of a guided story.
- **Nearly one model state per beat.** In the reference pages the number of director phases is close to the
  number of beats, and almost no beat shows the same picture as the one before it. The sentence changes
  because the picture changed. This is the difference a reader feels most.
- **A thousand lines of scene code or more.** Not as a goal: it is what it takes to build parts with real
  proportions, surfaces, insides and behaviour, for ten stations and sixty states.

## What every beat of a finished page has

Look at any picture in the gallery and you will find all of these:

1. **A subject that fills its room.** The camera has gone to the part the beat is about; the part takes up
   most of the space the panels leave.
2. **A note right beside it.** One or two sentences, with one phrase highlighted, in a card that stands
   against the subject. The leader from the note to the part is short (median 60–125 px at 1440 × 900).
3. **A model doing what the sentence says.** The pellicle is lifted off and its parts spread apart while the
   sentence lists them; the particle falls and its light cone appears while the sentence explains it.
4. **Emphasis.** The parts the beat is about are bright; the rest of the model is still there, dimmed.
5. **Names where the eye is.** Two to five labels pinned to the model, naming what the sentence names.
6. **Often a close-up in the note** for what the model cannot show: a number, a comparison, a graph, a
   cross-section, a sequence. About four beats in ten have one.
7. **A card that stays out of the way.** The chapter's claim as its title, a brief of two or three
   sentences, a small line saying what the drawing exaggerates, and the glossary behind a fold.

## What the models are made of

Not more meshes: a crude page had 355 meshes, the pellicle page 91. What differs is that each reference part
is a body **plus** what holds it, feeds it and joins it, at real proportions, with an edge and a surface, in a
few consistent finishes, and with its inside shown where the inside is the point. `references/modeling.md`
says how to plan and build that.

## How pages fall short, and what to do instead

| it looks like | why it happened | do this |
| --- | --- | --- |
| a toy: three objects, each a few primitives | the model was sized to the first draft of the story, and nobody looked at it beside a reference | design the picture first (stations, scales, magnified spots), then model each station to finish, with pictures, before moving on |
| a diagram: every part a bare box, cylinder or disc, each in its own colour | parts were drawn as symbols, not as the things they are | a parts sheet per station; each part with its mount, joints and surface, in `finish()` kinds (`modeling.md`) |
| an outline: three to five chapters, a dozen beats | the subject was researched only as far as its summary | research the mechanism of every part, its numbers, its failure cases; one chapter per part, four to eight beats each |
| a slideshow: the note changes, the model does not | beats were written as text and the model was fitted afterwards | storyboard each beat with what the model shows; give it a phase, a view, names or a close-up of its own |
| a note with a long line across the screen | wide views, anchors in the middle of parts | tight views (the subject fills its room), anchors on the edge facing the note |
| shapes nobody can explain | unlit additive fills, piles of faint lines, floating parts | lit bodies with edges, light only for light, a floor and shadows (`modeling.md` section 6) |
| a lecture: "이제 ~을 살펴보겠습니다" | narrator habits | start with the subject; say what it does (`korean.md`) |
| a wall of facts | every fact in the trunk | one idea a beat; the rest into a deep dive or 상세 |
| general claims that are one product's numbers | examples stated as rules | named, dated examples; say what varies |

## The gallery

`gallery/` holds contact sheets from the reference pages at 1440 × 900 (each thumbnail is one beat,
captured after its motion has played).

| file | page | look for |
| --- | --- | --- |
| `pellicle-1.jpg`, `pellicle-2.jpg` | photomask pellicle (핵심) | stations on a floor; tight views; exploded parts; a beam through a plate; a magnified sample with its call-out; close-ups in the notes |
| `pellicle-3.jpg` | the same page at 상세 | how 상세 beats sit between 핵심 beats: same stations, a new label, value or close-up each |
| `transformer-1.jpg`, `transformer-2.jpg` | transformer language model | an abstract architecture made spatial: lanes per token, slabs and boxes per layer, a real sentence carried through; bars and tiles as model parts |
| `euv-1.jpg` | EUV scanner | a machine opened along its path, a person for scale, a beam that leads the eye |

When you compare your own contact sheets with these, do it picture by picture: is my subject as large in its
frame, my note as close, my part as finished, my beat as different from the one before?
