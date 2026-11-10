// Patient/doctor spaces, report sharing, and app settings.
// Uses `chatHistory` from script.js (loaded before this file).
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const t = (key, values) => window.HealthChatI18n.t(key, values);
  const profileStorageKey = "healthchatPatientProfile";
  const legacyProfileStorageKey = "healthchatPatientMedicalProfile";
  const profileFields = ["name", "age", "sex"];

  function readSavedProfile() {
    try {
      const value = JSON.parse(localStorage.getItem(profileStorageKey) || "null");
      if (!value || typeof value !== "object") return null;
      const profile = {
        name: typeof value.name === "string" ? value.name.trim() : "",
        age: typeof value.age === "number" || typeof value.age === "string" ? String(value.age).trim() : "",
        sex: typeof value.sex === "string" ? value.sex.trim() : "",
        picture: typeof value.picture === "string" && value.picture.startsWith("data:image/") ? value.picture : ""
      };
      return profileFields.every((field) => profile[field]) ? profile : null;
    } catch (_) {
      return null;
    }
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
  let activeRole = null;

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
    spaceSwitch.setAttribute("aria-label", label);
    spaceSwitch.title = label;
  }

  function showWorkspace(role) {
    rolePicker.classList.add("hidden");
    patientWorkspace.classList.toggle("hidden", role !== "patient");
    doctorWorkspace.classList.toggle("hidden", role !== "doctor");
    activeRole = role;
    spaceSwitch.classList.remove("hidden");
    updateSpaceSwitchLabel();
    window.dispatchEvent(new CustomEvent("healthchat:workspacechange", { detail: { role } }));
    animateView(role === "patient" ? patientWorkspace : doctorWorkspace);
  }

  $("choose-patient").addEventListener("click", () => showWorkspace("patient"));
  $("choose-doctor").addEventListener("click", () => showWorkspace("doctor"));
  spaceSwitch.addEventListener("click", () => {
    showWorkspace(activeRole === "patient" ? "doctor" : "patient");
  });
  window.addEventListener("healthchat:languagechange", updateSpaceSwitchLabel);

  // ------------------------------------------------------------
  // Modals
  // ------------------------------------------------------------
  const reportModal = $("report-modal");
  const settingsModal = $("settings-modal");
  const doctorModal = $("doctor-modal");
  const profileModal = $("profile-modal");
  const modalOpeners = new WeakMap();

  function openModal(modal, opener = document.activeElement) {
    modalOpeners.set(modal, opener);
    modal.classList.remove("hidden");
    const focusTarget = modal.querySelector(".close:not(.hidden)") || modal.querySelector(
      'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled)'
    );
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }
  function closeModal(modal) {
    if (modal.classList.contains("hidden")) return;
    modal.classList.add("hidden");
    const opener = modalOpeners.get(modal);
    modalOpeners.delete(modal);
    if (opener && opener.isConnected && typeof opener.focus === "function") opener.focus({ preventScroll: true });
  }

  [reportModal, settingsModal, doctorModal, profileModal].forEach((modal) => {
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
      if (e.target === modal || e.target.hasAttribute("data-close")) closeModal(modal);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal(reportModal);
      closeModal(settingsModal);
      closeModal(doctorModal);
      closeModal(profileModal);
    }
  });

  const profileForm = $("patient-profile-form");
  const profileClear = $("profile-clear");
  const profileSave = $("profile-save");
  const profileStatus = $("profile-status");
  const profilePictureInput = $("profile-picture-input");
  const profilePicturePreview = $("profile-photo-preview");
  const profilePicturePlaceholder = $("profile-photo-placeholder");
  const profilePictureRemove = $("profile-photo-remove");
  const legacyProfileNote = $("profile-legacy-note");

  function renderProfilePicture(picture) {
    const hasPicture = Boolean(picture);
    profilePicturePreview.hidden = !hasPicture;
    profilePicturePlaceholder.hidden = hasPicture;
    profilePictureRemove.classList.toggle("hidden", !hasPicture);
    if (hasPicture) profilePicturePreview.src = picture;
    else profilePicturePreview.removeAttribute("src");
  }

  function updateProfileButton(profile) {
    const buttonPhoto = $("profile-button-photo");
    const buttonIcon = $("profile-button-icon");
    const picture = profile && profile.picture;
    buttonPhoto.classList.toggle("hidden", !picture);
    buttonIcon.classList.toggle("hidden", Boolean(picture));
    if (picture) buttonPhoto.src = picture;
    else buttonPhoto.removeAttribute("src");
  }

  function populateProfile(profile) {
    profileFields.forEach((field) => {
      const input = profileForm.elements.namedItem(field);
      if (input) input.value = profile ? profile[field] : "";
    });
    profilePictureInput.value = "";
    draftProfilePicture = profile ? profile.picture : "";
    renderProfilePicture(draftProfilePicture);
  }

  function openProfileEditor() {
    savedProfile = readSavedProfile();
    populateProfile(savedProfile);
    profileClear.classList.toggle("hidden", !savedProfile && !hasLegacyProfile());
    legacyProfileNote.classList.toggle("hidden", !hasLegacyProfile());
    profileSave.textContent = t("profile.save");
    profileStatus.textContent = "";
    profileStatus.classList.remove("is-success");
    openModal(profileModal, document.activeElement);
    profileForm.elements.namedItem("name").focus({ preventScroll: true });
  }

  profileForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!profileForm.reportValidity()) return;
    const profile = { version: 2, picture: draftProfilePicture };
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
    try {
      localStorage.setItem(profileStorageKey, JSON.stringify(profile));
      savedProfile = profile;
      updateProfileButton(profile);
      profileStatus.textContent = "";
      profileStatus.classList.remove("is-success");
      closeModal(profileModal);
    } catch (_) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.storageError");
    }
  });

  function resizeProfilePicture(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("read"));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("image"));
        image.onload = () => {
          const scale = Math.min(1, 320 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext("2d");
          if (!context) {
            reject(new Error("canvas"));
            return;
          }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        image.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  profilePictureInput.addEventListener("change", async () => {
    const file = profilePictureInput.files && profilePictureInput.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.photoError");
      profilePictureInput.value = "";
      return;
    }
    try {
      draftProfilePicture = await resizeProfilePicture(file);
      renderProfilePicture(draftProfilePicture);
      profileStatus.textContent = "";
      profileStatus.classList.remove("is-success");
    } catch (_) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.photoError");
      profilePictureInput.value = "";
    }
  });

  profilePictureRemove.addEventListener("click", () => {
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
      profileClear.classList.add("hidden");
      legacyProfileNote.classList.add("hidden");
      updateProfileButton(null);
      profileStatus.classList.add("is-success");
      profileStatus.textContent = t("profile.cleared");
    } catch (_) {
      profileStatus.classList.remove("is-success");
      profileStatus.textContent = t("profile.storageError");
    }
  });
  updateProfileButton(savedProfile);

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

  $("btn-settings").addEventListener("click", () => openModal(settingsModal));
  $("btn-profile").addEventListener("click", openProfileEditor);

  // ------------------------------------------------------------
  // Search the local Souss-Massa directory (no location access)
  // ------------------------------------------------------------
  const doctorSearch = $("doctor-search-input");
  const doctorFilter = $("doctor-specialty-filter");
  const doctorCityFilter = $("doctor-city-filter");
  const doctorResults = $("doctor-results");
  const doctorResultCount = $("doctor-result-count");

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
      if (specialty !== "all" && doctor.specialty !== specialty) return false;
      if (city !== "all" && doctor.city !== city) return false;
      const specialtyName = t("doctors.specialty." + doctor.specialty);
      const cityName = t("doctors.area." + doctor.city);
      const searchable = foldSearchText([doctor.name, specialtyName, cityName, doctor.facility, doctor.address, doctor.phone].join(" "));
      return !query || searchable.includes(query);
    });

    doctorResults.replaceChildren();
    const countKey = matches.length === 1 ? "doctors.resultOne" : "doctors.resultMany";
    doctorResultCount.textContent = t(countKey, { count: matches.length });

    if (!matches.length) {
      doctorResults.appendChild(el("p", "doctor-empty", t("doctors.noResults")));
      return;
    }

    matches.forEach((doctor) => {
      const card = el("article", "doctor-result-card");
      const header = el("div", "doctor-result-header");
      const copy = el("div", "doctor-result-copy");
      copy.appendChild(el("h3", "doctor-name", doctor.name));
      copy.appendChild(el("p", "doctor-specialty", t("doctors.specialty." + doctor.specialty)));
      header.appendChild(copy);
      header.appendChild(el("span", "doctor-city-chip", t("doctors.area." + doctor.city)));

      const address = el("p", "doctor-address", doctor.address);
      address.dir = "auto";
      card.append(header, address);
      if (doctor.facility) card.appendChild(el("p", "doctor-facility", doctor.facility));

      const actions = el("div", "doctor-result-actions");
      const callKey = doctor.contactType === "hospital" ? "doctors.callHospital" : "doctors.call";
      const callLabel = t(callKey);
      const call = el("a", "doctor-call-btn", callLabel + " · " + doctor.phone);
      call.href = "tel:" + doctor.tel;
      call.setAttribute("aria-label", callLabel + " · " + doctor.phone);
      const source = el("a", "doctor-source-link", t("doctors.viewSource"));
      source.href = doctor.source;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      actions.append(call, source);
      if (doctor.facilitySource) {
        const facilitySource = el("a", "doctor-source-link", t("doctors.hospitalInfo"));
        facilitySource.href = doctor.facilitySource;
        facilitySource.target = "_blank";
        facilitySource.rel = "noopener noreferrer";
        actions.appendChild(facilitySource);
      }
      card.appendChild(actions);
      doctorResults.appendChild(card);
    });
  }

  $("btn-doctors").addEventListener("click", () => {
    openModal(doctorModal);
    renderDoctors();
    window.requestAnimationFrame(() => doctorSearch.focus({ preventScroll: true }));
  });
  doctorSearch.addEventListener("input", renderDoctors);
  doctorFilter.addEventListener("change", renderDoctors);
  doctorCityFilter.addEventListener("change", renderDoctors);
  window.addEventListener("healthchat:languagechange", renderDoctors);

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
    disclaimer: t("report.disclaimer")
  });

  const rStatus = $("report-status");
  const rDoc = $("report-doc");
  const rActions = $("report-actions");
  const recipientPanel = $("report-send-panel");
  const nameInput = $("pf-name");
  const ageInput = $("pf-age");
  const consentInput = $("rp-consent");
  const shareBtn = $("rp-share");
  const emailBtn = $("rp-email");
  const whatsappBtn = $("rp-whatsapp");
  let currentReport = null;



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
    logo.src = "logo.png";
    logo.alt = "UPSSA";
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
        messages: chatHistory,
        uiLanguage: window.HealthChatI18n.getLanguage()
      });
      if (!data || !data.report || !Array.isArray(data.report.sections)) {
        throw new Error("The server returned an invalid report.");
      }
      currentReport = data.report;
      setReportStatus("");
      renderReport();
      updateShareActions();
    } catch (err) {
      setReportStatus(err.uiLocalized ? err.message : t("report.createError"), true);
    }
  }

  $("btn-report").addEventListener("click", () => {
    openModal(reportModal);
    generateReport();
  });
  $("rp-refresh").addEventListener("click", generateReport);

  nameInput.addEventListener("input", renderReport);
  ageInput.addEventListener("input", renderReport);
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

  if (navigator.share) {
    shareBtn.classList.remove("hidden");
    shareBtn.addEventListener("click", async () => {
      if (!currentReport || !consentInput.checked) {
        setReportStatus(t("report.chooseBeforeShare"), true);
        return;
      }
      const labels = reportLabels();
      try {
        await navigator.share({ title: labels.subject, text: reportForSharing() });
      } catch (_) {
        /* user closed the share sheet */
      }
    });
  }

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
})();
