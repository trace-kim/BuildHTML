# Story: the teaching design

Read while writing `brief.md`. The page works when a reader can follow it without effort: they look at one
part of the model, read one idea about it, watch it happen, and move on. Every decision below serves that.

## 1. One answer, one path

- Write the sentence the page answers before anything else, as a reader would repeat it afterwards:
  "펠리클은 먼지를 초점 밖에 붙잡아 두는 막이고, 그 소재는 빛과 열이 정한다." If you cannot write it, the
  research is not finished.
- Find **the path**: the thing the reader follows through the model. Light from the laser to the wafer. A
  sentence from tokens to the next word. A dust particle and the light it blocks. An image from the
  microscope to the report. The chapters are the stops on this path, in its order. A subject with no path
  (a comparison, a structure) gets one from a question: "why is it built this way?" walks from the need,
  through each part that answers it, to what is still unsolved.
- Follow **one concrete example** all the way. The transformer page carries the sentence "서울은 한국의
  수도, 도쿄는" through every layer and ends with the bar for "일본"; the measurement page follows two
  contact holes, A and B, from the image to their error arrows. An example the reader can point at does more
  than any definition.

## 2. Chapters

- **One chapter per clickable part** of the model, in the order the path passes the parts. A click on a part
  opens its chapter; the note then offers the way back. Two chapters about one part, or one chapter about
  two parts, breaks that. An opening chapter and a closing recap have no part (`place: null`).
- **About ten.** Fewer than six usually means parts have been lumped together; more than twelve tires the
  strip at the bottom. Group them into three to six **groups** (the strip shows the groups).
- **The title is a claim**, a sentence the chapter proves: "펠리클은 먼지를 초점 밖으로 밀어내 웨이퍼에 찍히지
  않게 합니다", not "펠리클의 원리". A reader who reads only the ten titles should get the story.
- **The card's brief** says what this part is for and what it receives and hands on, in two or three
  sentences. It is read once, just before beat 1, so it must not say what beat 1 says.
- **The card's note** says what the drawing enlarges, simplifies or invents in this chapter.
- **Terms** the chapter introduces go in its glossary with a one or two sentence meaning; longer evidence
  and side facts go in `more`, behind the fold.
- A chapter that is a step of a process can show what goes in and what comes out (`io`) and the ways the
  step can be done (`methods`).

## 3. Beats

A beat is what the reader reads between two presses of →.

- **One idea, one or two sentences.** If it needs "and also", it is two beats. The reference pages' median
  beat is 76–93 characters; nothing is longer than about 150.
- **Choose the anchor first.** Decide which part of the model the reader must be looking at, then write the
  sentence about that part. The subject of the sentence is usually the part.
- **Something on the screen changes with every beat**, and it is the thing the sentence is about: a part
  arrives, opens, lights, moves, is cut, is measured; the camera goes closer; a value appears on a label; a
  close-up shows a stage of a graph. If nothing can change, the beat is a comment on the previous one:
  merge it, or give it a close-up.
- **Show, then name.** Describe what happens, then give it its name: "…이 틈으로 펠리클 안팎의 압력이
  같아집니다." comes before any jargon for it. A term nobody needs yet is not introduced yet.
- **Each beat answers the question the last one raised.** "The membrane must be thin" → how thin? → "tens of
  nm" → then how does it hold? → … Read the path in order: a beat that comes from nowhere is missing its
  predecessor; a beat that repeats goes.
- **One key phrase** (`==…==`) in most beats: what a skimming reader must not miss. Two key phrases are two
  ideas. A beat that only sets a scene may have none.
- **Numbers carry the explanation**, when they are the right ones: the one number that makes the mechanism
  click ("0.9 × 0.9 = 81%"), with its unit, as a dated example if it is one product's. A list of
  specifications is not an explanation; it belongs in 상세 or `more`.
- **End the chapter on what it hands to the next.** The last beat of "why EUV is different" lists the four
  demands the next three chapters answer.

Good beats from the reference pages (see `examples/pellicle/content.js` for sixty more):

> 패턴 면에 먼지가 떨어지면 먼지도 초점면에 있게 됩니다. 먼지는 패턴처럼 선명하게 찍히고, ==모든 샷의 같은
> 자리에 같은 결함==이 되풀이됩니다.

> 막이 한 번에 90%를 통과시키면 두 번 지난 뒤에는 0.9 × 0.9 = 81%가 남습니다. ==막이 가져간 빛만큼 노광이
> 느려져== 생산성이 떨어집니다.

