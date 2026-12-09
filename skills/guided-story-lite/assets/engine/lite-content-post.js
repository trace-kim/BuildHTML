  // =====================================================================
  // ENGINE (lite) · lite-content-post.js. Fills in what a lite topic may leave out, before prep.js:
  // one depth level (핵심); per chapter its director, view, emphasis set and place, all named after the
  // chapter's id; its group (its short name) and sources; and a clickable part per place.
  // =====================================================================
  if (!PAGE.levels) PAGE.levels = [2];
  if (!PAGE.unit) PAGE.unit = '장';
  CHAPTERS.forEach((c) => {
    if (!c.dir) c.dir = c.id;
    if (!c.view) c.view = c.id;
    if (!c.emph) c.emph = c.id;
    if (!('place' in c)) c.place = c.id;
    if (!c.group) c.group = c.short;
    if (!c.src) c.src = [];
    if (!c.terms) c.terms = [];
    if (!c.more) c.more = [];
  });
  CHAPTERS.forEach((c) => {
    if (c.place && !PARTS.some((p) => p[0] === c.place)) PARTS.push([c.place, c.short, c.name, c.id]);
  });
