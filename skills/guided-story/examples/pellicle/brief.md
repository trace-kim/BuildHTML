# 포토마스크 펠리클: brief

The plan of the page. Written before the scene code and kept up to date. Facts and their sources are in
`research.md`.

## 1. The answer and the reader

- The page answers: **펠리클은 먼지를 초점 밖에 붙잡아 두는 막이고, 그 막의 소재는 빛과 열이 정한다.**
- The reader: an engineer or student who knows what lithography is, new to pellicles. They want to know why
  DUV and EUV pellicles look so different and what the next ones will be made of.
- Levels: 개요 (17 beats), 핵심 (61 beats, 4 deep dives), 상세 (134 beats).
- Based on: papers, patents, company releases and trade press read for `research.md` (compiled 2026-12),
  plus transmissions computed from the CXRO tables.
- Terms (references/korean.md, 용어): technical terms in English unless the field commonly writes them in
  Korean. Most of this subject's terms have common Korean forms; the membrane's protective layers do not.
  - 영어로: capping layer, CNT (처음에 탄소 나노튜브로 풀이), High-NA, ArF, Mo/Si
  - 한국어로: 펠리클, 포토마스크, 노광기, 투영 렌즈, 초점면, 반복 결함, 투과율, 방사율, 열 복사, 수소 라디칼,
    실리사이드, 다층 박막, 헤이즈, 양극산화, 스터드, 오버레이
  - 쓰지 않는 말: 보호막 (capping layer)

## 2. The picture

Stations on a floor, as the masks would lie on a bench, pattern side up (in a scanner the pattern faces
down; the card says so).

- **Front left: the DUV (ArF) mask** with its pellicle. Light comes up through the quartz. This station
  carries the principle (a particle on the pattern, a particle on the membrane, their light cones) and the
  DUV pellicle's parts (exploded: mask adhesive, frame, membrane adhesive, membrane; vent, sticky wall,
  haze).
- **Front right: the EUV mask**, a mirror. Light comes down at 6° and leaves at 6°. This station carries
  what EUV asks of a membrane (two passes, heat, hydrogen, bulge) and the EUV pellicle's parts (membrane on
  its silicon border, frame, studs, the 0.2 mm slit).
- **Back left: the bench.** Eight single-element films of the same 50 nm in columns of EUV light; the
  brightness under each film is its transmission. Why only a few elements are candidates.
- **Above the EUV mask: the metal silicide membrane magnified**, its layers in proportion, tied to its spot
  by a call-out.
- **Back right: a next-generation mask** (more power, High-NA) with a CNT membrane, and **the CNT web
  magnified** above it.

The path: a dust particle and the exposure light. Each station shows what the membrane does to them.

- 1 unit = 10 mm at the masks. The magnified samples have their own scale.
- Enlarged: all heights and thicknesses, the 0.2 mm slit (×2.5), particles, haze crystals, nanotubes,
  radicals, the membrane's bulge. Plan dimensions are real (152 mm mask, 149 × 122 mm DUV frame).
- Heat is drawn as absorbed power relative to a 90% membrane at 400 W, never as a temperature.

Colours by meaning: DUV light sky blue · EUV light violet · dust and defects red · heat orange (never
white) · hydrogen mint · what works, mint in the close-ups.

### Parts: the DUV mask station (duvMask, duv)

