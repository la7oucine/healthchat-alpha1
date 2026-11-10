// Attach photos/PDFs (lab results, ECG...) and dictate by voice.
// script.js calls window.takeAttachments() when the user presses Send.
(function () {
  "use strict";

  const MAX_FILES = 3;
  const MAX_PDF_BYTES = 6 * 1024 * 1024;
  const MAX_IMAGE_SIDE = 1600; // photos are shrunk to this before sending

  const $ = (id) => document.getElementById(id);
  const tray = $("attach-tray");
  const note = $("attach-note");
  const fileInput = $("file-input");
  const cameraInput = $("camera-input");
  const attachBtn = $("btn-attach");
  const addFileBtn = $("btn-add-file");
  const cameraBtn = $("btn-camera");
  const attachmentPicker = $("attachment-picker");
  const attachmentMenu = $("attachment-menu");
  const micBtn = $("btn-mic");
  const voiceSel = $("voice-lang");
  const inputEl = $("message");
  const formEl = $("chat-form");
  const t = (key, values) => window.HealthChatI18n.t(key, values);

  const attachments = []; // { type, mediaType, data, previewUrl }

  function showNote(text, isError) {
    note.textContent = text;
    note.classList.toggle("error", Boolean(isError));
    note.classList.toggle("hidden", !text);
  }

  function renderTray() {
    tray.replaceChildren();
    tray.classList.toggle("hidden", attachments.length === 0);

    attachments.forEach((a, index) => {
      const chip = document.createElement("div");
      chip.className = "chip";

      if (a.type === "image") {
        const img = document.createElement("img");
        img.src = a.previewUrl;
        img.alt = t("attachment.imageAlt");
        chip.appendChild(img);
      } else {
        const label = document.createElement("span");
        label.textContent = "📄 " + t("attachment.pdf");
        chip.appendChild(label);
      }

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "chip-remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", t("attachment.remove"));
      remove.addEventListener("click", () => {
        attachments.splice(index, 1);
        renderTray();
      });
      chip.appendChild(remove);
      tray.appendChild(chip);
    });

    showNote(attachments.length ? t("attachment.note") : "", false);
  }

  window.addEventListener("healthchat:languagechange", renderTray);

  // ---------- Reading files ----------
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(t("attachment.openImageError")));
      };
      img.src = url;
    });
  }

  async function processImage(file) {
    const { img, url } = await loadImage(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    return { type: "image", mediaType: "image/jpeg", data: dataUrl.split(",")[1], previewUrl: dataUrl };
  }

  function processPdf(file) {
    return new Promise((resolve, reject) => {
      if (file.size > MAX_PDF_BYTES) {
        reject(new Error(t("attachment.pdfTooLarge")));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result);
        resolve({ type: "pdf", mediaType: "application/pdf", data: dataUrl.split(",")[1], previewUrl: "" });
      };
      reader.onerror = () => reject(new Error(t("attachment.readPdfError")));
      reader.readAsDataURL(file);
    });
  }

  async function addFiles(fileList) {
    const files = Array.from(fileList);
    let error = "";

    for (const file of files) {
      if (attachments.length >= MAX_FILES) {
        error = t("attachment.maxFiles", { count: MAX_FILES });
        break;
      }
      try {
        if (file.type.startsWith("image/")) {
          attachments.push(await processImage(file));
        } else if (file.type === "application/pdf") {
          attachments.push(await processPdf(file));
        } else {
          error = t("attachment.unsupported");
        }
      } catch (err) {
        error = err.message || t("attachment.addError");
      }
    }

    renderTray();
    if (error) showNote(error, true);
  }

  function setAttachmentMenu(open, restoreFocus = false) {
    attachmentMenu.classList.toggle("hidden", !open);
    attachBtn.setAttribute("aria-expanded", String(open));
    if (restoreFocus) attachBtn.focus();
  }

  attachBtn.addEventListener("click", () => {
    setAttachmentMenu(attachmentMenu.classList.contains("hidden"));
  });
  addFileBtn.addEventListener("click", () => {
    setAttachmentMenu(false);
    fileInput.click();
  });
  cameraBtn.addEventListener("click", () => {
    setAttachmentMenu(false);
    cameraInput.click();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!attachmentPicker.contains(event.target)) setAttachmentMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !attachmentMenu.classList.contains("hidden")) {
      event.preventDefault();
      setAttachmentMenu(false, true);
    }
  });
  fileInput.addEventListener("change", () => {
    addFiles(fileInput.files);
    fileInput.value = ""; // allow picking the same file again
  });
  cameraInput.addEventListener("change", () => {
    addFiles(cameraInput.files);
    cameraInput.value = ""; // allow taking the same photo again
  });

  // Used by script.js
  window.takeAttachments = function () {
    const out = attachments.splice(0, attachments.length);
    renderTray();
    return out;
  };
  window.restoreAttachments = function (list) {
    attachments.unshift(...list);
    attachments.length = Math.min(attachments.length, MAX_FILES);
    renderTray();
  };

  // ---------- Voice dictation ----------
  // Uses the browser's built-in speech recognition (Chrome, Edge, Android Chrome, Safari).
  // The browser turns speech into text; only the text is sent to the chat.
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  try {
    const saved = localStorage.getItem("voiceLang");
    if (saved && Array.from(voiceSel.options).some((o) => o.value === saved)) voiceSel.value = saved;
  } catch (_) {
    /* storage unavailable */
  }
  voiceSel.addEventListener("change", () => {
    try {
      localStorage.setItem("voiceLang", voiceSel.value);
    } catch (_) {
      /* ignore */
    }
  });

  if (!SpeechRecognition) {
    micBtn.classList.add("hidden");
    voiceSel.classList.add("hidden");
  } else {
    let recognition = null;
    let listening = false;
    let baseText = "";

    function setListening(on) {
      listening = on;
      micBtn.classList.toggle("listening", on);
      micBtn.setAttribute("aria-pressed", String(on));
      micBtn.title = t(on ? "chat.stopListening" : "chat.speak");
      micBtn.setAttribute("aria-label", micBtn.title);
      if (on) showNote(t("voice.listening"), false);
      else if (!attachments.length) showNote("", false);
    }

    window.addEventListener("healthchat:languagechange", () => {
      if (listening) setListening(true);
      else {
        micBtn.title = t("chat.speak");
        micBtn.setAttribute("aria-label", micBtn.title);
      }
    });

    micBtn.addEventListener("click", () => {
      if (listening && recognition) {
        recognition.stop();
        return;
      }
      if (!window.isSecureContext) {
        showNote(t("voice.secure"), true);
        return;
      }

      recognition = new SpeechRecognition();
      recognition.lang = voiceSel.value;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      baseText = inputEl.value ? inputEl.value.trimEnd() + " " : "";

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript;
        inputEl.value = baseText + transcript;
        inputEl.dispatchEvent(new Event("input")); // auto-grow the text box
      };
      recognition.onerror = (event) => {
        const messages = {
          "not-allowed": t("voice.permission"),
          "service-not-allowed": t("voice.permission"),
          "no-speech": t("voice.noSpeech"),
          "audio-capture": t("voice.noMicrophone"),
          network: t("voice.network")
        };
        showNote(messages[event.error] || t("voice.failed"), true);
      };
      recognition.onend = () => setListening(false);

      try {
        recognition.start();
        setListening(true);
      } catch (_) {
        setListening(false);
      }
    });

    // Stop listening when the message is sent
    formEl.addEventListener("submit", () => {
      if (listening && recognition) recognition.abort();
    });
  }
})();
