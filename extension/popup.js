const API = "http://127.0.0.1:8000";

const $ = (id) => document.getElementById(id);
const out = $("out");
const sumBtn = $("sumBtn");
const askBtn = $("askBtn");

let videoUrl = null;

function isYouTubeVideo(u) {
  try {
    const url = new URL(u);
    if (url.protocol !== "https:") return false;
    if (url.hostname === "youtu.be") return url.pathname.length > 1;
    return (
      ["www.youtube.com", "youtube.com", "m.youtube.com"].includes(url.hostname) &&
      url.pathname === "/watch" &&
      url.searchParams.has("v")
    );
  } catch {
    return false;
  }
}

function show(text, isError = false) {
  out.textContent = text; // textContent, never innerHTML: model output can't inject HTML
  out.classList.toggle("error", isError);
}

function setBusy(busy) {
  sumBtn.disabled = busy;
  askBtn.disabled = busy;
}

async function call(path, body) {
  const { token } = await chrome.storage.local.get("token");
  if (!token) {
    show("Open Settings below and save your API token first.", true);
    return;
  }
  setBusy(true);
  show("Working… (the first request for a video takes longer)");
  try {
    const res = await fetch(API + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Token": token },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      show(data.detail || `Error ${res.status}`, true);
    } else {
      show(data.result);
    }
  } catch {
    show("Cannot reach the backend. Is `python server.py` running?", true);
  } finally {
    setBusy(false);
  }
}

sumBtn.addEventListener("click", () => call("/summarize", { url: videoUrl }));

askBtn.addEventListener("click", () => {
  const question = $("q").value.trim();
  if (!question) return show("Type a question first.", true);
  call("/ask", { url: videoUrl, question });
});

$("q").addEventListener("keydown", (e) => {
  if (e.key === "Enter") askBtn.click();
});

$("saveBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ token: $("token").value.trim() });
  $("token").value = "";
  show("Token saved.");
});

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.url && isYouTubeVideo(tab.url)) {
    videoUrl = tab.url;
  } else {
    $("main").classList.add("hidden");
    $("notyt").classList.remove("hidden");
  }
})();