| part | real size → drawn | finish | held by / fed by / joined to | what it does in a beat |
|------|-------------------|--------|------------------------------|------------------------|
| quartz plate | 152 × 152 × 6.35 mm | quartz, with edges | lies on the floor grid, pattern up (turned over, said in the card) | the light passes through it |
| chrome pattern | 132 × 104 mm field, 3 × 2 dies of line blocks | canvas texture, dark metal | painted a hair above the quartz | the focal plane; dust on it prints |
| mask adhesive | frame-sized ring, drawn 0.3 mm | amber, matt | glues the frame to the mask | lifts away first in the exploded view |
| frame | 149 × 122 × 5.8 mm, 2 mm wall, anodised aluminium | dark metal, with edges | stands on the mask adhesive | holds the membrane 6.3 mm above the pattern |
| sticky inner coat | the frame's inner walls | amber, translucent | coats the frame | catches loose particles inside |
| vent hole and filter | a hole in the front wall, filter outside | white felt, a dark hole | in the frame wall | air moves in and out, dust stays out |
| membrane adhesive | frame-sized ring | amber | between frame and membrane | the third exploded layer |
| membrane | 149 × 122 mm, about 0.3–0.8 µm | iridescent film | stretched over the frame | particles land on it out of focus |
| slit of DUV light | 104 mm long slit | sky-blue beam (beamMat) | from below, through mask and membrane | its cones show why dust blurs |
| particles, cones, haze | drawn 0.6 mm (real: tens of µm) | red, lit; glow cones | fall onto the pattern and the membrane | the principle and the haze beat |

### Parts: the EUV mask station (euvMask, euv)

| part | real size → drawn | finish | held by / fed by / joined to | what it does in a beat |
|------|-------------------|--------|------------------------------|------------------------|
| low-expansion glass plate | 152 × 152 × 6.35 mm | dark glass, with edges | on the floor grid | the mirror's substrate |
| Mo/Si multilayer | 40–50 pairs, drawn as one layer | violet metal | on the plate | reflects the light at 6° |
| absorber pattern | the same field and dies | canvas texture, dark | on the multilayer | what is printed |
| four studs | small blocks beside the long sides | metal | glued to the mask | hold the frame; stay when it is lifted |
| clips | one beside each stud | metal | on the frame, take hold of the studs | the frame can be taken off and put back |
| frame | about 150 × 116 mm (outer size not published) | dark metal, with edges | on the clips, 0.2 mm above the mask (drawn ×2.5) | the slit under it evens out pressure |
| silicon border | thin, drawn 0.4 mm | grey | on the frame | the membrane is made on it |
| membrane | 144 × 110 mm, tens of nm | poly-Si / metal silicide / CNT looks | spans the border, 2.5 mm above the pattern | bulges with pressure, glows with absorbed heat |
| EUV light, in and out | slit, 6° each way | violet beam with its strength along it | down through the membrane, off the mirror, back up | 1 → T → T² |
| hydrogen radicals | dots near the membrane | mint, lit | around the membrane | etch the membrane |

### Parts: the bench (bench)

| part | real size → drawn | finish | held by / fed by / joined to | what it does in a beat |
|------|-------------------|--------|------------------------------|------------------------|
| eight element films | 50 nm each, drawn as thin tiles | each element's own grey or colour | on a row of holders | one per element |
| light columns | one square column per film | violet, brightness = transmission below the film | from above, through each film | shows each transmission at a glance |
| lit-film frame | a frame round the film a beat is about | violet line | round its film | points out the films a beat names |
| bench base | under the row | dark | on the floor | holds the row |
| value labels | one under each film | label | at each column's foot | Si 92 % … Ta 20 % |
| element names | one per film | label | over each film | names what the beat compares |

### Parts: the magnified metal silicide membrane (mesi)

| part | real size → drawn | finish | held by / fed by / joined to | what it does in a beat |
|------|-------------------|--------|------------------------------|------------------------|
| protective layer, lower | a few nm, in proportion within the sample | grey-blue | bottom of the stack | slides apart in the stack beat |
| metal silicide core | about 20 nm | violet metal | middle | carries the strength and the heat |
| protective layer, upper | a few nm | grey-blue | top | shields the core from hydrogen |
| call-out | ring on the membrane, dashed lines up | lavender lines | from the EUV membrane to the sample | says "this block is that spot, magnified" |
| light through the sample | full above, T below | violet | through the stack | what the layers let through |
| infrared from both faces | wavy lines | orange | from the sample's faces | how the membrane cools |

### Parts: the next-generation mask and the magnified CNT web (next, cnt)

