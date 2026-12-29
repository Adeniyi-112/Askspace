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
      nav.id = "askspace-mobile-navigation";
      const backdrop = document.createElement("div");
      backdrop.className = "mobile-menu-backdrop";
      backdrop.setAttribute("aria-hidden", "true");
      const head = document.createElement("div");
      head.className = "mobile-menu-heading";
      head.innerHTML = '<div><span class="mobile-menu-kicker">YOUR SPACE</span><strong>Explore ASKSPACE</strong></div>';
      const close = document.createElement("button");
      close.className = "mobile-menu-close";
      close.type = "button";
      close.setAttribute("aria-label", "Close navigation menu");
      close.innerHTML = "&times;";
      head.appendChild(close);
      nav.prepend(head);
      bar.insertBefore(toggle, nav);
      bar.appendChild(backdrop);
      function setOpen(open) {
        nav.classList.toggle("mobile-menu-open", open);
        backdrop.classList.toggle("mobile-menu-visible", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
        document.body.classList.toggle("mobile-menu-active", open);
      }
      toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
      close.addEventListener("click", () => setOpen(false));
      backdrop.addEventListener("click", () => setOpen(false));
      nav.addEventListener("click", (event) => {
        if (event.target.closest("a")) setOpen(false);
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") setOpen(false);
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupMenu);
  else setupMenu();
})();