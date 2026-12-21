let deferredInstallPrompt = null;
const installButtons = () => Array.from(document.querySelectorAll("[data-install-app]"));

function markInstalled() {
  installButtons().forEach(button => {
    button.textContent = "ASKSPACE installed";
    button.disabled = true;
    button.setAttribute("aria-label", "ASKSPACE is installed");
  });
}

function showInstallHelp() {
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIOS) {
    alert("To install ASKSPACE on your iPhone or iPad:\n\n1. Open this page in Safari.\n2. Tap Share.\n3. Choose Add to Home Screen.\n4. Tap Add.");
  } else {
    alert("To install ASKSPACE in Chrome:\n\n1. Open the browser menu (⋮).\n2. Choose Install app or Add to Home screen.\n3. Confirm Install or Add.");
  }
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButtons().forEach(button => {
    button.textContent = "Install ASKSPACE app";
    button.disabled = false;
    button.setAttribute("aria-label", "Install ASKSPACE app");
  });
});

document.addEventListener("click", async event => {
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  const button = target?.closest("[data-install-app]");
  if (!button) return;

  if (!deferredInstallPrompt) {
    showInstallHelp();
    return;
  }

  button.disabled = true;
  try {
    const installEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice?.outcome === "accepted") {
      installButtons().forEach(item => item.textContent = "Installing ASKSPACE…");
    } else {
      installButtons().forEach(item => item.disabled = false);
    }
  } catch (error) {
    console.error("ASKSPACE install prompt failed:", error);
    showInstallHelp();
    installButtons().forEach(item => item.disabled = false);
  } finally {
    installButtons().forEach(item => {
      if (!window.matchMedia("(display-mode: standalone)").matches) item.disabled = false;
    });
  }
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  markInstalled();
});

if (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true) {
  markInstalled();
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js")
      .catch(error => console.error("ASKSPACE service worker registration failed:", error));
  });
}