> 그래서 탄소가 실리콘보다 EUV를 더 흡수하는데도 CNT 막의 투과율은 95% 안팎입니다. imec은 2020년 노광기
> 시험에서 ==최대 97%==를 보고했습니다.

Each one: a concrete subject, what happens to it, why it matters, one phrase to keep.

## 4. What goes with a beat

- **Names on the model** (`look`): two to five labels for what the sentence names, pinned where the eye
  already is. They can appear part-way through the beat, when their part has arrived.
- **Values on the model** (`data`): numbers that follow the model's state (a transmission under each film, a
  power that counts up). Only where the beat is about values.
- **A close-up in the note** (`pic`): what the 3D view cannot show. A comparison of two numbers, a graph with
  its two published points, a cross-section, a three-step sequence, a table of four conditions. One idea per
  picture, built up in the order the sentence is read. One picture can serve several beats in stages (`pb`).
- **A deep dive** (`deep`), offered by the beat whose "how exactly" it answers.

## 5. Deep dives (더 깊이 보기)

- A dive is a short branch of three to six beats behind one beat, in the same 3D view: the derivation, the
  calculation, the alternatives, the failure case, the history.
- **The trunk is complete without any dive**: a dive never explains something a later trunk beat relies on.
- At 핵심 a dive is an optional button and returns to its beat; at 상세 it is on the path. So it must also
  read well in line: its first beat follows from the beat that offers it, and the beat after the dive
  follows from its last.
- A reference page has four to ten. Typical: "얼마나 큰 먼지가 찍히나" behind the beat that says dust on the
  membrane does not print; "막의 온도가 정해지는 방법" behind the beat that says the membrane cools only by
  radiation.

## 6. Pacing

- The first beat of a chapter flies the camera to the station; later beats move it only when the part
  changes. Three flights in a row tire the eye; three beats on one view with nothing changing bore it.
- Alternate: overview, close, closer, back out. Whole part, then its pieces, then one piece at work, then
  the whole again with what was learned.
- A motion that is the point of its beat repeats after a rest (`LOOPS`), so a reader who read first still
  sees it. Decorative motion competes with the sentence: leave it out.
- Autoplay gives a beat about 9 characters a second plus time to look. A beat that needs a longer look is
  too long.
- The reader sets autoplay's speed beside 자동 재생 (0.5× to 2×, or `<` and `>`; the page remembers it). It
  divides every beat's time, but a beat with a `LOOPS` motion never gets less than one pass of it, so write
  for 1× and let the reader change the pace: never lengthen beats or slow motions to suit slow readers.

## 7. Honesty

- Every number comes from `research.md`. Computed values say so; invented examples say so; a model's
  proportions say what was stretched.
- A general statement is one that holds across products and years. Anything else names its example and its
  date: "2021년에 소개된 ASML의 시제품은 투과율 90.6%로…".
- Where sources disagree, say the range or say who reported what; do not pick the nicest number.
- The 근거와 한계 dialog (`about.html`) says what the page rests on, what the drawing changes, and what each
  colour means.

## 8. The storyboard

`brief.md` (the scaffold has the template) holds the plan: the answer, the picture with a parts sheet per
station (`modeling.md` section 2), the chapter table, and for every 핵심 beat one row:

| beat | the sentence says | anchor | the model shows | view | names / values / close-up | term |
| --- | --- | --- | --- | --- | --- | --- |
| euvNeed.2 | with a pellicle the light crosses the membrane twice | where the beam passes the membrane | the pellicle comes down onto the mask; then the two crossings light | the EUV station | | |
| euvNeed.3 | 90% a pass leaves 81%; the loss is throughput | the beam after its first pass | the beam's strength shown along its path | the beam from the side | values 100 / 90 / 81%; bars comparing 95% and 90% membranes | |

Write all of it before any scene code. The "model shows" column is the list of what the scene must be able
to do; if a row's entry is the same as the row above, the beat is not ready. Then add, per chapter, what 상세
adds and the 개요 beats (`levels.md`).

Keep the scaffold's form, because `scripts/next.mjs` reads it: a `### <n>. <chapter id>` heading and a table
per chapter (rows numbered from 1), and each deep dive as one line under its chapter, ``Deep dive `id` from
beat N (K beats): …`` (`examples/pellicle/brief.md` has all ten chapters this way).