| part | real size → drawn | finish | held by / fed by / joined to | what it does in a beat |
|------|-------------------|--------|------------------------------|------------------------|
| mask, frame, membrane | as at the EUV station | as there | on the floor at the back right | the High-NA, 600 W case |
| beam | its brightness follows the source power | violet | through the membrane | 400 W → 600 W |
| heat glow on the membrane | the lit strip | orange, never white | on the membrane | absorbed power rises |
| CNT bundles | tubes a few nm across, in bundles of 2–4 | dark carbon | a web over a patch | mostly empty, light passes between |
| patch outline and call-out | the sample's square, dashed lines | lavender | from the membrane to the web | the web is that membrane, magnified |
| 193 nm inspection light | a column through the web | sky blue | through the web | why CNT can be inspected |
| hydrogen radicals | dots round the web | mint | around the tubes | CNT's weakness |
| particles on a bare mask | red dots | red | settle when the pellicle is off | the trade-off beat |

## 3. Chapters

| # | id | group | place | the claim (card title) | the question it answers |
|---|----|-------|-------|------------------------|-------------------------|
| 1 | intro | 들어가며 | (whole model) | 펠리클은 포토마스크의 패턴 면을 덮는 얇은 막입니다 | what is it, and what will the tour show? |
| 2 | principle | 정의와 원리 | duvMask | 펠리클은 먼지를 초점 밖으로 밀어내 웨이퍼에 찍히지 않게 합니다 | why does a membrane a few mm up stop dust from printing? |
| 3 | duv | DUV와 EUV 펠리클의 구조 | duv | DUV 펠리클은 프레임, 접착제, 불소 수지 막으로 이루어집니다 | what is the ordinary pellicle made of? |
| 4 | euvNeed | 〃 | euvMask | EUV 빛은 막을 두 번 지나고, 막은 진공 속에서 열을 견뎌야 합니다 | why can the same pellicle not be used for EUV? |
| 5 | euv | 〃 | euv | EUV 펠리클은 초박막을 프레임에 얹어 스터드에 걸어 고정합니다 | how is the EUV pellicle built instead? |
| 6 | bench | 막의 소재 | bench | EUV를 잘 통과시키는 원소는 몇 개뿐입니다 | which materials can a membrane be made of at all? |
| 7 | mesi | 〃 | mesi | 금속 실리사이드 막은 실리콘의 투명함에 금속의 내열성을 더했습니다 | what is today's membrane, and why? |
| 8 | cnt | 〃 | cnt | CNT 막은 나노튜브 그물이어서 빛과 열에 강하지만 수소에 약합니다 | what comes next, and what holds it back? |
| 9 | next | 차세대 EUV | next | 차세대 EUV 노광기는 더 높은 투과율과 내열성을 요구합니다 | what do 600 W and High-NA ask for, and who can deliver? |
| 10 | recap | 정리 | (whole model) | 펠리클은 먼지를 초점 밖에 붙잡아 두고, 막의 소재는 빛과 열이 정합니다 | what should I keep? |

## 4. Storyboard: 핵심

One row per beat, in every chapter: what the sentence says, what it points at, what the model does that is
new on the screen, from which view, and which names, values or close-up it carries. A beat without something
new on the screen is not ready: say what changes (the phase, the view, a name, a value, a close-up) or merge
it into the beat before.

### 1. intro (director `intro`, the whole model)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | a mask is the original of the circuit; the scanner prints it over and over, so one dust particle becomes a defect on every chip | the DUV mask's name | both front masks with their pellicles at rest, the whole model finished (`stations`) | the two front stations | | |
| 2 | a pellicle is a thin transparent membrane a few mm above the pattern, on a frame | the DUV pellicle's membrane edge | same phase; the two mask names appear | the two front stations | names: DUV(ArF) 마스크 · 빛이 통과, EUV 마스크 · 빛을 반사 | 펠리클 |
| 3 | the two masks use light differently (one transmits, one reflects), and the pellicle's structure and material follow from that | the EUV pellicle's membrane edge | same phase; the note moves to the EUV mask | the two front stations | names: the same two mask names | |
| 4 | behind: the element bench and the next-generation mask; the floating samples are magnified membranes | the next-generation mask's edge | the whole model again, now with every station named (`stations`) | the whole model | names: 금속 실리사이드 막 (확대), CNT 막 (확대), 원소 비교대, 차세대 노광기용 마스크 | |

