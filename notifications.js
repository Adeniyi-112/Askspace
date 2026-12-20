import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://fqhmiffjtljntqxvkxuz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const statusEl = document.getElementById("status");
const listEl = document.getElementById("notificationList");
let currentUser = null;
let notificationChannel = null;

function showEmpty(message) {
  listEl.replaceChildren();
  const empty = document.createElement("div");
  empty.className = "empty";
  empty.textContent = message;
  listEl.append(empty);
}

function formatTime(value) {
  if (!value) return "Just now";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Just now" : date.toLocaleString();
}

function addNotification(notification) {
  const item = document.createElement("article");
  item.className = "item" + (notification.is_read ? " read" : "");

  const dot = document.createElement("span");
  dot.className = "dot";

  const content = document.createElement("div");
  content.className = "message";

  const message = document.createElement("div");
  message.textContent = notification.message || "You have a new ASKSPACE notification.";

  const time = document.createElement("div");
  time.className = "time";
  time.textContent = formatTime(notification.created_at);
  content.append(message, time);

  if (notification.target_id) {
    const target = document.createElement("a");
    target.href = "index.html#questions";
    target.textContent = "View community";
    target.className = "notification-link";
    target.style.display = "inline-block";
    target.style.marginTop = "8px";
    target.style.color = "#2455c5";
    target.style.fontWeight = "700";
    target.style.fontSize = "13px";
    content.append(target);
  }

  item.append(dot, content);

  if (!notification.is_read) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Mark read";
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        const { error } = await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("id", notification.id)
          .eq("recipient_uid", currentUser.id);
        if (error) throw error;
        notification.is_read = true;
        item.classList.add("read");
        button.remove();
      } catch (error) {
        console.error("Could not mark notification read:", error);
        button.disabled = false;
        button.textContent = "Retry";
        statusEl.textContent = "Could not update this notification. Please try again.";
      }
    });
    item.append(button);
  }

  return item;
}

async function loadNotifications() {
  if (!currentUser) return;
  statusEl.textContent = "Your latest activity";

  const { data, error } = await supabase
    .from("notifications")
    .select("id, recipient_uid, actor_uid, actor_name, type, message, target_id, created_at, is_read")
    .eq("recipient_uid", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Notifications error:", error);
    statusEl.textContent = "Could not load notifications.";
    showEmpty(error.message || "Please try again later.");
    return;
  }

  listEl.replaceChildren();
  if (!data?.length) {
    showEmpty("You're all caught up. No notifications yet.");
    return;
  }

  data.forEach(notification => listEl.append(addNotification(notification)));
}

async function startNotifications(user) {
  currentUser = user;

  if (notificationChannel) {
    await supabase.removeChannel(notificationChannel);
    notificationChannel = null;
  }

  if (!user) {
    statusEl.textContent = "Please sign in to view your notifications.";
    showEmpty("Your notifications will appear here after you sign in.");
    return;
  }

  await loadNotifications();

  notificationChannel = supabase
    .channel("askspace-notifications-" + user.id)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "notifications",
        filter: "recipient_uid=eq." + user.id
      },
      () => loadNotifications()
    )
    .subscribe();
}

supabase.auth.onAuthStateChange((_event, session) => {
  startNotifications(session?.user || null);
});

supabase.auth.getSession().then(({ data, error }) => {
  if (error) {
    statusEl.textContent = "Could not check your account. Please refresh.";
    return;
  }
  startNotifications(data.session?.user || null);
});
