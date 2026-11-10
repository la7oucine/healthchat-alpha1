// ---------------------------------------------------------------
// CONFIG
// Set HEALTHCHAT_API_BASE_URL in api-config.js to your backend origin.
// NEVER put your Claude API key in this file: anyone could steal it.
// Your backend should expect: { messages: [{role, content}, ...] }
// and return: { reply: "text" }
// ---------------------------------------------------------------
const IS_NATIVE_APP = Boolean(
  window.Capacitor &&
  typeof window.Capacitor.isNativePlatform === "function" &&
  window.Capacitor.isNativePlatform()
);
// A native package has no bundled Node server or API key. It calls the secure
// backend when configured, and otherwise keeps the clearly labeled demo mode.
const API_BASE_URL = String(window.HEALTHCHAT_API_BASE_URL || "")
  .trim()
  .replace(/\/+$/, "");
window.HealthChatApi = {
  backendConfigured: Boolean(API_BASE_URL),
  endpoint(path) {
    if (API_BASE_URL) return API_BASE_URL + (path.startsWith("/") ? path : "/" + path);
    return IS_NATIVE_APP ? "" : path;
  }
};
const API_URL = window.HealthChatApi.endpoint("/api/chat");

const chatEl = document.getElementById("chat");
const formEl = document.getElementById("chat-form");
const inputEl = document.getElementById("message");
const sendBtn = document.getElementById("send");
const typingEl = document.getElementById("typing");
const loadingControls = [
  inputEl,
  sendBtn,
  document.getElementById("btn-attach"),
  document.getElementById("btn-add-file"),
  document.getElementById("btn-camera"),
  document.getElementById("btn-mic"),
  document.getElementById("voice-lang")
].filter(Boolean);
const t = (key, values) => window.HealthChatI18n.t(key, values);
const getLanguage = () => window.HealthChatI18n.getLanguage();

const headerEl = document.querySelector(".app-header");
const toolbarEl = document.getElementById("patient-toolbar");
const reportBtn = document.getElementById("btn-report");
chatEl.addEventListener("scroll", () => {
  const scrolled = chatEl.scrollTop > 8;
  headerEl.classList.toggle("is-scrolled", scrolled);
  toolbarEl.classList.toggle("is-scrolled", scrolled);
}, { passive: true });

// Conversation history sent to the backend
const chatHistory = [];
let isSending = false;
let reportWasAvailable = false;

function updateReportAvailability() {
  const hasPatientMessage = chatHistory.some((message) => message.role === "user" && message.content.trim());
  const hasAiReply = chatHistory.some((message) => message.role === "assistant" && message.content.trim());
  const available = hasPatientMessage && hasAiReply;
  reportBtn.classList.toggle("hidden", !available);
  if (available && !reportWasAvailable) {
    reportBtn.classList.remove("report-button-enter");
    void reportBtn.offsetWidth;
    reportBtn.classList.add("report-button-enter");
  }
  reportWasAvailable = available;
}

// Words that trigger an emergency warning instead of a normal reply
const EMERGENCY_KEYWORDS = [
  // English
  "chest pain", "can't breathe", "cannot breathe", "difficulty breathing",
  "overdose", "suicide", "kill myself", "want to die", "severe bleeding",
  "unconscious", "stroke", "seizure", "heart attack", "poisoned",
  // French
  "douleur thoracique", "douleur dans la poitrine", "je n'arrive pas a respirer",
  "suicide", "me tuer", "envie de mourir", "hemorragie", "inconscient",
  "crise cardiaque", "avc", "surdose",
  // Arabic
  "ألم في الصدر", "لا أستطيع التنفس", "انتحار", "أريد أن أموت",
  "نزيف شديد", "فقدان الوعي", "جلطة", "نوبة قلبية", "جرعة زائدة"
];

function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // strip accents (é -> e)
}

function isEmergency(text) {
  const t = normalize(text);
  return EMERGENCY_KEYWORDS.some((k) => t.includes(normalize(k)));
}

