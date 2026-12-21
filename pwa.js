let deferredInstallPrompt = null;

function showInstallHelp() {
  alert("To install ASKSPACE in Chrome:\n\n1. Open the Chrome menu (⋮).\n2. Choose Install app or Add to Home screen.\n3. Confirm Install or Add.");
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
});

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-install-app]");
  if (!button) return;
  if (!deferredInstallPrompt) {
    showInstallHelp();
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  document.querySelectorAll("[data-install-app]").forEach(button => {
    button.textContent = "ASKSPACE installed";
    button.disabled = true;
  });
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js")
      .catch(error => console.error("ASKSPACE offline setup failed:", error));
  });
}
