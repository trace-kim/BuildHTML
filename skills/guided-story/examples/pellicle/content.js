  // ---------- content ----------
  // Plain data and pure helpers only: the build evaluates data.js, page.js, content.js and deep.js on their own to check them and
  // to write the static text version. In text, **…** marks a term where it is introduced, and ==…== the one
  // phrase of a beat the reader should hold on to (at most one per beat).
  // Every number in the text comes from a source in SOURCES (research.md has the notes), or is
  // computed from the CXRO tables or from simple geometry, as the beat or its 'more' says. Products and
  // companies are named only as dated examples.

  // Sources: [label, url].
  const SOURCES = {
    lev05: ['Levinson, 「Principles of Lithography」 2판(SPIE Press, 2005)의 펠리클 설명 (SPIE Optipedia)', 'https://www.spie.org/x33165.xml'],
    ibm: ['미국 특허 US 4,131,363 (IBM, Shea·Wojcik, 1977년 출원, 1978년 등록): 첫 펠리클 특허', 'https://patents.google.com/patent/US4131363A/en'],
    semiP5: ['SEMI P5, “Specification for Pellicles”', 'https://store-us.semi.org/products/p00500-semi-p5-specification-for-pellicles'],
    brouns17: ['Brouns, “Development and performance of EUV pellicles”, Advanced Optical Technologies 6(3–4), 2017', 'https://doi.org/10.1515/aot-2017-0023'],
    ep1843201: ['유럽 특허 EP1843201 (신에쓰화학): ArF 펠리클 프레임의 예', 'https://patents.google.com/patent/EP1843201A1/en'],
    us8815476: ['미국 특허 US 8,815,476 B2 (미쓰이화학, 2014): ArF 펠리클 막', 'https://patents.google.com/patent/US8815476B2/en'],
    us7314667: ['미국 특허 US 7,314,667 (Intel, 2008): 고분자 펠리클 막의 두께와 투과율', 'https://patents.google.com/patent/US7314667B2/en'],
    us5419972: ['미국 특허 US 5,419,972: 프레임에 막을 붙인 포토마스크 보호용 펠리클', 'https://patents.google.com/patent/US5419972A/en'],
    spie3748: ['“Pellicle for ArF excimer laser photolithography”, Proc. SPIE 3748, 1999', 'https://doi.org/10.1117/12.360212'],
    haze: ['“Haze and pellicle material selection for haze-free …”, Proc. SPIE 11177, 2019', 'https://doi.org/10.1117/12.2535666'],
    se16: ['LaPedus, “Next EUV Challenge: Pellicles”, Semiconductor Engineering, 2016-04-27', 'https://semiengineering.com/next-euv-challenge-pellicles/'],
    se21: ['LaPedus, “EUV Pellicles Finally Ready”, Semiconductor Engineering, 2021-03-22', 'https://semiengineering.com/euv-pellicles-finally-ready/'],
    asml22: ['ASML, “The EUV pellicle: indistinguishable from magic”, 2022', 'https://www.asml.com/en/company/stories/2022/the-euv-pellicle-indistinguishable-from-magic'],
    mc21: ['미쓰이화학, EUV 펠리클 상업 생산 시작 발표, 2021-05-26', 'http://ap.mitsuichemicals.com/mci/mci-news/2021/2021_0526.htm'],
    mdpi25: ['Photonics 12(3):266, 2025: 질화실리콘 펠리클 위 주석 입자가 웨이퍼에 찍히는 크기', 'https://mdpi.com/2304-6732/12/3/266'],
    kimSK23: ['Kim, “Transverse Deflection for Extreme Ultraviolet Pellicles”, Materials 16(9):3471, 2023', 'https://doi.org/10.3390/ma16093471'],
    cxro: ['Henke·Gullikson·Davis, X선 산란 인자 표, ADNDT 54, 1993 (CXRO 자료로 50 nm 막의 투과율을 계산)', 'https://henke.lbl.gov/optical_constants/'],
    kim25: ['Kim 외, “Crystalline Phase-Dependent Emissivity of MoSi2 Nanomembranes for EUV Pellicle Applications”, Nanomaterials 15(19):1488, 2025', 'https://doi.org/10.3390/nano15191488'],
    wi23: ['Wi 외, “Study on ZrSi2 as a Candidate Material for Extreme Ultraviolet Pellicles”, Membranes 13(8):731, 2023', 'https://doi.org/10.3390/membranes13080731'],
    wi22b: ['Wi 외, “Investigation of the Resistivity and Emissivity of a Pellicle Membrane for EUV Lithography”, Membranes 12(4):367, 2022', 'https://doi.org/10.3390/membranes12040367'],
    choi24: ['Choi·Park·Hong, “Development and optimization of metal silicide EUV pellicle for 400W EUV lithography”, Nanotechnology, 2024', 'https://doi.org/10.1088/1361-6528/ad902d'],
    us12436454: ['미국 특허 US 12,436,454 B2 (ASML, 2025): 펠리클 막', 'https://patentsgazette.uspto.gov/week40/OG/html/1539-1/US12436454-20251007.html'],
    mik22: ['imec·ASML, “High-NA EUV lithography”, Mikroniek 2022년 1호', 'https://www.dspe.nl/wp-content/uploads/2022/02/Mikroniek-2022-1-High-NA-EUVL.pdf'],
    im20: ['imec, “Imec demonstrates CNT pellicle utilization on EUV scanner”, 2020-10-06', 'https://www.imec-int.com/en/press/imec-demonstrates-cnt-pellicle-utilization-euv-scanner'],
    im16: ['Gallagher 외(imec), “Introducing the EUV CNT pellicle”, EUVL Symposium, 2016', 'https://euvlsymposium.lbl.gov/pdf/2016/Oral/Wed_S1-3.pdf'],
    jm321: ['Timmermans 외, “Carbon nanotube EUV pellicle tunability and performance in a scanner-like environment”, JM3 20(3):031010, 2021', 'https://doi.org/10.1117/1.JMM.20.3.031010'],
    mehew23: ['Mehew 외, “Enhanced Thermal Conductivity of Free-Standing Double-Walled Carbon Nanotube Networks”, ACS Appl. Mater. Interfaces, 2023', 'https://doi.org/10.1021/acsami.3c09210'],
    mc23: ['imec, 미쓰이화학과 CNT 펠리클 상용화 협력 발표, 2023-12-14', 'https://www.imec-int.com/en/press/imec-and-mitsui-chemicals-sign-strategic-partnership-agreement-commercialize-cnt-pellicle'],
    mc24: ['미쓰이화학, CNT 펠리클 생산 설비 발표, 2024-05-28', 'https://jp.mitsuichemicals.com/en/release/2024/2024_0528_1/index.htm'],
    mcqa26: ['미쓰이화학, 2026 회계연도 1분기 실적 질의응답 (2026년 8월)', 'https://in.mitsuichemicals.com/content/dam/mitsuichemicals/sites/mci/documents/release/2026/event_260820e.pdf'],
    canatu: ['Canatu, EUV 펠리클 소개', 'https://canatu.com/products/semiconductor/euv-pellicles/'],
    hankyung25: ['한국경제, 삼성전자·KLA의 CNT 펠리클 마스크 검사 연구 보도, 2025-10-04', 'https://www.hankyung.com/article/202510045358i'],
    nam22: ['Nam 외, 100 × 100 mm² 나노미터 두께 흑연 펠리클 제작, Nanoscale Advances, 2022', 'https://doi.org/10.1039/d2na00488g'],
    kim25b: ['Kim 외, 구멍을 뚫은 펠리클(Hole-Patterned Pellicles), Materials 19(1):56, 2025', 'https://doi.org/10.3390/ma19010056'],
    vanschoot: ['van Schoot 외, “The High NA EUV exposure tool: nearing completion and next steps”, EUVL Workshop, 2023', 'https://euvlitho.com/2023/P1.pdf'],
    imecHighNA: ['imec, “Preparing High NA EUV for high-volume manufacturing”', 'https://www.imec-int.com/en/articles/entering-high-na-euv-lithography-era'],
    techspot26: ['TechSpot, ASML의 1,000 W EUV 광원 보도, 2026', 'https://www.techspot.com/news/111451-asml-pushes-euv-power-1000-watts-unlocking-up.html'],
    tfJan26: ['TrendForce(전자신문 인용), 삼성전자 테일러 공장과 국산 EUV 펠리클 보도, 2026-01-22', 'https://www.trendforce.com/news/2026/01/22/news-samsung-accelerates-taylor-fab-ramp-up-domestic-euv-pellicles-reportedly-enter-u-s-line/'],
    tomsTSMC: ['Tom’s Hardware, TSMC의 EUV 효율 개선과 자체 펠리클 보도, 2025-09-17', 'https://www.tomshardware.com/tech-industry/semiconductors/how-tsmc-managed-to-increase-efficiency-of-asmls-euv-tools-system-level-optimizations-and-in-house-pellicles-chipmaker-boosted-euv-driven-wafer-production-by-30x-over-six-years-while-reducing-power-consumption-by-24-percent'],
    theelec23: ['TheElec, 삼성전자의 EUV 펠리클 도입 관련 보도, 2023-04-10', 'https://thelec.net/news/articleView.html?idxno=4487']
  };


  // A beat whose motion is the point plays it again after a rest, so that a reader who read the sentence first
  // still sees it: the seconds the motion takes, by 'director.phase' (direct.js), and the rest after it.
  const LOOP_REST = 3.5;
  const LOOPS = {
    'principle.fall1': 2.6, 'principle.mount': 2.8, 'principle.fall2': 3.8, 'principle.shadow': 2.6,
    'duv.explode': 2.4, 'duv.adh': 1.4, 'duv.coat': 3.0, 'duv.haze': 3.6,
    'euvNeed.mount': 3.2, 'euvNeed.heat': 3.0,
    'euv.explode': 2.4,
    'mesi.stack': 1.8,
    'cnt.etch': 4.2, 'cnt.coat': 1.6,
    'next.power': 4.2, 'next.cntPower': 4.2, 'next.roadmap': 4.2
  };

  // The tour. One chapter per part of the 3D model, so that a click on a part opens the chapter about it.
  //   beat: t   one idea in one or two sentences, shown in a note inside the 3D view beside the part it
  //             describes; at: the anchor the note is placed beside;
  //         view / dir / ph / emph   camera view, director, phase and emphasis set (default: the chapter's);
  //         look  words pinned to the model, right where the motion is: [text, anchor, side, class, from, to]
  //               (class, and the seconds of the beat's clock between which it shows, are optional);
  //         data: a set of live values (DATA); pic / pb  a close-up drawn in the note where the 3D model
  //         cannot show the idea, and its stage; deep  the deep dive (DEEP) this beat offers.
  //   brief: why the chapter is there, shown in the card through the whole chapter (it does not repeat the
  //   first beat); io: null (this tour has no inputs and outputs); note: what is illustrative;
  //   terms: [term, definition]; more: details behind 자세히; src: keys of SOURCES; place: the part.
  const G = ['들어가며', '정의와 원리', 'DUV와 EUV 펠리클의 구조', '막의 소재', '차세대 EUV', '정리'];
  const CHAPTERS = [
    // ---------- 들어가며 ----------
    { id: 'intro', short: '펠리클이란', group: G[0], name: '펠리클은 포토마스크의 패턴 면을 덮는 얇은 막입니다',
      brief: '이 투어는 펠리클이 왜 필요한지에서 시작해 DUV와 EUV 펠리클의 구조, EUV 막의 소재와 그 소재를 고른 이유, 차세대 EUV 노광기를 위한 후보와 난이도까지 차례로 다룹니다.',
      io: null,
      note: '모델은 패턴 면이 위를 향하도록 뒤집어 그렸습니다. 노광기 안에서는 패턴 면이 아래를 향합니다. 두께와 높이는 보이도록 늘려 그렸습니다.',
      dir: 'intro', ph: 'stations', emph: 'all', view: 'all', place: null,
      beats: [
        { t: '포토마스크는 웨이퍼에 옮길 회로 패턴의 원판입니다. 노광기는 이 패턴을 줄여 웨이퍼 위에 되풀이해 찍으므로, ==마스크에 붙은 먼지 하나가 모든 칩의 결함==이 될 수 있습니다.',
          at: 'duvName', view: 'fronts', emph: 'fronts' },
        { t: '**펠리클**(pellicle)은 마스크의 패턴 면 위에 몇 mm 띄워 씌우는 얇은 투명 막입니다. 막을 받치는 틀(프레임)과 함께 ==패턴 면을 먼지로부터 덮어 줍니다==.',
          at: 'duvMemE', view: 'fronts', emph: 'fronts', data: 'fronts' },
        { lv: '3', t: '펠리클은 얇은 막을 뜻하는 라틴어 pellicula에서 온 말입니다. 마스크를 덮는 펠리클은 1970년대 후반에 등장했고, IBM이 1977년에 출원한 특허가 ==첫 펠리클 특허==로 꼽힙니다.',
          at: 'duvMemE', view: 'duv', emph: 'duv', look: [['1977년 출원, 1978년 등록', 'duvMemN', 'n', 'is-att']] },
        { lv: '3', t: '그 특허가 예로 든 막은 두께 2.5 µm의 폴리에스터(마일러) 필름이었고, 질산셀룰로스도 후보로 적혀 있었습니다. 막을 띄우는 높이로는 약 6 mm를 제안했습니다.',
          at: 'duvMemE', view: 'duvPel', emph: 'duv', look: [['첫 특허의 예: 2.5 µm 필름, 높이 약 6 mm', 'duvMemN', 'n']] },
        { t: '앞쪽의 두 마스크는 빛을 쓰는 방식이 다릅니다. 왼쪽 DUV(ArF) 마스크는 빛이 통과하고 오른쪽 EUV 마스크는 빛을 반사하는데, ==펠리클의 구조와 소재는 이 차이에서 갈립니다==.',
          at: 'euvMemE', view: 'fronts', emph: 'fronts', data: 'fronts' },
        { lv: '23', t: '뒤쪽에는 EUV 막의 소재를 고르는 원소 비교대와, 출력이 더 높은 차세대 노광기용 마스크가 있습니다. 공중에 떠 있는 두 시편은 막을 크게 확대한 모습입니다.',
          at: 'nxtE', data: 'stations' }
      ],
      terms: [
        ['포토마스크', '회로 패턴을 새긴 원판. 노광기가 빛으로 이 패턴을 웨이퍼에 줄여 옮깁니다.'],
        ['펠리클', '마스크의 패턴 면 위 몇 mm 높이에 씌우는 얇은 막과 그 프레임. 먼지가 패턴 면에 닿지 못하게 합니다.'],
        ['노광기', '마스크의 패턴을 웨이퍼의 감광막에 줄여 찍는 장비. 마스크와 웨이퍼를 함께 움직이며 찍는 방식이어서 스캐너라고도 부릅니다.']
      ],
      more: [
        { lv: '12', t: '펠리클(pellicle)은 얇은 막을 뜻하는 라틴어 pellicula에서 온 말입니다. 마스크를 덮는 펠리클은 1970년대 후반에 등장했으며, IBM이 1977년에 출원한 특허가 첫 펠리클 특허로 꼽힙니다.' },
        '펠리클의 치수와 성능 항목은 업계 표준(SEMI P5)으로 정리되어 있습니다.'
      ],
      src: ['ibm', 'semiP5', 'lev05'] },

    // ---------- 정의와 원리 ----------
    { id: 'principle', short: '펠리클의 원리', group: G[1], name: '펠리클은 먼지를 초점 밖으로 밀어내 웨이퍼에 찍히지 않게 합니다',
      brief: '노광기는 마스크의 패턴 면에 정확히 초점을 맞춥니다. 펠리클은 그 초점면에서 몇 mm 떨어진 곳에서 먼지를 받아 내어, 먼지가 패턴처럼 찍히지 않게 합니다.',
      io: null,
      note: '먼지는 보이도록 크게 그렸습니다(실제로는 수십 µm 이하). 빛의 원뿔은 실제 각도로 그렸습니다.',
      dir: 'principle', ph: 'bare', emph: 'duv', view: 'duv', place: 'duvMask',
      beats: [
        { lv: '1', t: '노광기는 마스크의 패턴 면에 초점을 맞춥니다. 그래서 패턴 면에 떨어진 먼지는 패턴과 함께 선명하게 찍히고, ==모든 샷의 같은 자리에 결함==을 남깁니다.',
          at: 'p1', view: 'duvP1', ph: 'fall1', pic: 'wafer', pb: 1, look: [['패턴 면 위의 먼지', 'p1E', 'n', 'is-bad', 1.4]] },
        { lv: '1', t: '펠리클을 씌우면 먼지는 패턴 면에서 약 6 mm 떨어진 막 위에 떨어집니다. ==초점에서 벗어난 먼지는 흐려져 찍히지 않습니다==.',
          at: 'p2', view: 'duvBoth', ph: 'compare', pic: 'wafer', pb: 2,
          look: [['초점면 위: 찍힘', 'p1E', 'n', 'is-bad'], ['초점 밖: 찍히지 않음', 'p2', 'n', 'is-gold']] },
        { lv: '23', t: 'DUV 노광기에서 빛은 마스크의 석영 기판을 지나 크롬 패턴 사이로 나옵니다. 투영 렌즈는 ==패턴 면에 초점을 맞춰== 패턴을 4분의 1로 줄여 웨이퍼에 옮깁니다.',
          at: 'duvBeamTop', ph: 'bare', look: [['패턴 면 (초점면)', 'duvPat', 's'], ['노광 빛 (193 nm)', 'duvBeamTop', 'w', 'is-att']] },
        { lv: '3', t: '노광기의 초점 심도는 1 µm도 되지 않습니다. 그래서 초점면에서 몇 mm 떨어진 물체는 상을 맺지 못하고 ==크게 흐려집니다==.',
          at: 'duvPat', ph: 'bare', look: [['초점 심도: 1 µm 미만', 'duvPat', 's', 'is-att']] },
        { lv: '23', t: '패턴 면에 먼지가 떨어지면 먼지도 초점면에 있게 됩니다. 먼지는 패턴처럼 선명하게 찍히고, ==모든 샷의 같은 자리에 같은 결함==이 되풀이됩니다.',
          at: 'p1', view: 'duvP1', ph: 'fall1', pic: 'wafer', pb: 1, look: [['패턴 면 위의 먼지', 'p1E', 'n', 'is-bad', 1.4]] },
        { lv: '3', t: '웨이퍼에 떨어진 먼지는 그 자리의 칩 하나를 망칩니다. 마스크의 먼지는 ==찍는 샷마다 되풀이되어== **반복 결함**이 됩니다.',
          at: 'p1', view: 'duvP1', ph: 'fall1', pic: 'wafer', pb: 1, look: [['반복 결함', 'p1E', 'n', 'is-bad']] },
        { lv: '23', t: '펠리클을 씌우면 패턴 면은 막으로 덮입니다. 막은 프레임 위, ==패턴 면에서 약 6 mm 높이==에 있습니다.',
          at: 'duvMemE', ph: 'mount', look: [['펠리클 막', 'duvMemN', 'n', '', 2.6], ['프레임', 'duvFrameW', 'w', '', 2.6]] },
        { lv: '3', t: '펠리클이 막는 것은 씌운 뒤에 떨어지는 먼지입니다. 씌우기 전부터 패턴 면에 있던 결함은 그대로 남으므로, ==마스크는 세정과 검사를 마친 다음에 펠리클을 씌웁니다==.',
          at: 'p1', view: 'duvP1', ph: 'sealed', look: [['씌우기 전부터 있던 결함', 'p1E', 'n', 'is-bad', 0.6]] },
        { lv: '23', t: '이제 먼지는 막 위에 떨어집니다. 패턴 한 점에서 나온 빛은 원뿔처럼 퍼져 막에 닿을 때 지름이 약 4.5 mm이므로, ==먼지는 그 빛의 아주 작은 부분만 가립니다==.',
          at: 'p2', view: 'duvP2', ph: 'fall2', deep: 'defocus',
          look: [['막 위의 먼지', 'p2', 'n', 'is-bad', 1.4], ['패턴 한 점의 빛', 'cone2W', 'w', 'is-att', 1.8]] },
        { lv: '23', t: '같은 먼지라도 패턴 면 위에서는 결함이 되고, 막 위에서는 빛을 조금 줄일 뿐입니다. ==먼지를 초점 밖으로 밀어내는 것==이 펠리클의 원리입니다.',
          at: 'p2', view: 'duvBoth', ph: 'compare', pic: 'wafer', pb: 2,
          look: [['초점면 위: 찍힘', 'p1E', 'n', 'is-bad'], ['초점 밖: 찍히지 않음', 'p2', 'n', 'is-gold']] },
        { lv: '3', t: '펠리클은 패턴 면에만 씌웁니다. 마스크의 뒷면은 6.35 mm 두께의 석영 기판만큼 패턴 면에서 떨어져 있어, ==뒷면의 먼지는 이미 초점 밖==에 있습니다.',
          at: 'duvBeamLow', view: 'duv', ph: 'back', pic: 'back', look: [['마스크의 뒷면 (모델에서는 아래쪽)', 'duvBeamLow', 's', 'is-att']] },
        { lv: '23', t: '대신 노광하는 빛은 모두 막을 지나야 합니다. 그래서 막은 ==노광 빛을 거의 다 통과시켜야== 하고, 수많은 노광에도 변하지 않아야 합니다.',
          at: 'duvMemE', ph: 'path', look: [['막을 지나는 노광 빛', 'duvBeamTop', 'e', 'is-att']] }
      ],
      terms: [
        ['초점면', '투영 렌즈가 웨이퍼에 선명하게 맺는 마스크 쪽 면. 패턴 면이 초점면입니다.'],
        ['반복 결함', '마스크의 결함이 모든 샷의 같은 자리에 되풀이해 찍힌 결함. 한 장의 마스크로 수많은 웨이퍼를 찍으므로 피해가 큽니다.'],
        ['투영 렌즈', '마스크의 패턴을 웨이퍼에 줄여 맺는 렌즈. ArF와 EUV 노광기는 4배로 줄입니다(High-NA EUV는 한 방향만 8배).']
      ],
      more: [
        '레빈슨의 교과서는 막이 패턴 면에서 6.3 mm 위에 있을 때 지름 90 µm보다 작은 먼지는 공정 여유를 크게 줄이지 않는다고 설명합니다. 첫 펠리클 특허(IBM, 1978년 등록)는 약 6 mm 높이에서 50 µm 정도까지의 먼지를 막는다고 적었습니다.',
        { lv: '12', t: '펠리클은 패턴 면에만 씌웁니다. DUV 마스크의 뒷면은 6.35 mm 두께의 석영 기판만큼 패턴 면에서 떨어져 있어, 뒷면의 먼지는 이미 초점 밖에 있습니다.' },
        { lv: '12', t: '펠리클이 막는 것은 노광 중에 떨어지는 먼지입니다. 펠리클을 씌우기 전에 마스크에 있던 결함은 그대로 남으므로, 마스크는 세정과 검사를 마친 뒤 펠리클을 씌웁니다.' }
      ],
      src: ['lev05', 'ibm', 'brouns17'] },

    // ---------- DUV와 EUV 펠리클의 구조 ----------
    { id: 'duv', short: 'DUV 펠리클', group: G[2], name: 'DUV 펠리클은 프레임, 접착제, 불소 수지 막으로 이루어집니다',
      brief: 'ArF(193 nm) 노광에 쓰는 펠리클입니다. 구조는 단순하지만 부분마다 재료와 치수가 정해져 있고, 막의 두께는 빛의 간섭을 이용해 nm 단위로 맞춥니다.',
      io: null,
      note: '높이와 두께는 늘려 그렸고, 막의 무지개색은 얇은 막의 간섭을 나타낸 것입니다. 헤이즈 결정은 보이도록 크게 그렸습니다.',
      dir: 'duv', ph: 'explode', emph: 'duv', view: 'duvX', place: 'duv',
      beats: [
        { lv: '1', t: 'DUV 펠리클은 알루미늄 프레임 위에 얇은 막을 붙이고, 그 프레임을 마스크에 접착한 것입니다.',
          at: 'dxE', ph: 'explode', data: 'duvParts' },
        { lv: '1', t: '막은 수백 nm 두께의 불소 수지 필름입니다. 193 nm 노광 빛을 ==99% 넘게 통과시켜==, 먼지는 막으면서 빛은 거의 잃지 않습니다.',
          at: 'duvMemE', view: 'duvPel', ph: 'mem' },
        { lv: '23', t: 'DUV 펠리클을 분해하면 아래에서부터 마스크 접착제, 프레임, 막 접착제, 막의 네 부분으로 나뉩니다.',
          at: 'dxE', ph: 'explode', data: 'duvParts' },
        { lv: '23', t: '**프레임**은 양극산화한 알루미늄 틀입니다. 한 특허의 예는 149 × 122 mm에 높이 5.8 mm이며, ==프레임의 높이가 막과 패턴 면 사이의 거리를 정합니다==.',
          at: 'duvFrameE', view: 'duvPel', ph: 'frame' },
        { lv: '3', t: '프레임의 높이는 5~10 mm 범위에서 정하며, 마스크 기판의 두께와 같은 6.35 mm가 흔합니다.',
          at: 'duvFrameE', view: 'duvPel', ph: 'frame', look: [['5~10 mm, 흔히 6.35 mm', 'duvFrameW', 'w', 'is-att']] },
        { lv: '23', t: '**막**은 비정질 불소 수지로 만든 수백 nm 두께의 필름입니다. 193 nm 빛을 ==99% 넘게 통과시키도록== 두께를 맞춥니다.',
          at: 'duvMemE', view: 'duvPel', ph: 'mem', deep: 'film' },
        { lv: '3', t: 'g선과 i선 노광에서는 질산셀룰로스 막(약 0.87 µm)을 썼습니다. 노광 파장이 짧아지면서 막의 소재가 불소 수지로 바뀌었습니다.',
          at: 'duvMemE', view: 'duvPel', ph: 'mem', look: [['예전: 질산셀룰로스 약 0.87 µm', 'duvMemN', 'n']] },
        { lv: '23', t: '아래쪽 **마스크 접착제**는 펠리클을 마스크에 붙이고, 위쪽 접착제는 막을 프레임에 붙입니다. 붙일 때 생기는 힘이 마스크를 휘게 하면 ==패턴의 위치가 틀어지므로== 접착제와 프레임의 평탄도를 관리합니다.',
          at: 'duvAdhE', ph: 'adh', data: 'duvParts' },
        { lv: '3', t: '펠리클을 붙인 뒤 패턴의 위치가 100 nm쯤 달라진 측정 예가 있습니다. 마스크 제작사는 대개 펠리클을 붙이기 전에 위치를 재므로 ==이 변화를 놓치기 쉽습니다==.',
          at: 'duvPat', view: 'duv', ph: 'adh', look: [['장착 뒤 위치 변화: 약 100 nm (측정 예)', 'duvPat', 's', 'is-bad']] },
        { lv: '23', t: '프레임 옆면에는 펠리클 안팎의 기압을 맞추는 작은 **통기 구멍**이 있습니다. 구멍을 필터로 덮어 ==공기는 드나들고 먼지는 막습니다==.',
          at: 'duvVent', view: 'duvVent', ph: 'vent', look: [['필터', 'duvVent', 's', 'is-att']] },
        { lv: '3', t: '통기 구멍은 아주 작게 뚫거나 길을 꺾어 내어, 먼지가 곧바로 들어오지 못하게 합니다.',
          at: 'duvVent', view: 'duvVent', ph: 'vent', look: [['공기만 드나드는 길', 'duvVent', 'n', 'is-att']] },
        { lv: '23', t: '프레임 안쪽 벽에 점착성 물질을 바르기도 합니다. 펠리클 안에서 떠다니던 입자가 벽에 붙잡혀 패턴 면에 내려앉지 못합니다.',
          at: 'duvCoatE', view: 'duvCoat', ph: 'coat', look: [['점착성 안쪽 벽', 'duvCoatE', 'n', 'is-gold', 0.6]] },
        { lv: '3', t: '점착층이 모든 펠리클에 있는 것은 아닙니다. 양극산화한 표면은 부스러져 먼지를 낼 수 있어, 프레임을 니켈이나 크롬으로 도금하자고 한 특허도 있습니다.',
          at: 'duvFrameE', view: 'duvPel', ph: 'frame', look: [['도금한 프레임 (특허의 예)', 'duvFrameW', 'w']] },
        { lv: '23', t: '오래 쓴 마스크에는 펠리클 안쪽 패턴 면에 **헤이즈**(haze)라는 결정이 자랍니다. 세정에서 남은 이온과 프레임·접착제에서 나온 성분이 노광 빛을 받아 ==황산암모늄 같은 결정==으로 쌓인 것입니다.',
          at: 'hazeE', view: 'duvHaze', ph: 'haze' },
        { lv: '3', t: '헤이즈를 만드는 이온은 세정 약품의 잔여물뿐 아니라 프레임과 접착제, 주변 공기에서도 옵니다. 그래서 펠리클의 재료는 ==기체를 적게 내놓는 것==으로 고릅니다.',
          at: 'duvFrameE', view: 'duvPel', ph: 'haze', look: [['프레임과 접착제', 'duvFrameW', 'w', 'is-att']] },
        { lv: '23', t: 'ArF 빛은 막의 고분자를 조금씩 분해해 막을 얇게 만듭니다. 막이 상하거나 헤이즈가 자라면 펠리클을 떼어 내고, 마스크를 세정한 뒤 새 펠리클을 붙입니다.',
          at: 'duvMemE', view: 'duvPel', ph: 'life' },
        { lv: '3', t: '막의 수명은 쌓인 노광량으로 따집니다. 한 특허는 ArF 빛을 40 kJ/cm² 넘게 쬔 뒤에야 투과율이 99.7%에서 98.0%로 떨어진다고 적었습니다.',
          at: 'duvMemE', view: 'duvPel', ph: 'life', pic: 'dose' },
        { lv: '3', t: 'DUV 펠리클은 미쓰이화학(1984년부터)과 신에쓰화학 같은 일본 업체, 에프에스티와 에스앤에스텍 같은 한국 업체가 만듭니다(2023년 기준).',
          at: 'duvE', view: 'duv', ph: 'life' }
      ],
      terms: [
        ['양극산화', '알루미늄 표면에 단단한 산화막을 입히는 처리. 프레임은 빛을 반사하지 않도록 검게 처리하는 경우가 많습니다.'],
        ['비정질 불소 수지', '결정이 없는 불소계 고분자. 자외선을 잘 통과시키고 빛에 비교적 강해 ArF 펠리클 막에 씁니다(예: CYTOP, Teflon AF).'],
        ['헤이즈', '노광을 거듭하면서 마스크 표면에 자라는 미세한 결정. 황산암모늄이 대표적이며, 자라면 결함처럼 찍힙니다.']
      ],
      more: [
        '프레임 높이는 5~10 mm 범위이며 6.35 mm가 흔합니다. 막의 두께는 투과율이 가장 높아지는 값으로 정하는데, 예전에는 830 nm 안팎을 썼고 더 얇은 막도 있습니다(더 깊이 보기).',
        { lv: '12', t: 'g선·i선 노광에서는 질산셀룰로스 막(약 0.87 µm)을 썼고, 자외선 파장이 짧아지면서 불소 수지 막으로 바뀌었습니다.' },
        { lv: '12', t: '막의 수명 예: 한 특허(미쓰이화학)는 ArF 빛을 40 kJ/cm² 이상 쬔 뒤에야 투과율이 99.7%에서 98.0%로 떨어진다고 적고 있습니다.' },
        '펠리클을 붙인 뒤 패턴 위치가 바뀌는 문제는 레빈슨의 교과서에도 소개되어 있으며, 부드러운 접착제와 평평한 프레임이 변형을 줄입니다.',
        { lv: '12', t: '헤이즈의 원인이 되는 이온은 세정 약품의 잔여물뿐 아니라 프레임과 접착제, 주변 공기에서도 옵니다. 그래서 펠리클 재료는 기체를 적게 내놓는 것을 고릅니다.' },
        { lv: '12', t: 'DUV 펠리클은 미쓰이화학(1984년부터), 신에쓰화학 같은 일본 업체와 에프에스티, 에스앤에스텍 같은 한국 업체가 만듭니다(2023년 기준).' }
      ],
      src: ['ep1843201', 'us8815476', 'us5419972', 'spie3748', 'haze', 'lev05', 'theelec23'] },

    { id: 'euvNeed', short: 'EUV의 조건', group: G[2], name: 'EUV 빛은 막을 두 번 지나고, 막은 진공 속에서 열을 견뎌야 합니다',
      brief: 'EUV(13.5 nm) 노광기는 마스크도 거울이고 내부도 진공에 가깝습니다. 그래서 같은 먼지 막이라도 EUV 펠리클은 DUV 펠리클과 전혀 다른 조건을 견뎌야 합니다.',
      io: null,
      note: '빛의 색은 표시용입니다(EUV는 눈에 보이지 않습니다). 막이 부푸는 정도와 수소 라디칼은 크게 과장해 그렸습니다.',
      dir: 'euvNeed', ph: 'mirror', emph: 'euv', view: 'euv', place: 'euvMask',
      beats: [
        { lv: '1', t: 'EUV 마스크는 빛을 반사하는 거울이어서, 빛은 펠리클 막을 ==들어갈 때와 나올 때 두 번== 지납니다. 한 번에 90%를 통과시키는 막이라도 두 번 지나면 81%만 남습니다.',
          at: 'eb1', view: 'euvBeam', ph: 'pass', data: 'pass', pic: 'passes' },
        { lv: '1', t: 'EUV는 거의 모든 물질에 흡수되므로 막은 수십 nm로 얇아야 합니다. 흡수한 빛은 열이 되는데, 진공에 가까운 노광기 안에서 ==막은 적외선을 내보내야만 식습니다==.',
          at: 'euvMemC', view: 'euvPel', ph: 'heat', data: 'heatE' },
        { lv: '23', t: 'EUV 마스크는 빛을 반사하는 거울입니다. 몰리브덴과 실리콘을 40~50쌍 쌓은 **다층 박막** 위에 흡수체 패턴이 있고, 빛은 ==약 6° 기울어져 들어왔다가 반사되어 나갑니다==.',
          at: 'euvBeamOut', ph: 'mirror', look: [['Mo/Si 다층 박막', 'euvMlW', 'w']] },
        { lv: '3', t: 'EUV는 노광기의 거울 하나를 지날 때마다 약 30%를 잃습니다. 웨이퍼에 닿는 빛이 이미 적으므로, ==막이 가져가는 몇 %도 큰 손실==입니다.',
          at: 'euvBeamIn', ph: 'mirror', look: [['거울 한 장마다 약 30% 손실', 'euvMlW', 'w', 'is-att']] },
        { lv: '23', t: '펠리클을 씌우면 빛은 막을 두 번 지납니다. 마스크로 들어갈 때 한 번, 반사되어 나올 때 한 번입니다.',
          at: 'euvPassE', ph: 'mount' },
        { lv: '23', t: '막이 한 번에 90%를 통과시키면 두 번 지난 뒤에는 0.9 × 0.9 = 81%가 남습니다. ==막이 가져간 빛만큼 노광이 느려져== 생산성이 떨어집니다.',
          at: 'eb1', view: 'euvBeam', ph: 'pass', data: 'pass', pic: 'passes' },
        { lv: '3', t: '초기의 막은 투과율이 더 낮았습니다. 한 번에 85%를 통과시키는 막은 두 번 지나면 72%만 남기며, 초기 펠리클이 ==처리량을 11~20% 줄인다==는 분석이 있었습니다.',
          at: 'eb2', view: 'euvBeam', ph: 'pass', data: 'pass', pic: 'passes', pb: 1 },
        { lv: '23', t: 'EUV는 거의 모든 물질에 강하게 흡수됩니다. 90%를 통과시키려면 막이 ==수십 nm 두께==여야 하고, 이 막이 110 × 144 mm 넓이를 받침 없이 버텨야 합니다.',
          at: 'euvMemE', view: 'euvPel', ph: 'thin', look: [['110 × 144 mm, 두께 수십 nm', 'euvMemS', 's', 'is-att']] },
        { lv: '3', t: '막은 자리마다 고르게 빛을 통과시켜야 합니다. 투과율이 자리마다 다르면 웨이퍼에 찍히는 패턴의 크기가 달라지므로, ==막 전체에서 차이가 0.4% 이내==여야 합니다.',
          at: 'euvMemE', view: 'euvPel', ph: 'thin', pic: 'specs', pb: 1 },
        { lv: '3', t: '막이 EUV를 반사해서도 안 됩니다. 반사율은 0.04% 미만이어야 하며, 2021년에 소개된 시제품은 0.005% 미만이었습니다.',
          at: 'euvMemE', view: 'euvPel', ph: 'thin', pic: 'specs', pb: 2 },
        { lv: '23', t: '막이 흡수한 빛은 열이 됩니다. 노광기 안은 진공에 가까워 기체가 열을 식혀 주지 못하므로, ==막은 적외선을 내보내야만 식습니다==.',
          at: 'euvMemC', view: 'euvPel', ph: 'heat', deep: 'heat', data: 'heatE' },
        { lv: '3', t: 'ASML은 막이 받는 열을 125 W 광원에서 cm²당 최대 약 2.8 W, 250 W에서 약 5 W로 제시했습니다(2016년 보도).',
          at: 'euvMemC', view: 'euvPel', ph: 'heat', data: 'heatE', look: [['125 W에서 약 2.8 W/cm²', 'euvMemS', 's', 'is-gold']] },
        { lv: '23', t: '노광기 안에는 거울을 깨끗하게 지키려고 낮은 압력의 수소를 흘립니다. EUV 빛이 이 수소를 쪼개 만든 **수소 라디칼**은 ==막의 표면을 조금씩 깎아 냅니다==.',
          at: 'euvMemC', view: 'euvPel', ph: 'hydrogen', look: [['수소 라디칼', 'hCloud', 'n', 'is-att', 0.8]] },
        { lv: '23', t: '마스크를 노광기에 넣고 빼는 동안 주변 압력이 바뀌면 막이 부풀었다가 가라앉습니다. 막은 이때 찢어지지 않아야 하고, 처짐도 정해진 범위 안에 있어야 합니다.',
          at: 'euvMemE', view: 'euvSide', ph: 'bulge' },
        { lv: '3', t: '기준은 압력 차 2 Pa에서 처짐 0.5 mm 미만입니다. 막을 만들 때 넣어 둔 당기는 힘이 처짐을 줄여 주므로, 넓은 막을 만들려면 이 힘을 맞추는 일이 꼭 필요합니다.',
          at: 'euvMemE', view: 'euvSide', ph: 'bulge', pic: 'specs', pb: 3 },
        { lv: '23', t: '정리하면 EUV 막은 ==높은 투과율, 내열성, 수소 내성, 기계적 강도==를 수십 nm 두께에서 함께 갖춰야 합니다.',
          at: 'euvMemE', view: 'euvPel', ph: 'need', pic: 'criteria' },
        { lv: '3', t: 'ASML은 2004년에 EUV 펠리클 연구를 시작해 2016년에 첫 제품을 내놓았습니다. EUV 양산은 2018년에 먼저 시작되어, ==초기에는 펠리클 없이 생산한 공장==도 있었습니다.',
          at: 'euvE', view: 'euv', ph: 'mirror', look: [['2018년: 펠리클 없이 양산 시작', 'euvMemN', 'n', 'is-att']] }
      ],
      terms: [
        ['다층 박막 거울', '몰리브덴과 실리콘을 수 nm 두께로 번갈아 쌓은 거울. 각 층에서 반사된 EUV가 보강 간섭해 약 70%를 반사합니다.'],
        ['수소 라디칼', '수소 분자가 쪼개져 생긴 반응성이 큰 수소 원자. 거울의 오염을 지우지만 펠리클 막도 깎습니다.'],
        ['열 복사', '물체가 온도에 따라 적외선 같은 빛으로 열을 내보내는 것. 진공에서는 거의 유일한 냉각 방법입니다.']
      ],
      more: [
        { lv: '12', t: 'ASML이 제시한 막의 조건(2017~2021년): 한 번 통과 투과율 90% 이상, 막 전체의 투과율 차이 0.4% 이내(새 시제품은 0.2%), EUV 반사율 0.04% 미만(새 시제품은 0.005% 미만), 압력 차 2 Pa에서 처짐 0.5 mm 미만.' },
        'ASML은 125 W 광원에서 막이 받는 열 부하를 최대 cm²당 약 2.8 W, 250 W에서 약 5 W로 제시했습니다(2016년 보도). ASML은 막의 온도가 진공에서 최대 500 °C까지 오른다고 설명합니다(2022년).',
        'EUV는 파장이 짧아 더 작은 먼지도 문제가 됩니다. 막 위의 먼지는 약 10 µm보다 크면 찍힐 수 있다는 연구가 있습니다(더 깊이 보기 ‘얼마나 큰 먼지가 찍히나’).',
        'ASML은 2004년에 EUV 펠리클 연구를 시작해 2016년에 첫 제품을 내놓았습니다. 막이 반사하는 DUV 빛은 노광기 광학계의 필터(DGL-m)로 걸러 냅니다.'
      ],
      src: ['brouns17', 'se16', 'se21', 'asml22', 'mdpi25', 'kimSK23'] },

    { id: 'euv', short: 'EUV 펠리클', group: G[2], name: 'EUV 펠리클은 초박막을 프레임에 얹어 스터드에 걸어 고정합니다',
      brief: 'EUV 펠리클도 막과 프레임으로 이루어지지만, 막이 훨씬 얇고 마스크에 접착하지 않습니다. 필요할 때 떼었다가 다시 붙일 수 있게 만든 것이 DUV 펠리클과 가장 다른 점입니다.',
      io: null,
      note: '스터드의 위치와 프레임의 바깥 크기는 공개된 자료가 없어 그림에 맞게 정했습니다. 높이와 틈은 늘려 그렸습니다.',
      dir: 'euv', ph: 'explode', emph: 'euv', view: 'euvX', place: 'euv',
      beats: [
        { lv: '1', t: 'EUV 펠리클은 수십 nm 두께의 막을 프레임에 얹어, 마스크에 붙인 스터드에 클립으로 겁니다. 접착하지 않으므로 ==떼었다가 다시 붙일 수 있습니다==.',
          at: 'exE', ph: 'explode', data: 'euvParts' },
        { lv: '3', t: 'EUV 펠리클은 마스크가 운반되고, 보관되고, 진공으로 들어가 노광되는 모든 단계에서 패턴 면을 지킵니다.',
          at: 'euvMemE', view: 'euv', ph: 'rest' },
        { lv: '23', t: 'EUV 펠리클을 분해하면 막과 그 테두리, 금속 프레임, 그리고 마스크에 붙어 있는 네 개의 스터드로 나뉩니다.',
          at: 'exE', ph: 'explode', data: 'euvParts' },
        { lv: '23', t: '실리콘 기반 막은 실리콘 웨이퍼 위에 얇은 층을 쌓은 뒤 가운데의 실리콘을 뒤쪽에서 식각해 만듭니다. 남은 실리콘이 테두리가 되고, ==가운데는 받침 없이 떠 있는 막==이 됩니다.',
          at: 'euvMemE', view: 'euvPel', ph: 'border' },
        { lv: '23', t: '프레임은 마스크에 붙인 **스터드**에 클립으로 걸어 고정합니다. 막과 마스크 사이에 접착제가 없어 ==떼었다가 다시 붙일 수 있습니다==.',
          at: 'euvStudE', view: 'euvStud', ph: 'off' },
        { lv: '3', t: '스터드는 펠리클과 마스크가 닿는 유일한 부분입니다. 전용 장비가 스터드 네 개를 마스크 앞면에 접착하고, 다른 장비가 펠리클을 걸거나 떼어 내며, 스터드는 열을 가해 떼어 냅니다.',
          at: 'euvStudE', view: 'euvStud', ph: 'off', pic: 'mdr' },
        { lv: '3', t: '프레임은 스프링이 든 고정부 네 개로 스터드에 걸립니다. 고정부가 힘을 받아 내므로 ==프레임이 마스크를 당기거나 밀지 않습니다==.',
          at: 'euvStudE', view: 'euvStud', ph: 'off', look: [['스프링이 든 고정부', 'euvStudE', 'n', 'is-att']] },
        { lv: '3', t: '2017년의 보고에서 스터드와 펠리클이 오버레이에 주는 영향은 0.17 nm 이하였고, 떼었다가 다시 붙여도 위치는 60 pm 안에서 되풀이되었습니다.',
          at: 'euvMemE', view: 'euvPel', ph: 'rest', look: [['오버레이 영향 0.17 nm 이하', 'euvMemS', 's', 'is-att']] },
        { lv: '23', t: '떼어 내는 이유 중 하나는 검사입니다. 마스크 검사 장비는 주로 DUV 빛을 쓰는데, 실리콘 기반 막은 이 빛을 거의 통과시키지 않아 펠리클을 떼고 검사합니다.',
          at: 'euvMemE', view: 'euvPel', ph: 'inspect' },
        { lv: '3', t: '노광과 같은 13.5 nm 빛을 쓰는 검사 장비도 있습니다. 이런 장비는 ==펠리클을 씌운 채로== 마스크를 볼 수 있습니다.',
          at: 'euvMemE', view: 'euvPel', ph: 'rest', look: [['13.5 nm 빛으로 검사', 'euvMemN', 'n', 'is-att']] },
        { lv: '23', t: '프레임과 마스크 사이에는 약 0.2 mm의 틈이 있습니다. 이 틈으로 펠리클 안팎의 압력이 같아지고, ==틈이 좁아 먼지는 들어오기 어렵습니다==.',
          at: 'euvGapE', view: 'euvGap', ph: 'gap', look: [['약 0.2 mm의 틈', 'euvGapE', 's', 'is-att']] },
        { lv: '3', t: '시험에서 이 틈으로 먼지가 들어온 흔적은 없었습니다. 틈 대신 필터를 단 닫힌 구조도 다음 설계로 제안되었습니다.',
          at: 'euvGapE', view: 'euvGap', ph: 'gap', look: [['먼지의 이동: 관찰되지 않음', 'euvGapE', 'n', 'is-gold']] },
        { lv: '23', t: '막의 소재는 광원 출력이 오르면서 바뀌어 왔습니다. 처음에는 폴리실리콘, 다음은 금속 실리사이드였고, ==탄소 나노튜브(CNT)가 그 뒤를 잇고 있습니다==.',
          at: 'euvMemE', view: 'euvPel', ph: 'mats', data: 'gens', pic: 'gens' },
        { lv: '3', t: '2017년의 목표는 펠리클 하나로 웨이퍼 1만 장을 노광하는 것이었습니다. 7,000장을 노광한 뒤에도 68 nm보다 큰 결함은 마스크에 새로 생기지 않았습니다.',
          at: 'euvMemE', view: 'euv', ph: 'rest', look: [['목표: 웨이퍼 1만 장', 'euvMemN', 'n', 'is-att']] },
        { lv: '3', t: '미쓰이화학은 ASML의 기술을 받아 2021년 5월부터 EUV 펠리클을 상업 생산하고 있습니다. 연구 개발은 ASML이 계속 맡습니다.',
          at: 'euvE', view: 'euv', ph: 'rest' }
      ],
      terms: [
        ['스터드', '마스크 앞면에 붙이는 작은 금속 기둥. 펠리클 프레임의 클립이 여기에 걸립니다.'],
        ['자유 지지 막', '아래에 받침 없이 테두리에만 붙어 떠 있는 막(free-standing membrane).'],
        ['막과 패턴 면 사이의 거리', 'EUV 펠리클은 약 2.5 mm로, DUV 펠리클(약 6 mm)의 절반이 되지 않습니다.']
      ],
      more: [
        { lv: '12', t: 'ASML의 NXE 노광기용 펠리클은 마스크 앞면에 붙인 네 개의 스터드에 스프링 클립으로 고정하며, 전용 장비로 붙이고 뗍니다. 다시 붙였을 때 위치 재현성은 60 pm 이내, 오버레이에 주는 영향은 0.17 nm 이하로 보고되었습니다(2017년).' },
        { lv: '12', t: '2017년 ASML의 목표는 펠리클 하나로 웨이퍼 1만 장을 노광하는 것이었고, 7,000장을 노광한 뒤에도 68 nm보다 큰 결함이 새로 생기지 않았다고 보고했습니다.' },
        { lv: '12', t: 'ASML은 2016년에 첫 펠리클을 내놓았고, 미쓰이화학이 ASML의 기술로 2021년 5월부터 상업 생산을 하고 있습니다.' },
        { lv: '12', t: 'CNT 막은 실리콘을 식각하는 방식이 아니라, 따로 만든 나노튜브 막을 프레임에 옮겨 붙이는 방식으로 만듭니다.' }
      ],
      src: ['brouns17', 'mc21', 'asml22', 'se21'] },

    // ---------- 막의 소재 ----------
    { id: 'bench', short: '소재 선정', group: G[3], name: 'EUV를 잘 통과시키는 원소는 몇 개뿐입니다',
      brief: 'EUV 막의 소재를 고르는 첫 기준은 투과율입니다. 같은 두께라도 원소마다 흡수하는 정도가 크게 달라서, 후보는 주기율표에서 몇 개로 좁혀집니다.',
      io: null,
      note: '투과율은 CXRO의 원자 산란 인자 표로 계산한 50 nm 막의 값입니다(밀도는 덩어리 상태의 값). 막의 색은 표시용입니다.',
      dir: 'bench', ph: 'all', emph: 'bench', view: 'bench', place: 'bench',
      beats: [
        { lv: '1', t: '여덟 원소로 같은 50 nm 두께의 막을 만들어 EUV를 비추면, 실리콘은 약 92%, 탄소는 약 73%를 통과시키지만 알루미늄은 25%뿐입니다. ==막으로 쓸 만큼 투명한 원소는 몇 개뿐==입니다.',
          at: 'benchE', ph: 'clear', data: 'bench' },
        { lv: '23', t: '여덟 원소로 같은 50 nm 두께의 막을 만들어 EUV를 비추면 이렇습니다. 막 아래 빛기둥의 밝기가 ==막이 통과시키는 비율==입니다.',
          at: 'benchE', ph: 'all', data: 'bench' },
        { lv: '23', t: '실리콘, 지르코늄, 붕소, 몰리브덴, 탄소는 70% 넘게 통과시킵니다. 루테늄, 알루미늄, 탄탈럼은 절반 넘게 흡수합니다.',
          at: 'benchE', ph: 'clear', data: 'bench' },
        { lv: '3', t: '베릴륨은 같은 두께에서 93%로 실리콘보다도 투명합니다. 하지만 독성이 있어 공정에서 다루기 어렵습니다.',
          at: 'benchE', ph: 'clear', data: 'bench', pic: 'tlist' },
        { lv: '23', t: '실리콘이 가장 투명한 이유는 **흡수 끝**에 있습니다. 실리콘이 빛을 강하게 흡수하기 시작하는 에너지는 99.8 eV인데, EUV(91.8 eV)는 ==그 바로 아래에 있어서== 거의 흡수되지 않습니다.',
          at: 'tile0', view: 'benchSi', ph: 'si', data: 'bench', pic: 'edge', pb: 0, deep: 'edge' },
        { lv: '23', t: '하지만 투과율만으로는 부족합니다. 실리콘으로 만든 첫 세대 막은 투과율 83~88%로 약 250 W 광원까지 쓰였고, 출력이 더 오르자 ==열을 견디고 내보내는 능력==이 한계가 되었습니다.',
          at: 'tile0', view: 'benchSi', ph: 'si', data: 'bench' },
        { lv: '3', t: '첫 세대 막은 약 50 nm의 폴리실리콘을 질화실리콘 capping layer로 감싸고, 열을 내보내는 층을 더한 구조였습니다.',
          at: 'tile0', view: 'benchSi', ph: 'si', data: 'bench', pic: 'gen1' },
        { lv: '3', t: '질화실리콘만으로 더 얇게(16~20 nm) 만든 막도 있었습니다. 투과율은 약 87%였지만 열을 거의 내보내지 못해 ==약 80 W에서 한계==에 닿았습니다.',
          at: 'benchE', view: 'bench', ph: 'si', data: 'bench', pic: 'atten' },
        { lv: '23', t: '그래서 두 방향으로 개선했습니다. 실리콘에 몰리브덴이나 지르코늄 같은 금속을 더한 **금속 실리사이드**와, 탄소로 된 **탄소 나노튜브**(CNT)입니다.',
          at: 'benchE', ph: 'families', data: 'bench' },
        { lv: '3', t: '화합물도 같은 방법으로 계산합니다. 빛이 37%로 줄어드는 두께는 ZrSi₂가 약 340 nm, MoSi₂가 약 250 nm이지만 질화실리콘은 약 125 nm, 산화실리콘은 약 100 nm여서, ==질소나 산소가 든 층은 얇게 써야 합니다==.',
          at: 'benchE', ph: 'families', data: 'bench', pic: 'atten' }
      ],
      terms: [
        ['투과율', '막에 들어온 빛 가운데 막을 지나 나오는 빛의 비율.'],
        ['흡수 끝', '원자가 빛을 갑자기 강하게 흡수하기 시작하는 에너지. 안쪽 전자를 떼어 낼 수 있는 에너지입니다.'],
        ['eV(전자볼트)', '빛 알갱이 하나의 에너지 단위. 파장 13.5 nm의 EUV는 약 91.8 eV입니다.']
      ],
      more: [
        { lv: '12', t: '같은 방법으로 계산한 50 nm 막의 투과율은 베릴륨 93.1%, 실리콘 91.9%, 지르코늄 83.9%, 붕소 82.8%, 몰리브덴 74.0%, 탄소(흑연 밀도) 72.5%, 루테늄 45.3%, 알루미늄 25.1%, 탄탈럼 20.2%, 니켈 3.4%입니다. 베릴륨은 독성이 있어 공정에서 다루기 어렵습니다.' },
        { lv: '12', t: '화합물도 같은 방법으로 계산할 수 있습니다. 빛이 1/e로 줄어드는 두께(감쇠 길이)는 ZrSi₂ 약 340 nm, MoSi₂ 약 250 nm, 질화실리콘(Si₃N₄) 약 125 nm, 산화실리콘(SiO₂) 약 100 nm로, 질소와 산소가 들어간 capping layer는 얇게 써야 합니다.' },
        { lv: '12', t: '첫 세대 막은 약 50 nm의 폴리실리콘 양면에 질화실리콘 capping layer와 열을 내보내는 층을 더한 구조였고, 방사율은 0.3~0.45였습니다.' }
      ],
      src: ['cxro', 'brouns17', 'se16', 'se21', 'mehew23'] },

    { id: 'mesi', short: '금속 실리사이드', group: G[3], name: '금속 실리사이드 막은 실리콘의 투명함에 금속의 내열성을 더했습니다',
      brief: '현재 양산되는 EUV 펠리클의 주력 막입니다. 제품의 정확한 조성과 두께는 공개되지 않았지만, 특허와 연구 논문으로 기본 구조를 알 수 있습니다.',
      io: null,
      note: '층의 두께 비율은 연구 논문의 예(실리사이드 약 20 nm, capping layer 수 nm)를 따랐고, 실제 제품의 구조가 아닙니다.',
      dir: 'mesi', ph: 'stack', emph: 'mesi', view: 'mesi', place: 'mesi',
      beats: [
        { lv: '1', t: '지금 양산에 쓰는 막은 **금속 실리사이드**입니다. 실리콘에 몰리브덴 같은 금속을 더해, ==투과율 약 90%를 지키면서 열을 더 잘 견디고 더 잘 내보냅니다==.',
          at: 'mesiE', ph: 'emis', look: [['적외선으로 나가는 열', 'mesiIRup', 'n', 'is-gold', 0.6]] },
        { lv: '23', t: '막을 크게 확대한 단면입니다. 금속 실리사이드 층을 위아래의 얇은 capping layer가 감싸고 있고, ==전체 두께는 수십 nm==입니다.',
          at: 'mesiE', ph: 'stack', data: 'mesiLayers' },
        { lv: '23', t: '**금속 실리사이드**는 실리콘과 몰리브덴, 지르코늄 같은 금속의 화합물입니다. 실리콘의 투명함을 크게 잃지 않으면서 ==녹는점이 높고 단단합니다==.',
          at: 'mesiE', ph: 'core', data: 'mesiLayers' },
        { lv: '3', t: '연구 예로, 두께 28 nm의 MoSi₂ 막은 투과율 89.3%, 반사율 0.003%였습니다. MoSi₂의 녹는점은 2,030 °C입니다.',
          at: 'mesiE', ph: 'core', look: [['MoSi₂ 28 nm: 89.3%', 'mesiBot', 's', 'is-att']] },
        { lv: '23', t: '금속 성분은 열을 적외선으로 내보내는 능력, 곧 **방사율**을 높입니다. 같은 열을 받아도 ==방사율이 높은 막은 더 낮은 온도에서== 균형을 이룹니다.',
          at: 'mesiE', ph: 'emis', look: [['적외선으로 나가는 열', 'mesiIRup', 'n', 'is-gold', 0.6]] },
        { lv: '3', t: '방사율은 결정 구조에 따라서도 달라집니다. 한 연구에서 MoSi₂ 막의 방사율은 비정질일 때 0.38, 600 °C로 열처리한 육방정에서 0.44, 900 °C로 열처리한 정방정에서 0.28이었습니다.',
          at: 'mesiE', ph: 'emis', pic: 'phase', pb: 0 },
        { lv: '3', t: '같은 열(cm²당 1.5 W)을 받았을 때 최고 온도는 차례로 643 °C, 608 °C, 729 °C였습니다. ==방사율이 높을수록 덜 뜨거워집니다==.',
          at: 'mesiE', ph: 'emis', pic: 'phase', pb: 1 },
        { lv: '23', t: '위아래 capping layer는 수소 라디칼이 실리사이드를 깎거나 산화시키는 것을 막습니다. Capping layer도 빛을 흡수하므로 ==몇 nm로 얇게== 입힙니다.',
          at: 'mesiE', ph: 'cap', data: 'mesiLayers' },
        { lv: '3', t: 'Capping layer는 얇아도 빛을 가져갑니다. 산화실리콘은 두께 1 nm마다 EUV를 약 1%씩 흡수합니다.',
          at: 'mesiE', ph: 'cap', data: 'mesiLayers', look: [['1 nm마다 약 1%', 'mesiTop', 'n', 'is-att']] },
        { lv: '3', t: '지르코늄 실리사이드도 연구됩니다. ZrSi₂ 18 nm에 실리콘과 질화실리콘 층을 더한 막은 투과율 92.7%였고, 터지는 압력이 질화실리콘 막의 약 6배였습니다.',
          at: 'mesiE', ph: 'core', data: 'mesiLayers' },
        { lv: '23', t: '이렇게 만든 막은 한 번에 약 90%를 통과시킵니다. 2021년에 소개된 ASML의 시제품은 투과율 90.6%로, ==400 W급 광원==을 목표로 했습니다.',
          at: 'mesiBeamDn', view: 'mesiBeam', ph: 'light', look: [['약 90%', 'mesiBeamDn', 'e', 'is-num']] },
        { lv: '3', t: '2024년의 한 연구는 금속 실리사이드 펠리클이 400 W에서 웨이퍼 2만 장의 노광을 견뎠다고 보고했습니다.',
          at: 'mesiBeamDn', view: 'mesiBeam', ph: 'light', look: [['400 W, 웨이퍼 2만 장', 'mesiBeamUp', 'e', 'is-att']] },
        { lv: '23', t: '광원 출력이 600 W를 넘으면 막이 받는 열도 그만큼 늘어납니다. 그래서 투과율과 내열성이 ==한 단계 더 높은 소재==가 개발되고 있습니다.',
          at: 'mesiE', ph: 'limit' }
      ],
      terms: [
        ['금속 실리사이드', '실리콘과 금속의 화합물(예: MoSi₂, ZrSi₂). 녹는점이 높고 단단합니다.'],
        ['방사율', '같은 온도의 이상적인 물체(흑체)에 비해 열을 빛으로 얼마나 잘 내보내는지 나타내는 값(0~1).'],
        ['capping layer', '막의 표면을 덮어 수소와 산소로부터 지키는 얇은 층. 질화실리콘 같은 물질을 씁니다.']
      ],
      more: [
        '실제 제품의 조성은 공개되지 않았습니다. ASML의 특허에는 몰리브덴, 루테늄, 지르코늄의 실리사이드와 질화물 층을 쓴 막이 나옵니다.',
        '연구 예: 28 nm MoSi₂ 막은 투과율 89.33%, 반사율 0.003%였고, 방사율은 결정 구조에 따라 0.28~0.44로 달랐습니다. 18 nm ZrSi₂ 막(실리콘 3 nm와 질화실리콘 포함)은 투과율 92.7%, 인장 강도 3.5 GPa로 질화실리콘(0.5 GPa)보다 훨씬 단단했습니다.',
        '질화실리콘만으로 된 막은 방사율이 약 0.003에 불과합니다. 루테늄은 열을 잘 내보내지만 EUV를 많이 반사해, 반사율 조건을 지키려면 아주 얇게만 쓸 수 있습니다.',
        'ASML의 금속 실리사이드 막은 380~400 W 광원에서 약 90%의 투과율을 보였고, 기존 EUV와 High-NA EUV 노광기 모두에 맞게 개발되었습니다(2021~2022년).',
        'TSMC는 2019년 무렵부터 금속 실리사이드 펠리클을 썼다는 보도가 있고, 자체 개발한 펠리클로 수명을 늘렸다고 밝혔습니다(2024~2025년 보도).'
      ],
      src: ['se21', 'mik22', 'kim25', 'wi23', 'wi22b', 'choi24', 'us12436454', 'tomsTSMC', 'tfJan26', 'cxro'] },

    { id: 'cnt', short: 'CNT', group: G[3], name: 'CNT 막은 나노튜브 그물이어서 빛과 열에 강하지만 수소에 약합니다',
      brief: '탄소 나노튜브(CNT) 막은 차세대 고출력 광원을 위해 개발되고 있습니다. 연속된 필름이 아니라 나노튜브 다발을 그물처럼 얽어 만든다는 점이 다른 막과 다릅니다.',
      io: null,
      note: '나노튜브의 굵기와 간격은 보이도록 크게 그렸고, 수소 라디칼과 코팅도 과장해 그렸습니다.',
      dir: 'cnt', ph: 'web', emph: 'cnt', view: 'cnt', place: 'cnt',
      beats: [
        { lv: '1', t: '다음 세대의 후보는 **탄소 나노튜브**(CNT) 막입니다. 나노튜브가 그물처럼 얽힌 막이어서 대부분이 빈 공간이고, ==투과율이 95% 안팎==입니다.',
          at: 'cntE', ph: 'web' },
        { lv: '1', t: '탄소는 열에 강하지만 노광기 안의 수소 라디칼에 조금씩 깎입니다. 그래서 ==튜브에 보호 코팅을 입히는 방법==과 함께 개발되고 있습니다.',
          at: 'cntE', ph: 'etch' },
        { lv: '23', t: 'CNT 막을 크게 확대하면 지름 수 nm의 나노튜브가 다발을 이뤄 얽혀 있습니다. ==막의 대부분이 빈 공간==이어서 빛은 튜브 사이로 그대로 지나갑니다.',
          at: 'cntE', ph: 'web' },
        { lv: '3', t: '나노튜브에는 한 겹으로 말린 단일벽과 여러 겹인 다중벽이 있습니다. 지름은 단일벽이 약 1 nm, 다중벽이 5~30 nm입니다.',
          at: 'cntE', ph: 'web', look: [['다발을 이룬 나노튜브', 'cntTop', 'n']] },
        { lv: '23', t: '그래서 탄소가 실리콘보다 EUV를 더 흡수하는데도 CNT 막의 투과율은 95% 안팎입니다. imec은 2020년 노광기 시험에서 ==최대 97%==를 보고했습니다.',
          at: 'cntBeamDn', view: 'cntBeam', ph: 'light', look: [['약 95%', 'cntBeamDn', 'e', 'is-num']] },
        { lv: '3', t: '97%는 코팅하지 않은 막에서 잰 값입니다. 양산을 목표로 발표된 제품의 사양은 ==92~94% 이상==입니다.',
          at: 'cntBeamDn', view: 'cntBeam', ph: 'light', look: [['제품 사양: 92~94% 이상', 'cntBeamDn', 'e', 'is-num']] },
        { lv: '23', t: '탄소는 고온에서도 녹지 않고, 나노튜브는 열을 잘 전달하고 잘 내보냅니다. 그래서 CNT 막은 ==600 W 이상의 광원==을 목표로 개발되고 있습니다.',
          at: 'cntE', ph: 'heat' },
        { lv: '3', t: '나노튜브 그물은 열을 옆으로도 잘 옮깁니다. 두 겹 나노튜브 막에서 잰 열전도도는 약 50 W/m·K로, 질화실리콘 막(약 2.7 W/m·K)의 18배쯤 됩니다.',
          at: 'cntE', ph: 'heat', look: [['열전도도 약 50 W/m·K', 'cntTop', 'n', 'is-gold']] },
        { lv: '23', t: '약점은 수소입니다. 수소 라디칼은 탄소와 반응해 튜브를 조금씩 깎아 내며, ==코팅하지 않은 막은 수소 환경 시험에서 구조가 변했습니다==.',
          at: 'cntE', ph: 'etch' },
        { lv: '3', t: '2021년의 시험에서 코팅하지 않은 막은 600 W에 해당하는 수소 환경을 견뎠지만, 오래 두자 구조가 변했습니다. 다중벽 나노튜브가 단일벽보다 잘 견뎠습니다.',
          at: 'cntE', ph: 'etch', look: [['다중벽이 더 잘 견딤', 'cntTop', 'n', 'is-att']] },
        { lv: '23', t: '그래서 튜브 표면에 얇은 보호 코팅을 입힙니다. 코팅은 수명을 늘리지만 빛도 조금 흡수하므로, ==투과율과 수명 사이에서 두께를 정합니다==.',
          at: 'cntE', ph: 'coat' },
        { lv: '23', t: 'CNT 막은 DUV 빛도 잘 통과시킵니다. 실리콘 기반 막과 달리 ==펠리클을 씌운 채로 마스크를 검사하는== 방법이 연구되고 있습니다.',
          at: 'cntDuv', ph: 'duv', look: [['검사용 DUV 빛', 'cntDuv', 'w', 'is-att']] },
        { lv: '3', t: '삼성전자와 KLA는 CNT 펠리클을 씌운 EUV 마스크를 193 nm 검사 장비로 검사한 결과를 2025년에 발표했습니다. 프레임에서 약 2 mm 안쪽까지는 그림자 때문에 검사하기 어려웠습니다.',
          at: 'cntDuv', ph: 'duv', look: [['프레임 가까이: 그림자', 'cntTop', 'n', 'is-bad']] },
        { lv: '23', t: '남은 과제는 넓은 면적을 고르게 만드는 것입니다. 튜브의 밀도가 자리마다 조금만 달라도 투과율이 달라지는데, 막은 ==전체에서 0.2~0.4% 이내로 고르게== 빛을 통과시켜야 합니다.',
          at: 'cntE', ph: 'flat' },
        { lv: '3', t: '만드는 방법도 실리콘 막과 다릅니다. 실리콘을 식각해 막을 남기는 대신, 따로 만든 나노튜브 막을 프레임에 옮겨 붙입니다.',
          at: 'cntE', ph: 'web', look: [['따로 만들어 프레임에 옮김', 'cntTop', 'n']] },
        { lv: '3', t: '압력 차에 의한 처짐도 작습니다. imec의 2016년 시험에서 CNT 막의 처짐은 0.1 mm 미만이었습니다.',
          at: 'cntE', ph: 'flat', look: [['처짐 0.1 mm 미만', 'cntTop', 'n', 'is-gold']] }
      ],
      terms: [
        ['탄소 나노튜브(CNT)', '탄소 원자가 한 겹(단일벽) 또는 여러 겹(다중벽)으로 말린 원통. 지름은 단일벽이 약 1 nm, 다중벽이 5~30 nm입니다.'],
        ['보호 코팅', '나노튜브 표면에 입히는 수 nm의 층. 수소 라디칼이 탄소와 반응하지 못하게 막습니다.'],
        ['투과율 균일도', '막의 자리마다 투과율이 얼마나 같은지. 차이가 크면 웨이퍼의 패턴 크기가 자리마다 달라집니다.']
      ],
      more: [
        'imec은 2015년부터 CNT 펠리클을 연구했으며, 2020년에 노광기(NXE:3300)에서 시험해 투과율 최대 97%, 600 W 이상을 견딜 가능성, 작고 보정할 수 있는 이미지 영향을 보고했습니다.',
        { lv: '12', t: '2021년 연구에서는 코팅하지 않은 CNT 막이 600 W에 해당하는 수소 환경을 견뎠지만 구조가 변했고, 다중벽 CNT가 더 강했습니다. imec의 2016년 발표에서도 코팅한 막은 수소에 노출된 뒤 변화가 더 작았습니다.' },
        { lv: '12', t: 'CNT 막은 압력 차에 따른 처짐이 0.1 mm 미만으로 작게 측정되었습니다(2016년).' },
        '미쓰이화학은 2023년 12월 imec과 CNT 펠리클 상용화 협력을 맺었고(투과율 94% 이상, 1 kW 이상), 2024년 5월 연 5,000장 규모의 생산 설비 건설을 발표했습니다(투과율 92% 이상, 600 W 이상과 High-NA용). 2026년 8월에는 시험 가동을 시작하고 고객 평가를 진행 중이라고 밝혔습니다.',
        '핀란드의 Canatu는 기상에서 나노튜브를 키워 바로 막으로 쌓는 방식을 쓰며, 한국의 에프에스티에 이 기술을 라이선스했습니다.',
        { lv: '12', t: '삼성전자와 KLA는 CNT 펠리클을 씌운 EUV 마스크를 193 nm 검사 장비로 검사한 결과를 2025년에 발표했습니다. 프레임 가까이(약 2 mm 이내)는 그림자 때문에 검사하기 어려웠습니다.' }
      ],
      src: ['im20', 'im16', 'jm321', 'mehew23', 'mc23', 'mc24', 'mcqa26', 'canatu', 'hankyung25'] },

    // ---------- 차세대 EUV ----------
    { id: 'next', short: '차세대 후보', group: G[4], name: '차세대 EUV 노광기는 더 높은 투과율과 내열성을 요구합니다',
      brief: 'EUV 노광기는 광원 출력을 600 W 이상으로 높이고, 개구수를 키운 High-NA(0.55)로 나아가고 있습니다. 출력이 오를수록 막은 더 많은 열을 받고, 투과율의 손실은 더 큰 비용이 됩니다.',
      io: null,
      note: '열은 온도가 아니라, 투과율 90%인 막이 400 W에서 흡수하는 열을 1로 한 상대값입니다(막의 온도는 방사율에 따라 달라집니다). 후보 비교는 공개된 자료를 바탕으로 한 정성적인 평가입니다.',
      dir: 'next', ph: 'power', emph: 'next', view: 'next', place: 'next',
      beats: [
        { lv: '1', t: '광원 출력이 오르면 막이 받는 열도 그만큼 늘어납니다. 투과율이 높은 막은 흡수하는 빛이 적으므로, ==투과율을 높이는 것이 곧 열을 줄이는 길==입니다.',
          at: 'nxtMemE', view: 'nextHeat', ph: 'cntPower', data: 'heatN', pic: 'heatBars', pb: 1 },
        { lv: '1', t: '600 W를 넘는 광원과 High-NA 노광기에 쓸 막의 후보 가운데 ==모든 조건을 갖춘 소재는 아직 없습니다==. CNT가 가장 앞서 있으며, 2026년 현재 시험 생산 단계입니다.',
          at: 'nxtMemE', ph: 'cands', pic: 'matrix' },
        { lv: '23', t: '막이 받는 열은 광원 출력과 막이 흡수하는 비율에 비례합니다. 투과율 90%인 막은 출력이 400 W에서 600 W로 오르면 ==1.5배의 열==을 받습니다.',
          at: 'nxtMemE', view: 'nextHeat', ph: 'power', data: 'heatN', pic: 'heatBars', pb: 0 },
        { lv: '23', t: '투과율이 95%인 막은 흡수하는 비율이 절반이어서, 600 W에서도 90% 막이 400 W에서 받던 열의 ==4분의 3==만 받습니다. 투과율을 높이는 것이 곧 열을 줄이는 길입니다.',
          at: 'nxtMemE', view: 'nextHeat', ph: 'cntPower', data: 'heatN', pic: 'heatBars', pb: 1 },
        { lv: '23', t: '광원 출력은 계속 오르고 있습니다. ASML은 2026년에 1,000 W 광원을 시연했다고 발표했고, ==양산 적용은 2030년 무렵==으로 예상됩니다.',
          at: 'nxtMemE', view: 'nextHeat', ph: 'roadmap', data: 'heatN', pic: 'heatBars', pb: 2 },
        { lv: '23', t: '**High-NA** 노광기는 패턴을 한 방향으로 4배, 다른 방향으로 8배 줄입니다. 8배 방향 덕분에 ==같은 노광량에서 막이 받는 빛의 밀도는 오히려 낮아지지만==, 한 번에 찍는 영역이 절반이어서 광원 출력은 더 높아져야 합니다.',
          at: 'nxtE', ph: 'highna', pic: 'highna' },
        { lv: '3', t: 'High-NA 노광기가 한 번에 찍는 영역은 26 × 16.5 mm로, 기존(26 × 33 mm)의 절반입니다. 마스크는 기존과 같은 6인치 마스크를 그대로 씁니다.',
          at: 'nxtE', ph: 'highna', look: [['6인치 마스크 (기존과 같음)', 'nxtName', 's']] },
        { lv: '3', t: 'imec과 ASML은 2022년에, 투과율 90%인 막이 380 W를 견디며 기존 노광기와 High-NA 노광기에 함께 쓸 수 있다고 밝혔습니다.',
          at: 'nxtMemE', ph: 'highna', look: [['90% 막, 380 W', 'nxtMemN', 'n', 'is-att']] },
        { lv: '23', t: '차세대 막의 후보를 네 가지 조건으로 비교하면 이렇습니다. ==모든 조건을 갖춘 소재는 아직 없습니다==.',
          at: 'nxtMemE', ph: 'cands', pic: 'matrix' },
        { lv: '3', t: '흑연 막은 100 × 100 mm 크기, 21 nm 두께에서 투과율 87.2%가 보고되었습니다(2022년). 넓은 면적으로 만들기가 어렵습니다.',
          at: 'nxtMemE', ph: 'cands', look: [['흑연 21 nm: 87.2%', 'nxtMemN', 'n', 'is-att']] },
        { lv: '3', t: '질화실리콘 막에 구멍을 뚫어 투과율을 높이는 연구도 있습니다. 구멍이 넓이의 40%를 차지하면 투과율이 78.9%에서 86.3%로 오르지만, 목표인 90%에는 못 미칩니다.',
          at: 'nxtMemE', ph: 'cands', look: [['구멍 40%: 78.9% → 86.3%', 'nxtMemN', 'n', 'is-att']] },
        { lv: '23', t: '가장 앞선 후보는 CNT입니다. 투과율과 내열성은 갖췄지만 ==수소 내성, 넓은 면적의 균일도, 양산==이 남은 과제이며, 2026년 현재 시험 생산 단계입니다.',
          at: 'nxtMemE', ph: 'cnt' },
        { lv: '3', t: '미쓰이화학은 2024년에 연 5,000장 규모의 CNT 펠리클 설비를 짓겠다고 발표했습니다. 2026년 8월에는 시험 가동을 시작했고 고객 평가를 받고 있다고 밝혔습니다.',
          at: 'nxtMemE', ph: 'cnt', look: [['연 5,000장 규모 (계획)', 'nxtMemN', 'n', 'is-att']] },
        { lv: '23', t: '펠리클을 쓰지 않는 선택도 있습니다. 빛의 손실이 없는 대신 먼지가 붙으면 그대로 결함이 되므로, ==마스크를 자주 검사하고 세정해야 합니다==.',
          at: 'nxtMemE', ph: 'bare', look: [['펠리클 없이 쌓인 먼지', 'nxtMemN', 'n', 'is-bad', 1.6]] },
        { lv: '3', t: '실제 도입은 제조사마다 다릅니다. 삼성전자는 펠리클 없이 EUV를 운영해 오다가, 2026년 미국 테일러 공장에서 펠리클을 쓴다는 보도가 나왔습니다.',
          at: 'nxtMemE', ph: 'bare', look: [['제조사마다 다른 선택', 'nxtName', 's']] }
      ],
      terms: [
        ['광원 출력', '노광기 광원이 중간 초점에 모아 보내는 EUV의 세기(W). 출력이 높을수록 시간당 더 많은 웨이퍼를 찍습니다.'],
        ['High-NA', '투영 렌즈의 개구수(NA)를 0.33에서 0.55로 키운 EUV 노광기. 더 작은 패턴을 찍습니다.'],
        ['아나모픽 축소', '방향마다 다른 배율로 줄이는 것. High-NA EUV는 한 방향 4배, 다른 방향 8배입니다.']
      ],
      more: [
        { lv: '12', t: 'High-NA 노광기(ASML EXE 계열)는 한 번에 26 × 16.5 mm를 찍습니다(기존 EUV의 절반). 마스크는 기존과 같은 6인치 마스크를 쓰며, 8배 방향 덕분에 마스크와 펠리클이 받는 빛의 밀도가 낮아집니다(imec·ASML, 2022년).' },
        { lv: '12', t: '그 밖의 후보: 흑연 막은 100 × 100 mm, 21 nm 두께에서 투과율 87.2%가 보고되었고(2022년), 구멍을 뚫어 투과율을 높인 질화실리콘 막(약 86%) 같은 연구도 있습니다. 실리콘 질화물만으로 된 막은 투과율이 87% 정도이고 약 80 W에서 한계에 닿습니다.' },
        '비교표의 기준: 투과율은 공개된 최고값, 내열성은 시험했거나 목표로 한 광원 출력, 수소 내성은 capping layer·코팅의 유무와 시험 결과, 생산은 공개된 제작 규모입니다. 자료가 없는 칸은 ‘자료 없음’으로 두었습니다.',
        { lv: '12', t: '펠리클 도입은 제조사마다 다릅니다. 삼성전자는 펠리클 없이 EUV를 운영해 오다가, 2026년 미국 테일러 공장에서 펠리클을 쓴다는 보도가 나왔습니다. 하이퍼 NA처럼 더 먼 장비에 쓸 막에 대해서는 공개된 자료를 찾지 못했습니다.' }
      ],
      src: ['mik22', 'vanschoot', 'imecHighNA', 'techspot26', 'nam22', 'kim25b', 'wi23', 'mc24', 'tfJan26', 'mcqa26'] },

    // ---------- 정리 ----------
    { id: 'recap', short: '정리', group: G[5], name: '펠리클은 먼지를 초점 밖에 붙잡아 두고, 막의 소재는 빛과 열이 정합니다',
      brief: 'DUV와 EUV 펠리클은 같은 원리로 일하지만 빛이 달라 구조와 소재가 달라졌습니다. 차세대 노광기에서는 막의 소재가 다시 한 번 바뀌는 중입니다.',
      io: null,
      note: '3D 모델은 설명을 위한 그림이며, 실제 제품의 치수와 다를 수 있습니다.',
      dir: 'recap', ph: 'duv', emph: 'duv', view: 'duv', place: null,
      beats: [
        { lv: '1', t: '펠리클은 먼지를 초점 밖에 붙잡아 두는 막입니다. DUV에서는 빛을 거의 잃지 않는 불소 수지 막으로 충분했지만, EUV에서는 ==빛의 손실과 열이 막의 소재를 정합니다==.',
          at: 'euvMemE', view: 'fronts', emph: 'fronts', ph: 'duv', data: 'fronts' },
        { lv: '23', t: '펠리클은 패턴 면 위 몇 mm에 막을 씌워 ==먼지를 초점 밖에 붙잡아 둡니다==. DUV 펠리클은 수백 nm의 불소 수지 막으로 193 nm 빛을 99% 넘게 통과시킵니다.',
          at: 'duvMemE', view: 'duv', emph: 'duv', ph: 'duv' },
        { lv: '23', t: 'EUV에서는 빛이 막을 두 번 지나고, 막은 진공에서 적외선으로만 식습니다. 그래서 ==수십 nm의 막을 스터드에 거는 구조==가 되었습니다.',
          at: 'euvMemE', view: 'euv', emph: 'euv', ph: 'euv' },
        { lv: '23', t: '막의 소재는 EUV에 투명한 실리콘과 탄소를 바탕으로, 열과 수소를 견디는 방향으로 바뀌어 왔습니다. 폴리실리콘에서 금속 실리사이드를 거쳐 ==CNT로 넘어가는 중==입니다.',
          at: 'mesiE', view: 'mats', emph: 'membranes', ph: 'mats', pic: 'gens' },
        { lv: '23', t: '광원 출력이 600 W를 넘으면 투과율이 곧 내열성이 됩니다. CNT가 가장 앞선 후보이지만 ==수소 내성과 양산==이 남은 과제입니다.',
          at: 'nxtMemE', view: 'next', emph: 'next', ph: 'next', pic: 'matrix' }
      ],
      terms: [],
      more: [
        '투어의 수치는 각 장의 출처에서 가져왔고, 원소 막의 투과율과 빛 원뿔의 크기, 막이 흡수하는 열의 비율은 출처의 값으로 직접 계산했습니다.',
        '업체와 제품 이름은 해당 연도의 예로 든 것입니다. 펠리클 기술은 빠르게 바뀌고 있으므로 최신 자료를 함께 확인하세요.'
      ],
      src: ['brouns17'] }
  ];
