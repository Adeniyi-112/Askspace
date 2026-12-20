document.addEventListener("DOMContentLoaded", () => {
  const names = {overview:"Overview",questions:"Questions",answers:"Answers",members:"Members"};
  function openView(name) {
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === name));
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + name));
    const title = document.getElementById("pageTitle");
    if (title) title.textContent = names[name] || "Overview";
  }
  document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => openView(b.dataset.view)));
  document.querySelectorAll("[data-open-view]").forEach(b => b.addEventListener("click", () => openView(b.dataset.openView)));
  [["questionSearch","questionsList"],["answerSearch","answersList"],["memberSearch","usersList"]].forEach(([inputId,listId]) => {
    const input = document.getElementById(inputId);
    const list = document.getElementById(listId);
    if (!input || !list) return;
    const apply = () => {
      const term = input.value.trim().toLowerCase();
      let count = 0;
      list.querySelectorAll(".record").forEach(item => {
        const match = item.textContent.toLowerCase().includes(term);
        item.hidden = !match;
        if (match) count++;
      });
      let note = list.querySelector(".search-empty");
      if (term && count === 0) {
        if (!note) { note = document.createElement("p"); note.className = "empty search-empty"; list.append(note); }
        note.textContent = "No matching results.";
      } else if (note) note.remove();
    };
    input.addEventListener("input", apply);
    new MutationObserver(apply).observe(list,{childList:true,subtree:true});
  });
  const source = document.getElementById("questionsList");
  const recent = document.getElementById("overviewQuestions");
  if (source && recent) {
    const copyRecent = () => {
      recent.replaceChildren(...Array.from(source.querySelectorAll(".record")).slice(0,5).map(item => item.cloneNode(true)));
      if (!recent.children.length) {
        const p = document.createElement("p"); p.className = "empty"; p.textContent = "No recent questions yet."; recent.append(p);
      }
    };
    new MutationObserver(copyRecent).observe(source,{childList:true,subtree:true});
    setTimeout(copyRecent,500);
  }
});