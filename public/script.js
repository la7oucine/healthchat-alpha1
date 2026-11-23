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
  // A browser-hosted app can use same-origin API routes. Native packages need
  // an explicitly configured public backend URL.
  backendConfigured: Boolean(API_BASE_URL) || !IS_NATIVE_APP,
  aiReady: false,
  endpoint(path) {
    if (API_BASE_URL) return API_BASE_URL + (path.startsWith("/") ? path : "/" + path);
    return IS_NATIVE_APP ? "" : path;
  }
};
const API_URL = window.HealthChatApi.endpoint("/api/chat");

const chatEl = document.getElementById("chat");
const formEl = document.getElementById("chat-form");
const inputEl = document.getElementById("message");
const messageEditBanner = document.getElementById("message-edit-banner");
const messageEditError = document.getElementById("message-edit-error");
const sendBtn = document.getElementById("send");
const attachTrayEl = document.getElementById("attach-tray");
const aiLocationButton = document.getElementById("btn-share-location-ai");
const aiLocationStatus = document.getElementById("ai-location-status");
const aiLocationStatusText = document.getElementById("ai-location-status-text");
const aiLocationRemove = document.getElementById("ai-location-remove");
const attachmentMenu = document.getElementById("attachment-menu");
const attachButton = document.getElementById("btn-attach");
const typingEl = document.getElementById("typing");
const loadingControls = [
  inputEl,
  sendBtn,
  document.getElementById("btn-attach"),
  document.getElementById("btn-add-file"),
  document.getElementById("btn-camera"),
  aiLocationButton,
  aiLocationRemove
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
let pendingAiLocation = null;
let currentAiLocation = null;
let aiLocationRequestId = 0;
let reportWasAvailable = false;
const savedChatsKey = "healthchatConversationHistory";
const maxSavedChats = 24;
const maxSavedMessagesPerChat = 50;
const maxSavedMessageLength = 1400;
let activeConversationId = null;
let pendingMessageEdit = null;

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

function syncPhoneViewportHeight() {
  const height = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  if (Number.isFinite(height) && height > 0) {
    document.documentElement.style.setProperty("--app-viewport-height", `${Math.round(height)}px`);
  }
}
syncPhoneViewportHeight();
window.addEventListener("resize", syncPhoneViewportHeight, { passive: true });
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", syncPhoneViewportHeight, { passive: true });
  window.visualViewport.addEventListener("scroll", syncPhoneViewportHeight, { passive: true });
}
inputEl.addEventListener("focus", () => {
  window.requestAnimationFrame(() => {
    chatEl.scrollTop = chatEl.scrollHeight;
  });
});