function addMessage(text, type, translationKey) {
  const div = document.createElement("div");
  div.className = "msg " + type;
  div.dir = "auto";
  div.textContent = text;
  if (translationKey) div.dataset.i18n = translationKey;
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

// ---- Attachments (photos / PDFs picked with the paperclip button, see media.js) ----
function addAttachmentPreviews(bubble, attachments) {
  for (const a of attachments) {
    if (a.type === "image" && a.previewUrl) {
      const img = document.createElement("img");
      img.className = "thumb";
      img.src = a.previewUrl;
      img.alt = t("attachment.imageAlt");
      bubble.appendChild(img);
    } else {
      const tag = document.createElement("div");
      tag.className = "file-tag";
      tag.textContent = "📄 " + t("attachment.pdf");
      bubble.appendChild(tag);
    }
  }
}

// Short generic note kept in the history instead of the file itself
// (no file names, they can contain personal data).
function attachmentNote(attachments) {
  if (!attachments.length) return "";
  const images = attachments.filter((a) => a.type === "image").length;
  const pdfs = attachments.length - images;
  const parts = [];
  if (images) parts.push(images + " image" + (images > 1 ? "s" : ""));
  if (pdfs) parts.push(pdfs + " PDF" + (pdfs > 1 ? "s" : ""));
  return "\n[Patient attached: " + parts.join(" and ") + "]";
}

// Only the newest message carries the actual files; older ones are text only.
function buildPayloadMessages() {
  const last = chatHistory.length - 1;
  return chatHistory.map((m, i) => {
    const out = { role: m.role, content: m.content };
    if (i === last && m.attachments && m.attachments.length) {
      out.attachments = m.attachments.map((a) => ({
        type: a.type,
        mediaType: a.mediaType,
        data: a.data
      }));
    }
    return out;
  });
}

function stripAttachments() {
  chatHistory.forEach((m) => {
    delete m.attachments;
  });
}

function setLoading(isLoading) {
  isSending = isLoading;
  typingEl.classList.toggle("hidden", !isLoading);
  formEl.setAttribute("aria-busy", String(isLoading));
  loadingControls.forEach((control) => {
    control.disabled = isLoading;
  });
  document.querySelectorAll("#attach-tray .chip-remove").forEach((control) => {
    control.disabled = isLoading;
  });
  if (isLoading) chatEl.scrollTop = chatEl.scrollHeight;
}

// DEMO MODE reply (replace by real AI once you connect a backend)
function demoReply() {
  return new Promise((resolve) => {
    setTimeout(() => resolve(t("chat.demoReply")), 900);
  });
}

// REAL MODE reply: calls your backend
async function backendReply() {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timeout = controller ? window.setTimeout(() => controller.abort(), 60000) : null;
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: buildPayloadMessages(), uiLanguage: getLanguage() }),
      ...(controller ? { signal: controller.signal } : {})
    });
    if (!res.ok) throw new Error("Server error " + res.status);
    const data = await res.json();
    if (!data || typeof data.reply !== "string" || !data.reply.trim()) {
      throw new Error("The server returned an empty reply.");
    }
    return data.reply.trim();
  } finally {
    if (timeout !== null) window.clearTimeout(timeout);
  }
}

async function handleSend(text, attachments = [], userDraft = text) {
  const bubble = addMessage(text, "user");
  addAttachmentPreviews(bubble, attachments);
  chatHistory.push({ role: "user", content: text + attachmentNote(attachments), attachments });

  // Safety check first
  if (isEmergency(text)) {
    addMessage(
      t("chat.emergency"),
      "emergency"
    );
    stripAttachments();
    return;
  }

  setLoading(true);
  try {
    const reply = API_URL ? await backendReply() : await demoReply();
    addMessage(reply, "bot");
    chatHistory.push({ role: "assistant", content: reply });
    updateReportAvailability();
  } catch (err) {
    // Keep failed turns out of the next prompt, and leave the patient's draft ready to retry.
    if (chatHistory[chatHistory.length - 1]?.role === "user") chatHistory.pop();
    if (userDraft && !inputEl.value.trim()) {
      inputEl.value = userDraft;
      inputEl.dispatchEvent(new Event("input"));
    }
    addMessage(t("chat.error"), "bot");
    console.error(err);
    // Put the photos back in the tray so the user can just press Send again
    if (attachments.length && window.restoreAttachments) window.restoreAttachments(attachments);
  } finally {
    stripAttachments();
    setLoading(false);
  }
}

formEl.addEventListener("submit", (e) => {
  e.preventDefault();
  if (isSending) return;
  const typed = inputEl.value.trim();
  const attachments = window.takeAttachments ? window.takeAttachments() : [];
  if (!typed && !attachments.length) return;
  inputEl.value = "";
  inputEl.style.height = "auto";
  handleSend(typed || t("chat.attachPrompt"), attachments, typed);
});

// Enter sends, Shift+Enter makes a new line
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    formEl.requestSubmit();
  }
});

// Auto-grow the text box
inputEl.addEventListener("input", () => {
  inputEl.style.height = "auto";
  inputEl.style.height = inputEl.scrollHeight + "px";
});

// Welcome message
addMessage(
  t("chat.welcome"),
  "bot",
  "chat.welcome"
);
