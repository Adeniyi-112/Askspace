
document.addEventListener("DOMContentLoaded", () => {
  const loginBtn = document.getElementById("loginBtn");
  const signupBtn = document.getElementById("signupBtn");
  const askBtn = document.getElementById("askBtn");

  loginBtn.addEventListener("click", () => {
    alert("Welcome back to ASKSPACE! Login will be available soon.");
  });

  signupBtn.addEventListener("click", () => {
    alert("Welcome to ASKSPACE! Account registration will be available soon.");
  });

  askBtn.addEventListener("click", () => {
    alert("Join ASKSPACE to start sharing your questions. Question posting will be available soon.");
  });

  // Smooth navigation
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", event => {
      const target = document.querySelector(link.getAttribute("href"));

      if (target) {
        event.preventDefault();
        target.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }
    });
  });

  console.log("ASKSPACE is ready.");
});
