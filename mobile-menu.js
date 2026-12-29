(() => {
  function setupMenu() {
    document.querySelectorAll(".navbar").forEach((bar) => {
      const nav = bar.querySelector("nav");
      if (!nav || bar.querySelector(".mobile-menu-toggle")) return;
      const toggle = document.createElement("button");
      toggle.className = "mobile-menu-toggle";
      toggle.type = "button";
      toggle.setAttribute("aria-label", "Open navigation menu");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", "askspace-mobile-navigation");
      toggle.innerHTML = '<span></span><span></span><span></span>';
      nav.id = nav.id || "askspace-mobile-navigation";
      bar.insertBefore(toggle, nav);
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
        nav.classList.toggle("mobile-menu-open", open);
      });
      nav.addEventListener("click", (event) => {
        if (event.target.closest("a")) {
          nav.classList.remove("mobile-menu-open");
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Open navigation menu");
        }
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupMenu);
  else setupMenu();
})();