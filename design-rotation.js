/* ASKSPACE shared design rotation: one design changes every 10 minutes for everyone. */
(() => {
  const designs = [
    { theme: "design-midnight", layout: "layout-wide", name: "Midnight"},
    { theme: "design-editorial", layout: "layout-compact", name: "Editorial"},
    { theme: "design-mint", layout: "layout-asymmetric", name: "Fresh"},
    { theme: "design-violet", layout: "layout-wide", name: "Violet"}
  ];
  const period = 10 * 60 * 1000;

  function applyDesign() {
    const slot = Math.floor(Date.now() / period);
    const design = designs[slot % designs.length];
    document.body.classList.remove(
      "design-midnight", "design-editorial", "design-mint", "design-violet",
      "layout-wide", "layout-compact", "layout-asymmetric"
    );
    document.body.classList.add(design.theme, design.layout);
    document.documentElement.dataset.askspaceDesign = design.name;
    const nextBoundary = (slot + 1) * period;
    window.setTimeout(applyDesign, Math.max(1000, nextBoundary - Date.now() + 150));
  }

  applyDesign();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      const slot = Math.floor(Date.now() / period);
      if (document.documentElement.dataset.askspaceDesign !== designs[slot % designs.length].name) {
        applyDesign();
      }
    }
  });
})();
