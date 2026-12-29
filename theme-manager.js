/* ASKSPACE global appearance controller */
(() => {
  const KEY = "askspace_ai_theme";
  const dark = () => document.body.classList.contains("dark-theme");
  function apply(value) {
    const enabled = value === "dark";
    document.body.classList.toggle("dark-theme", enabled);
    document.documentElement.dataset.theme = enabled ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", enabled ? "#0a1220" : "#101a35");
    document.querySelectorAll("[data-askspace-theme-toggle]").forEach(button => {
      button.innerHTML = enabled
        ? '<span class="theme-switch-icon" aria-hidden="true">☀</span><span class="theme-switch-copy"><strong>Light mode</strong><small>Switch appearance</small></span>'
        : '<span class="theme-switch-icon" aria-hidden="true">☾</span><span class="theme-switch-copy"><strong>Dark mode</strong><small>Switch appearance</small></span>';
      button.setAttribute("aria-label", enabled ? "Switch to light mode" : "Switch to dark mode");
      button.setAttribute("aria-pressed", String(enabled));
    });
  }
  let saved = "light";
  try { saved = localStorage.getItem(KEY) || "light"; } catch {}
  apply(saved);

  function mount() {
    const header = document.querySelector(".navbar, .topbar, body > header, .admin-shell .topbar");
    if (!header) return;
    const existing = document.getElementById("themeToggle");
    if (existing) {
      existing.classList.add("askspace-theme-button");
      existing.setAttribute("data-askspace-theme-toggle", "");
      return; // Assistant page already owns this control.
    }
    if (header.querySelector("[data-askspace-theme-toggle]")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "askspace-theme-button";
    button.setAttribute("data-askspace-theme-toggle", "");
    button.addEventListener("click", () => {
      const next = dark() ? "light" : "dark";
      try { localStorage.setItem(KEY, next); } catch {}
      apply(next);
    });
    const target = header.querySelector(".nav-actions, .top-actions, .topbar-actions");
    if (target) target.prepend(button);
    else header.appendChild(button);
    apply(saved);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
  window.addEventListener("storage", event => { if (event.key === KEY) apply(event.newValue || "light"); });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      try { apply(localStorage.getItem(KEY) || "light"); } catch {}
    }
  });
})();