### 2. principle (director `principle`, station: the DUV mask)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | light passes the quartz and the chrome pattern; the lens focuses on the pattern plane | top of the beam | the bare mask, no pellicle, the slit of light through it (`bare`) | the station | names: 패턴 면 (초점면), 노광 빛 | |
| 2 | a particle on the pattern is in focus: it prints, in every shot | the particle | a particle falls onto the pattern; its whole light cone turns red (`fall1`, loops) | close on the particle | name: 패턴 면 위의 먼지; close-up: mask → wafer with the same defect in every shot | |
| 3 | the pellicle covers the pattern, its membrane about 6 mm up | the membrane's edge | the pellicle comes down onto the mask (`mount`, loops) | the station | names: 펠리클 막, 프레임 | |
| 4 | now dust lands on the membrane; one pattern point's light is a 4.5 mm cone there, so the particle blocks a sliver | the particle on the membrane | a particle falls onto the membrane; a blue cone rises from one pattern point (`fall2`, loops) | close on that particle | names: 막 위의 먼지, 패턴 한 점의 빛; dive: 얼마나 큰 먼지가 찍히나 | |
| 5 | same particle: a defect on the pattern, a slight dimming on the membrane. That is the principle | the particle on the membrane | both particles and both cones at once (`compare`) | both particles in one view | names: 초점면 위: 찍힘 / 초점 밖: 찍히지 않음; close-up: two wafers | |
| 6 | the price: all exposure light must pass the membrane | the membrane's edge | the membrane lights, the beam pulses through it (`path`) | the station | name: 막을 지나는 노광 빛 | |

Deep dive from beat 4, `defocus` (5 beats): the cone's half-angle from the mask-side NA → 4.5 mm at 6.3 mm,
a 50 µm particle covers 1/8,000 → the shadow spreads over every point within 4.5 mm → textbook and patent
numbers → EUV: 2.5 mm standoff, 0.4 mm cone, about 10 µm prints. Close-up `shadow` in stages.

### 3. duv (director `duv`, station: the DUV mask)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | the DUV pellicle splits into four parts: mask adhesive, frame, membrane adhesive, membrane | the exploded stack | the pellicle lifts apart into its four layers (`explode`, loops) | the exploded pellicle | names: 막, 막 접착제, 프레임, 마스크 접착제 | |
| 2 | the frame is an anodised aluminium frame, 149 × 122 mm, 5.8 mm high; its height sets the membrane's distance from the pattern | the frame | the parts come together; the frame lights (`frame`) | the pellicle | | 프레임 |
| 3 | the membrane is a fluoropolymer film a few hundred nm thick, tuned to pass over 99% of 193 nm light | the membrane | the membrane lights (`mem`) | the pellicle | dive: 막의 두께와 투과율 (film) | |
| 4 | the lower adhesive fixes the pellicle to the mask, the upper one the membrane to the frame; mounting stress can shift the pattern | the lower adhesive | the parts part again with both adhesives lit (`adh`, loops) | the exploded pellicle | names: 막 접착제, 마스크 접착제 (lit) | 마스크 접착제 |
| 5 | a small vent on the frame side evens out the pressure; a filter lets air through and keeps dust out | the filter in the vent | the vent lights, the beam dims, air flows through it (`vent`) | at the vent, in close | name: 필터 | 통기 구멍 |
| 6 | a sticky coat on the inner wall catches loose particles before they reach the pattern | the sticky inner wall | the wall lights, loose particles drift to it and stick (`coat`, loops) | the inner wall | name: 점착성 안쪽 벽 | |
| 7 | after long use, crystals (haze) grow on the pattern inside the pellicle, from ions left by cleaning and from the frame and adhesives | the haze on the pattern | crystals grow on the pattern side (`haze`, loops) | the pattern under the membrane, from above | | 헤이즈 |
| 8 | ArF light slowly breaks down the polymer; when the membrane is worn or haze grows, the pellicle is removed, the mask cleaned, a new one mounted | the membrane | the membrane lights again, nothing moving (`life`) | the pellicle | | |