function readSavedChats() {
  try {
    const data = JSON.parse(localStorage.getItem(savedChatsKey) || "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((chat) => chat && typeof chat.id === "string" && Array.isArray(chat.messages));
  } catch (_) {
    return [];
  }
}

function notifyChatHistoryChanged() {
  window.dispatchEvent(new CustomEvent("healthchat:historychange", {
    detail: { conversations: readSavedChats() }
  }));
}

function notifyConversationChanged() {
  window.dispatchEvent(new CustomEvent("healthchat:conversationchange", {
    detail: {
      id: activeConversationId,
      hasMessages: chatHistory.some((message) => message.role === "user")
    }
  }));
}

function cancelPendingMessageEdit(restoreDraft = false) {
  if (!pendingMessageEdit) return;
  const previousDraft = pendingMessageEdit.previousDraft;
  pendingMessageEdit = null;
  messageEditBanner.classList.add("hidden");
  messageEditError.textContent = "";
  if (restoreDraft) {
    inputEl.value = previousDraft;
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

document.getElementById("message-edit-cancel").addEventListener("click", () => {
  cancelPendingMessageEdit(true);
  inputEl.focus({ preventScroll: true });
});
window.addEventListener("healthchat:workspacechange", (event) => {
  if (event.detail?.role !== "patient") {
    cancelPendingMessageEdit(true);
    clearPendingAiLocation();
  }
});

function persistCurrentConversation() {
  const messages = chatHistory.slice(-maxSavedMessagesPerChat)
    .filter((message) => message && ["user", "assistant", "notice"].includes(message.role))
    .map((message) => ({
      role: message.role,
      content: String(message.content || "").slice(0, maxSavedMessageLength),
      ...(message.role === "user" && message.locationShared === true ? { locationShared: true } : {}),
      ...(message.role === "user" ? { displayContent: String(message.displayContent ?? message.content ?? "").slice(0, maxSavedMessageLength) } : {}),
      ...(message.role === "notice" ? { displayType: "emergency" } : {})
    }));
  if (!messages.some((message) => message.role === "user")) return;

  const firstPatientMessage = chatHistory.find((message) => message.role === "user");
  const title = String(firstPatientMessage && firstPatientMessage.content || "")
    .split(/\r?\n/)[0]
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 88);
  const id = activeConversationId || "hc-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  const conversations = readSavedChats().filter((conversation) => conversation.id !== id);
  conversations.unshift({
    id,
    title,
    updatedAt: new Date().toISOString(),
    messages
  });
  activeConversationId = id;

  try {
    localStorage.setItem(savedChatsKey, JSON.stringify(conversations.slice(0, maxSavedChats)));
  } catch (_) {
    // Chat remains usable for this session if local storage is unavailable or full.
  }
  notifyChatHistoryChanged();
  notifyConversationChanged();
}

function resetChatView() {
  clearPendingAiLocation();
  cancelPendingMessageEdit(false);
  inputEl.value = "";
  resizeMessageInput();
  chatHistory.splice(0, chatHistory.length);
  chatEl.replaceChildren();
  reportWasAvailable = false;
  addWelcomeMessage();
  updateReportAvailability();
  notifyConversationChanged();
}

function openSavedConversation(id) {
  if (isSending) return false;
  clearPendingAiLocation();
  cancelPendingMessageEdit(false);
  inputEl.value = "";
  resizeMessageInput();
  const conversation = readSavedChats().find((item) => item.id === id);
  if (!conversation) return false;
  persistCurrentConversation();
  const latest = readSavedChats().find((item) => item.id === id) || conversation;
  activeConversationId = latest.id;
  chatHistory.splice(0, chatHistory.length, ...latest.messages
    .filter((message) => message && ["user", "assistant", "notice"].includes(message.role))
    .map((message) => ({
      role: message.role,
      content: String(message.content || ""),
      ...(message.locationShared === true ? { locationShared: true } : {}),
      ...(typeof message.displayContent === "string" ? { displayContent: message.displayContent } : {}),
      ...(message.role === "notice" ? { displayType: "emergency" } : {})
    })));
  chatEl.replaceChildren();
  if (chatHistory.length) {
    chatHistory.forEach((message, index) => {
      const type = message.role === "user" ? "user" : message.role === "notice" ? "emergency" : "bot";
      addMessage(message.role === "user" ? (message.displayContent ?? message.content) : message.content, type, null, { messageIndex: index, locationShared: message.locationShared === true });
    });
  } else {
    activeConversationId = null;
    addWelcomeMessage();
  }
  reportWasAvailable = false;
  updateReportAvailability();
  notifyConversationChanged();
  return true;
}

function startNewConversation() {
  if (isSending) return false;
  persistCurrentConversation();
  activeConversationId = null;
  inputEl.value = "";
  resizeMessageInput();
  resetChatView();
  inputEl.focus({ preventScroll: true });
  return true;
}

function deleteSavedConversation(id) {
  const remaining = readSavedChats().filter((conversation) => conversation.id !== id);
  try {
    localStorage.setItem(savedChatsKey, JSON.stringify(remaining));
  } catch (_) {
    return false;
  }
  if (activeConversationId === id) {
    activeConversationId = null;
    resetChatView();
  }
  notifyChatHistoryChanged();
  return true;
}

function clearSavedConversations() {
  try {
    localStorage.removeItem(savedChatsKey);
  } catch (_) {
    return false;
  }
  activeConversationId = null;
  inputEl.value = "";
  resizeMessageInput();
  resetChatView();
  notifyChatHistoryChanged();
  return true;
}

// Words that trigger an emergency warning instead of a normal reply
const EMERGENCY_KEYWORDS = [
  // English
  "chest pain", "can't breathe", "cannot breathe", "difficulty breathing", "trouble breathing",
  "overdose", "kill myself", "want to die", "thinking about suicide", "severe bleeding",
  "unconscious", "passed out", "stroke", "seizure", "heart attack", "poisoned",
  "severe allergic reaction", "throat swelling", "tongue swelling", "anaphylaxis",
  "face drooping", "one-sided weakness", "slurred speech", "unresponsive", "not waking up",
  "bleeding won't stop", "vomiting blood",
  // French
  "douleur thoracique", "douleur dans la poitrine", "je n'arrive pas a respirer", "difficulte a respirer",
  "me tuer", "envie de mourir", "pense au suicide", "hemorragie", "saignement important", "inconscient",
  "crise cardiaque", "signes d'avc", "surdose", "reaction allergique grave", "gonflement de la gorge",
  "langue gonflee", "anaphylaxie", "faiblesse d'un cote", "visage qui tombe", "parole trouble",
  "ne se reveille pas", "saignement qui ne s'arrete pas", "vomit du sang",
  // Arabic
  "ألم شديد في الصدر", "ألم في الصدر", "لا أستطيع التنفس", "صعوبة في التنفس", "ضيق في التنفس",
  "أريد قتل نفسي", "أفكر في الانتحار", "أريد أن أموت", "نزيف شديد", "فقدان الوعي", "إغماء",
  "جلطة دماغية", "سكتة دماغية", "تشنج", "نوبة قلبية", "جرعة زائدة", "حساسية شديدة",
  "تورم اللسان", "اختناق", "لا يستيقظ", "لا يمكن إيقاظه", "نزيف لا يتوقف", "قيء دموي"
];

function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // strip accents (é -> e)
}

function isEmergency(text) {
  const normalized = normalize(text);
  const englishNegation = /\b(?:no|not|never|without|don't|do not|didn't|doesn't|haven't|hasn't|denies|denied|history of|previously|in the past|last year|years ago|used to|not having|not experiencing)\b[^.!?]{0,60}$/i;
  const frenchNegation = /(?:\b(?:pas de|aucun(?:e)?|sans|jamais|antecedent(?:s)? de|historique de)\b|\bne\s+\w+(?:\s+\w+){0,3}\s+pas\b)[^.!?]{0,50}$/i;
  const arabicNegation = /(?:لا أعاني|لا يوجد|لا أشعر|لم أعان|ما عندي|ما كاينش|بدون|سابقا|في الماضي).{0,50}$/u;
  return EMERGENCY_KEYWORDS.some((keyword) => {
    const term = normalize(keyword);
    let index = normalized.indexOf(term);
    while (index >= 0) {
      const prefix = normalized.slice(Math.max(0, index - 80), index).trim();
      const suffix = normalized.slice(index + term.length, index + term.length + 45);
      const negated = englishNegation.test(prefix) || frenchNegation.test(prefix) || arabicNegation.test(prefix);
      const clearlyEducational = /(?:\bwhat (?:is|are)\s+(?:(?:a|an|the)\s+)?|\b(?:explain|define)\s+(?:(?:a|an|the)\s+)?|\bmeaning of\s+)$/i.test(prefix) ||
        /(?:\bc'est quoi\s+(?:(?:un|une|le|la)\s+)?|\bqu'est-ce que\s+(?:(?:un|une|le|la)\s+)?|\b(?:que signifie|explique|definis)\s+)$/i.test(prefix) ||
        /(?:ما هو\s*|ما هي\s*|ما معنى\s*|اشرح لي\s*)$/u.test(prefix);
      const clearlyHistorical = /\b(?:years ago|last year|when i was|as a child|in my childhood|il y a plusieurs annees|il y a \d+ ans|dans mon enfance)\b/i.test(suffix);
      if (!negated && !clearlyHistorical && !clearlyEducational) return true;
      index = normalized.indexOf(term, index + term.length);
    }
    return false;
  });
}

function addMessageAction(action, labelKey, iconPath, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "message-action-button";
  button.dataset.messageAction = action;
  button.dataset.messageIndex = String(index);
  button.dataset.i18nAriaLabel = labelKey;
  button.dataset.i18nTitle = labelKey;
  button.setAttribute("aria-label", t(labelKey));
  button.title = t(labelKey);
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${iconPath}</svg>`;
  return button;
}

function beginMessageEdit(index, group) {
  if (isSending || pendingMessageEdit) return;
  const message = chatHistory[index];
  if (!message || message.role !== "user") return;
  pendingMessageEdit = { index, group, previousDraft: inputEl.value };
  messageEditError.textContent = "";
  messageEditBanner.classList.remove("hidden");
  inputEl.value = String(message.displayContent ?? message.content ?? "");
  inputEl.dispatchEvent(new Event("input", { bubbles: true }));
  inputEl.focus({ preventScroll: true });
}

function renderCurrentConversation() {
  chatEl.replaceChildren();
  if (!chatHistory.length) {
    addWelcomeMessage();
  } else {
    chatHistory.forEach((message, index) => {
      const type = message.role === "user" ? "user" : message.role === "notice" ? "emergency" : "bot";
      const text = message.role === "user" ? (message.displayContent ?? message.content) : message.content;
      addMessage(text, type, null, { messageIndex: index, locationShared: message.locationShared === true });
    });
  }
  reportWasAvailable = false;
  updateReportAvailability();
  notifyConversationChanged();
}

function deleteMessageAt(index) {
  if (isSending || !window.confirm(t("chat.deleteConfirm"))) return;
  if (!chatHistory[index] || chatHistory[index].role !== "user") return;
  let end = index + 1;
  while (end < chatHistory.length && chatHistory[end].role !== "user") end++;
  chatHistory.splice(index, end - index);
  if (!chatHistory.some((message) => message.role === "user")) {
    if (activeConversationId) deleteSavedConversation(activeConversationId);
    else resetChatView();
    return;
  }
  renderCurrentConversation();
  persistCurrentConversation();
}

chatEl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-message-action]");
  if (!button || isSending) return;
  const index = Number(button.dataset.messageIndex);
  if (!Number.isInteger(index)) return;
  const group = button.closest(".message-group");
  if (button.dataset.messageAction === "edit") beginMessageEdit(index, group);
  else if (button.dataset.messageAction === "delete") deleteMessageAt(index);
});

function addEmergencyCallActions(message, text, type) {
  if (type !== "bot" && type !== "emergency") return;

  const copy = String(text || "");
  const urgentAdvice = type === "emergency" || /(?:emergency|urgent|call now|call (?:the )?(?:ambulance|samu|emergency)|immediate(?:ly)?|life[- ]threatening|go to (?:the )?emergency|urgence|imm[eé]diat|appelez|appeler|samu|protection civile|اتصل|الطوارئ|عاجل|فورا|فورًا|الإسعاف)/iu.test(copy);
  if (!urgentAdvice) return;

  const numbers = [];
  if (type === "emergency" || /(?:^|[^\d])141(?:[^\d]|$)/u.test(copy)) numbers.push("141");
  if (type === "emergency" || /(?:^|[^\d])15(?:[^\d]|$)/u.test(copy)) numbers.push("15");

  const actions = document.createElement("div");
  actions.className = "inline-emergency-actions";
  if (numbers.length) {
    numbers.forEach((number) => {
      const call = document.createElement("a");
      call.className = "primary-btn emergency-call-btn inline-emergency-call";
      call.href = "tel:" + number;
      const labelKey = number === "141" ? "emergency.callSamu" : "emergency.callProtection";
      call.dataset.i18n = labelKey;
      call.textContent = t(labelKey);
      actions.appendChild(call);
    });
  } else {
    const openHelp = document.createElement("button");
    openHelp.type = "button";
    openHelp.className = "primary-btn emergency-call-btn inline-emergency-call";
    openHelp.dataset.i18n = "emergency.open";
    openHelp.textContent = t("emergency.open");
    openHelp.addEventListener("click", () => document.getElementById("btn-emergency-help")?.click());
    actions.appendChild(openHelp);
  }
  message.appendChild(actions);
}

function addMessage(text, type, translationKey, options = {}) {
  const div = document.createElement("div");
  div.className = "msg " + type;
  div.dir = "auto";
  div.textContent = text;
  if (Number.isInteger(options.messageIndex)) div.dataset.messageIndex = String(options.messageIndex);
  if (translationKey) div.dataset.i18n = translationKey;
  if (type === "user" && options.locationShared === true) {
    const locationMarker = document.createElement("span");
    locationMarker.className = "message-location-shared";
    locationMarker.dataset.i18n = "chat.locationIncluded";
    locationMarker.textContent = t("chat.locationIncluded");
    div.appendChild(locationMarker);
  }
  if (type === "bot" && options.aiResponse) {
    const sourceMeta = document.createElement("div");
    sourceMeta.className = "response-source-meta";
    const note = document.createElement("span");
    note.dataset.i18n = "response.sourceNote";
    note.textContent = t("response.sourceNote");
    const sourcesButton = document.createElement("button");
    sourcesButton.type = "button";
    sourcesButton.className = "response-sources-button";
    sourcesButton.dataset.i18n = "response.sourcesAction";
    sourcesButton.textContent = t("response.sourcesAction");
    sourcesButton.addEventListener("click", () => window.dispatchEvent(new CustomEvent("healthchat:opensources")));
    sourceMeta.append(note, sourcesButton);
    div.appendChild(sourceMeta);
  }
  if (type === "user") {
    const group = document.createElement("div");
    group.className = "message-group user-message-group";
    if (Number.isInteger(options.messageIndex)) {
      group.dataset.messageIndex = String(options.messageIndex);
      const actions = document.createElement("div");
      actions.className = "message-actions";
      actions.append(
        addMessageAction("edit", "chat.editMessage", '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>', options.messageIndex),
        addMessageAction("delete", "chat.deleteMessage", '<path d="M3 6h18"/><path d="M8 6V4h8v2m3 0-1 14H6L5 6"/><path d="M10 11v5m4-5v5"/>', options.messageIndex)
      );
      div.appendChild(actions);
    }
    group.appendChild(div);
    chatEl.appendChild(group);
  } else {
    chatEl.appendChild(div);
  }
  if (type === "bot" && window.HealthChatMedia) {
    window.HealthChatMedia.attachReadAloud(div, options.language || getLanguage());
  }
  addEmergencyCallActions(div, text, type);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

function addWelcomeMessage() {
  addMessage(t("chat.welcome"), "bot", "chat.welcome");
  const launchers = document.createElement("div");
  launchers.className = "checkin-launchers";
  launchers.setAttribute("role", "group");
  launchers.setAttribute("aria-label", t("checkin.title"));
  launchers.dataset.i18nAriaLabel = "checkin.title";
  const heading = document.createElement("p");
  heading.className = "checkin-heading";
  heading.dataset.i18n = "checkin.title";
  heading.textContent = t("checkin.title");
  launchers.appendChild(heading);
  [
    ["checkin.symptom", "checkin.symptomPrompt"],
    ["checkin.test", "checkin.testPrompt"],
    ["checkin.visit", "checkin.visitPrompt"]
  ].forEach(([labelKey, promptKey]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "checkin-chip";
    button.dataset.i18n = labelKey;
    button.textContent = t(labelKey);
    button.addEventListener("click", () => {
      inputEl.value = t(promptKey);
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      formEl.requestSubmit();
    });
    launchers.appendChild(button);
  });
  chatEl.appendChild(launchers);
}

// ---- Attachments (photos / PDFs picked with the paperclip button, see media.js) ----
function addAttachmentPreviews(messageGroup, attachments) {
  const media = document.createElement("div");
  media.className = "message-attachments-outside";
  for (const a of attachments) {
    if (a.type === "image" && a.previewUrl) {
      const img = document.createElement("img");
      img.className = "thumb";
      img.src = a.previewUrl;
      img.alt = t("attachment.imageAlt");
      media.appendChild(img);
    } else {
      const tag = document.createElement("div");
      tag.className = "file-tag";
      tag.textContent = "📄 " + t("attachment.pdf");
      media.appendChild(tag);
    }
  }
  if (media.childElementCount) messageGroup.insertBefore(media, messageGroup.firstChild);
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
  const backendHistory = chatHistory.filter((message) => message.role === "user" || message.role === "assistant");
  const last = backendHistory.length - 1;
  return backendHistory.map((m, i) => {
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
  window.dispatchEvent(new CustomEvent("healthchat:loadingchange", { detail: { busy: isLoading } }));
  if (isLoading) chatEl.scrollTop = chatEl.scrollHeight;
}

// DEMO MODE reply (replace by real AI once you connect a backend)
function demoReply() {
  return new Promise((resolve) => {
    setTimeout(() => resolve(t("chat.demoReply")), 900);
  });
}

const savedProfileCities = new Set(["agadir", "inezgane", "aitMelloul", "lqliaa", "biougra", "taroudant", "marrakech"]);

function readPatientAiProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem("healthchatPatientProfile") || "null");
    if (!saved || typeof saved !== "object") return null;
    const profile = {};
    const name = typeof saved.name === "string" ? saved.name.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 80) : "";
    const age = Number(saved.age);
    const sex = typeof saved.sex === "string" ? saved.sex.trim().toLowerCase() : "";
    if (name) profile.name = name;
    if (Number.isInteger(age) && age >= 18 && age <= 120) profile.age = age;
    if (sex === "male" || sex === "female") profile.sex = sex;
    if (savedProfileCities.has(saved.city)) profile.city = saved.city;
    return Object.keys(profile).length ? profile : null;
  } catch (_) {
    return null;
  }
}

function setAiLocationStatus(key, isError = false) {
  aiLocationStatus.dataset.i18n = key || "";
  aiLocationStatusText.textContent = key ? t(key) : "";
  aiLocationStatus.classList.toggle("hidden", !key);
  aiLocationStatus.classList.toggle("is-error", Boolean(isError));
  aiLocationRemove.classList.toggle("hidden", !pendingAiLocation);
}

function clearPendingAiLocation() {
  aiLocationRequestId += 1;
  pendingAiLocation = null;
  aiLocationButton.disabled = false;
  setAiLocationStatus("");
}

function requestAiLocation() {
  if (isSending || aiLocationButton.disabled) return;
  if (pendingAiLocation) {
    setAiLocationStatus("chat.locationReady");
    return;
  }
  if (!navigator.geolocation) {
    setAiLocationStatus("chat.locationUnavailable", true);
    return;
  }
  if (attachmentMenu) attachmentMenu.classList.add("hidden");
  if (attachButton) attachButton.setAttribute("aria-expanded", "false");
  if (attachButton) attachButton.focus({ preventScroll: true });
  aiLocationButton.disabled = true;
  const requestId = ++aiLocationRequestId;
  setAiLocationStatus("chat.locationGetting");
  try {
    navigator.geolocation.getCurrentPosition((position) => {
      if (requestId !== aiLocationRequestId) return;
      const { latitude, longitude, accuracy } = position.coords;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        setAiLocationStatus("chat.locationFailed", true);
      } else {
        pendingAiLocation = {
          latitude,
          longitude,
          accuracyMeters: Number.isFinite(accuracy) ? accuracy : null
        };
        currentAiLocation = pendingAiLocation;
        setAiLocationStatus("chat.locationReady");
      }
      aiLocationButton.disabled = false;
    }, (error) => {
      if (requestId !== aiLocationRequestId) return;
      const key = error && error.code === 1
        ? "chat.locationPermissionDenied"
        : error && error.code === 2 ? "chat.locationUnavailable" : "chat.locationFailed";
      setAiLocationStatus(key, true);
      aiLocationButton.disabled = false;
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  } catch (_) {
    if (requestId === aiLocationRequestId) {
      setAiLocationStatus("chat.locationFailed", true);
      aiLocationButton.disabled = false;
    }
  }
}

aiLocationButton.addEventListener("click", requestAiLocation);
// Ask once on entry; the operating system still requires the patient to grant permission.
window.setTimeout(() => {
  if (!pendingAiLocation && !aiLocationButton.disabled) requestAiLocation();
}, 1200);
aiLocationRemove.addEventListener("click", () => {
  pendingAiLocation = null;
  setAiLocationStatus("");
});
window.addEventListener("healthchat:languagechange", () => {
  const currentKey = aiLocationStatus.dataset.i18n;
  if (currentKey) setAiLocationStatus(currentKey, aiLocationStatus.classList.contains("is-error"));
});

// REAL MODE reply: calls your backend
async function backendReply(locationForAi = null) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timeout = controller ? window.setTimeout(() => controller.abort(), 60000) : null;
  try {
    const patientProfile = readPatientAiProfile();
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: buildPayloadMessages(),
        uiLanguage: getLanguage(),
        ...(patientProfile ? { patientProfile } : {}),
        ...((currentAiLocation || locationForAi) ? { patientLocation: currentAiLocation || locationForAi } : {}),
        ...(window.HealthChatNearbyMapResults?.length ? { nearbyMapResults: window.HealthChatNearbyMapResults } : {})
      }),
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

function asksForNearbyDoctors(text) {
  return /\b(near(?:by)?|near me|close to me|closest|nearest|around me)\b|\b(à proximité|près de moi|proche de moi|autour de moi)\b|بالقرب|قريب مني|قريبة مني/u.test(String(text || ""));
}

async function handleSend(text, attachments = [], userDraft = text, locationForAi = null) {
  const welcomeActions = chatEl.querySelector(".checkin-launchers");
  if (welcomeActions) welcomeActions.remove();
  const isLocationShared = Boolean(locationForAi && API_URL && window.HealthChatApi.aiReady);
  const messageIndex = chatHistory.length;
  chatHistory.push({
    role: "user",
    content: text + attachmentNote(attachments),
    displayContent: text,
    attachments,
    ...(isLocationShared ? { locationShared: true } : {})
  });
  const bubble = addMessage(text, "user", null, { messageIndex, locationShared: isLocationShared });
  if (locationForAi && !isLocationShared) setAiLocationStatus("chat.locationAiOffline", true);
  addAttachmentPreviews(bubble.parentElement, attachments);
  notifyConversationChanged();

  // Safety check first
  if (isEmergency(text) && !(window.HealthChatApi && window.HealthChatApi.aiReady)) {
    const emergencyMessage = t("chat.emergency");
    addMessage(emergencyMessage, "emergency", null, { messageIndex: chatHistory.length });
    chatHistory.push({ role: "notice", content: emergencyMessage, displayType: "emergency" });
    stripAttachments();
    persistCurrentConversation();
    document.getElementById("btn-emergency-help").click();
    return;
  }

  setLoading(true);
  try {
    const isAiResponse = Boolean(API_URL && window.HealthChatApi.aiReady);
    let nearbySearchCompleted = false;
    if (isAiResponse && asksForNearbyDoctors(text) && typeof window.HealthChatSearchNearbyDoctors === "function") {
      window.HealthChatNearbyMapResults = [];
      window.HealthChatNearbyMapResults = await window.HealthChatSearchNearbyDoctors();
      nearbySearchCompleted = true;
    }
    const usedNearbyResults = isAiResponse && Boolean(window.HealthChatNearbyMapResults?.length);
    let reply = isAiResponse ? await backendReply(isLocationShared ? locationForAi : null) : await demoReply();
    if (usedNearbyResults) reply += "\n\n" + t("chat.nearbyUsed");
    else if (nearbySearchCompleted) reply += "\n\n" + t("chat.nearbyDirectoryFallback");
    addMessage(reply, "bot", null, { aiResponse: isAiResponse, language: getLanguage(), messageIndex: chatHistory.length });
    chatHistory.push({ role: "assistant", content: reply });
    updateReportAvailability();
    persistCurrentConversation();
  } catch (err) {
    // Keep failed turns out of the next prompt, and leave the patient's draft ready to retry.
    if (chatHistory[chatHistory.length - 1]?.role === "user") chatHistory.pop();
    const failedGroup = bubble.parentElement;
    if (failedGroup && failedGroup.isConnected) failedGroup.remove();
    notifyConversationChanged();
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
  if (window.HealthChatI18n && !window.HealthChatI18n.isDisclaimerAccepted()) {
    window.HealthChatI18n.showDisclaimer();
    document.getElementById("disclaimer-agree")?.focus({ preventScroll: true });
    return;
  }
  const typed = inputEl.value.trim();
  const attachments = window.takeAttachments ? window.takeAttachments() : [];
  if (pendingMessageEdit && !typed && !attachments.length) {
    messageEditError.textContent = t("chat.editEmpty");
    inputEl.focus({ preventScroll: true });
    return;
  }
  if (!typed && !attachments.length) return;
  if (pendingMessageEdit) {
    const { index, group } = pendingMessageEdit;
    const children = Array.from(chatEl.children);
    const startAt = children.indexOf(group);
    if (startAt >= 0) children.slice(startAt).forEach((child) => child.remove());
    chatHistory.splice(index);
    pendingMessageEdit = null;
    messageEditBanner.classList.add("hidden");
    messageEditError.textContent = "";
    reportWasAvailable = false;
    updateReportAvailability();
    notifyConversationChanged();
  }
  inputEl.value = "";
  resizeMessageInput();
  updateSendButtonAppearance();
  const locationForNextMessage = pendingAiLocation;
  pendingAiLocation = null;
  if (locationForNextMessage) setAiLocationStatus("");
  handleSend(typed || t("chat.attachPrompt"), attachments, typed, locationForNextMessage);
});

// Enter sends, Shift+Enter makes a new line
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    formEl.requestSubmit();
  }
});

// Keep the phone composer compact and let long text scroll inside it.
function resizeMessageInput() {
  inputEl.style.height = "auto";
  const viewportHeight = window.visualViewport?.height || window.innerHeight || 600;
  const compactPhone = window.matchMedia("(max-width: 639px)").matches;
  const maxHeight = compactPhone
    ? Math.max(52, Math.min(96, Math.round(viewportHeight * 0.24)))
    : 120;
  const contentHeight = inputEl.scrollHeight;
  inputEl.style.height = Math.min(contentHeight, maxHeight) + "px";
  inputEl.style.overflowY = contentHeight > maxHeight + 1 ? "auto" : "hidden";
  const lineHeight = parseFloat(getComputedStyle(inputEl).lineHeight) || 24;
  const isMultiline = inputEl.value.includes("\n") || contentHeight > lineHeight + 20;
  inputEl.closest(".message-entry")?.classList.toggle("is-multiline", isMultiline);
}

inputEl.addEventListener("input", () => {
  resizeMessageInput();
  updateSendButtonAppearance();
});
window.visualViewport?.addEventListener("resize", resizeMessageInput);

function updateSendButtonAppearance() {
  const hasAttachment = Boolean(attachTrayEl && attachTrayEl.querySelector(".chip"));
  sendBtn.classList.toggle("is-idle", !inputEl.value.trim() && !hasAttachment);
}

if (attachTrayEl && typeof MutationObserver === "function") {
  new MutationObserver(updateSendButtonAppearance).observe(attachTrayEl, { childList: true, subtree: true });
}
updateSendButtonAppearance();

// Welcome message with guided conversation starters.
addWelcomeMessage();
updateReportAvailability();

window.HealthChatConversations = {
  list: readSavedChats,
  open: openSavedConversation,
  startNew: startNewConversation,
  delete: deleteSavedConversation,
  clear: clearSavedConversations,
  isBusy: () => isSending
};
