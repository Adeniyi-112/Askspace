import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, doc, getDoc, collection, query, where, getDocs, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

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
const auth = getAuth(app);
const follows = collection(db, "follows");
const followButton = document.getElementById("followButton");
const followerCountEl = document.getElementById("followerCount");
const followingCountEl = document.getElementById("followingCount");
let viewedUid = "";
const avatar = document.getElementById("publicAvatar");
const nameEl = document.getElementById("publicName");
const usernameEl = document.getElementById("publicUsername");
const bioEl = document.getElementById("publicBio");
const statusEl = document.getElementById("profileStatus");

async function loadPublicProfile() {
  const uid = new URLSearchParams(window.location.search).get("uid");
  viewedUid = uid || "";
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
    await refreshFollowStats();
    onAuthStateChanged(auth, user => updateFollowButton(user));
  } catch (error) {
    console.error("Could not load public profile:", error);
    nameEl.textContent = "Unable to load profile";
    statusEl.textContent = "Firestore error: " + (error.code || error.message || "unknown error");
  }
}
loadPublicProfile();
async function refreshFollowStats() {
  if (!viewedUid) return;
  try {
    const followersQuery = query(follows, where("followingUid", "==", viewedUid));
    const followingQuery = query(follows, where("followerUid", "==", viewedUid));
    const [followers, following] = await Promise.all([getDocs(followersQuery), getDocs(followingQuery)]);
    followerCountEl.textContent = String(followers.size);
    followingCountEl.textContent = String(following.size);
  } catch (error) {
    console.error("Could not load follow counts:", error);
    statusEl.textContent = "Profile loaded, but follow counts could not load.";
  }
}

function updateFollowButton(user) {
  if (!viewedUid || !user || user.uid === viewedUid) {
    followButton.hidden = true;
    return;
  }
  followButton.hidden = false;
  const followId = user.uid + "_" + viewedUid;
  getDoc(doc(db, "follows", followId)).then(snapshot => {
    if (!followButton.isConnected) return;
    followButton.textContent = snapshot.exists() ? "Following" : "Follow";
    followButton.classList.toggle("following", snapshot.exists());
    followButton.disabled = false;
  }).catch(error => {
    console.error("Follow status error:", error);
    followButton.textContent = "Follow";
  });
}

followButton.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user || !viewedUid || user.uid === viewedUid) return;
  const followId = user.uid + "_" + viewedUid;
  const followRef = doc(db, "follows", followId);
  followButton.disabled = true;
  try {
    const existing = await getDoc(followRef);
    if (existing.exists()) {
      await deleteDoc(followRef);
      followButton.textContent = "Follow";
      followButton.classList.remove("following");
    } else {
      await setDoc(followRef, {
        followerUid: user.uid,
        followingUid: viewedUid,
        createdAt: Date.now()
      });
      await setDoc(doc(db, "notifications", "follow_" + followId), {
        recipientUid: viewedUid,
        actorUid: user.uid,
        actorName: user.displayName || "An ASKSPACE member",
        type: "follow",
        message: (user.displayName || "Someone") + " started following you.",
        createdAt: Date.now(),
        read: false
      });
      followButton.textContent = "Following";
      followButton.classList.add("following");
    }
    await refreshFollowStats();
  } catch (error) {
    console.error("Follow action failed:", error);
    statusEl.textContent = "Could not update follow. Check Firestore rules.";
  } finally {
    followButton.disabled = false;
  }
});