Deep dive from beat 3, `film` (5 beats): two reflections off the film's faces interfere, so transmission
rises and falls with thickness → peaks at about 280 nm and 830 nm for n 1.39 → at 20° the 280 nm film keeps
98.5%, the 830 nm film drops to about 91% → exposure thins the film, so dose sets its life → the 157 nm
attempt: the polymer passed only about 20%. Close-up `film` in stages.

### 4. euvNeed (director `euvNeed`, station: the EUV mask)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | the EUV mask is a mirror: 40–50 Mo/Si pairs, light in and out at 6° | the outgoing beam | the bare EUV mask, the beam coming down and reflecting (`mirror`) | the station | name: Mo/Si 다층 박막 | 다층 박막 |
| 2 | with a pellicle the light crosses the membrane twice | where the beam crosses | the pellicle comes down; the two crossings appear (`mount`, loops) | the station | | |
| 3 | 90% a pass leaves 81%; the lost light is throughput | the beam after one pass | strengths along the beam (`pass`) | the beam from the side | values: 100% / 90% / 81%; close-up: bars for 95% and 90% membranes | |
| 4 | EUV is absorbed by everything: tens of nm thick, 110 × 144 mm unsupported | the membrane's edge | the membrane lights (`thin`) | the pellicle | name: 110 × 144 mm, 두께 수십 nm | |
| 5 | absorbed light is heat; in near-vacuum it leaves only as infrared | the middle of the membrane | the membrane starts to glow orange (`heat`, loops) | the pellicle | value: 흡수한 10% → 열; dive: 막의 온도가 정해지는 방법 | |
| 6 | hydrogen keeps the mirrors clean; its radicals etch the membrane | the middle of the membrane | mint radicals drift over the membrane (`hydrogen`) | the pellicle | name: 수소 라디칼 | 수소 라디칼 |
| 7 | pressure changes make the membrane bulge; it must not tear or sag too far | the membrane's edge | the membrane bulges up and down (`bulge`) | edge-on | | |
| 8 | so: transmission, heat, hydrogen, strength, all at tens of nm | the membrane's edge | heat and radicals together (`need`) | the pellicle | close-up: the four conditions | |

Deep dive from beat 5, `heat` (5 beats): heat in ∝ power × (1 − T) → heat out ∝ ε σ T⁴ from two faces, the
balance sets the temperature → doubling ε lowers T by 16% → SiN's 0.003, and why ruthenium must stay thin →
what heat does to a membrane. Close-up `balance` in stages.

### 5. euv (director `euv`, station: the EUV mask)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | the EUV pellicle splits into the membrane with its border, a metal frame, and four studs on the mask | the exploded stack | the pellicle lifts apart into membrane, frame and studs (`explode`, loops) | the exploded pellicle | names: 막과 실리콘 테두리, 프레임 (클립 포함), 스터드 (마스크에 붙음) | |
| 2 | the silicon-based membrane is made by etching the silicon away behind a thin layer; what is left is the border, and the middle floats free | the membrane's edge | the parts come together; the silicon border lights (`border`) | the pellicle | | |
| 3 | the frame hooks onto the studs with clips; no adhesive, so it can come off and go back on | a stud | a stud lights, the beam dims, the pellicle lifts off the studs and returns, over and over (`off`) | close on a stud | | 스터드 |
| 4 | one reason to remove it: mask inspection uses DUV light, which the silicon-based membrane blocks | the membrane's edge | the pellicle lifts off the mask and stays off (`inspect`) | the pellicle | | |
| 5 | about 0.2 mm between frame and mask evens out the pressure and is too narrow for dust | the gap under the frame | the gap lights, the beam dims, the membrane flexes slightly (`gap`) | close on the gap | name: 약 0.2 mm의 틈 | |
| 6 | the membrane material changed as the source grew stronger: polysilicon, metal silicide, now CNT | the membrane's edge | the membrane's material cycles through the three generations (`mats`) | the pellicle | names: material, year and transmission of the generation shown; close-up: the three generations | |

