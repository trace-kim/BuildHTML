# Photomask pellicle research file (for the Korean 3D guided explainer)

Compiled 2026-12-01. Every bullet: fact/number, confidence tag, source key. Full citations are in the bibliography at the end (keys in [brackets]).

Confidence tags
- **verified** = I read the primary page, paper text, patent text or data file myself and the number is in it (or I computed it from a data file, stated as such).
- **likely** = from trade press, a company page, a search-result abstract/snippet, or a single secondary source that is plausible and consistent with others, but I did not see the primary text.
- **unverified** = memory only, or a source I could not open; do not print as fact without checking.

Access limits worth knowing: SPIE Digital Library, PMC web pages, Fraunhofer, and anandtech returned nothing readable, so most SPIE papers are tagged likely at best (abstract via search snippet or Crossref). Where Crossref gave the abstract I say so.

---------------------------------------------------------------------

## 0. Points where sources disagree (read first)

1. **ASML polysilicon-generation EUV transmission (single pass):** 85% (SE16, 2016 target/initial) vs 78% for the 2016 prototype on a simulated 175 W source (SE21) vs 83% (bits&chips 2020 interview as relayed by a search summary) vs >88% "by 2020" (SE21) vs "about 10% loss at ~50 nm" i.e. ~90% (B17). They describe different generations/test conditions. Use: "about 83-88% for ASML's capped polysilicon, ~90% target".
2. **ASML metal-silicide generation:** 90.6% T, 0.2% non-uniformity, <0.005% reflectivity, 400 W (SE21) vs "90% at 380 W" (Mikroniek 2022, imec authors) vs "over 90% at 380 W" (Tom's Hardware summary) vs "20,000 wafers at 400 W" (Choi 2024, a Korean academic metal-silicide paper, not an ASML result). 380 W vs 400 W: treat as "roughly 380-400 W".
3. **Mitsui/imec CNT transmission:** imec press 2020 "up to 97%" (single pass, NXE:3300 test); SE21 "97.7%" (imec absorption range 95.3-97.7%); imec/Mitsui 2023 release ">=94%"; Mitsui 2024 plant release ">=92%". The 92-94% figures are the product target; 97% is a lab/uncoated best case. Coated CNT is lower (95% vs 98% uncoated in one imec abstract, unverified).
4. **Power rating:** CNT ">600 W" (imec 2020, a "potential") vs ">1 kW" (imec/Mitsui 2023, Mitsui 2024). The 600 W claim is for uncoated films tested in a scanner-like H2 environment for limited time (JM3 2021); the >1 kW is a design claim.
5. **Pellicle temperature under EUV:** 600-1000 C (SE16, 2016 estimates at 125 W); internal inconsistency in SE16 (900-1000 C at 2.8 W/cm2 but 686 C at 5 W/cm2); "up to 500 C in vacuum" (ASML 2022 story); "pellicle heats to 600 C at 400 W" (abachy/anandtech via search summary). Not comparable; depend on emissivity and generation.
6. **ASML 2022 story says "13 nm thickness for the most advanced pellicle"**, while earlier ASML pellicles were ~50 nm (B17). Unclear whether 13 nm is the core layer only; do not print 13 nm as total membrane thickness.
7. **Full-size free-standing area:** 110 x 144 mm (Choi 2024 abstract; Wi22b; Daum), 110 x 140 mm (SE21 "about"), 110 x 142 mm (Nam22 frame internal), 112 x 145 mm (Kim SK 2023). Use "about 110 x 144 mm".
8. **EUV pellicle price:** under 50 M KRW (TheElec Sept 2025, via search summary) vs 20-30 M KRW (asiae 2024, via search summary) vs >60 M KRW (ETNews Jan 2026) vs "tens to hundreds of thousands of USD" (Tom's Hardware Jan 2026). All secondary; present as a range with caveat.
9. **Who makes TSMC's pellicles:** Mitsui supplies (TheElec 2023; ETNews says TSMC introduced Mitsui metal-silicide pellicles in 2019) vs "in-house pellicles" with 4x lifetime (TSMC 2024 symposium via Tom's/AnandTech). Both may be true (supplier + own development); TSMC did not disclose the material.
10. **NXE:3800E throughput:** 195 wph upgradable to 230 vs ~220 wph (two outlets in the 1 kW source coverage). Not pellicle-critical.
11. **Largest tolerable particle:** DUV Levinson: particles <90 um with 6.3 mm standoff (6.3 mm/90 um from Levinson, pre-immersion lens); EUV: ~10 um "critical" (MDPI Photonics 2025, citing refs); Brouns: film must be free of particles "up to several micrometers". Different scanners/NA/mag; not one number.
12. **Silicon-based pellicle temperature limit "400 C"** (Daum 2025 column) vs ASML's own multi-hundred-C statements; the column gives no test data. Low confidence.

---------------------------------------------------------------------

## 1. Definition and principle

### 1.1 What it is
- A pellicle is a thin transparent membrane stretched on a frame, mounted a few mm above the mask pattern, to keep particles from landing on the pattern. [verified] [B17, IM20, Mik22]
- In an EUV scanner the pellicle protects the reticle through all phases: transport from mask shop to fab, stocking, entering vacuum, handling over stages, exposure. [verified] [B17]
- Brouns: "particles will land on the pellicle membrane (which is not in focus) instead of on the reticle (which is in a field plane, so any obscuration will print directly onto the wafer)". [verified] [B17]
- Without a pellicle, a particle on the mask prints on every die (repeater defect); with pellicle the particle sits out of the focal plane. [verified] [B17, IBM-patent, SE21]
- Why a mask particle matters more than a wafer particle: the optics focus the mask plane onto the resist, so a mask particle is imaged sharply; the problem is worse in reduction systems. [verified] [IBM-patent US4131363]

### 1.2 Why a particle on the pellicle doesn't print
- Depth of focus is typically less than 1 um, so a particle several mm away is strongly blurred. [verified] [Lev05]
- Minimum stand-off depends on lens reduction (M), lens NA and particle diameter (Levinson Eq. 7.3; image intensity is not changed by more than 10% when stand-off meets the formula; later detailed work shows protection to ~half the formula value). The equation is an image on the page, so I did not copy its exact form. [verified for the statement; formula not extracted] [Lev05]
- Worked example from the same text: "process windows are not reduced significantly with pellicle stand-off distances of 6.3 mm and particles < 90 um". [verified] [Lev05]
- The first pellicle patent (IBM, 1977 filing) suggested a stand-off of about 6 mm (1/4 inch) to keep particles up to ~50 um from printing, with margin; the claimed stand-off range was 1-125 mm. [verified] [IBM-patent US4131363]
- Imaging principle in one line for the explainer: the particle's image is defocused by roughly (stand-off)/(M^2) at the wafer, M = lens reduction (4x), so a 6 mm stand-off becomes ~0.4 mm defocus at wafer, hundreds of times the <1 um depth of focus. [derived by me from geometry, not quoted; unverified as a statement of the source]
- For EUV, the stand-off is about 2.5 mm in simulations/experiments (0.33 NA, 4x, 6 deg incidence). [likely] [Kim25b, MDPI-Phot25 ("pellicles sit 2.5 mm above the EUV mask")]
- EUV scanner requirement on particles on the film: the film "needs to be free of larger particles that can be up to several micrometers in size"; small particles on the film do not print. [verified] [B17]
- EUV critical particle size on a pellicle is reported as about 10 um (lower printability limit), and the authors recommend it depend on mask pattern type (line/space is ~3x worse than contact holes in CD variation). [likely: read as a secondary citation in a 2025 MDPI paper] [MDPI-Phot25]
- A 2019 Fraunhofer study (Devaraj, Bottiglieri) simulated particles on a High-NA pellicle to set a max particle size spec for pellicle production/inspection; I could not open the paper, so no number. [unverified for numbers] [Fraunhofer-HighNA]
- Another SPIE study set max allowable particle sizes for N5/N7 with CD error limit 5% and CDNU 0.2 nm (numbers not seen). [unverified] [SPIE-10451 via search]
- Pellicle is attached only on the chrome/pattern side; the glass blank protects the other side. [verified] [Lev05]

### 1.3 History
- First pellicle patent: US 4,131,363 "Pellicle cover for projection printing system", inventors Vincent Shea and Walter J. Wojcik, assignee IBM, filed 1977-12-05, granted 1978-12-26. [verified] [IBM-patent]
- Membranes named in that patent: Mylar (PET), nitrocellulose, parylene; main example 2.5 um Mylar; film 0.2-6 um; anti-reflection coatings allowed. [verified] [IBM-patent]
- Nam22 (peer reviewed) says "a pellicle ... has been used since 1978". [verified] [Nam22]
- Nitrocellulose became the standard membrane but absorbs deep UV poorly (discoloration), driving later fluoropolymer work. [likely] [search snippet, Wikipedia IC mask; Lev05 lists nitrocellulose/Teflon]
- Mitsui Chemicals launched its lithography pellicle in 1984. [verified] [MC21, MC24]
- Ward & Duly broadband deep-UV pellicle work: SPIE vol. 470 (1984). [likely, bibliographic snippet only] [search]
- R. Hershel, "Pellicle Protection of IC Masks", Semiconductor International 4(8), 97-106 (1981). [likely, citation seen in a search summary only] [search]
- EUV pellicle history (ASML): thin-film research began 2004; first-generation pellicle released 2016; next generation expected early 2019; first multilayer concept in 2016 "proved flawed because it was thicker and complex to produce" per ASML's story; silicide composite followed. [verified for statements in page; dates as ASML states them] [ASML22]
- EUV was in production in 2018 (7 nm) before pellicles were ready; some fabs ran without. [verified] [SE21]
- Intel (Shroff 2006, 2010) and Shin-Etsu (Akiyama 2009) did early EUV scanner tests with gridded pellicles; ASML concluded grids are unsuitable for imaging and has focused on free-standing since 2013. [verified] [B17]
- ASML started EUV pellicle feasibility on multi-lattice free-standing membranes (Phystex/IPM), later chose polycrystalline Si capped with SiN, made with inherited prestress. [verified] [B17]
- Pellicle size increased step by step to full field; manufacturing by Philips Innovation Services/Philips Research then a volume supplier. [verified] [B17]
- Carmen Zoldesi presented ASML pellicle at SPIE by 2014; Banine and Loopstra got the 2018 European Inventor Award; nine ASML staff got a BACUS prize in Sept 2022. [verified] [ASML22]
- Mitsui Chemicals began commercial EUV pellicle production on 2021-05-26 under an ASML licence at Iwakuni-Ohtake Works, "the world's first pellicle manufacturer commencing commercial production". [verified] [MC21]
- ASML shifted pellicle assembly/distribution to Mitsui but keeps pellicle R&D. [verified] [SE21]

---------------------------------------------------------------------

## 2. DUV (i-line / KrF / ArF) pellicles

### 2.1 Structure
- Parts: aluminium frame + thin polymer membrane + membrane adhesive (membrane to frame) + pressure-sensitive adhesive on the underside (frame to mask) + vent hole(s). [verified] [EP1843201, US5419972, Lev05]
- Frame material: usually anodized aluminium. [verified] [Lev05, EP1843201]
- Frame example (Shin-Etsu EP1843201, ArF): anodized aluminium 149 mm x 122 mm x 5.8 mm high (outer dimensions). Top face carries the membrane adhesive, underside carries the photomask PSA; excess membrane is trimmed after bonding. [verified] [EP1843201]
- Typical frame heights 5-10 mm, 6.35 mm (= 0.25 inch) common, "same thickness as the photomask blank". [verified] [Lev05]
- An older patent example: 100 x 96 mm (outer/inner), 6 mm high Al alloy frame plated with 1-50 um Ni or Cr (10 um in example) because anodized surfaces are porous/brittle and shed dust and black pigment. [verified] [US5419972]
- Membrane-to-frame adhesive: epoxy-based in that patent; frame-to-mask adhesive: silicone PSA 0.5 mm coating with a release sheet. [verified] [US5419972]
- Sticky layer (for attaching to the exposure substrate) can be polybutene, polyvinyl acetate, acrylic or silicone resin (Mitsui patent). [verified] [US8815476]
- Frame distortion of the mask depends on adhesive compliance: softer adhesive and flatter frame give less distortion; registration errors of ~100 nm have been measured after mounting, and mask shops often miss it because they measure registration before pellicle. [verified] [Lev05]
- Tacky inner wall: older proposals (JP 63-777, JP 64-48062) coated the inward-facing frame surface with a pressure-sensitive adhesive to trap particles; the US5419972 patent argues against it and uses a plated frame instead. So "tacky inner coating" is a real, patented practice, not universal. [verified for the statement in the patent; practice today unverified] [US5419972]
- Vent holes: small holes in the frame equalize pressure with ambient; they are kept very small or routed indirectly (and typically filtered) so particles don't enter. [verified for holes/routing; "filter" from general practice] [Lev05; Mitsui closed-filter EUV design in B17]
- Mask size: 6-inch (152 mm) mask; frames above are sized to fit the 6025 plate. [likely: 6-inch mask plate is standard; frame sizes from EP1843201] [EP1843201]

### 2.2 Membrane material and thickness
- i-line/KrF/older: nitrocellulose (e.g. 0.87 um in US5419972 example) and "forms of Teflon"; film ~1 um, "made at thicknesses that maximize transmission". [verified] [US5419972, Lev05]
- ArF: amorphous fluoropolymer, CYTOP (Asahi Glass) named in Mitsui and Shin-Etsu patents; also Teflon AF, PVDF in the Intel patent. [verified] [US8815476, EP1843201, US7314667]
- ArF membrane thickness: conventional ~830 nm; Shin-Etsu claims 400 nm or less at a local transmission maximum (or up to 600 nm); preferred bands 560-563, 489-494, 418-425, 346-355, 275-286, 204-217 nm. [verified] [EP1843201]
- Why thickness is chosen: thin-film interference gives transmission peaks at specific thicknesses; thinner membranes scatter less, thicker ones are stronger; peak is tuned for the incidence angle (13.4 deg design; NA 1 gives ~15 deg, NA 1.3 gives ~19 deg). [verified] [EP1843201]
- Examples from that patent: 277 nm gives 99.9% at 0 deg, 98.6% at 19 deg; 842 nm tuned to 13.4 deg gives 99.7% at 13.4 deg but only 97% at 0 deg; conventional 830 nm tuned to 0 deg gives 99.7% at 0 deg but 92.0% at 19 deg. [verified] [EP1843201]
- Mitsui patent: design requires >=99% transmittance at 193 nm; membrane preferably <=1 um (examples 829 nm and 281 nm). [verified] [US8815476]
- SPIE 3748 (1999) "Pellicle for ArF excimer laser photolithography": fluoropolymer transmission >99.5% at peak at 193 nm. [likely, abstract via search snippet] [SPIE3748]
- Transmission at 248 nm (KrF) for nitrocellulose/fluoropolymer membranes: no number found. [unverified]
- Optical pellicle transmittance generally >99% at the exposure wavelength. [likely] [SE21]

### 2.3 Photodegradation, lifetime
- Mechanism (SPIE 3748): ArF laser etches the film from the surface, thickness decreases and surface roughens while polymer chemistry is unchanged. [likely, snippet] [SPIE3748]
- Mitsui patent claim: transmittance falls from 99.7% to 98.0% only after >=40 kJ/cm2 (preferably >=60 kJ/cm2) of ArF dose; thickness loss <=4 nm (preferably <=2.5 nm) after 20 kJ/cm2 at 1 mJ/cm2/pulse, 500 Hz. [verified for claims in patent; real-world lifetime not given] [US8815476]
- Another patent (assignee not confirmed) targets a thickness drop of at most 5 nm before 1420 J/cm2 total dose. [unverified]
- Intel patent: CYTOP transmits only ~20% at 157 nm and 1-100 J/cm2 can drop transmission "by as much as 100%" at 157 nm; most polymers work at 193 nm but degrade rapidly at shorter wavelength (why F2 157 nm pellicles failed). [verified] [US7314667]
- A 2% dose error gives ~10% CD variation (so transmission changes >1% need compensation). [verified, patent statement] [US7314667]

### 2.4 Haze / outgassing
- ArF haze is mostly ammonium sulfate crystals ((NH4)2SO4) grown on the mask under 193 nm and moisture/AMC. [likely, search summaries of SPIE/patent text] [SPIE5567, SPIE11177]
- Pellicle frames (anodized Al) and adhesives can supply ammonium/sulfate ions; one patent reports no haze when sulfate, nitrate, chlorine and organic acid ions were each <=1.1 ppm. [likely, snippet] [US7927763-snippet]
- 2019 EMLC paper argues haze can't be solved by pellicle makers alone (pellicle x mask x fab environment interaction). [likely] [SPIE11177]
- Mo from MoSi phase-shift film forms Mo oxide / ammonium molybdate haze in ArF. [likely] [SPIE-search]

### 2.5 Mounting/demounting, standards
- DUV pellicle is mounted on the mask after mask shop final clean/inspection and can be removed for rework; EUV uses studs (see 3.3). [likely; for DUV, general practice] [Lev05]
- SEMI P5 "Specification for Pellicles" (current revision SEMI P5-0416, reapproved 1221). SEMI P1 = Hard Surface Photomask Substrates; P37 = EUV Lithography Substrates and Blanks; P40 = Mounting Requirements for EUV Lithography Masks; P34 = 230 mm square photomask substrates. [verified titles; content not read] [SEMI-store]
- I found no separate SEMI standard dedicated to EUV pellicles (not an absence proof). [unverified]

### 2.6 Makers and prices
- Mitsui Chemicals (sales since 1984; EUV licensee). [verified] [MC21]
- Shin-Etsu Chemical: ArF pellicle patent (EP1843201, inventor Toru Shirasaki); a distributor page says three grades for KrF, dry ArF, immersion ArF. [verified patent; grades via third-party page = likely] [EP1843201, microsi]
- Asahi Kasei: pellicle maker (memory only). [unverified]
- Korea: FST and S&S Tech (Samsung bought 8% of S&S Tech for 65.8 B KRW in 2020 and 6.9% of FST for 43 B KRW in 2021). [verified] [TheElec23]
- DUV pellicle price: a few hundred thousand KRW, top models about 1 M KRW. [likely] [TF-Jan26 relaying TheElec]
- Photomask cost: about 500 M-1 B KRW (TheElec); ~$100k optical vs ~$300k EUV (SE21 analyst estimates). [likely] [TheElec23, SE21]

---------------------------------------------------------------------

## 3. EUV pellicle structure and requirements

### 3.1 Why EUV is different
- Solid materials are mostly opaque at 13.5 nm, so the film must be extremely thin: ~50 nm for ASML's first-generation pellicle gave ~10% single-pass loss. [verified] [B17]
- Imec: "Most materials absorb very strongly at the more energetic 13.5 nm EUV wavelength"; few materials have potential for >90% EUV transmission. [verified] [SE21]
- EUV masks are reflective, so light crosses the pellicle twice (in and out); 90% single pass = 81% double pass. [verified] [SE16, Nam22]
- Mask chief ray angle is about 6 degrees at 0.33 NA (mask-side tilt; telecentric at wafer, not at mask). [likely: patents and BACUS/SHARP papers] [US8539393, escholarship-SHARP via search]
- Simulation setups use 0.33 NA, 4x, 2.5 mm standoff, 6 deg incidence, 13.5 nm. [verified] [Kim25b]
- EUV reflector: 40-50 alternating Si/Mo layers. [verified] [SE16]
- Scanner light loses ~30% per mirror over ~7 mirrors (so every % of pellicle loss is expensive). [verified, as stated by article] [SE16]
- The pellicle sits in vacuum / low-pressure H2 inside the scanner; the film is cooled by radiation only, so emissivity is key. [verified] [SE16, Wi23, IM16, B17]
- EUV induces a hydrogen plasma in the scanner that etches carbon-based and other films. [verified] [JM3-21 (Crossref abstract), B17]

### 3.2 ASML NXE pellicle assembly
- Design: removable. Four studs (the only interface to the reticle) are glued to the reticle front side with the SFT (stud fixation tool); the MDR (mount/demount/remount) tool attaches or detaches the pellicle assembly; the SRT (stud removal tool) removes studs by heating. [verified] [B17]
- Frame/membrane attach to the studs by four internally elastically decoupled, spring-loaded fixtures, minimizing overlay impact. [verified] [B17]
- Slit: 0.2 mm gap between the reticle and the pellicle frame, which equalizes pressure while suppressing particles; no particle transport through the gap observed. A filter-based closed design (Mitsui) was shown as a future option. [verified] [B17]
- Removability lets the reticle be inspected with 193 nm patterned-mask inspection (poly-Si film is opaque at DUV). [verified] [B17]
- Overlay: max 0.17 nm effect of stud + pellicle with preliminary tooling; repeated remount <60 pm. [verified] [B17]
- Defectivity: after 7000 cumulative wafers, no reticle front-side adders >68 nm. [verified] [B17]
- Lifetime target for production pellicles: exposure of 10,000 wafers (2017 target). [verified] [B17]
- Imaging: transmission non-uniformity is the main contributor to pellicle-induced CD effects; stray light from DUV reflection can be removed by an extra filter in the optical column (DGL-m); CDU example 2.06 nm to 1.59 nm with the filter. [verified] [B17]
- Mechanical: pellicle may not deflect more than the clearance in the pod; differential pressure during load-lock vent/pump-down is set by vent speed, gap restriction, volume. [verified] [B17]
- imec pellicle test criterion: <0.5 mm deflection at DP = 2 Pa (a stated requirement); Choi/Kim cite the same. [verified] [IM16, Kim-SK23]
- Pellicle prestress limits deflection under differential pressure; essential for size scaling. [verified] [B17]
- Free-standing area about 110 x 144 mm (see section 0 item 7). [verified] [Choi24 (Crossref), Wi22b]
- ASML first-gen emissivity of the coated pellicle about 0.3-0.45. [verified] [B17]
- Frame material and exact frame height of the NXE pellicle: not found in the sources I could open. [unverified]
- Patents: stand-off between reticle and pellicle "about 2 mm to about 5 mm" on studs (generic EUV frame patent); "only ~3.0 mm of space" in early EUV exposure device. [likely, snippets] [patent-search]

### 3.3 Requirements
- Single-pass EUV transmission ideally >90%. [verified] [B17]
- Transmission non-uniformity: 0.4% (ASML ~2020) improved to 0.2% (new prototype). [verified] [SE21]
- EUV reflectivity <0.04% (spec), new prototype <0.005%. [verified] [SE21, Wi23]
- Mechanical: <0.5 mm deflection at 2 Pa. [verified] [IM16]
- Power endurance >400 W and lifetime >315 h (as listed fabrication requirements in a 2023 paper). [likely] [Kim-SK23]
- EUV energy density above 5 W/cm2 in a hydrogen environment for graphite pellicles. [likely] [Nam22]
- Throughput loss from low transmission: 11-20% for early pellicles (analyst estimate); dose loss is roughly 1 - T^2. [likely; throughput effect] [SE21]
- Why dose loss matters: a pellicle with 85% single-pass T passes 72% in two passes: calculated by me (0.85^2). [derived]
- Heat: absorbed power ~ all re-radiated at steady state; imec model uses P at reticle = 0.2 x P_source and slit area 1e-3 m2, relating transmission, emissivity and max temperature at 250 W. [verified (slide text)] [IM16]
- Radiation is the only practical heat path in the pellicle environment. [verified] [SE16]
- Temperatures: ASML pellicle "up to 500 C in a high-vacuum environment" (ASML story); 2016 estimates of 600-1000 C for polysilicon at 125 W with ASML's heat-dissipation layer keeping poly-Si <=600 C; 686 C at 250 W; Samsung single-crystal Si with B4C cap: 323 C at 250 W. [likely; SE16 internally inconsistent] [ASML22, SE16]
- ASML heat-load figures: at 125 W peak ~2.8 W/cm2; at 250 W ~5 W/cm2. [likely] [SE16]
- Silicon melts at 1414 C. [verified] [SE16]
- Power capability ASML first gen: at least 125 W (2017); 250 W "current generation" (several sources); metal silicide 400 W (SE21). [verified/likely] [B17, SE21]
- Intel (Liang): "pellicle films capable of long lifetime at 250 watt EUV remain a critical gap". [verified quote] [SE16]
- IBM SiN (16-20 nm): 87.3% T, limited to ~80 W; Mehew cites ~14% absorption for 16 nm a-SiN and failure above 80 W. [verified] [SE16, Mehew23]
- Hydrogen plasma/radicals: carbon-based films need chemical resistance; imec showed PVD/ALD capping layers. [verified] [B17]
- Particle stopping: gap/slit and (for closed designs) filters stop particles; porous CNT films still stop particles per imec/Mitsui claims but measured data not found. [unverified]

### 3.4 Inspection with the pellicle on
- Poly-Si/MeSi pellicles block 193 nm inspection; options: remove the pellicle (ASML's retractable design) or inspect at 13.5 nm (Lasertec APMI, actinic). [verified] [B17, SE21, Hankyung25]
- Actinic inspection tool estimated at ~$500 M in 2016 (analyst). [likely] [SE16]
- CNT pellicles are transparent to DUV; Samsung+KLA (SPIE, Sept 2025) inspected an EUV mask with CNT pellicle using KLA's 193 nm 647eS; detection improved 52.5% (1D) / 48.9% (2D holes) with an "open absorber" reference; claimed ~40% lower operating cost than existing equipment; shadow near frame: not possible at 1.7 mm from frame, warning at 2.0 mm, circuit area >2 mm. [likely, Korean press report] [Hankyung25]

---------------------------------------------------------------------

## 4. EUV membrane materials

### 4.1 Polysilicon + SiN cap (generation 1)
- Structure: polycrystalline Si core ~50 nm, SiN capping, plus an emissive layer; sketch in imec slides: metal / SiN / pSi / SiN. [verified] [B17, IM16]
- Transmission: ~85% initial (2016), >88% by 2020 for ASML pellicles. [likely] [SE16, SE21]
- Power: >=125 W (2017); roughly 250 W later; failure at higher power through film temperature (structural change, melting, layer diffusion). [verified] [B17]
- Samsung (IEUVL 2015): c-Si is thermally more stable than p-Si; silicon transitions occur above a threshold temperature; B-type caps instead of SiN proposed. [verified] [B17]
- Intel/Shin-Etsu early gridded pellicles: 50 nm Si membrane with wire grid. [verified] [B17, Kim-SK23]

### 4.2 Metal silicide (MeSi)
- ASML says it built "a silicide composite pellicle that was both transmissive and robust" after the 2016 multilayer concept. The exact silicide ASML/Mitsui use is not public in the sources I could read. [verified for the quote; composition unverified] [ASML22]
- ASML patent US 12,436,454 B2 (granted 2025-10-07): pellicle membrane with metal silicide or doped metal silicide core layer. Another ASML patent family says silicide may be Mo, Ru or Zr silicide, with nitride layers (TiN) slowing silicide formation. [likely, snippets] [US12436454, patent-search]
- Third-party speculation: "may use SiNx or ZrSi2" for TSMC's in-house pellicle; unconfirmed. [unverified] [Toms-TSMC]
- ASML metal-silicide prototype: 90.6% T, 0.2% non-uniformity, <0.005% reflectivity, 400 W. [likely] [SE21]
- Mikroniek 2022: 90% T, 380 W, compatible between low-NA and high-NA platforms. [verified (read)] [Mik22]
- Choi/Park/Hong (Nanotechnology 2024): MeSix pellicle, full-size 110 x 144 mm, >90% T, <0.04% reflectance, survived 20,000 wafers at 400 W. [likely: Crossref abstract summary] [Choi24]
- MoSi2 (Hanyang, SPIE 11517, 2020): 28 nm MoSi2, 89.33% T, 0.003% reflectance, comparable thermal durability at 300 W matched power; MoSi2 melting point 2030 C. [likely] [SE20, SPIE11517]
- MoSi2 optical constants n = 0.9693, k = 0.0043 at 13.5 nm; simulated >90% for 20 nm MoSi2 (10 x 10 mm membrane). [verified] [Kim25]
- MoSi2 emissivity depends on phase: 0.375 (amorphous), 0.439 (hexagonal, 600 C anneal), 0.277 (tetragonal, 900 C anneal); peak temperature at 1.5 W/cm2: 643, 608, 729 C. Hydrogen radical durability "remains a challenge". [verified] [Kim25]
- ZrSi2 (Wi 2023): final pellicle 18 nm ZrSi2 + 3 nm Si + SiNx: 92.7% T, reflectivity 0.033% (<0.04%); fracture pressure 6592 Pa vs 1116 Pa for SiNx; UTS 3.5 vs 0.5 GPa; emissivity 0.25 (10 nm) to 0.43 (40 nm). No hydrogen test. [verified] [Wi23]
- ZrSi2 simulation: for >90% T the film must be <=20 nm if k > 0.006. [verified] [Wi23]
- Ru as emission layer: emissivity 0.48 as deposited (0.43 after 500 C anneal); but EUV reflectivity >0.04% limits its use. SiNx alone: emissivity ~0.003. Ru-capped SiNx peaked 507-528 C at 1 W/cm2. [verified] [Wi22b, Wi23]
- Ru/SiNx degradation: transmission 80.5% to ~78-79% after 9 h at 450 C by oxidation of Si-rich SiNx through Ru voids. [verified] [Wi22a]
- Status: Mitsui supplies ASML-licensed pellicles since 2021; TSMC reportedly introduced MeSi pellicles from Mitsui in 2019. Samsung reportedly will "stick to MeSi" at Taylor. [likely] [MC21, TF-Jan26, Toms-Samsung]
- Early-2026 note: FST's handling equipment supports both CNT and MeSi pellicles. [likely] [TF-Jan26]

### 4.3 Carbon nanotube (CNT)
- imec program: since 2015 with CNT suppliers (Canatu, Lintec of America, Nano-Science & Technology Center); first public full-field CNT pellicle test 2020. [verified] [IM20, SE20]
- Test: multiple CNT pellicles mounted on reticles, exposed in imec's NXE:3300; single-pass EUV T up to 97%; potential to survive >600 W; imaging impact "low and correctable" (CD, dose, transmission). Lifetime for HVM remains open. [verified] [IM20]
- SE21: imec CNT absorption 95.3-97.7% range (i.e. T up to 97.7%) on ASML scanners. [likely] [SE21]
- JM3 2021 (Timmermans et al., imec): uncoated films survived 600 W-equivalent in scanner-like H environment but showed structural changes on prolonged exposure; MWCNT lose less transmission than SWCNT; a coating protected the CNT; coating likely needed for current scanner conditions. [verified via Crossref abstract] [JM3-21]
- Same programme (imec abstract found by search): coatings gave >3x lifetime in H-plasma tests; EUV T 98% uncoated vs 95% coated. [unverified, snippet only] [search]
- imec 2016 slides: SWCNT diameter ~1 nm, MWCNT 5-30 nm; CNT forms a strong 2D network; uncapped CNT films have very high EUV T; PTB scattering: small increase vs SiN, comparable to Mo/Si mirror surface; bulge test: CNT max deflection <0.1 mm (vs SiN films); H* exposure for 130 h shown by Raman D/G ratio; coated CNT show flatter response after initial H* exposure. [verified] [IM16]
- Why CNT is mechanically useful: CNT film deflection <0.1 mm at 2.2 Pa/s flow in imec's bulge test. [verified] [IM16]
- DWCNT networks (imec/ICFO): 8.6 nm films; porosity 0.301 (SWCNT 0.254); in-plane effective thermal conductivity ~49.5 W/m/K (skeleton ~257 W/m/K); a polysilicon pellicle ~83% T, thin graphite ~70% T (700 W/m/K), a-SiN ~2.7 W/m/K. [verified] [Mehew23]
- CNT pellicle properties tunable by tube type, film density, bundle size and composition. [verified] [JM3-21]
- Mitsui/imec: partnership signed 2023-12-14 (Semicon Japan): imec supplies consultation + EUV scanner validation; Mitsui commercializes; pellicle >=94% T and >1 kW; target introduction 2025-2026 with 600 W+ and logic beyond 2 nm. [verified] [MC23]
- Mitsui plant release 2024-05-28: CNT pellicles for next-gen EUV, plant at Iwakuni-Ohtake, capacity 5,000 sheets/yr, completion Dec 2025 (tentative), >=92% T, light resistance for >1 kW, aimed at 600 W+ and High NA (0.55). Investment not disclosed. [verified] [MC24]
- Status Aug 2026: Mitsui Q&A (FY2026 Q1 results): "pilot operation of the new plant has begun, and customer evaluations of pilot products are currently progressing smoothly"; start-up costs weigh on Q2. So no volume shipment announced as of that document. [verified (PDF text); date taken from file name] [MC-QA26]
- Canatu: floating-catalyst CVD growth, dry deposition onto open frame (no wet dispersion); claims up to 97% EUV T, stable to 1500 C in vacuum, first CNT100 SEMI reactor shipped Sept 2024 and passed SAT; commercial production licence to FST. Vendor claims. [likely] [Canatu-EUV]
- Canatu claims other options deteriorate at >=800 W; "productivity increase 8-15%" (page also says 7-15%). Vendor estimate. [unverified] [Canatu-EUV]
- Korea: Awesomeray (startup) supplies CNT membranes only; exclusive agreement with S&S Tech; full-size membrane completed (2025); Canatu said to have sold equipment to FST and TSMC (~8 B KRW each, estimate); market estimate 1 T KRW by ~2030 (High-NA CNT), 3 T KRW incl. low-NA, demand 50-60k sheets/yr. Press column. [likely] [Daum25]
- FST has a Canatu-based route; per SK Securities, expected to obtain ASML certification of its CNT pellicle "within this year (2025)" and enter market next year; no confirmation of certification found. [unverified] [search-FST]
- CNT pellicle: porous mesh with pores tens of nm or smaller; transmits DUV (Samsung says much higher than MeSi). [likely] [Hankyung25]
- Weaknesses: H plasma etching (needs capping, which lowers T); structural change over time; lifetime in HVM scanner still the open item; membranes made of bundles so particle stopping/scatter must be shown. [verified for H etching; others from imec statements] [IM20, JM3-21, B17]
- Patents propose ALD/PEALD protective films on CNT, Ru-O-X (X = Mo, Ti, Zr, Nb) layers; reducing coating amount raises T. [likely, patents] [US12663709 snippet]

### 4.4 Other materials
- Silicon nitride (IBM, 16-20 nm): T 87.3% single pass at 20 nm, overheats above ~80 W, thermal conductivity ~2.7 W/m/K; SiNx 40 nm (Hanyang test) T about 78-80%. [verified] [SE16, Mehew23, Wi22a]
- Hole-patterned SiNx (Hanyang 2025): reference 78.9% T; 17% open ratio 82.1%; 40% open ratio 86.3%; burst pressure 4249 Pa (ref) vs 3856 Pa (patterned); full pellicle would be 110 x 144 mm; still below 90% target. Also simulated 6 deg, 2.5 mm standoff, NA 0.33. [verified] [Kim25b]
- Graphite (NGF, Samsung/SKKU 2015): 92% T at 18 nm; 52.6% T for 100 nm (calc). [likely, abstract/SI snippet] [Nanoscale15]
- NGF 100 x 100 mm, 21 +/- 1.2 nm: 87.2% T (30 x 30 mm centre, RSD 0.78%); a 14 nm 10-mm sample 91.6%; monolayer graphene absorbs ~0.2% of EUV; interlayer spacing 0.33-0.34 nm. [verified] [Nam22]
- NGF patent: graphite about 90% T at ~16.4 nm. [likely, patent text via search] [US10001700]
- Imec: thin graphite ~70% T with ~700 W/m/K (as cited by Mehew). [verified as citation] [Mehew23]
- Mo/multilayer graphene/SiN composite membranes (Nanotechnology 2026): title only. [unverified] [EuropePMC]
- Boron-type capping (B4C) instead of SiN proposed by Samsung 2015. [verified] [B17]
- Ru: too reflective (>0.04%) but good emitter (see 4.2). [verified] [Wi23]
- SiC, h-BN, Zr-based, Mo/Si multilayer membranes: no source read. [unverified]
- Graphene Square and FST were listed as in R&D for EUV pellicles (2021); Teledyne develops membranes with ASML (2021 statement). [likely] [SE21]
- Brouns (2017): carbon-based pellicles "can enable EUV transmission values of over 90% single pass". [verified] [B17]

---------------------------------------------------------------------

## 5. Why these materials: selection logic

EUV photon energy = 12398.42 / 13.5 = 91.84 eV. [derived]

### 5.1 Absorption edges
- Si L2,3 edge sits at ~99.8 eV, just above 91.84 eV: Henke f2 for Si is 0.447 at 91.84 eV, 0.515 at 99 eV and jumps to 2.13 at 100 eV. [verified: computed from CXRO/Henke f2 file si.nff] [CXRO]
- So Si is transparent just below its L edge and strongly absorbing above it; this is why Si (and Mo/Si) is the EUV mirror material and why Si-based films can reach ~90%. [likely, physics + data]
- Henke f2 at 91.84 eV (computed): Be 0.152, B 0.382, Si 0.447, C 0.766, Zr 1.070, Mo 1.227, Ru 2.827. [verified: computed] [CXRO]

### 5.2 Attenuation lengths at 13.5 nm (computed by me)
Method: mu = 2 r_e lambda N_A rho f2_total / A, attenuation length = 1/mu (intensity), f2 from CXRO Henke nff files (Henke, Gullikson, Davis, ADNDT 54, 181, 1993), bulk densities I assumed: Si 2.33, Mo 10.28, Zr 6.51, C 2.2 (graphite-like), B 2.34, Ru 12.37, Be 1.85, Y 4.47, Nb 8.57, Si3N4 3.17, MoSi2 6.24, ZrSi2 4.88, SiO2 2.2, B4C 2.52, SiC 3.21 g/cm3. Compound values assume stoichiometry and bulk density. Single-pass transmission = exp(-t/L).

| Material | Att. length (nm) | T at 10 nm | T at 20 nm | T at 50 nm |
|---|---|---|---|---|
| Be | 699 | 98.6% | 97.2% | 93.1% |
| Si | 588 | 98.3% | 96.7% | 91.9% |
| C at 1.0 g/cc (porous CNT-film-like, illustrative) | 342 | 97.1% | 94.3% | 86.4% |
| ZrSi2 | 336 | 97.1% | 94.2% | 86.2% |
| Zr | 286 | 96.6% | 93.2% | 83.9% |
| Y | 274 | 96.4% | 93.0% | 83.3% |
| B | 264 | 96.3% | 92.7% | 82.8% |
| MoSi2 | 251 | 96.1% | 92.3% | 81.9% |
| SiC | 225 | 95.6% | 91.5% | 80.1% |
| Nb | 221 | 95.6% | 91.4% | 79.8% |
| B4C | 209 | 95.3% | 90.9% | 78.7% |
| Mo | 166 | 94.2% | 88.6% | 74.0% |
| C at 2.2 g/cc | 156 | 93.8% | 87.9% | 72.5% |
| Si3N4 | 125 | 92.3% | 85.2% | 67.1% |
| SiO2 | 100 | 90.5% | 81.8% | 60.6% |
| Ru | 63 | 85.3% | 72.8% | 45.3% |

[verified as computation; inputs assumed, so tag results "likely" for use in print] [CXRO + my script]
- Cross-checks: 50 nm Si gives 91.9% (ASML says ~50 nm pellicles lose ~10%, B17); MoSi2 20 nm gives 92.3% vs Kim25's simulated ">90%" for 20 nm; ZrSi2 20 nm gives 94% (Wi23 measured 18 nm ZrSi2 composite stack at 92.7% after adding Si and SiN layers). [verified consistency] [B17, Kim25, Wi23]
- Si3N4 and SiO2 are bad (O and N absorb more per atom and the oxides are dense); this is why native oxide and SiN caps cost transmission: ~0.9% per nm SiO2, ~0.4% per nm Si2N2O (as cited). [verified for citation] [Wi22a]
- Ru (best emitter, cap/thermal layer) loses ~15% already at 10 nm: why Ru is restricted to <=3-4 nm and has high reflectivity. [derived + Wi23]

### 5.3 Why metal silicide replaced poly-Si
- Poly-Si has high T but low emissivity and limited high-temperature durability ("Si offers high transmittance but limited high-temperature thermomechanical durability"). [verified] [Wi23]
- Silicides add emissivity (0.25-0.44 depending on phase/thickness) and tensile strength (ZrSi2 UTS 3.5 GPa vs SiNx 0.5 GPa), and have high melting points (MoSi2 2030 C). [verified] [Wi23, Kim25, SE20]
- Silicide chosen because Mo/Zr/Si are all relatively transparent near 92 eV and silicides are thermally stable. [likely: inference from data; ASML does not state reason] [CXRO, ASML22]
- ASML's own words: ideal pellicle >90% T, chemically stable, thermo-mechanically resistant under EUV/H2; no single layer fulfils all, so multilayer architectures plus nm-thin coatings to raise IR emissivity and prevent oxidation. [verified] [B17]

### 5.4 Why CNT is attractive and its weaknesses
- Low effective density, high mechanical strength -> thinner film for the same strength -> higher T; higher emissivity and thermal stability. Brouns/imec: carbon proposed for "better mechanical strength (thus, thinner, more transmission) and better heatload capability". [verified] [B17]
- At the same absorption coefficient, a porous film with density ~1 g/cc and 20 nm mass-equivalent gives ~94% (my computation, illustrative); real films are 8-60 nm bundles. [derived] [CXRO]
- Transmission can reach 97% without caps; DUV transparent so DUV inspection through pellicle works. [verified] [IM20, JM3-21]
- Weaknesses: H plasma/radical etching (needs capping and lowers T), structural change, porosity vs particle stopping, scattering (small increase), manufacturing uniformity/yield, lifetime. [verified] [JM3-21, IM16, IM20]
- Imec TPA: "CNT without capping layer has very high transmission" but "improving emissivity cannot be at the penalty of too much transmission loss". [verified] [IM16]
- Imec patent-style claim: bundle diameter >=6 nm gives acceptable temperature at scanner powers (patent snippet). [unverified] [search]

---------------------------------------------------------------------

## 6. Next-generation infrastructure and candidates

### 6.1 High-NA
- High-NA tools: ASML EXE:5000 (0.55 NA), anamorphic 4x/8x, half field (26 x 16.5 mm on wafer vs 26 x 33). [verified] [ASML-vanSchoot slides, imec-HighNA]
- Why anamorphic: multilayer mirror reflectivity falls at large angles; traditional 4x angles are too large; slide shows reflectivity curve with markers ~8, ~11, ~18 deg; mask stage accelerates ~4x, wafer stage ~2x to compensate half field. [verified for slide text; meaning of each angle likely] [ASML-vanSchoot slides]
- Mask is still the 6-inch (152 mm) standard; slides show 104 x 132 mm area. [likely] [ASML-vanSchoot slides, Intel/ASML via search]
- imec/ASML: "ASML has engineered a pellicle with 90% transmission, which can handle 380 W source power and is fully compatible between the low-NA and high-NA platforms." Also "the 8x magnification comes with the benefit of reduced power density on pellicle and mask level." [verified (read)] [Mik22]
- High-NA mask-side NA: 0.55/4 = 0.1375 in x; 0.55/8 = 0.069 in y (derived). [derived]
- A Korean column (Daum, April 2025): High-NA pellicles require >=94% T, >=800 C heat tolerance, full-size non-uniformity <=0.4%; Samsung asked FST and S&S Tech to develop High-NA pellicles. Press quote of Kim Se-hun; no data. [likely] [Daum25]
- A market report says no High-NA-specific pellicle has shipped commercially; SemiWiki analysis says High-NA thermal load is severe. Weak sources. [unverified] [Coherent-search, SemiWiki-search]
- Status of pellicle use on High-NA at Intel/TSMC/Samsung/SK hynix: no statement found. [unverified]
- High-NA tool status: EXE:5200 first shipment confirmed July 2025 (Intel); imec received EXE:5200, qualification expected Q4 2026; SK hynix received first mass-production High-NA tool (EXE:5200B) at M16 in Sept 2025 and plans High-NA in DRAM mass production by 2028; Samsung also targets 2028. [likely] [TF-Jul25, ITmedia-Mar26, Herald-Sep26]
- Intel: High-NA on select layers of 18A development and a few layers of 14A, with low-NA fallback. [likely] [Intel/ASML via search]
- TSMC reportedly plans to rely on mask pellicles instead of High-NA for 1.4 nm/1 nm (press, unconfirmed). [unverified] [Wccftech-search]

### 6.2 Source power
- EUV source power evolution quoted in sources: 80 W to 125 W (2016 plan) -> 250 W (2016-17 gen) -> 400 W (ASML MeSi target) -> 600 W+ (scanner generation targeted with 2025-2026 CNT pellicle). [likely] [SE16, SE21, MC23]
- ASML 1000 W: reported demonstration of a ~1 kW source (three lasers, ~100,000 tin droplets/s), aimed at ~330 wph (vs ~220), for mass production around 2030; pellicle needs for 1 kW are a stated driver. [likely, press coverage of a Reuters report] [Techspot-Feb26, Toms-1kW]
- ASML pellicle research (van de Kerkhof, "Towards a 1000W-compatible EUV pellicle", Photomask Technology 2024; discusses Si-based composite and CNT pellicles, robustness to power and H plasma, transmission, overlay). Abstract not read. [unverified for content] [SPIE13216 via search/Crossref]
- Mitsui-linked paper: "Latest developments of CNT based pellicles for high-power EUV lithography" (Lima, Ueda, Kondo, Harada, EUVL 2023); "Improving lifetime and EUV transmission of CNT based pellicles" (Furuya, SPIE 2026). Abstracts not read. [unverified] [Crossref]
- Canatu claims other pellicle options deteriorate at >=800 W. [unverified, vendor] [Canatu-EUV]

### 6.3 Candidates and difficulty
- CNT: leading candidate for >=600 W and High-NA; lifetime under H plasma and coating vs T trade-off remain the issues; Mitsui in pilot (Aug 2026). [likely] [MC-QA26, JM3-21]
- Metal silicide: current production material; ~400 W demonstrated (20,000 wafers claim); not DUV transparent; limits beyond ~400-600 W not quantified in sources. [likely] [Choi24, SE21]
- Graphite/graphene: high thermal conductivity; T 87% at 21 nm for 100 mm, large-area fabrication difficult; not in production. [verified] [Nam22]
- Hole-patterned SiN: only 86% at 40% open ratio. [verified] [Kim25b]
- Hyper-NA (0.75 NA, possibly 0.85) is under study by Zeiss/ASML, possibly soon after 2030; SHARP microscope zone plates for 0.75 NA use 6.7 deg chief ray angle. No source on a hyper-NA pellicle. [likely for optics; pellicle unverified] [SemiEng-HyperNA, OSTI, SPIE-SHARP via search]
- Beyond-EUV (6.x nm) pellicle: no source found; a patent mentions 6.7 nm as a wavelength considered. [unverified] [US12436454]

### 6.4 Industry adoption
- TSMC: EUV since N7+ in 2019, held 42% (2019) to 56% (mid-2024, 130 tools) of EUV installed base; 2024 symposium: pellicle lifespan 4x, wafers per pellicle 4.5x, defects 80x fewer; reportedly converting a 200 mm fab to make pellicles; TSMC did not disclose the material. [likely] [Toms-TSMC, TheElec23]
- TSMC early: pellicles occasionally broke and halted lines; TSMC built handling guidelines. Initially went to production without a pellicle using frequent mask cleaning/inspection. [likely] [TheElec23, SE20]
- Samsung: has not used EUV pellicles in production so far (TheElec Sept 2025; pellicle-free with frequent inspection/cleaning), reason: breakage risk halting EUV tool costing millions of dollars; planning to use in selected core processes; Taylor fab (risk production 2H 2026) reportedly first Samsung fab with pellicles; ordered pellicle attach/detach/inspection tools from FST (KRW 25 B contract, Jan 2026). Samsung has 70+ EUV tools (second to TSMC). [likely] [TheElec23, TF-Jan26, Toms-Samsung]
- FST prototype reportedly meets Samsung transmittance, uniformity, thermal resistance and H plasma durability requirements, with particle problems; unit price talks under 50 M KRW. [unverified: TheElec text not opened, summary only] [search-FST]
- S&S Tech reported with 91% transmittance product and FST ~90% (2023); neither adopted by Samsung then. [likely] [TheElec23, Digitimes23]
- Logic vs memory: logic chips are larger/more complex so a single defect is costly; pellicles matter most for large dies; memory may do without because of redundancy (2016 opinion) and Samsung/SK hynix historically pellicle-free. SK hynix pellicle usage: no source found. [likely for logic/memory reasoning; SK hynix unverified] [ASML22, SE16, SE21]
- Intel: supported ASML pellicle development; early tests at 40 W source; no stated production use found. [likely] [ASML22, SE16]
- Layer detail (which layers use pellicles at which fab): not public in what I found. [unverified]
- Cost: see section 0 item 8; mask cost ~$300k EUV (analyst); defect on EUV mask yield effects: single-die reticle 100% loss, 25-die 4% (analyst scenario). [likely] [SE21]
- Market sizing from press (Awesomeray): 50-60k pellicle sheets/yr demand ~2030 (CNT High-NA 1 T KRW). [unverified] [Daum25]

---------------------------------------------------------------------

## Bibliography (keys)

- **B17**: D. Brouns, "Development and performance of EUV pellicles", Advanced Optical Technologies 6(3-4):221-227, De Gruyter, 2017. DOI 10.1515/aot-2017-0023. https://www.frontiersin.org/articles/10.1515/aot-2017-0023/pdf (full text read)
- **SE16**: M. LaPedus, "Next EUV Challenge: Pellicles", Semiconductor Engineering, 2016-04-27. https://semiengineering.com/next-euv-challenge-pellicles/
- **SE21**: M. LaPedus, "EUV Pellicles Finally Ready", Semiconductor Engineering, 2021-03-22. https://semiengineering.com/euv-pellicles-finally-ready/
- **SE20**: "Manufacturing Bits: Oct. 12", Semiconductor Engineering (year inferred 2020). https://semiengineering.com/manufacturing-bits-oct-12
- **ASML22**: "Indistinguishable from magic" (EUV pellicle story), ASML, 2022. https://www.asml.com/en/company/stories/2022/the-euv-pellicle-indistinguishable-from-magic
- **MC21**: Mitsui Chemicals, "Mitsui Chemicals Commences Commercial Production of EUV Pellicles", 2021-05-26. http://ap.mitsuichemicals.com/mci/mci-news/2021/2021_0526.htm
- **MC23**: imec press release, "imec and Mitsui Chemicals sign strategic partnership agreement to commercialize CNT pellicle", 2023-12-14. https://www.imec-int.com/en/press/imec-and-mitsui-chemicals-sign-strategic-partnership-agreement-commercialize-cnt-pellicle (also bits&chips 2023-12-18)
- **MC24**: Mitsui Chemicals, CNT pellicle production facilities release, 2024-05-28. https://jp.mitsuichemicals.com/en/release/2024/2024_0528_1/index.htm
- **MC-QA26**: Mitsui Chemicals, Q&A for FY2026 Q1 results, PDF event_260820e (Aug 2026). https://in.mitsuichemicals.com/content/dam/mitsuichemicals/sites/mci/documents/release/2026/event_260820e.pdf
- **IM20**: imec, "Imec demonstrates CNT pellicle utilization on EUV scanner", 2020-10-06. https://www.imec-int.com/en/press/imec-demonstrates-cnt-pellicle-utilization-euv-scanner ; bits&chips 2020-10-06 https://bits-chips.com/article/imec-develops-carbon-nanotube-euv-pellicle
- **IM16**: E. Gallagher et al. (imec), "Introducing the EUV CNT pellicle", EUVL Symposium 2016 (Hiroshima), slides. https://euvlsymposium.lbl.gov/pdf/2016/Oral/Wed_S1-3.pdf
- **JM3-21**: M. Y. Timmermans et al., "Carbon nanotube EUV pellicle tunability and performance in a scanner-like environment", J. Micro/Nanopatterning, Mater., Metrol. 20(3):031010, 2021. DOI 10.1117/1.JMM.20.3.031010 (abstract via Crossref)
- **Mehew23**: J. D. Mehew et al., "Enhanced Thermal Conductivity of Free-Standing Double-Walled Carbon Nanotube Networks", ACS Appl. Mater. Interfaces, 2023. DOI 10.1021/acsami.3c09210 (PMC10636713)
- **Kim25**: H. Kim et al., "Crystalline Phase-Dependent Emissivity of MoSi2 Nanomembranes for EUV Pellicle Applications", Nanomaterials 15(19):1488, 2025. DOI 10.3390/nano15191488
- **Wi23**: S. J. Wi et al., "Study on ZrSi2 as a Candidate Material for Extreme Ultraviolet Pellicles", Membranes 13(8):731, 2023. DOI 10.3390/membranes13080731
- **Wi22a**: S. J. Wi et al., "Investigating the Degradation of EUV Transmittance of an EUV Pellicle Membrane", Membranes 13(1):5, 2022. DOI 10.3390/membranes13010005
- **Wi22b**: S. J. Wi et al., "Investigation of the Resistivity and Emissivity of a Pellicle Membrane for EUV Lithography", Membranes 12(4):367, 2022. DOI 10.3390/membranes12040367
- **Kim-SK23**: S.-K. Kim, "Transverse Deflection for Extreme Ultraviolet Pellicles", Materials 16(9):3471, 2023. DOI 10.3390/ma16093471
- **Kim25b**: H. Kim et al., "Hole-Patterned Pellicles: ...", Materials 19(1):56, 2025. DOI 10.3390/ma19010056
- **Nam22**: K. B. Nam et al., "Fabrication of a 100 x 100 mm2 nanometer-thick graphite pellicle ... camphor-supported transfer", Nanoscale Advances, 2022. DOI 10.1039/d2na00488g
- **Nanoscale15**: "Large-scale freestanding nanometer-thick graphite pellicles for mass production of nanodevices beyond 10 nm", Nanoscale, 2015. DOI 10.1039/C5NR03079J (abstract via search)
- **Choi24**: M. Choi, C. Park, J. Hong, "Development and optimization of metal silicide EUV pellicle for 400W EUV lithography", Nanotechnology, 2024. DOI 10.1088/1361-6528/ad902d (abstract via Crossref)
- **SPIE11517**: "Mo silicide EUV pellicle", Proc. SPIE 11517, 115170A, 2020. DOI 10.1117/12.2572975 (via search/SE20)
- **MDPI-Phot25**: Photonics 12(3):266, 2025, article on Sn particles on SiNx pellicle (10 um printability). https://mdpi.com/2304-6732/12/3/266
- **Lev05**: H. J. Levinson, "Explanation of pellicles", Principles of Lithography 2nd ed., SPIE Press 2005 (SPIE Optipedia). https://www.spie.org/x33165.xml
- **IBM-patent**: US 4,131,363, V. Shea and W. J. Wojcik, IBM, filed 1977-12-05, granted 1978-12-26. https://patents.google.com/patent/US4131363A/en
- **EP1843201**: Shin-Etsu Chemical, EP1843201 (inventor T. Shirasaki, granted 2012-01-18). https://patents.google.com/patent/EP1843201A1/en
- **US8815476**: Mitsui Chemicals, "Pellicle membrane", US 8,815,476 B2 (granted 2014-08-26). https://patents.google.com/patent/US8815476B2/en
- **US7314667**: Intel, "Process to optimize properties of polymer pellicles and resist for lithography applications", US 7,314,667 (2008). https://patents.google.com/patent/US7314667B2/en
- **US5419972**: "Frame-supported pellicle for dustproof protection of photomask", US 5,419,972. https://patents.google.com/patent/US5419972A/en
- **US12436454**: ASML, "Pellicle membrane", US 12,436,454 B2 (2025-10-07). https://patentsgazette.uspto.gov/week40/OG/html/1539-1/US12436454-20251007.html
- **SPIE3748**: "Pellicle for ArF excimer laser photolithography", Proc. SPIE 3748, 1999. DOI 10.1117/12.360212 (search snippet)
- **SPIE5567 / SPIE11177**: ArF reticle crystal growth (SPIE 5567, 2004) and "Haze and pellicle material selection for haze-free..." (SPIE 11177, 2019, DOI 10.1117/12.2535666), via search summaries.
- **Mik22**: imec/ASML, "High-NA EUV lithography" article, Mikroniek 2022 no. 1, pp. 14-17. https://www.dspe.nl/wp-content/uploads/2022/02/Mikroniek-2022-1-High-NA-EUVL.pdf (text read)
- **ASML-vanSchoot slides**: J. van Schoot et al., "The High NA EUV exposure tool: nearing completion and next steps", EUVL Workshop 2023 (P1) and 2022 (P3). https://euvlitho.com/2023/P1.pdf
- **imec-HighNA**: "Preparing High NA EUV for high-volume manufacturing", imec. https://www.imec-int.com/en/articles/entering-high-na-euv-lithography-era
- **CXRO**: B. L. Henke, E. M. Gullikson, J. C. Davis, ADNDT 54, 181 (1993); files https://henke.lbl.gov/optical_constants/sf/{si,mo,zr,c,b,ru,n,o,y,nb,be}.nff (downloaded 2026-12-01; computed with my script)
- **Canatu-EUV**: Canatu, "EUV pellicles". https://canatu.com/products/semiconductor/euv-pellicles/
- **Daum25**: "ASML도 못 푸는 난제, 한국 스타트업이 푼다...CNT 펠리클", Daum/(press column), 2025-04-06. https://v.daum.net/v/20250406135400865
- **Hankyung25**: Hankyung column on Samsung/KLA CNT pellicle inspection, 2025-10-04. https://www.hankyung.com/article/202510045358i
- **TheElec23**: TheElec, Samsung not adopting Korean EUV pellicles, 2023-04-10. https://thelec.net/news/articleView.html?idxno=4487 ; Digitimes23: https://apps.digitimes.com/news/a20230428PD204.html
- **TF-Jan26**: TrendForce citing ETNews, 2026-01-22. https://www.trendforce.com/news/2026/01/22/news-samsung-accelerates-taylor-fab-ramp-up-domestic-euv-pellicles-reportedly-enter-u-s-line/
- **Toms-Samsung**: Tom's Hardware, Samsung Taylor fab and pellicles, 2026-01-29. https://www.tomshardware.com/tech-industry/semiconductors/samsungs-taylor-texas-fab-could-herald-a-breakthrough-for-the-chipmaker-company-plans-2026-risk-production-new-production-flows-pellicles-for-euv-patterning-as-site-targets-50-000-wspm
- **Toms-TSMC**: Tom's Hardware, TSMC EUV efficiency and in-house pellicles, 2025-09-17. https://www.tomshardware.com/tech-industry/semiconductors/how-tsmc-managed-to-increase-efficiency-of-asmls-euv-tools-system-level-optimizations-and-in-house-pellicles-chipmaker-boosted-euv-driven-wafer-production-by-30x-over-six-years-while-reducing-power-consumption-by-24-percent
- **Techspot-Feb26 / Toms-1kW**: coverage of ASML 1000 W source, 2026. https://www.techspot.com/news/111451-asml-pushes-euv-power-1000-watts-unlocking-up.html
- **TF-Jul25, ITmedia-Mar26, Herald-Sep26**: TrendForce 2025-07-17 (EXE:5200 shipment); ITmedia 2026-03 (imec EXE:5200) https://eetimes.itmedia.co.jp/ee/spv/2603/19/news074.html ; Herald 2026-09-09 (SK hynix High-NA) https://biz.heraldcorp.com/article/10867691
- **SEMI-store**: SEMI P5 "Specification for Pellicles" listing. https://store-us.semi.org/products/p00500-semi-p5-specification-for-pellicles
- **search-/snippet entries**: facts seen only in web-search summaries are tagged unverified or likely above; re-open the original before printing.
- **Other**: US8539393 / US7960074 (mask shadowing/chief ray angle patents), Fraunhofer-HighNA (Devaraj and Bottiglieri, publica.fraunhofer.de/handle/publica/410995), SemiEng-HyperNA (https://semiengineering.com/hyper-na-euv-the-next-extension-beyond-high-na-lithography-carl-zeiss-asml/), OSTI 2573790.
