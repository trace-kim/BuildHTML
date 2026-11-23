# Storyboard: turning a process into stages, cues and camera shots

Plan the lesson in `brief.md` before writing scene files. A good walkthrough lets the viewer answer three questions at every stop: **What am I looking at? What just happened? Why does it matter for the next step?**

## 1. Split the process into stages

A **stage** is one operation at one station: one tool acts on the workpiece and leaves it in a new state. "Spin coating", "Exposure", "Etch", "Inspection" are stages. "Preparation" is too vague; "nozzle moves 3 mm" is too small.

- List the real steps in order. Merge steps that use the same tool and form one continuous motion. Split a step when the tool, the face being worked or the physical mechanism changes.
- 3–8 stages suit most requests. Use `group` to bundle stages into phases ("Blank fabrication", "Patterning", "Inspection").
- Decide what the **workpiece** is (wafer, part, sample, package). It goes in `P3D.world` and stays in the same place for the whole lesson. Each station's equipment goes in that stage's `objects` and appears around it.
- If one machine does everything (an engine, a press, a printer), put the machine in `P3D.world` and make the stages its phases of operation.
- If the process is a **line** that the workpiece travels along (a conveyor oven, a roll-to-roll coater, a bottling line) and seeing the travel matters, put all stations in `P3D.world` side by side along x, and start each stage by moving the workpiece to its station (`recipes.md`, "Travel along a line").

## 2. Split each stage into cues

A **cue** is one stop: the camera settles, something happens, the explanation card describes it, and playback waits for the viewer. Use 1–4 cues per stage in this order:

| Cue | Camera | Purpose |
| --- | --- | --- |
| Establish | Wide: tool and workpiece together | Name the parts and how they are arranged. Use `labels` here |
| Act | Close: the surface, gap, tip or feature where the action happens | Show the mechanism: what moves, what it touches, what changes |
| Result | Close or medium: the changed workpiece | Show what is different now and what the next stage will use |

Put a cue boundary where the viewer needs to **compare two things or inspect a finished result**. Keep one continuous motion inside one cue. A stage with a single simple motion may merge Establish and Act into one cue, as long as the camera still moves in (two camera shots in one cue).

Patterns by kind of stage:

- **Adding material** (deposit, coat, plate, print): follow the material from its source to the surface, then show the layer growing, then its final thickness.
- **Removing material** (etch, develop, machine, clean): show which regions are exposed and which are protected, then the exposed regions going down, then what remains.
- **Measuring or inspecting:** follow one sampled spot from the probe or light, to the detector, to the number that is reported. A readout alone does not explain how it was obtained.
- **Handling or assembly:** show the contact points, the direction of motion and the clearances.
- **Transforming** (heat, cure, expose, react): show the energy or agent arriving, then mark the changed region with a colour change, and say in text that the colour is only a marker.

## 3. Decide what the viewer must see

For each cue write down the one thing that must be visible, then design for it:

- **Is it inside something?** Cut the enclosure (`cut: "front"`) or make it see-through.
- **Is it underneath something?** Look from below (`view: "iso-below"`), or make the thing above it see-through for that cue.
- **Is it too small next to the equipment?** Enlarge it, and add a close-up cue that focuses on it alone.
- **Is it invisible in reality** (heat, a chemical change, a field, dose)? Represent it: particles for flow, a beam for radiation, a colour change for a changed state, a readout for the quantity.
- **Is it a number?** Put the real value in a `readout`; the drawing is not to scale.
- Active equipment should be large enough to read beside the workpiece. Simplify housings to a few shapes; model the working parts (nozzle, electrode, lens, blade, roller) more carefully.

## 4. Scale honestly

Real proportions are often impossible to draw: a 100 nm film on a 300 mm wafer is invisible. Enlarge thin layers and small features until they read clearly, and keep the order, the count and the relative arrangement correct.

Then tell the viewer:

- `scaleNote` in `P3D.world`: what was enlarged.
- `info` on objects and `readouts` on cues: the real values.
- `structure` (layer panel): real thickness of each layer.
- `caveats` on each stage: what is simplified, assumed or illustrative (timings, colours used as markers, omitted parts).

## 5. Write the text

Each cue has a `title` and a `text`.

- **Title:** a short noun phrase that names what is on screen or what happens. "Resist spreading under centrifugal force", not "What happens next?" and not "Step 2".
- **Text:** 1–3 sentences, under about 300 characters. First sentence: what moves or acts. Next: what it causes. Last, when useful: why the next step needs it.
- Use the same name for a part everywhere: in `label`, in the text, in other cues.
- Describe what this model shows. Do not describe things that are not on screen.
- State conditions and uncertainty that the source states ("typically", "in this example"). Do not turn an example value into a rule.
- No greetings, no praise, no rhetorical questions, no "let's".

`summary` (stage) is one sentence saying what the stage does to the workpiece. `notes` holds background that would overload a cue: parameters, alternatives, why this method is used.

### Korean (`lang: "ko"`)

기술 문서의 문체로 씁니다. 발표자가 말하듯 쓰지 않습니다.

- 제목은 화면에 보이는 대상이나 일어나는 일을 구체적으로 적습니다. "원심력으로 퍼지며 얇아지는 막"처럼 씁니다.
- 피해야 할 제목: 내용을 숨기는 대비형("A와 B, 무엇이 다를까요"), 예고형("이렇게 진행됩니다", "숫자는 이렇게 계산합니다"), 번호뿐인 제목("2단계").
- 본문은 "무엇이 무엇을 하고, 그 결과 무엇이 달라지는지"를 주어와 서술어가 분명한 평서문으로 씁니다. "-습니다"체로 통일합니다.
- 번역투를 피합니다. "~에 의해 ~되어집니다" 대신 "~가 ~합니다"로 씁니다.
- 용어는 처음부터 끝까지 같은 말로 씁니다. 약어는 처음 나올 때 풀어 씁니다. 단위와 수치, 조건은 원문 그대로 옮깁니다.
- 색이나 크기를 과장한 부분은 "설명용 표시", "확대해서 그렸습니다"라고 밝힙니다.

## 6. Storyboard table

Fill this in `brief.md`. One row per cue.

```markdown
| Stage (id) | Cue | Viewer must see | Camera (focus, wide/close) | What moves | Text gist | Source |
| coat | 1 | cup, chuck, nozzle over the wafer | wide: cup + arm | nothing | parts and layout | SOP p.2 |
| coat | 2 | droplets and the puddle at the centre | close: nozzle + puddle | droplets fall, puddle widens | dispense at the centre | SOP p.3 |
| coat | 3 | film covering the wafer | medium from above: wafer | wafer spins, film grows | thickness set by speed | SOP p.3, assumption: 3000 rpm |
```

Check the table before writing scene files:

- Does every stage have at least one close-up row?
- Does each row's "Viewer must see" contain the subject of its text?
- Can each "What moves" be done with an action (`grow`, `shrink`, `move`, `spin`, `emit`, `beam`, `show`, `hide`, colour change)?
- Is the end state of each stage the start state of the next?