### 6. bench (director `bench`, station: the element bench)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | eight 50 nm films of different elements in EUV light; the brightness of the column under each is its transmission | the bench's edge | all eight films in their light columns, all alike (`all`) | the bench | values: each element with its transmission (Si 92% … Ta 20%) | |
| 2 | silicon, zirconium, boron, molybdenum and carbon pass over 70%; ruthenium, aluminium and tantalum absorb more than half | the bench's edge | those five films lit, the other three dimmed (`clear`) | the bench | the same values, the five lit | |
| 3 | silicon is the most transparent because EUV sits just below its absorption edge, 99.8 eV against 91.8 eV | the silicon film | the silicon film lit and ringed (`si`) | close on the silicon film | values: Si lit; close-up: transmission against photon energy, the edge marked; dive: 흡수 끝 | 흡수 끝 |
| 4 | but transmission is not enough: the first silicon membranes (83–88%) reached about 250 W, then heat set the limit | the silicon film | same phase and view as above (`si`); the close-up closes, the sentence moves on from light to heat | close on the silicon film | values: Si lit | |
| 5 | so two ways forward: silicon plus a metal such as Mo or Zr, which is a metal silicide, or carbon nanotubes | the bench's edge | silicon, zirconium, molybdenum and carbon lit together (`families`) | the bench | values: the four lit | 금속 실리사이드, 탄소 나노튜브 |

Deep dive from beat 3, `edge` (5 beats): an atom absorbs strongly above the energy that frees an inner
electron, the absorption edge → silicon's edge at 99.8 eV, 92% passes at 91.8 eV, and it falls once past the
edge → aluminium's edge at 72.7 eV lies below EUV, so 50 nm passes only 25% → molybdenum and zirconium have
no edge near it, 74% and 84% → transmission falls exponentially with thickness: the 1/e thickness is about
590 nm for Si, 170 nm for Mo, 125 nm for SiN. Close-up `edge` in stages.

### 7. mesi (director `mesi`, station: the metal silicide membrane, magnified)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | the magnified cross-section: a silicide layer between thin capping layers, tens of nm in all | the sample's edge | the three layers slide apart from each other (`stack`, loops) | the sample | names: capping layer, 금속 실리사이드, capping layer | |
| 2 | the silicide is a compound of silicon and a metal such as Mo or Zr: still transparent, with a high melting point and hard | the sample's edge | the layers settle together; the silicide core lights (`core`) | the sample | names: the same three, the core lit | 금속 실리사이드 |
| 3 | the metal raises emissivity, the ability to shed heat as infrared, so the membrane balances at a lower temperature | the infrared leaving the top | the membrane glows orange and infrared leaves its faces (`emis`) | the sample | name: 적외선으로 나가는 열 | 방사율 |
| 4 | the protective layers keep hydrogen radicals from etching or oxidising the silicide, and are only a few nm because they absorb too | the sample's edge | the glow goes; the two protective layers light (`cap`) | the sample | names: the three layers, the two caps lit | |
| 5 | such a membrane passes about 90% in one pass; the 2021 prototype passed 90.6%, aimed at a 400 W source | the beam below the sample | the beam through the sample, nothing else moving (`light`) | the sample's beam, from the side | value: 약 90% | |
| 6 | beyond 600 W the heat grows with the power, so a better material is needed | the sample's edge | the glow rises from the 400 W level to the next generation's power, infrared still leaving (`limit`) | the sample | | |

