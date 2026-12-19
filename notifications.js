import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, query, where, orderBy, onSnapshot, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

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
const auth = getAuth(app);
const db = getFirestore(app);
const statusEl = document.getElementById("status");
const listEl = document.getElementById("notificationList");
let stopListening = null;

function showEmpty(message) {
  listEl.replaceChildren();
  const empty = document.createElement("div");
  empty.className = "empty";
  empty.textContent = message;
  listEl.append(empty);
}
function formatTime(value) {
  if (!value) return "Just now";
  return new Date(value).toLocaleString();
}
onAuthStateChanged(auth, user => {
  if (stopListening) { stopListening(); stopListening = null; }
  if (!user) {
    statusEl.textContent = "Please sign in to view your notifications.";
    showEmpty("Your notifications will appear here after you sign in.");
    return;
  }
  statusEl.textContent = "Your latest activity";
  const q = query(collection(db, "notifications"), where("recipientUid", "==", user.uid), orderBy("createdAt", "desc"));
  stopListening = onSnapshot(q, snapshot => {
    listEl.replaceChildren();
    if (snapshot.empty) { showEmpty("You're all caught up. No notifications yet."); return; }
    snapshot.forEach(entry => {
      const data = entry.data();
      const item = document.createElement("article");
      item.className = "item" + (data.read ? " read" : "");
      const dot = document.createElement("span");
      dot.className = "dot";
      const content = document.createElement("div");
      content.className = "message";
      const message = document.createElement("div");
      message.textContent = data.message || "You have a new ASKSPACE notification.";
      const time = document.createElement("div");
      time.className = "time";
      time.textContent = formatTime(data.createdAt);
      content.append(message, time);
      item.append(dot, content);
      if (!data.read) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Mark read";
        button.addEventListener("click", async () => {
          button.disabled = true;
          try { await updateDoc(doc(db, "notifications", entry.id), { read: true }); }
          catch (error) { console.error("Could not mark notification read:", error); button.disabled = false; button.textContent = "Retry"; }
        });
        item.append(button);
      }
      listEl.append(item);
    });
  }, error => {
    console.error("Notifications error:", error);
    statusEl.textContent = "Could not load notifications. Check Firestore rules.";
    showEmpty("Notifications could not be loaded.");
  });
});
