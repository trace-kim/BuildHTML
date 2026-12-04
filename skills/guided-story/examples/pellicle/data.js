  // ---------- the numbers the model and the text share ----------
  // Plain data: the build evaluates this part with the content (20, 22) to check them. Every number here comes
  // from a source in SOURCES (research/pellicle.md has the notes), or is computed from the CXRO tables, as noted.

  // Sizes in mm. The DUV frame is the example of an ArF pellicle in Shin-Etsu's patent (EP1843201: 149 × 122 ×
  // 5.8 mm, anodized aluminium); its stand-off is the common 6.3 mm (Levinson). The EUV membrane is about
  // 110 × 144 mm (several papers); the stand-off 2.5 mm is the value studies use; the 0.2 mm slit under the frame
  // and the four studs are ASML's design (Brouns 2017). The EUV frame's outer size is not published: drawn so.
  const PEL = {
    mask: [152, 6.35],
    duv: { frame: [149, 122, 2], stand: 6.3, T: 0.99 },
    euv: { frame: [150, 116], mem: [144, 110], stand: 2.5, gap: 0.2, T: 0.90, power: 400 },
    next: { power: 600 }
  };

  // The bench: single-pass EUV (13.5 nm, 91.84 eV) transmission of a 50 nm film of each element, computed from
  // the Henke scattering factors (CXRO) with bulk densities. col: the film's colour in the model (not its real
  // look in EUV); metal: drawn as a metal.
  const MATS = {
    bench: [
      { el: 'Si', name: '실리콘', T: 0.919, col: 0x6f7686, metal: false },
      { el: 'Zr', name: '지르코늄', T: 0.839, col: 0xa9a9b4, metal: true },
      { el: 'B', name: '붕소', T: 0.828, col: 0x5b5248, metal: false },
      { el: 'Mo', name: '몰리브덴', T: 0.740, col: 0x9a9fa8, metal: true },
      { el: 'C', name: '탄소', T: 0.725, col: 0x34363b, metal: false },
      { el: 'Ru', name: '루테늄', T: 0.453, col: 0xc0c4cc, metal: true },
      { el: 'Al', name: '알루미늄', T: 0.251, col: 0xd5d9e0, metal: true },
      { el: 'Ta', name: '탄탈럼', T: 0.202, col: 0x8a8f98, metal: true }
    ],
    // films lit together in a beat, as bit masks over the bench (bit k: film k)
    benchClear: 1 + 2 + 4 + 8 + 16,      // Si, Zr, B, Mo, C
    benchSi: 1,
    benchAl: 1 + 64,                      // Si and Al side by side
    benchMoZr: 1 + 2 + 8,                 // the elements of the silicides
    benchFam: 1 + 2 + 8 + 16,             // silicon and the silicide metals; carbon
    // The metal silicide membrane as an example structure: a silicide core between protective layers a few nm
    // thick. The real products' composition and thicknesses are not published; the proportions follow the
    // research stacks (about 20 nm of silicide, caps of a few nm). [name, nm, colour, metalness], bottom up.
    mesi: {
      stack: [['capping layer', 3, 0x7f8aa0, 0.2], ['금속 실리사이드', 20, 0x8c84a8, 0.75], ['capping layer', 3, 0x7f8aa0, 0.2]],
      core: 2,                            // bit masks over the stack
      cap: 1 + 4
    },
    // a CNT membrane's single-pass transmission as drawn (imec's best was 97 %, the product targets are 92–94 %
    // and more; the coating takes a little)
    cnt: { T: 0.95 }
  };
  // The heat a membrane takes up, as a multiple of what a 90 % membrane takes at 400 W: proportional to the
  // power and to the share the membrane absorbs (1 − T). What temperature that heat makes depends on the
  // membrane's emissivity as well, so the model draws this, not a temperature.
  const heatOf = (watts, T) => watts * (1 - T) / (PEL.euv.power * (1 - PEL.euv.T));

  // The absorption edge close-up: transmission (%) of 50 nm films against the photon energy, 60 to 130 eV in
  // steps of 2 eV, computed from the CXRO (Henke) tables. Si's L edge is at 99.8 eV, Al's at 72.7 eV.
  const EDGE = {
    E0: 60, dE: 2,
    Si: [86.7, 86.5, 86.3, 86.3, 86.5, 86.7, 87.5, 88.3, 89.3, 90.4, 91.2, 91.5, 91.8, 91.9, 91.9, 91.9, 91.8, 91.7, 91.6, 91.5, 68.9, 50.6, 57.1, 51.5, 46.2, 44.3, 40.9, 38.9, 35.2, 31.7, 30.6, 29.6, 29.4, 29.2, 28.8, 28.2],
    Al: [93.2, 93.4, 93.4, 93.2, 93.0, 92.8, 92.6, 39.9, 37.5, 35.1, 32.8, 30.8, 28.8, 27.0, 26.0, 25.6, 25.1, 24.6, 24.2, 23.8, 23.4, 22.9, 22.6, 22.3, 22.1, 21.8, 21.6, 21.3, 21.1, 20.9, 20.6, 20.4, 20.2, 20.5, 20.9, 21.4],
    Mo: [2.0, 3.8, 5.5, 9.2, 14.8, 21.8, 28.2, 34.4, 40.7, 48.1, 55.0, 60.6, 64.6, 68.1, 70.5, 72.5, 74.2, 75.6, 76.7, 77.2, 77.6, 77.7, 77.4, 77.3, 77.3, 77.1, 77.2, 76.9, 76.6, 76.3, 76.0, 76.4, 76.5, 76.4, 75.8, 76.3],
    Zr: [41.6, 48.8, 55.4, 61.3, 66.5, 70.3, 73.1, 75.5, 77.8, 79.4, 80.5, 81.4, 82.0, 82.5, 83.0, 83.5, 84.0, 84.4, 84.7, 84.8, 84.9, 85.0, 84.9, 84.8, 84.7, 84.6, 84.5, 84.5, 84.4, 84.4, 84.5, 84.6, 84.6, 84.7, 84.8, 84.8]
  };

  // The DUV membrane close-up: a lossless film of index n in air at 193 nm. n = 1.39 puts the transmission peaks
  // at 278 nm and 833 nm, the two thicknesses the patents give (277 nm, and the conventional about 830 nm).
  const FILM = { n: 1.39, lam: 193 };
  const filmT = (d, deg) => {
    const n = FILM.n;
    const c = Math.sqrt(1 - Math.pow(Math.sin((deg || 0) * Math.PI / 180) / n, 2));
    const F = Math.pow(n * n - 1, 2) / (4 * n * n);
    return 1 / (1 + F * Math.pow(Math.sin(2 * Math.PI * n * d * c / FILM.lam), 2));
  };

  // The membrane generations of the EUV pellicle: [name, years, single-pass transmission, power it was rated for]
  // (ASML released the first in 2016 and expected the next early in 2019; CNT was in pilot production in 2026)
  const GENS = [
    ['폴리실리콘', '2016년 출시', '83~88%', '약 250 W'],
    ['금속 실리사이드', '2019년 무렵부터', '약 90%', '약 400 W'],
    ['CNT', '2026년 시험 생산', '92~97%', '600 W 이상']
  ];

  // The candidates for the next EUV tools, as the sources describe them: 2 strong, 1 partly, 0 weak, -1 no
  // published result. [name, [transmission, heat, hydrogen, large-area making], notes for each].
  const CANDS = [
    ['금속 실리사이드', [1, 1, 2, 2], ['약 90%', '약 400 W', 'capping', '양산 중']],
    ['CNT (코팅)', [2, 2, 1, 1], ['92~97%', '600 W+', '코팅 필요', '시험 생산']],
    ['흑연', [1, -1, 0, 0], ['87%', '자료 없음', '약함', '시편']],
    ['ZrSi₂ (연구)', [2, -1, -1, 0], ['92.7%', '자료 없음', '자료 없음', '실험실']]
  ];