### 8. cnt (director `cnt`, station: the CNT membrane, magnified)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | magnified, nanotubes a few nm across tangle in bundles; the membrane is mostly empty, light passes between them | the sample's edge | the web of tubes alone (`web`) | the sample | | |
| 2 | so, though carbon absorbs more than silicon, the membrane passes about 95%; imec reported up to 97% | the beam below the sample | the beam through the web (`light`) | the sample's beam, from the side | value: 약 95% | |
| 3 | carbon does not melt at high temperature and nanotubes conduct and shed heat well, so it aims at 600 W and more | the sample's edge | the web takes up heat and glows, rising to the next generation's power (`heat`) | the sample | | |
| 4 | the weak point is hydrogen: radicals etch the tubes, and an uncoated membrane changed structure in a hydrogen test | the sample's edge | hydrogen radicals arrive and the tubes are etched away (`etch`, loops) | the sample | | |
| 5 | so the tubes get a thin protective coating; it lengthens life but absorbs a little, so thickness trades transmission against life | the sample's edge | the coating grows over the tubes while the radicals stay (`coat`, loops) | the sample | | |
| 6 | the CNT membrane also passes DUV, so a mask could be inspected with the pellicle on | the inspection light | a DUV beam passes through the web (`duv`) | the sample | name: 검사용 DUV 빛 | |
| 7 | what is left: a uniform membrane over a large area, within 0.2–0.4% everywhere | the sample's edge | the web again, no motion (`flat`) | the sample | | |

### 9. next (director `next`, station: the next-generation mask)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | heat follows source power and the share absorbed: a 90% membrane takes 1.5 times the heat at 600 W as at 400 W | the next-generation membrane's edge | the source rises from 400 W to 600 W; a metal silicide membrane glows brighter (`power`, loops) | the slit and the beam, close | values: 광원 N W, 90% 막 · 흡수 열 ×N; close-up: heat bars, first stage | |
| 2 | a 95% membrane absorbs half as much, so at 600 W it takes 3/4 of what the 90% membrane took at 400 W | the next-generation membrane's edge | the membrane switches to CNT; the source rises again from 400 W to 600 W (`cntPower`, loops) | the slit and the beam, close | the same values for the 95% membrane; close-up: heat bars, second stage | |
| 3 | sources keep rising: a 1,000 W source was shown in 2026, production use expected about 2030 | the next-generation membrane's edge | the source rises from 600 W to 1,000 W (`roadmap`, loops) | the slit and the beam, close | the same values; close-up: heat bars, third stage | |
| 4 | High-NA shrinks 4× in one direction and 8× in the other, so the light on the membrane thins, but the field is halved and the source must be stronger | the next-generation mask's edge | the whole station at rest; the High-NA close-up appears (`highna`) | the whole station | close-up: the same mask field, half the field on the wafer | High-NA |
| 5 | next-generation candidates against four conditions; no material meets all | the next-generation membrane's edge | the station at rest (`cands`) | the whole station | close-up: candidates against transmission, heat, hydrogen, large-area making | |
| 6 | CNT is furthest ahead; hydrogen resistance, uniformity and volume production remain, in pilot production in 2026 | the next-generation membrane | the station at rest, the CNT membrane named as the lead (`cnt`) | the whole station | | |
| 7 | the other option is no pellicle: no light lost, but dust becomes a defect, so inspect and clean often | the bare mask | the pellicle goes away and dust settles on the bare mask (`bare`) | the whole station | name: 펠리클 없이 쌓인 먼지 | |

### 10. recap (director `recap`, the whole model)

| beat | the sentence says | anchor | the model shows (phase) | view | names / values / close-up | term |
|------|-------------------|--------|-------------------------|------|---------------------------|------|
| 1 | the pellicle holds dust out of focus; the DUV one is a few hundred nm of fluoropolymer passing over 99% of 193 nm | the DUV pellicle's membrane edge | the finished model with the DUV station emphasised, nothing moving (`duv`) | the DUV station | | |
| 2 | in EUV the light crosses twice and the membrane cools only by infrared, so tens of nm hung on studs | the EUV pellicle's membrane edge | the EUV station emphasised; its membrane glows with the heat it absorbs (`euv`) | the EUV station | | |
| 3 | materials went from polysilicon through metal silicide toward CNT, on silicon and carbon, which EUV passes | the metal silicide sample's edge | the membrane samples emphasised, no motion of its own (`mats`) | the model from behind, the membrane samples | close-up: the three generations | |
| 4 | above 600 W transmission becomes heat tolerance; CNT leads, hydrogen resistance and volume production remain | the next-generation membrane's edge | the next-generation station emphasised, its membrane glowing (`next`) | the next-generation station | close-up: candidates against four conditions | |

