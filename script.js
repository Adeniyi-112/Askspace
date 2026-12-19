
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
  apiKey: "AIzaSyClSUbHAEYOaB2_RFQRe6jGA2tEaO52Hls",
  authDomain: "askspace-5e2c2.firebaseapp.com",
  projectId: "askspace-5e2c2",
  storageBucket: "askspace-5e2c2.firebasestorage.app",
  messagingSenderId: "706648966458",
  appId: "1:706648966458:web:3f139786a48ea196073c03",
  measurementId: "G-DEZM5WHVRY"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// HTML ELEMENTS
const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const askBtn = document.getElementById("askBtn");

const authModal = document.getElementById("authModal");
const closeModal = document.getElementById("closeModal");
const authForm = document.getElementById("authForm");

const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");
const authSubmit = document.getElementById("authSubmit");
const authMessage = document.getElementById("authMessage");

const authSwitch = document.getElementById("authSwitch");
const switchAuth = document.getElementById("switchAuth");

const nameField = document.getElementById("nameField");
const displayNameInput = document.getElementById("displayName");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

let authMode = "login";
let currentUser = null;

// OPEN AND CLOSE MODAL
function openModal(mode = "login") {
  setAuthMode(mode);
  authModal.classList.add("active");
  authModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function hideModal() {
  authModal.classList.remove("active");
  authModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  authMessage.textContent = "";
  authForm.reset();
}

closeModal.addEventListener("click", hideModal);

authModal.addEventListener("click", event => {
  if (event.target === authModal) {
    hideModal();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") hideModal();
});

// SWITCH BETWEEN LOGIN AND REGISTRATION
function setAuthMode(mode) {
  authMode = mode;

  authMessage.textContent = "";
  authMessage.className = "auth-message";

  if (mode === "register") {
    authTitle.textContent = "Create your account";
    authDescription.textContent = "Join ASKSPACE and start sharing knowledge.";
    authSubmit.textContent = "Create account";
    nameField.classList.remove("hidden");
    displayNameInput.required = true;
    passwordInput.autocomplete = "new-password";

    authSwitch.innerHTML =
      'Already have an account? <button type="button" id="switchAuth">Log in</button>';
  } else {
    authTitle.textContent = "Welcome back";
    authDescription.textContent = "Log in to continue to your community.";
    authSubmit.textContent = "Log in";
    nameField.classList.add("hidden");
    displayNameInput.required = false;
    passwordInput.autocomplete = "current-password";

    authSwitch.innerHTML =
      'Don\'t have an account? <button type="button" id="switchAuth">Create account</button>';
  }

  document.getElementById("switchAuth").addEventListener("click", () => {
    setAuthMode(authMode === "login" ? "register" : "login");
  });
}

switchAuth.addEventListener("click", () => {
  setAuthMode(authMode === "login" ? "register" : "login");
});

loginBtn.addEventListener("click", () => openModal("login"));
signupBtn.addEventListener("click", () => openModal("register"));

// FRIENDLY ERROR MESSAGES
function getErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "This email already has an account. Try logging in.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Your password must contain at least 6 characters.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/user-not-found": "No account was found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
    "permission-denied": "Database permission denied. Please contact support."
  };

  return messages[error.code] || "Something went wrong. Please try again.";
}

// REGISTRATION AND LOGIN
authForm.addEventListener("submit", async event => {
  event.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const displayName = displayNameInput.value.trim();

  if (authMode === "register" && !displayName) {
    authMessage.textContent = "Please enter your name.";
    return;
  }

  authSubmit.disabled = true;
  authSubmit.textContent = "Please wait...";
  authMessage.textContent = "";

  try {
    if (authMode === "register") {
      const result = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      await updateProfile(result.user, {
        displayName: displayName
      });

      await setDoc(doc(db, "users", result.user.uid), {
        userId: result.user.uid,
        displayName: displayName,
        email: email,
        bio: "",
        createdAt: serverTimestamp()
      });

      authMessage.textContent = "Account created successfully!";
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }

    hideModal();

  } catch (error) {
    authMessage.textContent = getErrorMessage(error);
    authMessage.className = "auth-message";
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent =
      authMode === "register" ? "Create account" : "Log in";
  }
});

// UPDATE NAVIGATION WHEN USER LOGS IN OR OUT
onAuthStateChanged(auth, user => {
  currentUser = user;

  const navActions = document.getElementById("navActions");

  if (user) {
    navActions.innerHTML = `
      <span class="user-greeting" id="userGreeting"></span>
      <button class="login-btn" id="logoutBtn">Log out</button>
    `;

    document.getElementById("userGreeting").textContent =
      "Hi, " + (user.displayName || "Member");

    document.getElementById("logoutBtn").addEventListener("click", async () => {
      try {
        await signOut(auth);
      } catch (error) {
        alert("Unable to log out. Please try again.");
      }
    });

  } else {
    navActions.innerHTML = `
      <button class="login-btn" id="loginBtn">Log in</button>
      <button class="signup-btn" id="signupBtn">Join ASKSPACE</button>
    `;

    document.getElementById("loginBtn").addEventListener("click", () => {
      openModal("login");
    });

    document.getElementById("signupBtn").addEventListener("click", () => {
      openModal("register");
    });
  }
});

// ASK QUESTION BUTTON
askBtn.addEventListener("click", () => {
  if (!currentUser) {
    openModal("register");
    return;
  }

  alert("You're logged in! Question posting is our next feature.");
});

// SMOOTH NAVIGATION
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

console.log("ASKSPACE Firebase initialized successfully.");
