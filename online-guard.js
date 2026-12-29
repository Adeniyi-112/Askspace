(() => {
  const id = "askspace-online-guard";
  const responsiveStyles = document.createElement("link");
  responsiveStyles.rel = "stylesheet";
  responsiveStyles.href = "/responsive.css";
  document.head.appendChild(responsiveStyles);
  const mobileMenuScript = document.createElement("script");
  mobileMenuScript.src = "/mobile-menu.js";
  mobileMenuScript.defer = true;
  document.head.appendChild(mobileMenuScript);
  const themeStyles = document.createElement("link");
  themeStyles.rel = "stylesheet";
  themeStyles.href = "/theme.css";
  document.head.appendChild(themeStyles);
  const themeScript = document.createElement("script");
  themeScript.src = "/theme-manager.js";
  themeScript.defer = true;
  document.head.appendChild(themeScript);
  const style = document.createElement("style");
  style.textContent = `
    #${id}{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;padding:24px;background:#0b1428;color:#fff;font-family:Arial,sans-serif;text-align:center}
    #${id}.visible{display:flex}
    #${id} .panel{width:min(100%,420px);padding:34px 26px;border:1px solid rgba(255,255,255,.12);border-radius:22px;background:#111f3c;box-shadow:0 24px 80px rgba(0,0,0,.35)}
    #${id} .symbol{width:62px;height:62px;margin:0 auto 20px;display:grid;place-items:center;border-radius:18px;background:rgba(255,255,255,.08);font-size:28px}
    #${id} h1{margin:0 0 10px;font-size:24px;letter-spacing:-.5px}
    #${id} p{margin:0;color:#b8c5dc;line-height:1.6;font-size:14px}
    #${id} .status{margin-top:22px;color:#8da8d4;font-size:12px}
  `;
  document.head.appendChild(style);
  const screen = document.createElement("section");
  screen.id = id;
  screen.setAttribute("role","alert");
  screen.setAttribute("aria-live","assertive");
  screen.innerHTML = '<div class="panel"><div class="symbol" aria-hidden="true">⌁</div><h1>No internet connection</h1><p>ASKSPACE needs an active internet connection to work. Turn on Wi-Fi or mobile data, then reconnect.</p><div class="status">Waiting for connection…</div></div>';
  document.documentElement.appendChild(screen);
  let checking = false;
  let wasBlocked = false;
  async function checkConnection() {
    if (checking) return;
    checking = true;
    let connected = navigator.onLine;
    if (connected) {
      try {
        const response = await fetch("/favicon.svg?askspace_connection_check=" + Date.now(), {method:"HEAD",cache:"no-store",credentials:"omit"});
        connected = response.status < 500;
      } catch (_) { connected = false; }
    }
    checking = false;
    if (!connected) {
      wasBlocked = true;
      screen.classList.add("visible");
      document.documentElement.style.overflow = "hidden";
      document.body?.setAttribute("inert","");
    } else if (wasBlocked) {
      location.reload();
    } else {
      screen.classList.remove("visible");
      document.documentElement.style.overflow = "";
      document.body?.removeAttribute("inert");
    }
  }
  window.addEventListener("offline",checkConnection);
  window.addEventListener("online",checkConnection);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkConnection();});
  checkConnection();
  setInterval(checkConnection,15000);
})();