## 5. 상세: what each chapter adds (53 beats)

Each sits right after the 핵심 beat it elaborates and has its own label, value or close-up.

- intro: the word and the first patent (1977); that patent's 2.5 µm film and 6 mm standoff.
- principle: depth of focus under 1 µm; repeater defect vs a wafer particle; defects present before mounting
  stay (phase `sealed`: a particle under the mounted membrane); the back side is 6.35 mm of quartz away
  (close-up `back`); in the dive, line patterns are about 3× as sensitive as holes.
- duv: frame heights 5–10 mm; nitrocellulose before fluoropolymer; ~100 nm placement change after mounting,
  missed because registration is measured before; vent kept small or indirect; plated frames instead of a
  sticky wall; where haze ions come from; lifetime as dose (close-up `dose`); makers.
- euvNeed: 30% lost per mirror; early 85% membranes and throughput; uniformity 0.4% and reflectance 0.04%
  (close-up `specs`, one row per beat); heat load in W/cm²; 0.5 mm at 2 Pa and pre-tension; 2004 → 2016 →
  production without pellicles in 2018.
- euv: protection through transport, storage and exposure; the three tools (close-up `mdr`); spring
  fixtures; 0.17 nm overlay and 60 pm remount; actinic inspection; no particles through the slit, a closed
  filtered design proposed; 10,000-wafer target; commercial production since 2021.
- bench: beryllium (close-up `tlist`, ten elements); the first generation's stack (close-up `gen1`); SiN
  alone, 87% and 80 W; compounds' attenuation lengths (close-up `atten`).
- mesi: a 28 nm MoSi₂ example; emissivity by crystal phase and the temperatures reached (close-up `phase`,
  two stages); what a cap costs per nm; ZrSi₂; 20,000 wafers at 400 W.
- cnt: single and multi wall; 97% is uncoated, products 92–94%; thermal conductivity; the 2021 hydrogen
  test; the 2025 inspection result and the frame's shadow; made by transfer, not etching; deflection.
- next: High-NA field and mask size; a 90% membrane at 380 W for both platforms; graphite; perforated SiN;
  the CNT plant; adoption differs by maker.

Details that 상세 now tells in beats are kept out of 상세's fold with `{ lv: '12', t: … }` in `more`.

## 6. 개요 (17 beats)

intro: the three opening beats, shared with the other levels. Then one or two beats a chapter, each on the
picture that shows the chapter best: principle (the particle printing; the two particles compared), duv (the
parts; the membrane at 99%), euvNeed (two passes, 81%; heat leaves only as infrared), euv (studs, removable),
bench (three numbers: 92, 73, 25%), mesi (today's membrane), cnt (a web at 95%; hydrogen), next (transmission
is heat; no material has everything), recap (one sentence for the whole).

## 7. Log

This page was ported onto the skill's engine from a finished page, so its log has the one line of that
port's review. A page built with the skill has a line for every checkpoint `next.mjs` names, written when it
is passed.

- review: the build has no problems and no warnings. Pictures of every beat of every level at 1440 × 900,
  the 핵심 level compared with the original page's captures; audit at 1440 × 900, 1366 × 657, 1024 × 768 and
  500 × 844 for all levels. Known and accepted: on the bench's close views the values of films outside the
  view are hidden (the set is shown whole in the wider view); two leaders of about 270 px in wide
  comparison views. Still rough: intro beats 2 and 3 and bench beat 4 keep the phase and view of the beat
  before and change only a name or a close-up.
