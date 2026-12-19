import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyClSUbHAEYOa2B_RFQRe6jGA2tEaO52Hls",
  authDomain: "askspace-5e2c2.firebaseapp.com",
  projectId: "askspace-5e2c2",
  storageBucket: "askspace-5e2c2.firebasestorage.app",
  messagingSenderId: "706648966458",
  appId: "1:706648966458:web:3f139786a48ea196073c03",
  measurementId: "G-DEZM5WHVRY"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const avatar = document.getElementById("publicAvatar");
const nameEl = document.getElementById("publicName");
const usernameEl = document.getElementById("publicUsername");
const bioEl = document.getElementById("publicBio");
const statusEl = document.getElementById("profileStatus");

async function loadPublicProfile() {
  const uid = new URLSearchParams(window.location.search).get("uid");
  if (!uid || uid.length > 128) {
    nameEl.textContent = "Profile not found";
    statusEl.textContent = "This profile link is missing or invalid.";
    return;
  }
  try {
    const profileDoc = await getDoc(doc(db, "userProfiles", uid));
    if (!profileDoc.exists()) {
      nameEl.textContent = "Profile not found";
      statusEl.textContent = "This member has not created a public profile yet.";
      return;
    }
    const profile = profileDoc.data();
    const displayName = typeof profile.displayName === "string" ? profile.displayName : "ASKSPACE member";
    const username = typeof profile.username === "string" ? profile.username : "";
    const photo = typeof profile.photoData === "string" ? profile.photoData : "";
    nameEl.textContent = displayName;
    usernameEl.textContent = username ? "@" + username : "";
    bioEl.textContent = typeof profile.bio === "string" ? profile.bio : "";
    avatar.replaceChildren();
    if (photo) {
      const image = document.createElement("img");
      image.src = photo;
      image.alt = "Profile picture";
      image.onerror = () => { avatar.textContent = displayName.charAt(0).toUpperCase() || "?"; };
      avatar.append(image);
    } else {
      avatar.textContent = displayName.charAt(0).toUpperCase() || "?";
    }
    statusEl.textContent = "ASKSPACE member";
    document.title = displayName + " | ASKSPACE";
  } catch (error) {
    console.error("Could not load public profile:", error);
    nameEl.textContent = "Unable to load profile";
    statusEl.textContent = "Firestore error: " + (error.code || error.message || "unknown error");
  }
}
loadPublicProfile();