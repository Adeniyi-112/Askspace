(() => {
  const KEY = "askspace_ai_theme";
  const buttons = [...document.querySelectorAll("[data-theme-choice]")];
  const status = document.getElementById("appearanceStatus");
  function apply(theme) {
    const value = theme === "dark" ? "dark" : "light";
    document.body.classList.toggle("dark-theme", value === "dark");
    document.documentElement.dataset.theme = value;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", value === "dark" ? "#0a1220" : "#101a35");
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.themeChoice === value)));
    status.textContent = value === "dark" ? "Dark mode is active across ASKSPACE." : "Light mode is active across ASKSPACE.";
  }
  let current = "light";
  try { current = localStorage.getItem(KEY) || "light"; } catch {}
  apply(current);
  buttons.forEach(button => button.addEventListener("click", () => {
    const next = button.dataset.themeChoice;
    try { localStorage.setItem(KEY, next); } catch {}
    apply(next);
  }));
  window.addEventListener("storage", event => { if (event.key === KEY) apply(event.newValue || "light"); });
})();