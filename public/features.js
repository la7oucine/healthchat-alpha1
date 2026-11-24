// Patient chat, nearby doctor search, report sharing, and app settings.
// Uses `chatHistory` from script.js (loaded before this file).
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const t = (key, values) => window.HealthChatI18n.t(key, values);
  const profileStorageKey = "healthchatPatientProfile";
  const legacyProfileStorageKey = "healthchatPatientMedicalProfile";
  const profileFields = ["name", "dateOfBirth", "sex"];
  const profileCities = new Set(["agadir", "inezgane", "aitMelloul", "lqliaa", "biougra", "taroudant", "marrakech"]);

  function profileAge(dateOfBirth) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateOfBirth || ""))) return null;
    const [year, month, day] = dateOfBirth.split("-").map(Number);
    const birth = new Date(year, month - 1, day);
    if (birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) return null;
    const today = new Date();
    let age = today.getFullYear() - year;
    if (today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day)) age--;
    return age;
  }

  function maxAdultBirthDate() {
    const today = new Date();
    const year = today.getFullYear() - 18;
    const month = today.getMonth();
    const day = Math.min(today.getDate(), new Date(year, month + 1, 0).getDate());
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function readProfileRecord() {
    try {
      const value = JSON.parse(localStorage.getItem(profileStorageKey) || "null");
      if (!value || typeof value !== "object") return null;
      return {
        name: typeof value.name === "string" ? value.name.trim() : "",
        dateOfBirth: typeof value.dateOfBirth === "string" ? value.dateOfBirth : "",
        legacyAge: typeof value.age === "number" || typeof value.age === "string" ? String(value.age).trim() : "",
        sex: typeof value.sex === "string" ? value.sex.trim().toLowerCase() : "",
        city: typeof value.city === "string" && profileCities.has(value.city) ? value.city : "",
        picture: typeof value.picture === "string" && value.picture.startsWith("data:image/") ? value.picture : ""
      };
    } catch (_) {
      return null;
    }
  }

  function readSavedProfile() {
    const profile = readProfileRecord();
    if (!profile || !profile.name || !["male", "female"].includes(profile.sex)) return null;
    const age = profileAge(profile.dateOfBirth);
    if (age === null || age < 18) return null;
    return { name: profile.name, dateOfBirth: profile.dateOfBirth, age, sex: profile.sex, city: profile.city, picture: profile.picture };
  }

  function hasLegacyProfile() {
    try {
      return localStorage.getItem(legacyProfileStorageKey) !== null;
    } catch (_) {
      return false;
    }
  }

  let savedProfile = readSavedProfile();
  let draftProfilePicture = "";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // ------------------------------------------------------------
  // Patient / doctor entry
  // ------------------------------------------------------------
  const rolePicker = $("role-picker");
  const patientWorkspace = $("patient-workspace");
  const doctorWorkspace = $("doctor-workspace");
  const spaceSwitch = $("space-switch");
  const spaceSwitchLabel = $("space-switch-label");
  const headerMenuWrap = $("header-menu-wrap");
  const headerMenu = $("header-menu");
  const headerMenuTrigger = $("btn-header-menu");
  const aiOfflineModal = $("ai-offline-modal");
  const emergencyModal = $("emergency-modal");
  const safetyCheckModal = $("safety-check-modal");
  const sourcesModal = $("sources-modal");
  const reminderModal = $("reminder-modal");
  const voiceConsentModal = $("voice-consent-modal");
  const reminderStorageKey = "healthchatFollowUpReminder";
  const reminderNotificationSentKey = "healthchatFollowUpReminderNotificationSentAt";
  const reminderNotificationId = 3401;
  const aiCheckStatus = $("ai-check-status");
  let headerMenuCloseTimer = null;
  let isCheckingAi = false;
  let aiCheckPromise = null;
  let aiLastCheckedAt = 0;
  let aiOfflineOpener = null;
  let activeRole = null;
  let pendingPatientPromptKey = "";

  const roleTitle = $("role-title");
  const roleTitleText = $("role-title-text");
  let roleTitleTimer = null;
  function animateRoleTitle() {
    if (roleTitleTimer !== null) window.clearTimeout(roleTitleTimer);
    const sentence = t("roles.title");
    roleTitle.setAttribute("aria-label", sentence);
    roleTitleText.textContent = "";
    if (window.HealthChatI18n.getReducedMotion()) {
      roleTitle.classList.remove("is-typing");
      roleTitleText.textContent = sentence;
      return;
    }
    roleTitle.classList.add("is-typing");
    const language = window.HealthChatI18n.getLanguage();
    const segmenter = typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(language, { granularity: "grapheme" })
      : null;
    const letters = segmenter ? Array.from(segmenter.segment(sentence), (part) => part.segment) : Array.from(sentence);
    let index = 0;
    const typeNext = () => {
      if (index >= letters.length) {
        roleTitle.classList.remove("is-typing");
        roleTitleTimer = null;
        return;
      }
      roleTitleText.textContent += letters[index++];
      roleTitleTimer = window.setTimeout(typeNext, 34);
    };
    typeNext();
  }
  animateRoleTitle();

  function setHeaderMenuOpen(open) {
    if (headerMenuCloseTimer !== null) {
      window.clearTimeout(headerMenuCloseTimer);
      headerMenuCloseTimer = null;
    }
    headerMenuTrigger.setAttribute("aria-expanded", String(Boolean(open)));
    if (open) {
      headerMenu.classList.remove("hidden");
      window.requestAnimationFrame(() => headerMenu.classList.add("is-open"));
      return;
    }
    headerMenu.classList.remove("is-open");
    headerMenuCloseTimer = window.setTimeout(() => {
      headerMenu.classList.add("hidden");
      headerMenuCloseTimer = null;
    }, 180);
  }

  headerMenuTrigger.addEventListener("click", () => {
    setHeaderMenuOpen(headerMenuTrigger.getAttribute("aria-expanded") !== "true");
  });
  document.addEventListener("pointerdown", (event) => {
    if (!headerMenuWrap.contains(event.target)) setHeaderMenuOpen(false);
  });

  function animateView(view) {
    view.classList.remove("space-view-enter");
    void view.offsetWidth;
    view.classList.add("space-view-enter");
    const finish = (event) => {
      if (event.target !== view) return;
      view.classList.remove("space-view-enter");
      view.removeEventListener("animationend", finish);
    };
    view.addEventListener("animationend", finish);
    window.setTimeout(() => {
      view.classList.remove("space-view-enter");
      view.removeEventListener("animationend", finish);
    }, 400);
  }

  function updateSpaceSwitchLabel() {
    if (!activeRole) return;
    const key = activeRole === "patient" ? "roles.switchToDoctor" : "roles.switchToPatient";
    const label = t(key);
    spaceSwitchLabel.textContent = label;
    spaceSwitch.setAttribute("aria-label", label);
    spaceSwitch.title = label;
  }

  function showWorkspace(role, options = {}) {
    const cameFromHome = !activeRole;
    rolePicker.classList.add("hidden");
    patientWelcome.classList.add("hidden");
    patientWorkspace.classList.toggle("hidden", role !== "patient");
    doctorWorkspace.classList.toggle("hidden", role !== "doctors");
    activeRole = role;
    if (role === "patient" && options.promptKey) pendingPatientPromptKey = options.promptKey;
    spaceSwitch.classList.remove("hidden");
    updateSpaceSwitchLabel();
    if (options.recordHistory !== false && window.history && window.history.pushState) {
      const nextState = { ...(window.history.state || {}), healthchatView: role };
      if (cameFromHome) window.history.pushState(nextState, "", window.location.href);
      else window.history.replaceState(nextState, "", window.location.href);
    }
    window.dispatchEvent(new CustomEvent("healthchat:workspacechange", { detail: { role } }));
    animateView(role === "patient" ? patientWorkspace : doctorWorkspace);
    if (role === "patient") {
      updatePatientWelcome(savedProfile);
      if (!savedProfile) openProfileEditor();
      else applyPendingPatientPrompt();
    } else {
      renderDoctors();
    }
  }

  function applyPendingPatientPrompt() {
    if (!pendingPatientPromptKey || activeRole !== "patient" || !savedProfile) return;
    const promptKey = pendingPatientPromptKey;
    pendingPatientPromptKey = "";
    if (window.HealthChatConversations) window.HealthChatConversations.startNew();
    const message = $("message");
    message.value = t(promptKey);
    message.dispatchEvent(new Event("input", { bubbles: true }));
    message.focus({ preventScroll: true });
  }

  function showHome() {
    const hadWorkspace = Boolean(activeRole);
    activeRole = null;
    rolePicker.classList.remove("hidden");
    updatePatientWelcome(savedProfile);
    patientWorkspace.classList.add("hidden");
    doctorWorkspace.classList.add("hidden");
    spaceSwitch.classList.add("hidden");
    setHeaderMenuOpen(false);
    [reportModal, settingsModal, profileModal, historyModal, emergencyModal, safetyCheckModal, sourcesModal, reminderModal, voiceConsentModal].forEach((modal) => modal.classList.add("hidden"));
    window.dispatchEvent(new CustomEvent("healthchat:workspacechange", { detail: { role: null } }));
    animateView(rolePicker);
    animateRoleTitle();
    if (hadWorkspace) $("role-title").focus({ preventScroll: true });
  }

  function checkAiService({ force = false } = {}) {
    if (aiCheckPromise) return aiCheckPromise;
    if (
      !force &&
      window.HealthChatApi &&
      window.HealthChatApi.aiReady &&
      Date.now() - aiLastCheckedAt < 12 * 60 * 1000
    ) return Promise.resolve(true);

    const check = (async () => {
      if (!window.HealthChatApi || !window.HealthChatApi.backendConfigured) return false;
      window.HealthChatApi.aiReady = false;
      const deadline = Date.now() + 90000;
      while (Date.now() < deadline) {
        const controller = typeof AbortController === "function" ? new AbortController() : null;
        const requestTimeout = controller
          ? window.setTimeout(() => controller.abort(), Math.min(12000, deadline - Date.now()))
          : null;
        let retry = false;
        try {
          const response = await fetch(window.HealthChatApi.endpoint("/api/health"), {
            method: "GET",
            cache: "no-store",
            headers: { Accept: "application/json" },
            ...(controller ? { signal: controller.signal } : {})
          });
          const contentType = response.headers.get("content-type") || "";
          if (response.ok && contentType.includes("application/json")) {
            const data = await response.json();
            const ready = Boolean(data && data.aiReady === true);
            window.HealthChatApi.aiReady = ready;
            return ready;
          }
          if (!response.ok && ![502, 503, 504].includes(response.status)) return false;
          retry = true;
        } catch (_) {
          retry = true;
        } finally {
          if (requestTimeout !== null) window.clearTimeout(requestTimeout);
        }
        if (!retry) return false;
        const remaining = deadline - Date.now();
        if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, Math.min(2500, remaining)));
      }
      window.HealthChatApi.aiReady = false;
      return false;
    })();

    aiCheckPromise = check.finally(() => {
      aiLastCheckedAt = Date.now();
      aiCheckPromise = null;
    });
    return aiCheckPromise;
  }

  function setAiWarmupStatus(key) {
    aiCheckStatus.dataset.i18n = key;
    aiCheckStatus.textContent = t(key);
    aiCheckStatus.classList.toggle("ai-check-status-unavailable", key === "ai.startupUnavailable");
  }

  function warmAiOnAppEntry(force = false) {
    if (!window.HealthChatApi || !window.HealthChatApi.backendConfigured) return;
    setAiWarmupStatus("ai.checking");
    aiCheckStatus.classList.remove("hidden");
    void checkAiService({ force }).then((ready) => {
      if (ready) {
        aiCheckStatus.classList.add("hidden");
        aiCheckStatus.classList.remove("ai-check-status-unavailable");
      } else {
        setAiWarmupStatus("ai.startupUnavailable");
      }
    }).catch(() => {
      if (window.HealthChatApi) window.HealthChatApi.aiReady = false;
      setAiWarmupStatus("ai.startupUnavailable");
    });
  }

  function showAiOfflineCard(opener) {
    aiOfflineOpener = opener;
    aiOfflineModal.classList.remove("hidden");
    $("ai-offline-emergency").focus({ preventScroll: true });
  }

  async function enterPatientSpace(opener = document.activeElement, options = {}) {
    if (options.promptKey) pendingPatientPromptKey = options.promptKey;
    if (isCheckingAi) return;
    isCheckingAi = true;
    const patientButton = $("choose-patient");
    patientButton.disabled = true;
    aiCheckStatus.classList.remove("hidden");
    const isReady = await checkAiService();
    aiCheckStatus.classList.add("hidden");
    patientButton.disabled = false;
    isCheckingAi = false;
    if (isReady) showWorkspace("patient", options);
    else showAiOfflineCard(opener);
  }

  function dismissAiOfflineModal() {
    aiOfflineModal.classList.add("hidden");
    pendingPatientPromptKey = "";
    const target = aiOfflineOpener && aiOfflineOpener.isConnected ? aiOfflineOpener : $("choose-patient");
    aiOfflineOpener = null;
    target.focus({ preventScroll: true });
  }
  $("ai-offline-retry").addEventListener("click", async () => {
    const target = aiOfflineOpener && aiOfflineOpener.isConnected ? aiOfflineOpener : $("choose-patient");
    const promptKey = pendingPatientPromptKey;
    aiOfflineModal.classList.add("hidden");
    aiOfflineOpener = null;
    await enterPatientSpace(target, promptKey ? { promptKey } : {});
  });
  $("ai-offline-continue").addEventListener("click", () => {
    aiOfflineModal.classList.add("hidden");
    aiOfflineOpener = null;
    if (window.HealthChatApi) window.HealthChatApi.aiReady = false;
    showWorkspace("patient");
  });
  aiOfflineModal.addEventListener("click", (event) => {
    if (event.target === aiOfflineModal) dismissAiOfflineModal();
  });
  aiOfflineModal.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = [$("ai-offline-emergency"), $("ai-offline-retry"), $("ai-offline-continue")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !aiOfflineModal.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !aiOfflineModal.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  });

  $("choose-patient").addEventListener("click", enterPatientSpace);
  [
    ["home-quick-symptom", "checkin.symptomPrompt"],
    ["home-quick-test", "checkin.testPrompt"],
    ["home-quick-visit", "checkin.visitPrompt"]
  ].forEach(([id, promptKey]) => {
    const quickAction = $(id);
    if (quickAction) quickAction.addEventListener("click", (event) => enterPatientSpace(event.currentTarget, { promptKey }));
  });
  $("home-urgent-chat").addEventListener("click", (event) => enterPatientSpace(event.currentTarget, { promptKey: "checkin.urgentPrompt" }));
  $("choose-doctor").addEventListener("click", () => showWorkspace("doctors"));
  spaceSwitch.addEventListener("click", () => {
    setHeaderMenuOpen(false);
    if (activeRole === "patient") showWorkspace("doctors");
    else enterPatientSpace();
    headerMenuTrigger.focus({ preventScroll: true });
  });
  window.addEventListener("healthchat:languagechange", updateSpaceSwitchLabel);
  window.addEventListener("healthchat:languagechange", animateRoleTitle);
  window.addEventListener("healthchat:motionchange", animateRoleTitle);

  if (!window.history.state || !window.history.state.healthchatView) {
    window.history.replaceState({ ...(window.history.state || {}), healthchatView: "home" }, "", window.location.href);
  }
  window.addEventListener("popstate", (event) => {
    setHeaderMenuOpen(false);
    if (event.state && (event.state.healthchatView === "patient" || event.state.healthchatView === "doctors")) {
      showWorkspace(event.state.healthchatView, { recordHistory: false });
    } else if (activeRole) {
      showHome();
    }
  });
  document.addEventListener("backbutton", (event) => {
    if (window.HealthChatHandleBack && window.HealthChatHandleBack()) event.preventDefault();
  });

  // ------------------------------------------------------------
  // Modals
  // ------------------------------------------------------------
  const reportModal = $("report-modal");
  const settingsModal = $("settings-modal");
  const profileModal = $("profile-modal");
  const historyModal = $("history-modal");
  const modalOpeners = new WeakMap();

  function openModal(modal, opener = document.activeElement) {
    modalOpeners.set(modal, opener);
    modal.classList.remove("hidden");
    const focusTarget = modal.querySelector(".close:not(.hidden)") || modal.querySelector(
      'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled)'
    );
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }
  $("ai-offline-emergency").addEventListener("click", () => {
    pendingPatientPromptKey = "";
    const opener = aiOfflineOpener && aiOfflineOpener.isConnected ? aiOfflineOpener : $("choose-patient");
    aiOfflineOpener = null;
    aiOfflineModal.classList.add("hidden");
    openModal(emergencyModal, opener);
    emergencyModal.querySelector('a[href^="tel:"]').focus({ preventScroll: true });
  });
  function closeModal(modal) {
    if (modal.classList.contains("hidden")) return;
    if (modal === profileModal && modal.dataset.required === "true") return;
    if (modal === profileModal) resetProfileCrop();
    modal.classList.add("hidden");
    const opener = modalOpeners.get(modal);
    modalOpeners.delete(modal);
    if (opener && opener.isConnected && typeof opener.focus === "function") opener.focus({ preventScroll: true });
  }

  [reportModal, settingsModal, profileModal, historyModal, emergencyModal, safetyCheckModal, sourcesModal, reminderModal, voiceConsentModal].forEach((modal) => {
    modal.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const focusable = Array.from(modal.querySelectorAll(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
      )).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    });
    modal.addEventListener("click", (e) => {
      if (modal === safetyCheckModal && e.target === modal) return;
      if (e.target === modal || e.target.hasAttribute("data-close")) closeModal(modal);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!aiOfflineModal.classList.contains("hidden")) {
        dismissAiOfflineModal();
        return;
      }
      if (!headerMenu.classList.contains("hidden") && headerMenu.contains(document.activeElement)) {
        headerMenuTrigger.focus({ preventScroll: true });
      }
      setHeaderMenuOpen(false);
      closeModal(emergencyModal);
      closeModal(safetyCheckModal);
      closeModal(sourcesModal);
      closeModal(reminderModal);
      closeModal(voiceConsentModal);
      closeModal(reportModal);
      closeModal(settingsModal);
      closeModal(profileModal);
      scheduleIdleSafetyCheck();
    }
  });

  $("btn-emergency-help").addEventListener("click", () => {
    openModal(emergencyModal, $("btn-emergency-help"));
    emergencyModal.querySelector('a[href^="tel:"]').focus({ preventScroll: true });
  });

  let idleSafetyTimer = null;
  function cancelIdleSafetyTimer() {
    if (idleSafetyTimer !== null) {
      window.clearTimeout(idleSafetyTimer);
      idleSafetyTimer = null;
    }
  }
  function scheduleIdleSafetyCheck() {
    cancelIdleSafetyTimer();
    if (
      activeRole !== "patient" ||
      patientWorkspace.classList.contains("hidden") ||
      document.hidden ||
      !safetyCheckModal.classList.contains("hidden")
    ) return;

    idleSafetyTimer = window.setTimeout(() => {
      idleSafetyTimer = null;
      if (
        activeRole !== "patient" ||
        patientWorkspace.classList.contains("hidden") ||
        document.hidden ||
        Array.from(document.querySelectorAll(".modal-backdrop:not(.hidden)"))
          .some((modal) => modal !== safetyCheckModal) ||
        $("chat-form").getAttribute("aria-busy") === "true"
      ) return;
      openModal(safetyCheckModal, document.activeElement);
    }, 60_000);
  }
  function recordPatientActivity() {
    if (safetyCheckModal.classList.contains("hidden")) scheduleIdleSafetyCheck();
  }
  window.addEventListener("healthchat:workspacechange", scheduleIdleSafetyCheck);
  window.addEventListener("healthchat:loadingchange", (event) => {
    if (event.detail && event.detail.busy) cancelIdleSafetyTimer();
    else scheduleIdleSafetyCheck();
  });
  document.addEventListener("pointerdown", recordPatientActivity, true);
  document.addEventListener("keydown", recordPatientActivity, true);
  document.addEventListener("input", recordPatientActivity, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelIdleSafetyTimer();
    else scheduleIdleSafetyCheck();
  });
  $("safety-check-okay").addEventListener("click", () => {
    closeModal(safetyCheckModal);
    scheduleIdleSafetyCheck();
  });

  function updateSourceLanguage() {
    const language = window.HealthChatI18n.getLanguage();
    const who = $("source-who");
    const medline = $("source-medline");
    const arabic = $("source-arabic");
    who.href = language === "fr" ? "https://www.who.int/fr/health-topics" : language === "ar" ? "https://www.who.int/ar/health-topics" : "https://www.who.int/health-topics/";
    medline.classList.toggle("hidden", language !== "en");
    arabic.classList.toggle("hidden", language !== "ar");
  }
  updateSourceLanguage();
  window.addEventListener("healthchat:languagechange", updateSourceLanguage);
  function openSources(opener) {
    sourcesModal.style.zIndex = "51";
    openModal(sourcesModal, opener);
  }
  $("btn-sources").addEventListener("click", () => openSources($("btn-settings")));
  window.addEventListener("healthchat:opensources", () => openSources(document.activeElement));

  window.addEventListener("healthchat:requestvoiceconsent", () => {
    openModal(voiceConsentModal, $("btn-voice-input"));
  });
  $("voice-consent-cancel").addEventListener("click", () => closeModal(voiceConsentModal));
  $("voice-consent-allow").addEventListener("click", () => {
    try { localStorage.setItem("appSpeechConsent", "true"); } catch (_) { /* consent lasts for this session if storage is unavailable */ }
    closeModal(voiceConsentModal);
    window.dispatchEvent(new CustomEvent("healthchat:voiceconsentaccepted"));
  });

  const reminderBanner = $("reminder-banner");
  const reminderBannerText = $("reminder-banner-text");
  const reminderNoteInput = $("reminder-note");
  const reminderTimeInput = $("reminder-time");
  const reminderClearButton = $("reminder-clear");
  const reminderStatus = $("reminder-status");
  let reminderTimer = null;
  let nativeNotifications = null;

  function getNativeNotifications() {
    const capacitor = window.Capacitor;
    if (!capacitor || !capacitor.isNativePlatform || !capacitor.isNativePlatform() ||
        !capacitor.isPluginAvailable || !capacitor.isPluginAvailable("HealthChatNotifications")) return null;
    if (!nativeNotifications && typeof capacitor.registerPlugin === "function") {
      nativeNotifications = capacitor.registerPlugin("HealthChatNotifications");
    }
    return nativeNotifications;
  }

  async function cancelPhoneNotification() {
    const plugin = getNativeNotifications();
    if (!plugin) return;
    try { await plugin.cancel({ id: reminderNotificationId }); } catch (_) { /* reminder still clears locally */ }
  }

  async function syncPhoneNotification(reminder, requestPermission = false) {
    if (!reminder) {
      await cancelPhoneNotification();
      return false;
    }
    const plugin = getNativeNotifications();
    if (plugin) {
      try {
        let permissions = await plugin.checkPermissions();
        if (permissions.display !== "granted" && requestPermission) permissions = await plugin.requestPermissions();
        if (permissions.display !== "granted") return false;
        if (reminder.at <= Date.now()) return true;
        const result = await plugin.schedule({
          id: reminderNotificationId,
          at: reminder.at,
          title: t("reminder.notificationTitle"),
          body: t("reminder.notificationBody")
        });
        return result.scheduled === true ? "phone" : false;
      } catch (_) {
        return false;
      }
    }
    if (!window.Notification || !window.isSecureContext) return false;
    try {
      let permission = window.Notification.permission;
      if (permission !== "granted" && requestPermission && permission !== "denied") {
        permission = await window.Notification.requestPermission();
      }
      return permission === "granted" ? "browser" : false;
    } catch (_) {
      return false;
    }
  }

  function readReminder() {
    try {
      const value = JSON.parse(localStorage.getItem(reminderStorageKey) || "null");
      if (!value || typeof value.title !== "string" || !Number.isFinite(Number(value.at))) return null;
      return { title: value.title.slice(0, 120), at: Number(value.at) };
    } catch (_) {
      return null;
    }
  }
  function showReminderBanner(reminder) {
    if (!reminder) return;
    reminderBannerText.textContent = t("reminder.due", { title: reminder.title });
    reminderBanner.classList.remove("hidden");
    const capacitor = window.Capacitor;
    const isNative = capacitor && capacitor.isNativePlatform && capacitor.isNativePlatform();
    if (!isNative && window.Notification && window.Notification.permission === "granted") {
      let alreadyNotified = false;
      try { alreadyNotified = localStorage.getItem(reminderNotificationSentKey) === String(reminder.at); } catch (_) { /* still try the alert for this page session */ }
      if (!alreadyNotified) {
        try {
          new window.Notification(t("reminder.notificationTitle"), { body: t("reminder.notificationBody") });
          localStorage.setItem(reminderNotificationSentKey, String(reminder.at));
        } catch (_) { /* the overdue reminder remains visible inside the app */ }
      }
    }
  }
  function scheduleReminder() {
    if (reminderTimer !== null) window.clearTimeout(reminderTimer);
    reminderTimer = null;
    const reminder = readReminder();
    if (!reminder) {
      reminderBanner.classList.add("hidden");
      return;
    }
    const delay = reminder.at - Date.now();
    if (delay <= 0) {
      showReminderBanner(reminder);
      return;
    }
    reminderBanner.classList.add("hidden");
    reminderTimer = window.setTimeout(() => {
      reminderTimer = null;
      scheduleReminder();
    }, Math.min(delay, 2_147_000_000));
  }
  function formatLocalDateTime(date) {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  }
  function openReminderEditor() {
    const reminder = readReminder();
    const minimum = new Date(Date.now() + 60_000);
    reminderTimeInput.min = formatLocalDateTime(minimum);
    if (reminder) {
      reminderNoteInput.value = reminder.title;
      reminderTimeInput.value = formatLocalDateTime(new Date(reminder.at));
      reminderClearButton.classList.remove("hidden");
    } else {
      reminderNoteInput.value = "";
      reminderTimeInput.value = formatLocalDateTime(new Date(Date.now() + 24 * 60 * 60_000));
      reminderClearButton.classList.add("hidden");
    }
    reminderStatus.textContent = "";
    reminderStatus.classList.remove("is-success");
    openModal(reminderModal, $("btn-reminder"));
    reminderNoteInput.focus({ preventScroll: true });
  }
  $("btn-reminder").addEventListener("click", openReminderEditor);
  $("reminder-save").addEventListener("click", async () => {
    const at = new Date(reminderTimeInput.value).getTime();
    if (!Number.isFinite(at) || at <= Date.now()) {
      reminderStatus.textContent = t("reminder.invalid");
      reminderTimeInput.focus({ preventScroll: true });
      return;
    }
    const reminder = { title: reminderNoteInput.value.trim() || t("reminder.title"), at };
    try {
      localStorage.setItem(reminderStorageKey, JSON.stringify(reminder));
      localStorage.removeItem(reminderNotificationSentKey);
      scheduleReminder();
      const notificationChannel = await syncPhoneNotification(reminder, true);
      if (notificationChannel) {
        reminderStatus.textContent = t(notificationChannel === "phone" ? "reminder.savedPhone" : "reminder.savedBrowser");
        closeModal(reminderModal);
      } else {
        reminderStatus.textContent = t("reminder.savedWithoutNotification");
        reminderClearButton.classList.remove("hidden");
      }
    } catch (_) {
      reminderStatus.textContent = t("reminder.saveError");
    }
  });
  function clearReminder() {
    if (reminderTimer !== null) window.clearTimeout(reminderTimer);
    reminderTimer = null;
    cancelPhoneNotification();
    try {
      localStorage.removeItem(reminderStorageKey);
      localStorage.removeItem(reminderNotificationSentKey);
    } catch (_) { /* reminder can still be hidden this session */ }
    reminderBanner.classList.add("hidden");
    reminderNoteInput.value = "";
    reminderTimeInput.value = "";
    reminderClearButton.classList.add("hidden");
  }
  reminderClearButton.addEventListener("click", () => {
    clearReminder();
    closeModal(reminderModal);
  });
  $("reminder-banner-dismiss").addEventListener("click", clearReminder);
  scheduleReminder();
  syncPhoneNotification(readReminder());
  window.addEventListener("online", () => warmAiOnAppEntry(true));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      scheduleReminder();
      syncPhoneNotification(readReminder());
      if (aiLastCheckedAt && Date.now() - aiLastCheckedAt > 10 * 60 * 1000) {
        warmAiOnAppEntry(true);
      }
    }
  });
  window.addEventListener("healthchat:languagechange", () => {
    const reminder = readReminder();
    if (reminder && reminder.at <= Date.now()) showReminderBanner(reminder);
    else if (reminder) syncPhoneNotification(reminder);
  });

  const profileForm = $("patient-profile-form");
  const profileDobInput = $("profile-dob");
  const profileClear = $("profile-clear");
  const profileSave = $("profile-save");
  const profileStatus = $("profile-status");
  const profilePictureInput = $("profile-picture-input");
  const profilePicturePick = $("profile-photo-pick");
  const profilePicturePreview = $("profile-photo-preview");
  const profilePicturePlaceholder = $("profile-photo-placeholder");
  const profilePictureEdit = $("profile-photo-edit");
  const profilePictureRemove = $("profile-photo-remove");
  const profileCropEditor = $("profile-crop-editor");
  const profileCropViewport = $("profile-crop-viewport");
  const profileCropImage = $("profile-crop-image");
  const profileCropZoom = $("profile-crop-zoom");
  const profileCropZoomValue = $("profile-crop-zoom-value");
  const legacyProfileNote = $("profile-legacy-note");
  const patientWelcome = $("patient-welcome");
  let cropSourceUrl = "";
  let cropSourceImage = null;
  let cropBaseScale = 1;
  let cropZoom = 1;
  let cropLeft = 0;
  let cropTop = 0;
  let cropPointer = null;
  const cropViewportSize = 220;

  function resetProfileCrop() {
    profileCropEditor.classList.add("hidden");
    profileCropImage.onload = null;
    profileCropImage.onerror = null;
    profileCropImage.removeAttribute("src");
    cropSourceImage = null;
    cropPointer = null;
    if (cropSourceUrl) URL.revokeObjectURL(cropSourceUrl);
    cropSourceUrl = "";
    profilePictureInput.value = "";
  }

  function positionCropImage(resetPosition, previousZoom = cropZoom) {
    if (!cropSourceImage) return;
    const size = profileCropViewport.clientWidth || cropViewportSize;
    const imageWidth = cropSourceImage.naturalWidth * cropBaseScale * cropZoom;
    const imageHeight = cropSourceImage.naturalHeight * cropBaseScale * cropZoom;
    if (resetPosition) {
      cropLeft = (size - imageWidth) / 2;
      cropTop = (size - imageHeight) / 2;
    } else {
      const previousWidth = cropSourceImage.naturalWidth * cropBaseScale * previousZoom;
      const previousHeight = cropSourceImage.naturalHeight * cropBaseScale * previousZoom;
      cropLeft = size / 2 + (cropLeft - size / 2) * imageWidth / previousWidth;
      cropTop = size / 2 + (cropTop - size / 2) * imageHeight / previousHeight;
    }
    cropLeft = Math.min(0, Math.max(size - imageWidth, cropLeft));
    cropTop = Math.min(0, Math.max(size - imageHeight, cropTop));
    profileCropImage.style.width = `${imageWidth}px`;
    profileCropImage.style.height = `${imageHeight}px`;
    profileCropImage.style.left = `${cropLeft}px`;
    profileCropImage.style.top = `${cropTop}px`;
  }

  function openProfileCrop(source, objectUrl = "") {
    resetProfileCrop();
    cropSourceUrl = objectUrl;
    cropZoom = 1;
    profileCropZoom.value = "1";
    profileCropZoomValue.value = "100%";
    profileCropImage.onload = () => {
      cropSourceImage = profileCropImage;
      const size = profileCropViewport.clientWidth || cropViewportSize;
      cropBaseScale = Math.max(size / cropSourceImage.naturalWidth, size / cropSourceImage.naturalHeight);
      profileCropEditor.classList.remove("hidden");
      window.requestAnimationFrame(() => positionCropImage(true));
    };
    profileCropImage.onerror = () => {
      resetProfileCrop();
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.photoError");
    };
    profileCropImage.src = source;
  }

  profileCropViewport.addEventListener("pointerdown", (event) => {
    if (!cropSourceImage) return;
    event.preventDefault();
    cropPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    profileCropViewport.setPointerCapture(event.pointerId);
  });
  profileCropViewport.addEventListener("pointermove", (event) => {
    if (!cropPointer || cropPointer.id !== event.pointerId) return;
    const size = profileCropViewport.clientWidth || cropViewportSize;
    const imageWidth = cropSourceImage.naturalWidth * cropBaseScale * cropZoom;
    const imageHeight = cropSourceImage.naturalHeight * cropBaseScale * cropZoom;
    cropLeft = Math.min(0, Math.max(size - imageWidth, cropLeft + event.clientX - cropPointer.x));
    cropTop = Math.min(0, Math.max(size - imageHeight, cropTop + event.clientY - cropPointer.y));
    cropPointer.x = event.clientX;
    cropPointer.y = event.clientY;
    profileCropImage.style.left = `${cropLeft}px`;
    profileCropImage.style.top = `${cropTop}px`;
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => {
    profileCropViewport.addEventListener(name, (event) => {
      if (cropPointer && cropPointer.id === event.pointerId) cropPointer = null;
    });
  });
  profileCropZoom.addEventListener("input", () => {
    const previousZoom = cropZoom;
    cropZoom = Number(profileCropZoom.value) || 1;
    profileCropZoomValue.value = `${Math.round(cropZoom * 100)}%`;
    positionCropImage(false, previousZoom);
  });

  $("profile-crop-cancel").addEventListener("click", resetProfileCrop);
  $("profile-crop-apply").addEventListener("click", () => {
    if (!cropSourceImage) return;
    const size = profileCropViewport.clientWidth || cropViewportSize;
    const displayScale = cropSourceImage.naturalWidth * cropBaseScale * cropZoom / size;
    const sourceX = -cropLeft / displayScale;
    const sourceY = -cropTop / displayScale;
    const sourceSize = size / displayScale;
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 320;
    const context = canvas.getContext("2d");
    if (!context) {
      profileStatus.textContent = t("profile.photoError");
      return;
    }
    context.drawImage(cropSourceImage, sourceX, sourceY, sourceSize, sourceSize, 0, 0, 320, 320);
    draftProfilePicture = canvas.toDataURL("image/jpeg", 0.88);
    renderProfilePicture(draftProfilePicture);
    profileStatus.textContent = "";
    profileStatus.classList.remove("is-success");
    resetProfileCrop();
  });

  function updatePatientWelcome(profile) {
    const picture = profile && profile.picture;
    const photo = $("patient-home-photo");
    const icon = $("patient-home-avatar-icon");
    const greeting = $("patient-home-greeting");
    photo.onerror = () => {
      photo.hidden = true;
      photo.removeAttribute("src");
      icon.hidden = false;
    };
    photo.onload = () => {
      photo.hidden = false;
      icon.hidden = true;
    };
    if (picture) {
      if (photo.getAttribute("src") === picture && photo.complete && photo.naturalWidth > 0) {
        photo.hidden = false;
        icon.hidden = true;
      } else {
        photo.hidden = true;
        icon.hidden = false;
        if (photo.getAttribute("src") !== picture) photo.src = picture;
      }
    } else {
      photo.hidden = true;
      photo.removeAttribute("src");
      icon.hidden = false;
    }
    const name = profile && profile.name ? profile.name : "";
    const greetingKey = name ? "home.greeting" : "home.defaultGreeting";
    greeting.dataset.i18n = greetingKey;
    greeting.textContent = t(greetingKey, name ? { name } : {});
    patientWelcome.classList.toggle("hidden", !profile || activeRole !== null);
  }

  function renderProfilePicture(picture) {
    const hasPicture = Boolean(picture);
    profilePicturePreview.hidden = !hasPicture;
    profilePicturePlaceholder.hidden = hasPicture;
    profilePictureEdit.classList.toggle("hidden", !hasPicture);
    profilePictureRemove.classList.toggle("hidden", !hasPicture);
    if (hasPicture) profilePicturePreview.src = picture;
    else profilePicturePreview.removeAttribute("src");
  }

  function updatePatientHome(profile) {
    updatePatientWelcome(profile);
  }

  function populateProfile(profile) {
    const source = profile || readProfileRecord();
    profileFields.forEach((field) => {
      const input = profileForm.elements.namedItem(field);
      if (input) input.value = source && typeof source[field] === "string" ? source[field] : "";
    });
    const cityInput = profileForm.elements.namedItem("city");
    if (cityInput) cityInput.value = source && profileCities.has(source.city) ? source.city : "";
    profilePictureInput.value = "";
    draftProfilePicture = source ? source.picture : "";
    renderProfilePicture(draftProfilePicture);
  }

  function setProfileDateConstraints() {
    profileDobInput.max = maxAdultBirthDate();
  }

  function openProfileEditor() {
    resetProfileCrop();
    savedProfile = readSavedProfile();
    const firstSetup = !savedProfile;
    const profileTitle = $("profile-title");
    const profileSubtitle = $("profile-subtitle");
    profileTitle.dataset.i18n = firstSetup ? "profile.firstTitle" : "profile.title";
    profileSubtitle.dataset.i18n = firstSetup ? "profile.firstSubtitle" : "profile.subtitle";
    profileTitle.textContent = t(profileTitle.dataset.i18n);
    profileSubtitle.textContent = t(profileSubtitle.dataset.i18n);
    profileModal.dataset.required = String(firstSetup);
    $("profile-close").classList.toggle("hidden", firstSetup);
    setProfileDateConstraints();
    populateProfile(savedProfile);
    profileClear.classList.toggle("hidden", !savedProfile && !hasLegacyProfile() && !readProfileRecord());
    legacyProfileNote.classList.toggle("hidden", !hasLegacyProfile());
    profileSave.textContent = t("profile.save");
    profileStatus.textContent = "";
    profileStatus.classList.remove("is-success");
    openModal(profileModal, document.activeElement);
    profileForm.elements.namedItem("name").focus({ preventScroll: true });
    renderHistory();
  }

  profileForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const age = profileAge(profileDobInput.value);
    if (age === null || age < 18) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.requiredError");
      profileDobInput.focus({ preventScroll: false });
      return;
    }
    if (!profileForm.reportValidity()) return;
    const profile = { version: 3, age, picture: draftProfilePicture };
    profileFields.forEach((field) => {
      const input = profileForm.elements.namedItem(field);
      profile[field] = input.value.trim();
    });
    if (profileFields.some((field) => !profile[field])) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.requiredError");
      const firstEmpty = profileFields.find((field) => !profile[field]);
      const firstInput = profileForm.elements.namedItem(firstEmpty);
      if (firstInput) firstInput.focus({ preventScroll: false });
      return;
    }
    const cityInput = profileForm.elements.namedItem("city");
    profile.city = cityInput && profileCities.has(cityInput.value) ? cityInput.value : "";
    try {
      localStorage.setItem(profileStorageKey, JSON.stringify(profile));
      savedProfile = profile;
      updatePatientHome(profile);
      applyProfileCityToDoctorFilter(profile.city);
      profileModal.dataset.required = "false";
      $("profile-close").classList.remove("hidden");
      profileStatus.textContent = "";
      profileStatus.classList.remove("is-success");
      closeModal(profileModal);
      applyPendingPatientPrompt();
    } catch (_) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.storageError");
    }
  });

  profilePictureInput.addEventListener("change", async () => {
    const file = profilePictureInput.files && profilePictureInput.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.photoError");
      profilePictureInput.value = "";
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    profilePictureInput.value = "";
    profileStatus.textContent = "";
    profileStatus.classList.remove("is-success");
    openProfileCrop(objectUrl, objectUrl);
  });

  profilePicturePick.addEventListener("click", () => {
    // Leave capture unset so mobile browsers open the system photo library/file picker.
    profilePictureInput.removeAttribute("capture");
    profilePictureInput.click();
  });

  profilePictureEdit.addEventListener("click", () => {
    if (draftProfilePicture) openProfileCrop(draftProfilePicture);
  });

  profilePictureRemove.addEventListener("click", () => {
    resetProfileCrop();
    draftProfilePicture = "";
    profilePictureInput.value = "";
    renderProfilePicture("");
    profileStatus.textContent = "";
    profileStatus.classList.remove("is-success");
  });

  profileClear.addEventListener("click", () => {
    if ((!savedProfile && !hasLegacyProfile()) || !window.confirm(t("profile.clearConfirm"))) return;
    try {
      localStorage.removeItem(profileStorageKey);
      localStorage.removeItem(legacyProfileStorageKey);
      savedProfile = null;
      populateProfile(null);
      applyProfileCityToDoctorFilter("");
      profileClear.classList.add("hidden");
      legacyProfileNote.classList.add("hidden");
      updatePatientHome(null);
      profileStatus.classList.add("is-success");
      profileStatus.textContent = t("profile.cleared");
    } catch (_) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.storageError");
    }
  });
  $("privacy-clear-data").addEventListener("click", () => {
    const status = $("privacy-status");
    if (window.HealthChatConversations.isBusy()) {
      status.textContent = t("privacy.clearError");
      return;
    }
    if (!window.confirm(t("privacy.clearConfirm"))) return;
    try {
      if (!window.HealthChatConversations.clear()) throw new Error("history");
      localStorage.removeItem(profileStorageKey);
      localStorage.removeItem(legacyProfileStorageKey);
      localStorage.removeItem("appSpeechConsent");
      clearReminder();
      if (window.HealthChatMedia && window.HealthChatMedia.clearAttachments) window.HealthChatMedia.clearAttachments();
      if (window.HealthChatMedia && window.HealthChatMedia.stopVoice) window.HealthChatMedia.stopVoice();
      savedProfile = null;
      populateProfile(null);
      applyProfileCityToDoctorFilter("");
      profileClear.classList.add("hidden");
      legacyProfileNote.classList.add("hidden");
      updatePatientHome(null);
      status.textContent = t("privacy.cleared");
    } catch (_) {
      status.textContent = t("privacy.clearError");
    }
  });
  updatePatientHome(savedProfile);
  window.addEventListener("healthchat:conversationchange", () => updatePatientWelcome(savedProfile));
  window.addEventListener("healthchat:languagechange", () => updatePatientWelcome(savedProfile));

  function isNativeApp() {
    return Boolean(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === "function" &&
      window.Capacitor.isNativePlatform()
    );
  }

  function createNativeDemoReport(body) {
    const language = ["en", "fr", "ar"].includes(body && body.uiLanguage) ? body.uiLanguage : "en";
    const copy = {
      en: {
        prefix: "DEMO — no AI: ",
        patientHeading: "What you wrote (demo)",
        missingHeading: "Information not mentioned yet",
        missingItem: "The app is offline. Add any useful details yourself and ask a doctor to review this summary."
      },
      fr: {
        prefix: "DÉMO — sans IA : ",
        patientHeading: "Ce que vous avez écrit (démo)",
        missingHeading: "Informations pas encore mentionnées",
        missingItem: "L’application est hors ligne. Ajoutez vous-même les détails utiles et demandez à un médecin de vérifier ce résumé."
      },
      ar: {
        prefix: "تجريبي — بلا ذكاء اصطناعي: ",
        patientHeading: "ما كتبته (نسخة تجريبية)",
        missingHeading: "معلومات لم تُذكر بعد",
        missingItem: "التطبيق غير متصل. أضف التفاصيل المفيدة بنفسك واطلب من طبيب مراجعة هذا الملخص."
      }
    }[language];
    const patientMessages = Array.isArray(body && body.messages)
      ? body.messages
          .filter((message) => message && message.role === "user" && typeof message.content === "string")
          .map((message) => message.content.trim().slice(0, 300))
          .filter(Boolean)
          .slice(-10)
      : [];
    if (!patientMessages.length) throw new Error(t("report.noChat"));
    return {
      report: {
        lang: language,
        summary: copy.prefix + patientMessages[0],
        sections: [
          { heading: copy.patientHeading, items: patientMessages },
          { heading: copy.missingHeading, items: [copy.missingItem] }
        ]
      }
    };
  }

  async function postJSON(url, body) {
    if (isNativeApp() && !window.HealthChatApi.backendConfigured && url === "/api/report") {
      return createNativeDemoReport(body);
    }
    const requestUrl = window.HealthChatApi.endpoint(url);
    if (!requestUrl) throw new Error("Configure the HealthChat backend URL first.");
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timeout = controller ? window.setTimeout(() => controller.abort(), 60000) : null;
    try {
      const res = await fetch(requestUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        ...(controller ? { signal: controller.signal } : {})
      });
      let data = {};
      try {
        data = await res.json();
      } catch (_) {
        /* not JSON */
      }
      if (!res.ok) {
        const message = data.error || data.reply;
        const serverKeys = {
          "Too many messages. Please wait a minute and try again.": "common.rateLimit",
          "Describe your symptoms in the chat first, then create the report.": "report.noChat",
          "I could not build the report. Please try again.": "report.createError",
          "Something went wrong while creating the report. Please try again.": "report.createError"
        };
        const error = new Error(
          serverKeys[message] ? t(serverKeys[message]) : t("common.requestFailed", { status: res.status })
        );
        error.uiLocalized = true;
        throw error;
      }
      return data;
    } finally {
      if (timeout !== null) window.clearTimeout(timeout);
    }
  }

  $("btn-settings").addEventListener("click", () => {
    setHeaderMenuOpen(false);
    openModal(settingsModal, headerMenuTrigger);
  });
  $("btn-profile-home").addEventListener("click", openProfileEditor);

  // ------------------------------------------------------------
  // Search the local Souss-Massa directory from the patient app.
  // ------------------------------------------------------------
  const doctorSearch = $("doctor-search-input");
  const doctorFilter = $("doctor-specialty-filter");
  const doctorCityFilter = $("doctor-city-filter");
  const doctorResults = $("doctor-results");
  const doctorSavedNearby = $("doctor-saved-nearby");
  const doctorNearbyPanel = $("doctor-nearby-panel");
  const doctorResultCount = $("doctor-result-count");
  const doctorPagination = $("doctor-pagination");
  const doctorPageStatus = $("doctor-page-status");
  const doctorPagePrev = $("doctor-page-prev");
  const doctorPageNext = $("doctor-page-next");
  const doctorDirectoryPanel = $("doctor-directory-panel");
  const doctorSchoolsPanel = $("doctor-schools-panel");
  const doctorSchools = $("doctor-schools");
  const doctorChuInfo = $("doctor-chu-info");
  const doctorTabs = [...document.querySelectorAll("[data-doctor-category]")];
  const doctorNearbyButton = $("doctor-nearby-button");
  const doctorNearbyRadius = $("doctor-nearby-radius");
  const doctorNearbyStatus = $("doctor-nearby-status");
  const doctorNearbyResults = $("doctor-nearby-results");
  const doctorsPerPage = 10;
  let doctorPage = 1;
  let doctorCategory = "doctors";
  let nearbyPlaces = [];
  const nearbyStorageKey = "healthchatNearbyDoctorListings";

  function applyProfileCityToDoctorFilter(city) {
    if (!doctorCityFilter) return;
    doctorCityFilter.value = profileCities.has(city) ? city : "all";
    doctorPage = 1;
    renderDoctors();
  }

  function foldSearchText(value) {
    return String(value || "")
      .toLocaleLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function renderDoctors() {
    const doctors = Array.isArray(window.HealthChatDoctors) ? window.HealthChatDoctors : [];
    const query = foldSearchText(doctorSearch.value.trim());
    const specialty = doctorFilter.value;
    const city = doctorCityFilter.value;
    const matches = doctors.filter((doctor) => {
      if (doctor.specialty === "faculty" || doctor.contactType === "institution") return false;
      const isChuDoctor = Boolean(doctor.facilityKey === "doctors.affiliation.fmpaChu" || /\bchu\b/i.test(doctor.facility || ""));
      if (doctorCategory === "chu" && !isChuDoctor) return false;
      if (doctorCategory === "doctors" && isChuDoctor) return false;
      if (specialty !== "all" && doctor.specialty !== specialty) return false;
      if (city !== "all" && doctor.city !== city) return false;
      const specialtyName = t("doctors.specialty." + doctor.specialty);
      const cityName = t("doctors.area." + doctor.city);
      const facilityName = doctor.facilityKey ? t(doctor.facilityKey) : doctor.facility;
      const searchable = foldSearchText([doctor.name, specialtyName, cityName, facilityName, doctor.address, doctor.phone].join(" "));
      return !query || searchable.includes(query);
    });

    const pageCount = Math.max(1, Math.ceil(matches.length / doctorsPerPage));
    doctorPage = Math.min(doctorPage, pageCount);
    const pageMatches = matches.slice((doctorPage - 1) * doctorsPerPage, doctorPage * doctorsPerPage);

    doctorResults.replaceChildren();
    const countKey = matches.length === 1 ? "doctors.resultOne" : "doctors.resultMany";
    doctorResultCount.textContent = t(countKey, { count: matches.length });
    doctorPagination.classList.toggle("hidden", matches.length <= doctorsPerPage);
    doctorPageStatus.textContent = t("doctors.pageStatus", { page: doctorPage, total: pageCount });
    doctorPagePrev.disabled = doctorPage <= 1;
    doctorPageNext.disabled = doctorPage >= pageCount;

    if (!matches.length) {
      doctorResults.appendChild(el("p", "doctor-empty", t("doctors.noResults")));
      return;
    }

    pageMatches.forEach((doctor) => {
      const card = el("article", "doctor-result-card");
      const facilityName = doctor.facilityKey ? t(doctor.facilityKey) : doctor.facility;
      const header = el("div", "doctor-result-header");
      const copy = el("div", "doctor-result-copy");
      copy.appendChild(el("h3", "doctor-name", doctor.name));
      copy.appendChild(el("p", "doctor-specialty", t("doctors.specialty." + doctor.specialty)));
      copy.appendChild(el("p", "doctor-source-status", t("doctors.sourceStatus")));
      header.appendChild(copy);
      header.appendChild(el("span", "doctor-city-chip", t("doctors.area." + doctor.city)));

      const address = el("p", "doctor-address", doctor.address);
      address.dir = "auto";
      card.append(header, address);
      if (facilityName) card.appendChild(el("p", "doctor-facility", facilityName));

      const actions = el("div", "doctor-result-actions");
      if (doctor.phone && doctor.tel) {
        const callKey = doctor.contactType === "hospital"
          ? "doctors.callHospital"
          : doctor.contactType === "institution" ? "doctors.callInstitution" : "doctors.call";
        const callLabel = t(callKey);
        const call = el("a", "doctor-call-btn", callLabel + " · " + doctor.phone);
        call.href = "tel:" + doctor.tel;
        call.setAttribute("aria-label", callLabel + " · " + doctor.phone);
        actions.appendChild(call);
      } else {
        actions.appendChild(el("span", "doctor-no-public-contact", t("doctors.noPublicContact")));
      }
      const source = el("a", "doctor-source-link", t("doctors.viewSource"));
      source.href = doctor.source;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      actions.appendChild(source);
      if (doctor.facilitySource) {
        const facilityKey = doctor.contactType === "institution" || doctor.specialty === "faculty"
          ? "doctors.facultyInfo"
          : "doctors.hospitalInfo";
        const facilitySource = el("a", "doctor-source-link", t(facilityKey));
        facilitySource.href = doctor.facilitySource;
        facilitySource.target = "_blank";
        facilitySource.rel = "noopener noreferrer";
        actions.appendChild(facilitySource);
      }
      card.appendChild(actions);
      doctorResults.appendChild(card);
    });
  }

  function renderSavedNearbyDoctors() {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(nearbyStorageKey) || "[]"); } catch (_) {}
    doctorSavedNearby.replaceChildren();
    saved.slice(0, 10).forEach((place) => {
      const card = el("article", "doctor-nearby-card");
      card.appendChild(el("h3", "doctor-name", place.name));
      if (place.category) card.appendChild(el("p", "doctor-specialty", place.category));
      if (place.address) card.appendChild(el("p", "doctor-address", place.address));
      if (Number.isFinite(place.distanceMeters)) card.appendChild(el("p", "doctor-facility", t("doctors.nearbyMeters", { distance: Math.round(place.distanceMeters) })));
      if (place.googleMapsUri) {
        const link = el("a", "doctor-source-link", t("doctors.nearbyOpenMaps"));
        link.href = place.googleMapsUri; link.target = "_blank"; link.rel = "noopener noreferrer"; card.appendChild(link);
      }
      doctorSavedNearby.appendChild(card);
    });
  }

  function renderMedicalSchools() {
    const schools = Array.isArray(window.HealthChatMedicalSchools) ? window.HealthChatMedicalSchools : [];
    doctorSchools.replaceChildren();
    schools.forEach((school) => {
      const card = el("article", "doctor-school-card");
      card.appendChild(el("h3", "doctor-school-name", t(school.nameKey)));
      card.appendChild(el("p", "doctor-school-detail", t(school.detailKey)));
      if (school.address) card.appendChild(el("p", "doctor-school-address", school.address));
      const actions = el("div", "doctor-school-actions");
      const website = el("a", "doctor-school-link", t("doctors.school.website"));
      website.href = school.website;
      website.target = "_blank";
      website.rel = "noopener noreferrer";
      actions.appendChild(website);
      const source = el("a", "doctor-school-link", t("doctors.viewSource"));
      source.href = school.source;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      actions.appendChild(source);
      if (school.phone && school.tel) {
        const call = el("a", "doctor-school-call", t("doctors.school.admissions") + " · " + school.phone);
        call.href = "tel:" + school.tel;
        actions.appendChild(call);
      }
      card.appendChild(actions);
      doctorSchools.appendChild(card);
    });
  }

  function setNearbyStatus(key, values) {
    doctorNearbyStatus.dataset.i18n = key;
    doctorNearbyStatus.textContent = t(key, values);
    doctorNearbyStatus.classList.toggle("is-error", key === "doctors.nearbyUnavailable" || key === "doctors.nearbyPermissionDenied" || key === "doctors.nearbyFailed" || key === "doctors.nearbyMapsSetup");
  }

  function renderNearbyDoctors(places) {
    nearbyPlaces = places;
    try { localStorage.setItem(nearbyStorageKey, JSON.stringify(places.slice(0, 10))); } catch (_) {}
    renderSavedNearbyDoctors();
    window.HealthChatNearbyMapResults = places.slice(0, 10).map((place) => ({
      name: String(place.name || "").slice(0, 160),
      category: String(place.category || "").slice(0, 100),
      address: String(place.address || "").slice(0, 240),
      googleMapsUri: String(place.googleMapsUri || "").slice(0, 500),
      distanceMeters: Number.isFinite(place.distanceMeters) ? place.distanceMeters : null
    }));
    window.dispatchEvent(new CustomEvent("healthchat:nearbymapresults", { detail: { count: window.HealthChatNearbyMapResults.length } }));
    doctorNearbyResults.replaceChildren();
    if (!places.length) {
      setNearbyStatus("doctors.nearbyEmpty");
      return;
    }
    places.forEach((place) => {
      const card = el("article", "doctor-nearby-card");
      const heading = el("div", "doctor-nearby-card-heading");
      heading.appendChild(el("h4", "doctor-nearby-name", place.name || t("doctors.nearbyPlace")));
      if (Number.isFinite(place.distanceMeters)) {
        const distance = place.distanceMeters < 1000
          ? t("doctors.nearbyMeters", { distance: Math.round(place.distanceMeters) })
          : t("doctors.nearbyKilometers", { distance: (place.distanceMeters / 1000).toFixed(1) });
        heading.appendChild(el("span", "doctor-nearby-distance", distance));
      }
      card.appendChild(heading);
      if (place.category) card.appendChild(el("p", "doctor-nearby-category", place.category));
      if (place.address) card.appendChild(el("p", "doctor-nearby-address", place.address));
      if (place.googleMapsUri) {
        const link = el("a", "doctor-nearby-link", t("doctors.nearbyOpenMaps"));
        link.href = place.googleMapsUri;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        card.appendChild(link);
      }
      doctorNearbyResults.appendChild(card);
    });
    setNearbyStatus("doctors.nearbyCount", { count: places.length });
  }

  async function findNearbyDoctors() {
    doctorNearbyButton.disabled = true;
    doctorNearbyResults.replaceChildren();
    setNearbyStatus("doctors.nearbyChecking");
    try {
      if (!window.HealthChatApi || !window.HealthChatApi.backendConfigured) {
        setNearbyStatus("doctors.nearbyUnavailable");
        return [];
      }
      const healthResponse = await fetch(window.HealthChatApi.endpoint("/api/health"), { cache: "no-store", headers: { Accept: "application/json" } });
      if (!healthResponse.ok) throw new Error("health");
      const health = await healthResponse.json();
      if (!health || health.mapsReady !== true) {
        setNearbyStatus("doctors.nearbyMapsSetup");
        return [];
      }
      if (!navigator.geolocation) {
        setNearbyStatus("doctors.nearbyUnavailable");
        return [];
      }
      setNearbyStatus("doctors.nearbyGettingLocation");
      const position = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        maximumAge: 0,
        timeout: 15000
      }));
      const response = await fetch(window.HealthChatApi.endpoint("/api/doctors/nearby"), {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          locationAccuracyMeters: position.coords.accuracy,
          radiusMeters: Number(doctorNearbyRadius.value) || 5000,
          language: window.HealthChatI18n.getLanguage()
        })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 503 && data.errorCode === "MAPS_NOT_CONFIGURED") {
        setNearbyStatus("doctors.nearbyMapsSetup");
        return [];
      }
      if (!response.ok || !Array.isArray(data.places)) throw new Error("nearby");
      const places = data.places.slice(0, 10);
      renderNearbyDoctors(places);
      return places;
    } catch (error) {
      if (error && error.code === 1) setNearbyStatus("doctors.nearbyPermissionDenied");
      else if (error && error.code === 3) setNearbyStatus("doctors.nearbyLocationTimeout");
      else setNearbyStatus("doctors.nearbyFailed");
      return [];
    } finally {
      doctorNearbyButton.disabled = false;
    }
  }

  function setDoctorCategory(category) {
    doctorCategory = ["nearby", "doctors", "chu", "schools"].includes(category) ? category : "doctors";
    doctorTabs.forEach((tab) => {
      const selected = tab.dataset.doctorCategory === doctorCategory;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    const showSchools = doctorCategory === "schools";
    const showNearby = doctorCategory === "nearby";
    doctorDirectoryPanel.classList.toggle("hidden", showSchools || showNearby);
    doctorSchoolsPanel.classList.toggle("hidden", !showSchools);
    doctorNearbyPanel.classList.toggle("hidden", !showNearby);
    doctorChuInfo.classList.toggle("hidden", doctorCategory !== "chu");
    doctorDirectoryPanel.setAttribute("aria-labelledby", doctorCategory === "chu" ? "doctor-tab-chu" : "doctor-tab-practitioners");
    const activePanel = showNearby ? doctorNearbyPanel : showSchools ? doctorSchoolsPanel : doctorDirectoryPanel;
    activePanel.classList.remove("doctor-panel-enter");
    void activePanel.offsetWidth;
    activePanel.classList.add("doctor-panel-enter");
    doctorPage = 1;
    if (showNearby) return;
    if (showSchools) renderMedicalSchools();
    else renderDoctors();
  }

  doctorTabs.forEach((tab) => tab.addEventListener("click", () => setDoctorCategory(tab.dataset.doctorCategory)));
  doctorPagePrev.addEventListener("click", () => { doctorPage = Math.max(1, doctorPage - 1); renderDoctors(); });
  doctorPageNext.addEventListener("click", () => { doctorPage += 1; renderDoctors(); });
  doctorSearch.addEventListener("input", () => { doctorPage = 1; renderDoctors(); });
  doctorFilter.addEventListener("change", () => { doctorPage = 1; renderDoctors(); });
  doctorCityFilter.addEventListener("change", () => { doctorPage = 1; renderDoctors(); });
  doctorNearbyButton.addEventListener("click", findNearbyDoctors);
  window.HealthChatSearchNearbyDoctors = findNearbyDoctors;
  applyProfileCityToDoctorFilter(savedProfile ? savedProfile.city : "");
  setDoctorCategory("doctors");
  renderSavedNearbyDoctors();
  window.addEventListener("healthchat:languagechange", renderDoctors);
  window.addEventListener("healthchat:languagechange", renderMedicalSchools);
  window.addEventListener("healthchat:languagechange", () => {
    const currentKey = doctorNearbyStatus.dataset.i18n;
    if (currentKey) setNearbyStatus(currentKey);
    if (nearbyPlaces.length) renderNearbyDoctors(nearbyPlaces);
  });

  // ------------------------------------------------------------
  // Local chat history
  // ------------------------------------------------------------
  const historyList = $("history-list");
  const historyEmpty = $("history-empty");
  const historyClear = $("history-clear");
  const historyNew = $("history-new");

  function formatConversationDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const locale = { en: "en", fr: "fr-FR", ar: "ar-MA" }[window.HealthChatI18n.getLanguage()] || "en";
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
    } catch (_) {
      return date.toLocaleString();
    }
  }

  function renderHistory() {
    const conversations = window.HealthChatConversations.list();
    historyList.replaceChildren();
    historyEmpty.classList.toggle("hidden", conversations.length > 0);
    historyClear.classList.toggle("hidden", conversations.length === 0);
    historyNew.disabled = window.HealthChatConversations.isBusy();

    conversations.forEach((conversation) => {
      const titleText = conversation.title || t("history.untitled");
      const row = el("article", "history-item");
      const open = el("button", "history-open");
      open.type = "button";
      open.appendChild(el("strong", "history-item-title", titleText));
      const lastPatientMessage = [...conversation.messages].reverse().find((message) => message.role === "user");
      const preview = String(lastPatientMessage && lastPatientMessage.content || "").replace(/\s+/g, " ").trim();
      open.appendChild(el("span", "history-item-meta", formatConversationDate(conversation.updatedAt)));
      if (preview && preview !== titleText) open.appendChild(el("span", "history-item-preview", preview));

      const remove = el("button", "history-delete", t("history.delete"));
      remove.type = "button";
      remove.setAttribute("aria-label", t("history.delete") + ": " + titleText);
      open.addEventListener("click", () => {
        if (!window.HealthChatConversations.open(conversation.id)) return;
        closeModal(historyModal);
        if (patientWorkspace.classList.contains("hidden")) {
          enterPatientSpace($("home-history")).then(() => $("message").focus({ preventScroll: true }));
        } else {
          $("message").focus({ preventScroll: true });
        }
      });
      remove.addEventListener("click", () => {
        window.HealthChatConversations.delete(conversation.id);
        renderHistory();
      });
      row.append(open, remove);
      historyList.appendChild(row);
    });
  }

  historyNew.addEventListener("click", () => {
    if (!window.HealthChatConversations.startNew()) return;
    closeModal(historyModal);
    if (patientWorkspace.classList.contains("hidden")) enterPatientSpace($("home-new-chat"));
  });
  const beginNewChatFromHome = async (opener) => {
    if (!window.HealthChatConversations.startNew()) return;
    await enterPatientSpace(opener);
  };
  $("home-new-chat").addEventListener("click", (event) => beginNewChatFromHome(event.currentTarget));
  $("btn-new-chat").addEventListener("click", () => window.HealthChatConversations.startNew());
  $("home-history").addEventListener("click", (event) => {
    renderHistory();
    openModal(historyModal, event.currentTarget);
  });
  historyClear.addEventListener("click", () => {
    if (!window.confirm(t("history.clearConfirm"))) return;
    if (window.HealthChatConversations.clear()) renderHistory();
  });
  window.addEventListener("healthchat:historychange", renderHistory);
  window.addEventListener("healthchat:languagechange", renderHistory);

  // ------------------------------------------------------------
  // Report for my doctor
  // ------------------------------------------------------------
  const reportLabels = () => ({
    title: t("report.title"),
    date: t("report.date"),
    patient: t("report.patient"),
    age: t("report.age"),
    locale: t("report.locale"),
    tagline: t("app.tagline"),
    subject: t("report.title"),
    note: t("report.myNote"),
    disclaimer: t("report.disclaimer")
  });

  const rStatus = $("report-status");
  const rDoc = $("report-doc");
  const rActions = $("report-actions");
  const recipientPanel = $("report-send-panel");
  const nameInput = $("pf-name");
  const ageInput = $("pf-age");
  const summaryEditInput = $("report-summary-edit");
  const reportNoteInput = $("report-notes");
  const consentInput = $("rp-consent");
  const shareBtn = $("rp-share");
  const emailBtn = $("rp-email");
  const whatsappBtn = $("rp-whatsapp");
  let currentReport = null;

  function wrapCanvasText(context, value, maxWidth) {
    const output = [];
    String(value || "").split(/\r?\n/).forEach((paragraph) => {
      if (!paragraph.trim()) {
        output.push("");
        return;
      }
      const words = paragraph.trim().split(/\s+/);
      let line = "";
      words.forEach((word) => {
        const candidate = line ? line + " " + word : word;
        if (context.measureText(candidate).width <= maxWidth) {
          line = candidate;
          return;
        }
        if (line) output.push(line);
        line = "";
        for (const character of Array.from(word)) {
          const longCandidate = line + character;
          if (line && context.measureText(longCandidate).width > maxWidth) {
            output.push(line);
            line = character;
          } else {
            line = longCandidate;
          }
        }
      });
      if (line) output.push(line);
    });
    return output;
  }

  async function renderReportPdfPages() {
    try {
      await document.fonts.load('400 16px "Google Sans Flex"');
      await document.fonts.load('700 20px "Google Sans Flex"');
      await document.fonts.ready;
    } catch (_) {
      // The browser fallback font can still render the report.
    }

    const pageWidth = 794;
    const pageHeight = 1123;
    const margin = 58;
    const contentWidth = pageWidth - margin * 2;
    const scale = 2;
    const isRtl = window.HealthChatI18n.getLanguage() === "ar";
    const direction = isRtl ? "rtl" : "ltr";
    const textX = isRtl ? pageWidth - margin : margin;
    const pages = [];
    let canvas;
    let context;
    let y;

    function newPage() {
      canvas = document.createElement("canvas");
      canvas.width = pageWidth * scale;
      canvas.height = pageHeight * scale;
      context = canvas.getContext("2d");
      context.scale(scale, scale);
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, pageWidth, pageHeight);
      context.direction = direction;
      context.textAlign = isRtl ? "right" : "left";
      pages.push({ canvas, context });
      y = margin;
    }

    function ensureLine(lineHeight) {
      if (y + lineHeight > pageHeight - margin - 25) newPage();
    }

    function drawLines(value, options = {}) {
      const font = options.font || '400 16px "Google Sans Flex", Arial, sans-serif';
      const color = options.color || "#183a43";
      const lineHeight = options.lineHeight || 24;
      const width = options.width || contentWidth;
      context.font = font;
      context.fillStyle = color;
      context.direction = direction;
      context.textAlign = isRtl ? "right" : "left";
      const lines = wrapCanvasText(context, value, width);
      lines.forEach((line) => {
        ensureLine(lineHeight);
        context.font = font;
        context.fillStyle = color;
        context.direction = direction;
        context.textAlign = isRtl ? "right" : "left";
        if (line) context.fillText(line, textX, y);
        y += lineHeight;
      });
      return lines.length * lineHeight;
    }

    function drawRule() {
      context.fillStyle = "#dce8eb";
      context.fillRect(margin, y, contentWidth, 1);
      y += 24;
    }

    newPage();
    context.font = '700 18px "Google Sans Flex", Arial, sans-serif';
    context.fillStyle = "#004053";
    context.textAlign = isRtl ? "right" : "left";
    context.fillText("UPSSA  ·  HealthChat", textX, y);
    y += 35;
    drawRule();

    drawLines(reportLabels().title, {
      font: '700 28px "Google Sans Flex", Arial, sans-serif',
      color: "#004053",
      lineHeight: 38
    });
    y += 12;

    const labels = reportLabels();
    context.font = '400 15px "Google Sans Flex", Arial, sans-serif';
    const infoLines = wrapCanvasText(
      context,
      `${labels.date}: ${formatDate(labels.locale)}   |   ${labels.patient}: ${nameInput.value.trim() || "—"}   |   ${labels.age}: ${ageInput.value.trim() || "—"}`,
      contentWidth - 30
    );
    const infoHeight = Math.max(64, infoLines.length * 23 + 28);
    ensureLine(infoHeight);
    context.fillStyle = "#eff7f8";
    context.fillRect(margin, y, contentWidth, infoHeight);
    context.font = '400 15px "Google Sans Flex", Arial, sans-serif';
    context.fillStyle = "#183a43";
    context.textAlign = isRtl ? "right" : "left";
    let infoY = y + 20;
    infoLines.forEach((line) => {
      context.fillText(line, textX, infoY);
      infoY += 23;
    });
    y += infoHeight + 25;

    if (currentReport.summary) {
      drawLines(currentReport.summary, { lineHeight: 24 });
      y += 15;
    }

    currentReport.sections.forEach((section) => {
      ensureLine(70);
      y += 7;
      drawLines(section.heading, {
        font: '700 19px "Google Sans Flex", Arial, sans-serif',
        color: "#004053",
        lineHeight: 29
      });
      y += 4;
      (Array.isArray(section.items) ? section.items : []).forEach((item) => {
        const font = '400 15px "Google Sans Flex", Arial, sans-serif';
        context.font = font;
        const bulletOffset = 20;
        const lines = wrapCanvasText(context, item, contentWidth - bulletOffset);
        lines.forEach((line, index) => {
          ensureLine(23);
          const bulletX = isRtl ? pageWidth - margin - 4 : margin + 4;
          if (index === 0) {
            context.beginPath();
            context.fillStyle = "#397e8a";
            context.arc(bulletX, y + 8, 2.5, 0, Math.PI * 2);
            context.fill();
          }
          context.font = font;
          context.fillStyle = "#183a43";
          context.direction = direction;
          context.textAlign = isRtl ? "right" : "left";
          context.fillText(line, isRtl ? pageWidth - margin - bulletOffset : margin + bulletOffset, y);
          y += 23;
        });
        if (!lines.length) y += 23;
      });
      y += 13;
    });

    if (reportNoteInput.value.trim()) {
      ensureLine(60);
      y += 7;
      drawLines(reportLabels().note, {
        font: '700 19px "Google Sans Flex", Arial, sans-serif',
        color: "#004053",
        lineHeight: 29
      });
      y += 4;
      drawLines(reportNoteInput.value.trim(), { lineHeight: 24 });
      y += 13;
    }

    y += 4;
    drawRule();
    drawLines(reportLabels().disclaimer, {
      font: '400 12px "Google Sans Flex", Arial, sans-serif',
      color: "#52666c",
      lineHeight: 18
    });

    pages.forEach(({ context: pageContext }, index) => {
      pageContext.fillStyle = "#6b7d82";
      pageContext.font = '400 11px "Google Sans Flex", Arial, sans-serif';
      pageContext.textAlign = isRtl ? "left" : "right";
      pageContext.direction = isRtl ? "ltr" : "rtl";
      pageContext.fillText(`${index + 1} / ${pages.length}`, isRtl ? margin : pageWidth - margin, pageHeight - 22);
    });
    return pages.map((page) => page.canvas);
  }

  function canvasJpegBytes(canvas) {
    const base64 = canvas.toDataURL("image/jpeg", 0.88).split(",")[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  }

  async function createReportPdfFile() {
    const pages = await renderReportPdfPages();
    const encoder = new TextEncoder();
    const chunks = [];
    let byteLength = 0;
    const append = (chunk) => {
      chunks.push(chunk);
      byteLength += chunk.length;
    };
    const appendText = (value) => append(encoder.encode(value));
    const pageCount = pages.length;
    const objectCount = 2 + pageCount * 3;
    const offsets = new Array(objectCount + 1).fill(0);
    const pdfPageIds = pages.map((_, index) => 3 + index * 3);

    appendText("%PDF-1.4\n%");
    append(new Uint8Array([0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    const addObject = (id, content) => {
      offsets[id] = byteLength;
      appendText(`${id} 0 obj\n`);
      if (typeof content === "string") appendText(content);
      else append(content);
      appendText("\nendobj\n");
    };

    addObject(1, "<< /Type /Catalog /Pages 2 0 R >>");
    addObject(2, `<< /Type /Pages /Kids [${pdfPageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageCount} >>`);

    for (let index = 0; index < pages.length; index += 1) {
      const pageId = pdfPageIds[index];
      const imageId = pageId + 1;
      const contentId = pageId + 2;
      const image = canvasJpegBytes(pages[index]);
      const width = pages[index].width;
      const height = pages[index].height;
      const pageObject = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`;
      addObject(pageId, pageObject);
      appendText(`${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`);
      offsets[imageId] = byteLength - encoder.encode(`${imageId} 0 obj\n`).length;
      append(image);
      appendText(`\nendstream\nendobj\n`);
      const content = encoder.encode(`q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ`);
      addObject(contentId, `<< /Length ${content.length} >>\nstream\n${new TextDecoder().decode(content)}\nendstream`);
    }

    const xrefOffset = byteLength;
    appendText(`xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`);
    for (let id = 1; id <= objectCount; id += 1) appendText(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
    appendText(`trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
    const blob = new Blob(chunks, { type: "application/pdf" });
    const date = new Date().toISOString().slice(0, 10);
    return new File([blob], `HealthChat-report-${date}.pdf`, { type: "application/pdf" });
  }

  function downloadReportPdf(file) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }


  function updateShareActions() {
    const canShare = Boolean(currentReport && consentInput.checked);
    shareBtn.disabled = !canShare;
    emailBtn.disabled = !canShare;
    whatsappBtn.disabled = !canShare;
  }

  consentInput.addEventListener("change", updateShareActions);

  function setReportStatus(text, isError) {
    rStatus.textContent = text;
    rStatus.classList.toggle("error", Boolean(isError));
  }

  function formatDate(locale) {
    try {
      return new Date().toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
    } catch (_) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function metaLine(labels) {
    const parts = [labels.date + ": " + formatDate(labels.locale)];
    const name = nameInput.value.trim();
    const age = ageInput.value.trim();
    if (name) parts.push(labels.patient + ": " + name);
    if (age) parts.push(labels.age + ": " + age);
    return parts.join("   |   ");
  }

  function renderReport() {
    if (!currentReport) return;
    const labels = reportLabels();

    rDoc.replaceChildren();
    const uiLanguage = window.HealthChatI18n.getLanguage();
    rDoc.dir = uiLanguage === "ar" ? "rtl" : "ltr";
    rDoc.lang = uiLanguage;

    const brand = el("div", "report-brand");
    const logo = document.createElement("img");
    logo.src = "logo.svg?v=simple-blue-1";
    logo.alt = "HealthChat";
    brand.appendChild(logo);
    const brandText = el("div", "report-brand-text");
    brandText.appendChild(el("strong", "", "HealthChat"));
    brandText.appendChild(el("span", "", labels.tagline));
    brand.appendChild(brandText);
    rDoc.appendChild(brand);

    rDoc.appendChild(el("h3", "", labels.title));

    // Patient details box
    const info = el("div", "report-info");
    const cells = [
      [labels.date, formatDate(labels.locale)],
      [labels.patient, nameInput.value.trim() || "—"],
      [labels.age, ageInput.value.trim() || "—"]
    ];
    for (const [k, v] of cells) {
      const cell = el("div", "report-info-cell");
      cell.appendChild(el("span", "k", k));
      cell.appendChild(el("span", "v", v));
      info.appendChild(cell);
    }
    rDoc.appendChild(info);

    if (currentReport.summary) {
      const summary = el("p", "report-summary", currentReport.summary);
      summary.dir = "auto";
      summary.lang = currentReport.lang;
      rDoc.appendChild(summary);
    }

    for (const section of currentReport.sections) {
      const box = el("section", "report-section");
      box.dir = "auto";
      box.lang = currentReport.lang;
      box.appendChild(el("h4", "", section.heading));
      const ul = el("ul");
      for (const item of section.items) ul.appendChild(el("li", "", item));
      box.appendChild(ul);
      rDoc.appendChild(box);
    }
    if (reportNoteInput.value.trim()) {
      const note = el("section", "report-section report-patient-note");
      note.appendChild(el("h4", "", labels.note));
      note.appendChild(el("p", "", reportNoteInput.value.trim()));
      rDoc.appendChild(note);
    }
    rDoc.appendChild(el("p", "report-foot", labels.disclaimer));

    rDoc.classList.remove("hidden");
    rActions.classList.remove("hidden");
    recipientPanel.classList.remove("hidden");
  }

  function reportAsText() {
    if (!currentReport) return "";
    const labels = reportLabels();
    const lines = [labels.title.toUpperCase(), metaLine(labels), ""];
    if (currentReport.summary) lines.push(currentReport.summary, "");
    for (const s of currentReport.sections) {
      lines.push(s.heading);
      for (const item of s.items) lines.push("- " + item);
      lines.push("");
    }
    if (reportNoteInput.value.trim()) lines.push(labels.note, reportNoteInput.value.trim(), "");
    lines.push(labels.disclaimer);
    return lines.join("\n");
  }

  function reportForSharing() {
    return reportAsText();
  }

  async function generateReport() {
    rDoc.classList.add("hidden");
    rActions.classList.add("hidden");
    recipientPanel.classList.add("hidden");
    currentReport = null;
    consentInput.checked = false;
    updateShareActions();

    const hasUserMessage = chatHistory.some((m) => m.role === "user");
    if (!hasUserMessage) {
      setReportStatus(t("report.noChat"), true);
      return;
    }

    setReportStatus(t("report.writing"));
    try {
      const data = await postJSON("/api/report", {
        messages: chatHistory.filter((message) => message.role === "user" || message.role === "assistant"),
        uiLanguage: window.HealthChatI18n.getLanguage()
      });
      if (!data || !data.report || !Array.isArray(data.report.sections)) {
        throw new Error("The server returned an invalid report.");
      }
      currentReport = data.report;
      summaryEditInput.value = currentReport.summary || "";
      setReportStatus("");
      renderReport();
      updateShareActions();
    } catch (err) {
      setReportStatus(err.uiLocalized ? err.message : t("report.createError"), true);
    }
  }

  $("btn-report").addEventListener("click", () => {
    nameInput.value = savedProfile ? savedProfile.name : "";
    ageInput.value = savedProfile ? savedProfile.age : "";
    summaryEditInput.value = "";
    reportNoteInput.value = "";
    openModal(reportModal);
    generateReport();
  });
  $("rp-refresh").addEventListener("click", generateReport);

  nameInput.addEventListener("input", renderReport);
  ageInput.addEventListener("input", renderReport);
  summaryEditInput.addEventListener("input", () => {
    if (!currentReport) return;
    currentReport.summary = summaryEditInput.value.trim();
    renderReport();
  });
  reportNoteInput.addEventListener("input", renderReport);
  window.addEventListener("healthchat:languagechange", () => {
    if (currentReport) renderReport();
  });

  $("rp-print").addEventListener("click", () => {
    // The browser uses the page title as the default PDF file name
    const labels = reportLabels();
    const previousTitle = document.title;
    document.title = labels.title + " " + new Date().toISOString().slice(0, 10);
    window.addEventListener("afterprint", () => { document.title = previousTitle; }, { once: true });
    setReportStatus(t("report.printInstructions"));
    window.print();
  });

  $("rp-copy").addEventListener("click", async () => {
    const text = reportAsText();
    try {
      await navigator.clipboard.writeText(text);
      setReportStatus(t("report.copied"));
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setReportStatus(t("report.copied"));
      } catch (e) {
        setReportStatus(t("report.copyFailed"), true);
      }
      ta.remove();
    }
  });

  shareBtn.addEventListener("click", async () => {
    if (!currentReport || !consentInput.checked) {
      setReportStatus(t("report.chooseBeforeShare"), true);
      return;
    }
    try {
      const labels = reportLabels();
      const file = await createReportPdfFile();
      if (window.HealthChatNative && typeof window.HealthChatNative.sharePdf === "function") {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("PDF could not be read."));
          reader.readAsDataURL(file);
        });
        await window.HealthChatNative.sharePdf({
          fileName: file.name,
          title: labels.subject,
          base64: dataUrl.split(",")[1] || ""
        });
        return;
      }
      let canShareFile = typeof navigator.canShare !== "function";
      if (typeof navigator.canShare === "function") {
        try {
          canShareFile = navigator.canShare({ files: [file] });
        } catch (_) {
          canShareFile = false;
        }
      }
      if (navigator.share && canShareFile) {
        try {
          await navigator.share({ title: labels.subject, files: [file] });
          return;
        } catch (error) {
          if (error && error.name === "AbortError") return;
        }
      }
      downloadReportPdf(file);
      setReportStatus(t("report.pdfFallback"));
    } catch (_) {
      setReportStatus(t("report.pdfError"), true);
    }
  });

  emailBtn.addEventListener("click", () => {
    if (!currentReport || !consentInput.checked) {
      setReportStatus(t("report.chooseBeforeShare"), true);
      return;
    }
    const labels = reportLabels();
    window.location.href =
      "mailto:" +
      "?subject=" + encodeURIComponent(labels.subject) +
      "&body=" + encodeURIComponent(reportForSharing());
  });

  whatsappBtn.addEventListener("click", () => {
    if (!currentReport || !consentInput.checked) {
      setReportStatus(t("report.chooseBeforeShare"), true);
      return;
    }
    const url = "https://wa.me/?text=" + encodeURIComponent(reportForSharing());
    window.open(url, "_blank", "noopener,noreferrer");
  });

  updateShareActions();
  window.HealthChatHandleBack = () => {
    const openModal = Array.from(document.querySelectorAll(".modal-backdrop:not(.hidden)")).at(-1);
    if (openModal) {
      if (openModal.dataset.required === "true") return true;
      if (openModal === aiOfflineModal) dismissAiOfflineModal();
      else closeModal(openModal);
      return true;
    }
    if (headerMenuTrigger.getAttribute("aria-expanded") === "true") {
      setHeaderMenuOpen(false);
      headerMenuTrigger.focus({ preventScroll: true });
      return true;
    }
    if (activeRole) {
      showHome();
      window.history.replaceState({ ...(window.history.state || {}), healthchatView: "home" }, "", window.location.href);
      return true;
    }
    return false;
  };
  warmAiOnAppEntry();
})();
