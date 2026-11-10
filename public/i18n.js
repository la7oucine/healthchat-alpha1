(() => {
  "use strict";

  const messages = {
    en: {
      "app.logoAlt": "UPSSA logo",
      "app.home": "Go to the home page",
      "app.documentTitle": "HealthChat — General health information",
      "app.tagline": "General health information assistant",
      "roles.welcomeEyebrow": "HEALTHCHAT",
      "roles.title": "How would you like to continue?",
      "roles.subtitle": "Choose the space that fits you.",
      "roles.patient": "I’m a patient",
      "roles.patientHint": "Ask a health question and prepare a summary for your doctor.",
      "roles.doctor": "I’m a doctor",
      "roles.doctorHint": "Open the doctor space to learn how patients can share reports with you.",
      "roles.privacy": "When AI is connected, messages and files are sent to its provider for a reply. This app does not store chats. You decide whether to share a report.",
      "roles.patientSpace": "Patient space",
      "roles.doctorSpace": "Doctor space",
      "roles.switch": "Switch space",
      "roles.switchToDoctor": "Switch to doctor space",
      "roles.switchToPatient": "Switch to patient space",
      "roles.doctorDashboard": "Doctor space",
      "roles.doctorIntro": "Patients can share a pre-consultation report with you directly using their chosen app.",
      "roles.nearbyKicker": "NEARBY CARE",
      "roles.findClinic": "Find a clinic or hospital",
      "roles.doctorNote": "Phone and email are shown only when listed by the provider.",
      "roles.doctorReports": "This demo does not receive or store reports. Patients share reports directly with you through their chosen app.",
      "app.disclaimer": "This assistant provides general information only. It is not a doctor and cannot diagnose or treat. In an emergency, contact your local emergency services.",
      "prefs.languageLabel": "App language",
      "theme.switchToDark": "Switch to dark mode",
      "theme.switchToLight": "Switch to light mode",
      "settings.open": "Open settings",
      "settings.title": "Settings",
      "settings.darkMode": "Dark mode",
      "settings.darkModeHint": "Use a darker color scheme.",
      "settings.fontSize": "Text size",
      "settings.small": "Small",
      "settings.medium": "Medium",
      "settings.large": "Large",
      "settings.reduceMotion": "Reduce motion",
      "settings.reduceMotionHint": "Limit animations and transitions.",
      "tools.label": "Tools",
      "tools.nearby": "Find care near me",
      "tools.report": "Report for my doctor",
      "doctors.open": "Find a doctor",
      "doctors.title": "Find a doctor in Souss-Massa",
      "doctors.region": "Souss-Massa, Morocco",
      "doctors.searchLabel": "Search by name, specialty, or address",
      "doctors.searchPlaceholder": "Search doctors...",
      "doctors.filterLabel": "Filter by specialty",
      "doctors.allSpecialties": "All specialties",
      "doctors.specialty.general": "General practitioner",
      "doctors.specialty.cardiology": "Cardiologist",
      "doctors.specialty.pediatrics": "Pediatrician",
      "doctors.specialty.gynecology": "Gynecologist",
      "doctors.specialty.ophthalmology": "Ophthalmologist",
      "doctors.specialty.vascularSurgery": "Vascular surgeon",
      "doctors.cityFilterLabel": "Filter by city",
      "doctors.allAreas": "All areas",
      "doctors.area.agadir": "Agadir",
      "doctors.area.inezgane": "Inezgane",
      "doctors.area.aitMelloul": "Ait Melloul",
      "doctors.resultOne": "{count} doctor",
      "doctors.resultMany": "{count} doctors",
      "doctors.noResults": "No doctors match your search.",
      "doctors.call": "Call",
      "doctors.callHospital": "Call hospital switchboard",
      "doctors.viewSource": "Source",
      "doctors.hospitalInfo": "Hospital details",
      "doctors.sourceNote": "Information comes from public doctor listings and hospital sources. Details can change; call to confirm before visiting. This list is informational and does not recommend a doctor.",
      "doctors.fullDirectory": "Browse the full Agadir directory",
      "doctors.updated": "Listings checked November 10, 2026",
      "profile.open": "Profile",
      "profile.title": "Patient profile",
      "profile.subtitle": "Add or update your basic details.",
      "profile.privacy": "Your name, age, sex, and photo are saved only in this browser. They are not added to chat messages.",
      "profile.legacyNotice": "Detailed health information saved by an older version is no longer used. Clear the profile to remove it from this browser.",
      "profile.picture": "Profile picture",
      "profile.pictureHint": "Optional. Choose a photo from this device.",
      "profile.choosePicture": "Choose photo",
      "profile.removePicture": "Remove photo",
      "profile.name": "Name",
      "profile.age": "Age",
      "profile.sex": "Sex",
      "profile.requiredError": "Enter your name, age, and sex.",
      "profile.photoError": "Could not use this image. Choose an image smaller than 10 MB.",
      "profile.clear": "Clear saved profile",
      "profile.save": "Save profile",
      "profile.clearConfirm": "Delete this profile and any detailed health profile saved in this browser?",
      "profile.cleared": "Saved profile removed from this browser.",
      "profile.storageError": "Could not save the profile in this browser.",
      "common.close": "Close",
      "common.requestFailed": "Request failed ({status}).",
      "common.rateLimit": "Too many messages. Please wait a minute and try again.",
      "chat.attach": "Attach a photo or PDF (lab results, ECG...)",
      "chat.camera": "Take a photo",
      "chat.addAttachment": "Add an attachment",
      "chat.attachmentMenu": "Attachment options",
      "chat.speak": "Speak your message",
      "chat.stopListening": "Stop listening",
      "chat.voiceLanguage": "Voice input language",
      "chat.placeholder": "Ask here…",
      "chat.message": "Your message",
      "chat.send": "Send",
      "chat.welcome": "Hello! I can share general health information and help you understand when it's a good idea to see a doctor. What would you like to ask?",
      "chat.demoReply": "This is a demo reply. The app is not connected to an AI yet.\n\nOnce you connect a backend, real answers will appear here.",
      "chat.emergency": "This could be a medical emergency. Please contact your local emergency services right now (in Morocco, for example, 141 or 15) or go to the nearest emergency room. If you are thinking about harming yourself, reach out to someone you trust or a crisis line immediately. Please don't wait for a chat reply.",
      "chat.error": "Sorry, something went wrong. Please try again.",
      "chat.attachPrompt": "Please look at the attached file(s).",
      "attachment.imageAlt": "Attached photo",
      "attachment.pdf": "PDF document",
      "attachment.note": "AI can misread photos and cannot replace a doctor. Check the numbers against your original and show it to your doctor. Your name may be visible in documents: hide it if you prefer. Files are not saved by this app.",
      "attachment.remove": "Remove attachment",
      "attachment.openImageError": "Could not open this image.",
      "attachment.pdfTooLarge": "This PDF is too large (6 MB maximum). Try a photo of the page instead.",
      "attachment.readPdfError": "Could not read this PDF.",
      "attachment.maxFiles": "You can attach up to {count} files at once.",
      "attachment.unsupported": "Only photos and PDF files are supported.",
      "attachment.addError": "Could not add this file.",
      "voice.listening": "Listening... speak now, then press the microphone again to stop.",
      "voice.secure": "Voice input needs a secure page (https or localhost).",
      "voice.permission": "Microphone permission was refused. Allow it in your browser settings.",
      "voice.noSpeech": "I did not hear anything. Try again.",
      "voice.noMicrophone": "No microphone was found.",
      "voice.network": "Voice typing needs an internet connection.",
      "voice.failed": "Voice typing did not work. You can type instead.",
      "nearby.hint": "Your location is used only for this search and is not stored. For an emergency, call 141 or 15 instead of searching.",
      "nearby.lookingFor": "Looking for",
      "nearby.allTypes": "Hospitals, clinics, pharmacies",
      "nearby.hospitals": "Hospitals",
      "nearby.clinics": "Clinics and doctors",
      "nearby.pharmacies": "Pharmacies",
      "nearby.within": "Within",
      "nearby.useLocation": "Use my location",
      "nearby.cityPlaceholder": "Or type your city (e.g. Agadir)",
      "nearby.city": "City",
      "nearby.search": "Search",
      "nearby.attribution": "Provider details are supplied by OpenStreetMap contributors and may be incomplete or out of date.",
      "nearby.website": "Website",
      "nearby.invalidLocation": "The location coordinates are invalid.",
      "nearby.cityNotFound": "I could not find that place. Try another spelling.",
      "nearby.locationRequired": "Please share your location or type a city.",
      "nearby.searchServiceUnavailable": "Nearby care search is temporarily unavailable. Please try again in a moment.",
      "nearby.searching": "Searching...",
      "nearby.yourLocation": "your location",
      "nearby.empty": "Nothing found within {radius} km of {where}. Try a larger distance or another type. For urgent needs call 141 or 15.",
      "nearby.count": "{count} places near {where}, closest first.",
      "nearby.locationUnavailable": "Location is not available here (it needs a secure https page). Please type your city instead.",
      "nearby.waitingLocation": "Waiting for your location...",
      "nearby.locationDenied": "Location permission was refused. You can type your city instead.",
      "nearby.locationFailed": "Could not get your location. You can type your city instead.",
      "nearby.searchFailed": "Search failed. Please try again.",
      "nearby.type.hospital": "Hospital",
      "nearby.type.clinic": "Clinic / doctor",
      "nearby.type.pharmacy": "Pharmacy",
      "nearby.type.care": "Care",
      "nearby.noName": "{type} (no name listed)",
      "nearby.emergency": "Emergency",
      "nearby.hours": "Hours: {hours}",
      "nearby.call": "Call {phone}",
      "nearby.selectDoctor": "Choose this provider",
      "report.hint": "A summary of what you told the chat, which you can show or send to your doctor. Name and age are optional and stay on your device.",
      "report.namePlaceholder": "Your name (optional)",
      "report.name": "Name",
      "report.agePlaceholder": "Age (optional)",
      "report.age": "Age",
      "report.copy": "Copy",
      "report.savePdf": "Save as PDF",
      "report.share": "Share",
      "report.email": "Email",
      "report.whatsapp": "WhatsApp",
      "report.shareTitle": "Share your report",
      "report.shareHint": "Choose an app, then select your doctor as the recipient.",
      "report.consent": "I agree to share this report using my chosen app.",
      "report.noDoctor": "No doctor selected.",
      "report.selectedDoctor": "Selected: {name}",
      "report.chooseBeforeShare": "Confirm that you want to share this report first.",
      "report.emailUnavailable": "This provider has no listed email address. Use Share or WhatsApp if available.",
      "report.update": "Update",
      "report.noChat": "Describe your symptoms in the chat first, then create the report.",
      "report.writing": "Writing your report...",
      "report.createError": "Could not create the report.",
      "report.printInstructions": "In the window that opens, choose 'Save as PDF' as the destination.",
      "report.copied": "Copied. You can paste it into a message or email.",
      "report.copyFailed": "Could not copy automatically. Select the text and copy it.",
      "report.title": "Pre-consultation summary",
      "report.date": "Date",
      "report.patient": "Patient",
      "report.locale": "en-GB",
      "report.tagline": "General health information assistant",
      "report.disclaimer": "Generated by an AI assistant from information the patient typed in a chat. It summarises what the patient reported. It is not a diagnosis and has not been checked by a medical professional."
    },
    fr: {
      "app.logoAlt": "Logo UPSSA",
      "app.home": "Retourner à la page d’accueil",
      "app.documentTitle": "HealthChat — Informations générales sur la santé",
      "app.tagline": "Assistant d'information santé",
      "roles.welcomeEyebrow": "HEALTHCHAT",
      "roles.title": "Comment souhaitez-vous continuer ?",
      "roles.subtitle": "Choisissez l’espace qui vous convient.",
      "roles.patient": "Je suis patient(e)",
      "roles.patientHint": "Posez une question de santé et préparez un résumé pour votre médecin.",
      "roles.doctor": "Je suis médecin",
      "roles.doctorHint": "Ouvrez l’espace médecin pour voir comment les patients peuvent vous partager leurs rapports.",
      "roles.privacy": "Lorsque l’IA est connectée, vos messages et fichiers sont envoyés à son fournisseur pour obtenir une réponse. Cette application ne stocke pas les conversations. Vous choisissez si vous partagez un rapport.",
      "roles.patientSpace": "Espace patient",
      "roles.doctorSpace": "Espace médecin",
      "roles.switch": "Changer d’espace",
      "roles.switchToDoctor": "Passer à l’espace médecin",
      "roles.switchToPatient": "Passer à l’espace patient",
      "roles.doctorDashboard": "Espace médecin",
      "roles.doctorIntro": "Les patients peuvent vous partager directement un résumé avant consultation via l’application de leur choix.",
      "roles.nearbyKicker": "SOINS À PROXIMITÉ",
      "roles.findClinic": "Trouver une clinique ou un hôpital",
      "roles.doctorNote": "Le téléphone et l’e-mail s’affichent uniquement s’ils sont publiés par l’établissement.",
      "roles.doctorReports": "Cette démo ne reçoit ni ne stocke les rapports. Les patients vous les partagent directement via l’application de leur choix.",
      "app.disclaimer": "Cet assistant fournit des informations générales. Il ne remplace pas un médecin et ne peut ni diagnostiquer ni traiter. En cas d'urgence, contactez les services d'urgence locaux.",
      "prefs.languageLabel": "Langue de l'application",
      "theme.switchToDark": "Activer le mode sombre",
      "theme.switchToLight": "Activer le mode clair",
      "settings.open": "Ouvrir les paramètres",
      "settings.title": "Paramètres",
      "settings.darkMode": "Mode sombre",
      "settings.darkModeHint": "Utiliser une palette plus sombre.",
      "settings.fontSize": "Taille du texte",
      "settings.small": "Petite",
      "settings.medium": "Moyenne",
      "settings.large": "Grande",
      "settings.reduceMotion": "Réduire les animations",
      "settings.reduceMotionHint": "Limiter les animations et les transitions.",
      "tools.label": "Outils",
      "tools.nearby": "Trouver un centre de soins près de moi",
      "tools.report": "Rapport pour mon médecin",
      "doctors.open": "Chercher un médecin",
      "doctors.title": "Chercher un médecin dans le Souss-Massa",
      "doctors.region": "Souss-Massa, Maroc",
      "doctors.searchLabel": "Rechercher par nom, spécialité ou adresse",
      "doctors.searchPlaceholder": "Rechercher un médecin...",
      "doctors.filterLabel": "Filtrer par spécialité",
      "doctors.allSpecialties": "Toutes les spécialités",
      "doctors.specialty.general": "Médecin généraliste",
      "doctors.specialty.cardiology": "Cardiologue",
      "doctors.specialty.pediatrics": "Pédiatre",
      "doctors.specialty.gynecology": "Gynécologue",
      "doctors.specialty.ophthalmology": "Ophtalmologue",
      "doctors.specialty.vascularSurgery": "Chirurgien vasculaire",
      "doctors.cityFilterLabel": "Filtrer par ville",
      "doctors.allAreas": "Toutes les villes",
      "doctors.area.agadir": "Agadir",
      "doctors.area.inezgane": "Inezgane",
      "doctors.area.aitMelloul": "Aït Melloul",
      "doctors.resultOne": "{count} médecin",
      "doctors.resultMany": "{count} médecins",
      "doctors.noResults": "Aucun médecin ne correspond à votre recherche.",
      "doctors.call": "Appeler",
      "doctors.callHospital": "Appeler le standard du CHU",
      "doctors.viewSource": "Source",
      "doctors.hospitalInfo": "Informations du CHU",
      "doctors.sourceNote": "Informations issues d’annuaires publics et de sources hospitalières. Elles peuvent changer ; appelez avant de vous déplacer. Cette liste est informative et ne recommande aucun médecin.",
      "doctors.fullDirectory": "Voir tout l’annuaire d’Agadir",
      "doctors.updated": "Fiches vérifiées le 10 novembre 2026",
      "profile.open": "Profil",
      "profile.title": "Profil patient",
      "profile.subtitle": "Ajoutez ou modifiez vos informations de base.",
      "profile.privacy": "Votre nom, âge, sexe et photo sont enregistrés uniquement dans ce navigateur. Ils ne sont pas ajoutés aux messages du chat.",
      "profile.legacyNotice": "Les informations médicales détaillées enregistrées par une ancienne version ne sont plus utilisées. Effacez le profil pour les supprimer de ce navigateur.",
      "profile.picture": "Photo de profil",
      "profile.pictureHint": "Facultative. Choisissez une photo sur cet appareil.",
      "profile.choosePicture": "Choisir une photo",
      "profile.removePicture": "Supprimer la photo",
      "profile.name": "Nom",
      "profile.age": "Âge",
      "profile.sex": "Sexe",
      "profile.requiredError": "Saisissez votre nom, votre âge et votre sexe.",
      "profile.photoError": "Impossible d’utiliser cette image. Choisissez une image de moins de 10 Mo.",
      "profile.clear": "Effacer le profil enregistré",
      "profile.save": "Enregistrer le profil",
      "profile.clearConfirm": "Supprimer ce profil et tout ancien profil médical détaillé enregistré dans ce navigateur ?",
      "profile.cleared": "Le profil enregistré a été supprimé de ce navigateur.",
      "profile.storageError": "Impossible d’enregistrer le profil dans ce navigateur.",
      "common.close": "Fermer",
      "common.requestFailed": "La requête a échoué ({status}).",
      "common.rateLimit": "Trop de messages. Patientez une minute avant de réessayer.",
      "chat.attach": "Joindre une photo ou un PDF (résultats, ECG...)",
      "chat.camera": "Prendre une photo",
      "chat.addAttachment": "Ajouter une pièce jointe",
      "chat.attachmentMenu": "Options de pièce jointe",
      "chat.speak": "Dicter votre message",
      "chat.stopListening": "Arrêter l'écoute",
      "chat.voiceLanguage": "Langue de dictée vocale",
      "chat.placeholder": "Écrivez ici…",
      "chat.message": "Votre message",
      "chat.send": "Envoyer",
      "chat.welcome": "Bonjour ! Je peux partager des informations générales sur la santé et vous aider à savoir quand consulter un médecin. Que souhaitez-vous demander ?",
      "chat.demoReply": "Ceci est une réponse de démonstration. L'application n'est pas encore connectée à une IA.\n\nUne fois le serveur connecté, les réponses réelles apparaîtront ici.",
      "chat.emergency": "Il peut s'agir d'une urgence médicale. Contactez immédiatement les services d'urgence locaux (au Maroc, par exemple, le 141 ou le 15) ou rendez-vous aux urgences les plus proches. Si vous pensez à vous faire du mal, contactez tout de suite une personne de confiance ou un service d'aide. N'attendez pas une réponse du chat.",
      "chat.error": "Désolé, une erreur s'est produite. Réessayez.",
      "chat.attachPrompt": "Veuillez examiner le ou les fichiers joints.",
      "attachment.imageAlt": "Photo jointe",
      "attachment.pdf": "Document PDF",
      "attachment.note": "L'IA peut mal lire les photos et ne remplace pas un médecin. Vérifiez les chiffres sur le document original et montrez-le à votre médecin. Votre nom peut apparaître sur les documents : masquez-le si vous le souhaitez. L'application n'enregistre pas les fichiers.",
      "attachment.remove": "Supprimer la pièce jointe",
      "attachment.openImageError": "Impossible d'ouvrir cette image.",
      "attachment.pdfTooLarge": "Ce PDF est trop volumineux (maximum 6 Mo). Essayez plutôt une photo de la page.",
      "attachment.readPdfError": "Impossible de lire ce PDF.",
      "attachment.maxFiles": "Vous pouvez joindre jusqu'à {count} fichiers à la fois.",
      "attachment.unsupported": "Seules les photos et les fichiers PDF sont acceptés.",
      "attachment.addError": "Impossible d'ajouter ce fichier.",
      "voice.listening": "Écoute en cours... Parlez, puis appuyez de nouveau sur le micro pour arrêter.",
      "voice.secure": "La dictée vocale nécessite une page sécurisée (https ou localhost).",
      "voice.permission": "L'accès au micro a été refusé. Autorisez-le dans les paramètres du navigateur.",
      "voice.noSpeech": "Je n'ai rien entendu. Réessayez.",
      "voice.noMicrophone": "Aucun microphone n'a été détecté.",
      "voice.network": "La dictée vocale nécessite une connexion Internet.",
      "voice.failed": "La dictée vocale n'a pas fonctionné. Vous pouvez écrire votre message.",
      "nearby.hint": "Votre position sert uniquement à cette recherche et n'est pas enregistrée. En cas d'urgence, appelez le 141 ou le 15 au lieu de lancer une recherche.",
      "nearby.lookingFor": "Rechercher",
      "nearby.allTypes": "Hôpitaux, cliniques et pharmacies",
      "nearby.hospitals": "Hôpitaux",
      "nearby.clinics": "Cliniques et médecins",
      "nearby.pharmacies": "Pharmacies",
      "nearby.within": "Dans un rayon de",
      "nearby.useLocation": "Utiliser ma position",
      "nearby.cityPlaceholder": "Ou saisissez votre ville (ex. Agadir)",
      "nearby.city": "Ville",
      "nearby.search": "Rechercher",
      "nearby.attribution": "Les informations des établissements proviennent des contributeurs OpenStreetMap et peuvent être incomplètes ou obsolètes.",
      "nearby.website": "Site web",
      "nearby.invalidLocation": "Les coordonnées de position sont invalides.",
      "nearby.cityNotFound": "Je n'ai pas trouvé ce lieu. Essayez une autre orthographe.",
      "nearby.locationRequired": "Indiquez votre position ou saisissez une ville.",
      "nearby.searchServiceUnavailable": "La recherche de soins à proximité est temporairement indisponible. Réessayez dans un instant.",
      "nearby.searching": "Recherche en cours...",
      "nearby.yourLocation": "votre position",
      "nearby.empty": "Aucun résultat dans un rayon de {radius} km autour de {where}. Essayez une distance plus grande ou un autre type. En cas d'urgence, appelez le 141 ou le 15.",
      "nearby.count": "{count} établissements près de {where}, du plus proche au plus éloigné.",
      "nearby.locationUnavailable": "La position n'est pas disponible ici (une page https sécurisée est nécessaire). Saisissez plutôt votre ville.",
      "nearby.waitingLocation": "Récupération de votre position...",
      "nearby.locationDenied": "L'autorisation de localisation a été refusée. Vous pouvez saisir votre ville.",
      "nearby.locationFailed": "Impossible d'obtenir votre position. Vous pouvez saisir votre ville.",
      "nearby.searchFailed": "La recherche a échoué. Réessayez.",
      "nearby.type.hospital": "Hôpital",
      "nearby.type.clinic": "Clinique / médecin",
      "nearby.type.pharmacy": "Pharmacie",
      "nearby.type.care": "Soins",
      "nearby.noName": "{type} (sans nom indiqué)",
      "nearby.emergency": "Urgences",
      "nearby.hours": "Horaires : {hours}",
      "nearby.call": "Appeler le {phone}",
      "nearby.selectDoctor": "Choisir cet établissement",
      "report.hint": "Un résumé de ce que vous avez indiqué dans le chat, que vous pouvez montrer ou envoyer à votre médecin. Le nom et l'âge sont facultatifs et restent sur votre appareil.",
      "report.namePlaceholder": "Votre nom (facultatif)",
      "report.name": "Nom",
      "report.agePlaceholder": "Âge (facultatif)",
      "report.age": "Âge",
      "report.copy": "Copier",
      "report.savePdf": "Enregistrer en PDF",
      "report.share": "Partager",
      "report.email": "E-mail",
      "report.whatsapp": "WhatsApp",
      "report.shareTitle": "Partager votre rapport",
      "report.shareHint": "Choisissez une application, puis sélectionnez votre médecin comme destinataire.",
      "report.consent": "J’accepte de partager ce rapport via l’application de mon choix.",
      "report.noDoctor": "Aucun médecin sélectionné.",
      "report.selectedDoctor": "Sélectionné : {name}",
      "report.chooseBeforeShare": "Confirmez d’abord que vous souhaitez partager ce rapport.",
      "report.emailUnavailable": "Aucune adresse e-mail n’est indiquée pour cet établissement. Utilisez Partager ou WhatsApp si disponible.",
      "report.update": "Actualiser",
      "report.noChat": "Décrivez d'abord vos symptômes dans le chat, puis créez le rapport.",
      "report.writing": "Rédaction du rapport...",
      "report.createError": "Impossible de créer le rapport.",
      "report.printInstructions": "Dans la fenêtre qui s'ouvre, choisissez « Enregistrer au format PDF » comme destination.",
      "report.copied": "Copié. Vous pouvez le coller dans un message ou un e-mail.",
      "report.copyFailed": "La copie automatique a échoué. Sélectionnez le texte et copiez-le.",
      "report.title": "Résumé avant consultation",
      "report.date": "Date",
      "report.patient": "Patient",
      "report.locale": "fr-FR",
      "report.tagline": "Assistant d'information santé",
      "report.disclaimer": "Généré par un assistant IA à partir des informations saisies par le patient dans une conversation. Il résume ce que le patient a déclaré. Ce n'est pas un diagnostic et il n'a pas été vérifié par un professionnel de santé."
    },
    ar: {
      "app.logoAlt": "شعار UPSSA",
      "app.home": "العودة إلى الصفحة الرئيسية",
      "app.documentTitle": "HealthChat — معلومات صحية عامة",
      "app.tagline": "مساعد للمعلومات الصحية العامة",
      "roles.welcomeEyebrow": "HEALTHCHAT",
      "roles.title": "كيف تريد المتابعة؟",
      "roles.subtitle": "اختر الواجهة المناسبة لك.",
      "roles.patient": "أنا مريض",
      "roles.patientHint": "اطرح سؤالًا صحيًا وأعدّ ملخصًا لطبيبك.",
      "roles.doctor": "أنا طبيب",
      "roles.doctorHint": "افتح مساحة الطبيب لمعرفة كيف يمكن للمرضى مشاركة التقارير معك.",
      "roles.privacy": "عند الاتصال بالذكاء الاصطناعي، تُرسل رسائلك وملفاتك إلى مزوّد الخدمة للحصول على رد. لا يحفظ هذا التطبيق المحادثات. أنت تقرر ما إذا كنت ستشارك التقرير.",
      "roles.patientSpace": "واجهة المريض",
      "roles.doctorSpace": "واجهة الطبيب",
      "roles.switch": "تغيير الواجهة",
      "roles.switchToDoctor": "التبديل إلى واجهة الطبيب",
      "roles.switchToPatient": "التبديل إلى واجهة المريض",
      "roles.doctorDashboard": "مساحة الطبيب",
      "roles.doctorIntro": "يمكن للمرضى مشاركة ملخص ما قبل الاستشارة معك مباشرةً عبر التطبيق الذي يختارونه.",
      "roles.nearbyKicker": "رعاية قريبة",
      "roles.findClinic": "ابحث عن عيادة أو مستشفى",
      "roles.doctorNote": "يظهر الهاتف والبريد الإلكتروني فقط إذا نشرتهما جهة الرعاية.",
      "roles.doctorReports": "هذا النموذج لا يستقبل التقارير ولا يحفظها. يشاركها المرضى معك مباشرةً عبر التطبيق الذي يختارونه.",
      "app.disclaimer": "يقدّم هذا المساعد معلومات صحية عامة فقط. ليس طبيبًا ولا يستطيع التشخيص أو العلاج. في حالة الطوارئ، اتصل بخدمات الطوارئ المحلية.",
      "prefs.languageLabel": "لغة التطبيق",
      "theme.switchToDark": "تفعيل الوضع الداكن",
      "theme.switchToLight": "تفعيل الوضع الفاتح",
      "settings.open": "فتح الإعدادات",
      "settings.title": "الإعدادات",
      "settings.darkMode": "الوضع الداكن",
      "settings.darkModeHint": "استخدم ألوانًا داكنة للواجهة.",
      "settings.fontSize": "حجم النص",
      "settings.small": "صغير",
      "settings.medium": "متوسط",
      "settings.large": "كبير",
      "settings.reduceMotion": "تقليل الحركة",
      "settings.reduceMotionHint": "تقليل الحركات والانتقالات.",
      "tools.label": "الأدوات",
      "tools.nearby": "ابحث عن رعاية صحية قريبة",
      "tools.report": "تقرير لطبيبي",
      "doctors.open": "ابحث عن طبيب",
      "doctors.title": "ابحث عن طبيب في جهة سوس ماسة",
      "doctors.region": "جهة سوس ماسة، المغرب",
      "doctors.searchLabel": "ابحث بالاسم أو التخصص أو العنوان",
      "doctors.searchPlaceholder": "ابحث عن الأطباء...",
      "doctors.filterLabel": "التصفية حسب التخصص",
      "doctors.allSpecialties": "جميع التخصصات",
      "doctors.specialty.general": "طبيب عام",
      "doctors.specialty.cardiology": "طبيب قلب",
      "doctors.specialty.pediatrics": "طبيب أطفال",
      "doctors.specialty.gynecology": "طبيب نساء وتوليد",
      "doctors.specialty.ophthalmology": "طبيب عيون",
      "doctors.specialty.vascularSurgery": "جرّاح الأوعية الدموية",
      "doctors.cityFilterLabel": "التصفية حسب المدينة",
      "doctors.allAreas": "جميع المدن",
      "doctors.area.agadir": "أكادير",
      "doctors.area.inezgane": "إنزكان",
      "doctors.area.aitMelloul": "أيت ملول",
      "doctors.resultOne": "طبيب واحد",
      "doctors.resultMany": "{count} أطباء",
      "doctors.noResults": "لا يوجد أطباء يطابقون بحثك.",
      "doctors.call": "اتصل",
      "doctors.callHospital": "اتصل بمقسم المستشفى",
      "doctors.viewSource": "المصدر",
      "doctors.hospitalInfo": "معلومات المستشفى",
      "doctors.sourceNote": "المعلومات مأخوذة من أدلة عامة ومصادر المستشفيات وقد تتغير. اتصل للتأكد قبل الذهاب. القائمة للتعريف ولا تمثل توصية بطبيب.",
      "doctors.fullDirectory": "تصفح دليل أكادير الكامل",
      "doctors.updated": "تم التحقق من البيانات في 10 نوفمبر 2026",
      "profile.open": "الملف الشخصي",
      "profile.title": "ملف المريض",
      "profile.subtitle": "أضف معلوماتك الأساسية أو عدّلها.",
      "profile.privacy": "يُحفظ الاسم والعمر والجنس والصورة في هذا المتصفح فقط، ولا تُضاف إلى رسائل المحادثة.",
      "profile.legacyNotice": "لم تعد المعلومات الطبية التفصيلية المحفوظة في إصدار سابق مستخدمة. امسح الملف لحذفها من هذا المتصفح.",
      "profile.picture": "الصورة الشخصية",
      "profile.pictureHint": "اختياري. اختر صورة من هذا الجهاز.",
      "profile.choosePicture": "اختر صورة",
      "profile.removePicture": "إزالة الصورة",
      "profile.name": "الاسم",
      "profile.age": "العمر",
      "profile.sex": "الجنس",
      "profile.requiredError": "أدخل الاسم والعمر والجنس.",
      "profile.photoError": "تعذّر استخدام هذه الصورة. اختر صورة أصغر من 10 ميغابايت.",
      "profile.clear": "مسح الملف المحفوظ",
      "profile.save": "حفظ الملف",
      "profile.clearConfirm": "هل تريد حذف هذا الملف وأي ملف طبي تفصيلي محفوظ في هذا المتصفح؟",
      "profile.cleared": "تم حذف الملف المحفوظ من هذا المتصفح.",
      "profile.storageError": "تعذّر حفظ الملف في هذا المتصفح.",
      "common.close": "إغلاق",
      "common.requestFailed": "تعذّر إكمال الطلب ({status}).",
      "common.rateLimit": "عدد الرسائل كبير جدًا. انتظر دقيقة ثم حاول مرة أخرى.",
      "chat.attach": "إرفاق صورة أو ملف PDF (نتائج التحاليل أو تخطيط القلب...)",
      "chat.camera": "التقاط صورة",
      "chat.addAttachment": "إضافة مرفق",
      "chat.attachmentMenu": "خيارات المرفقات",
      "chat.speak": "إملاء رسالتك صوتيًا",
      "chat.stopListening": "إيقاف الاستماع",
      "chat.voiceLanguage": "لغة الإدخال الصوتي",
      "chat.placeholder": "اكتب هنا…",
      "chat.message": "رسالتك",
      "chat.send": "إرسال",
      "chat.welcome": "مرحبًا! يمكنني مشاركة معلومات صحية عامة ومساعدتك على معرفة الوقت المناسب لزيارة الطبيب. ما الذي تود أن تسأل عنه؟",
      "chat.demoReply": "هذه إجابة تجريبية. التطبيق غير متصل بالذكاء الاصطناعي بعد.\n\nبعد ربط الخادم، ستظهر الإجابات الفعلية هنا.",
      "chat.emergency": "قد تكون هذه حالة طبية طارئة. اتصل بخدمات الطوارئ المحلية الآن (في المغرب مثلًا، 141 أو 15) أو توجّه إلى أقرب قسم للطوارئ. إذا كنت تفكر في إيذاء نفسك، تواصل فورًا مع شخص تثق به أو خدمة دعم. لا تنتظر ردًا من المحادثة.",
      "chat.error": "عذرًا، حدث خطأ. يُرجى المحاولة مرة أخرى.",
      "chat.attachPrompt": "يُرجى الاطلاع على الملف أو الملفات المرفقة.",
      "attachment.imageAlt": "صورة مرفقة",
      "attachment.pdf": "مستند PDF",
      "attachment.note": "قد يسيء الذكاء الاصطناعي قراءة الصور ولا يمكنه أن يحل محل الطبيب. تحقّق من الأرقام في المستند الأصلي واعرضه على طبيبك. قد يظهر اسمك في المستندات؛ أخفه إذا رغبت. لا يحفظ التطبيق الملفات.",
      "attachment.remove": "إزالة المرفق",
      "attachment.openImageError": "تعذّر فتح هذه الصورة.",
      "attachment.pdfTooLarge": "حجم ملف PDF كبير جدًا (الحد الأقصى 6 ميغابايت). جرّب إرفاق صورة للصفحة بدلًا منه.",
      "attachment.readPdfError": "تعذّرت قراءة ملف PDF.",
      "attachment.maxFiles": "يمكنك إرفاق {count} ملفات كحد أقصى في المرة الواحدة.",
      "attachment.unsupported": "يمكن إرفاق الصور وملفات PDF فقط.",
      "attachment.addError": "تعذّرت إضافة هذا الملف.",
      "voice.listening": "جارٍ الاستماع... تكلّم ثم اضغط على الميكروفون مرة أخرى للإيقاف.",
      "voice.secure": "يتطلب الإدخال الصوتي صفحة آمنة (https أو localhost).",
      "voice.permission": "تم رفض إذن الميكروفون. اسمح باستخدامه من إعدادات المتصفح.",
      "voice.noSpeech": "لم أسمع شيئًا. حاول مرة أخرى.",
      "voice.noMicrophone": "لم يتم العثور على ميكروفون.",
      "voice.network": "يتطلب الإدخال الصوتي اتصالًا بالإنترنت.",
      "voice.failed": "لم يعمل الإدخال الصوتي. يمكنك الكتابة بدلًا من ذلك.",
      "nearby.hint": "يُستخدم موقعك لهذا البحث فقط ولا يتم حفظه. في حالة الطوارئ، اتصل بـ 141 أو 15 بدلًا من البحث.",
      "nearby.lookingFor": "ما الذي تبحث عنه؟",
      "nearby.allTypes": "مستشفيات وعيادات وصيدليات",
      "nearby.hospitals": "مستشفيات",
      "nearby.clinics": "عيادات وأطباء",
      "nearby.pharmacies": "صيدليات",
      "nearby.within": "ضمن مسافة",
      "nearby.useLocation": "استخدم موقعي",
      "nearby.cityPlaceholder": "أو اكتب اسم مدينتك (مثل أكادير)",
      "nearby.city": "المدينة",
      "nearby.search": "بحث",
      "nearby.attribution": "معلومات الجهات من مساهمي OpenStreetMap وقد تكون غير مكتملة أو قديمة.",
      "nearby.website": "الموقع الإلكتروني",
      "nearby.invalidLocation": "إحداثيات الموقع غير صالحة.",
      "nearby.cityNotFound": "لم أتمكن من العثور على هذا المكان. جرّب كتابة الاسم بطريقة أخرى.",
      "nearby.locationRequired": "يُرجى مشاركة موقعك أو كتابة اسم مدينة.",
      "nearby.searchServiceUnavailable": "البحث عن الرعاية القريبة غير متاح مؤقتًا. حاول مرة أخرى بعد قليل.",
      "nearby.searching": "جارٍ البحث...",
      "nearby.yourLocation": "موقعك",
      "nearby.empty": "لم يتم العثور على أماكن ضمن {radius} كم من {where}. جرّب مسافة أكبر أو نوعًا آخر. للحالات العاجلة اتصل بـ 141 أو 15.",
      "nearby.count": "تم العثور على {count} أماكن بالقرب من {where}، مرتبة من الأقرب.",
      "nearby.locationUnavailable": "الموقع غير متاح هنا (يلزم استخدام صفحة https آمنة). يُرجى كتابة اسم مدينتك.",
      "nearby.waitingLocation": "جارٍ تحديد موقعك...",
      "nearby.locationDenied": "تم رفض إذن الموقع. يمكنك كتابة اسم مدينتك بدلًا من ذلك.",
      "nearby.locationFailed": "تعذّر تحديد موقعك. يمكنك كتابة اسم مدينتك بدلًا من ذلك.",
      "nearby.searchFailed": "تعذّر إكمال البحث. حاول مرة أخرى.",
      "nearby.type.hospital": "مستشفى",
      "nearby.type.clinic": "عيادة / طبيب",
      "nearby.type.pharmacy": "صيدلية",
      "nearby.type.care": "رعاية صحية",
      "nearby.noName": "{type} (الاسم غير متوفر)",
      "nearby.emergency": "طوارئ",
      "nearby.hours": "ساعات العمل: {hours}",
      "nearby.call": "اتصل بـ {phone}",
      "nearby.selectDoctor": "اختر جهة الرعاية",
      "report.hint": "ملخص لما ذكرته في المحادثة، يمكنك عرضه على طبيبك أو إرساله إليه. الاسم والعمر اختياريان ويبقيان على جهازك.",
      "report.namePlaceholder": "اسمك (اختياري)",
      "report.name": "الاسم",
      "report.agePlaceholder": "العمر (اختياري)",
      "report.age": "العمر",
      "report.copy": "نسخ",
      "report.savePdf": "حفظ بصيغة PDF",
      "report.share": "مشاركة",
      "report.email": "البريد الإلكتروني",
      "report.whatsapp": "واتساب",
      "report.shareTitle": "مشاركة التقرير",
      "report.shareHint": "اختر تطبيقًا، ثم اختر طبيبك كمستلم.",
      "report.consent": "أوافق على مشاركة هذا التقرير عبر التطبيق الذي أختاره.",
      "report.noDoctor": "لم يتم اختيار طبيب.",
      "report.selectedDoctor": "تم الاختيار: {name}",
      "report.chooseBeforeShare": "يرجى تأكيد رغبتك في مشاركة هذا التقرير أولاً.",
      "report.emailUnavailable": "لا يوجد بريد إلكتروني مدرج لهذه الجهة. استخدم المشاركة أو واتساب إن كان متاحًا.",
      "report.update": "تحديث",
      "report.noChat": "صِف أعراضك في المحادثة أولًا، ثم أنشئ التقرير.",
      "report.writing": "جارٍ إعداد التقرير...",
      "report.createError": "تعذّر إعداد التقرير.",
      "report.printInstructions": "في النافذة التي ستفتح، اختر «حفظ بصيغة PDF» كوجهة.",
      "report.copied": "تم النسخ. يمكنك لصقه في رسالة أو بريد إلكتروني.",
      "report.copyFailed": "تعذّر النسخ تلقائيًا. حدّد النص وانسخه.",
      "report.title": "ملخص ما قبل الاستشارة",
      "report.date": "التاريخ",
      "report.patient": "المريض",
      "report.locale": "ar-MA",
      "report.tagline": "مساعد للمعلومات الصحية العامة",
      "report.disclaimer": "أُعدّ هذا الملخص بواسطة مساعد ذكاء اصطناعي اعتمادًا على المعلومات التي كتبها المريض في المحادثة. وهو يلخّص ما ذكره المريض، وليس تشخيصًا، ولم يراجعه مختص طبي."
    }
  };

  const voiceLanguage = { en: "en-US", fr: "fr-FR", ar: "ar-MA" };
  const safeGet = (key) => {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  };
  const safeSet = (key, value) => {
    try { localStorage.setItem(key, value); } catch (_) { /* storage is optional */ }
  };

  let language = ["en", "fr", "ar"].includes(safeGet("appLanguage")) ? safeGet("appLanguage") : "en";

  function t(key, values = {}) {
    const template = (messages[language] && messages[language][key]) || messages.en[key] || key;
    return template.replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match
    );
  }

  function translateDocument() {
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = t(node.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
      node.setAttribute("placeholder", t(node.dataset.i18nPlaceholder));
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((node) => {
      node.setAttribute("aria-label", t(node.dataset.i18nAriaLabel));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((node) => {
      node.setAttribute("title", t(node.dataset.i18nTitle));
    });
    document.querySelectorAll("[data-i18n-alt]").forEach((node) => {
      node.setAttribute("alt", t(node.dataset.i18nAlt));
    });
    document.title = t("app.documentTitle");
  }

  function setLanguage(nextLanguage, options = {}) {
    language = messages[nextLanguage] ? nextLanguage : "en";
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    const select = document.getElementById("app-language");
    if (select) select.value = language;
    if (options.persist !== false) safeSet("appLanguage", language);

    const voiceSelect = document.getElementById("voice-lang");
    if (voiceSelect) {
      voiceSelect.value = voiceLanguage[language];
      safeSet("voiceLang", voiceSelect.value);
    }

    translateDocument();
    if (options.dispatch !== false) {
      window.dispatchEvent(new CustomEvent("healthchat:languagechange", { detail: { language } }));
    }
  }

  function setFontSize(size, persist = false) {
    const nextSize = ["small", "medium", "large"].includes(size) ? size : "medium";
    document.documentElement.dataset.fontSize = nextSize;
    const select = document.getElementById("settings-font-size");
    if (select) select.value = nextSize;
    if (persist) safeSet("appFontSize", nextSize);
  }

  function setReducedMotion(reduced, persist = false) {
    const enabled = Boolean(reduced);
    document.documentElement.dataset.reducedMotion = String(enabled);
    const control = document.getElementById("settings-reduce-motion");
    if (control) control.checked = enabled;
    if (persist) safeSet("appReduceMotion", String(enabled));
  }

  const storedReducedMotion = safeGet("appReduceMotion");
  const systemPrefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.dataset.theme = "light";
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = "#004053";
  try { localStorage.removeItem("appTheme"); } catch (_) { /* storage is optional */ }
  setFontSize(safeGet("appFontSize") || "medium");
  setReducedMotion(storedReducedMotion === null ? systemPrefersReducedMotion : storedReducedMotion === "true");
  setLanguage(language, { persist: false, dispatch: false });

  document.getElementById("app-language").addEventListener("change", (event) => {
    setLanguage(event.target.value);
  });
  document.getElementById("settings-font-size").addEventListener("change", (event) => {
    setFontSize(event.target.value, true);
  });
  document.getElementById("settings-reduce-motion").addEventListener("change", (event) => {
    setReducedMotion(event.target.checked, true);
  });

  const disclaimer = document.getElementById("app-disclaimer");
  let disclaimerTimer = null;
  let disclaimerTimerStartedAt = 0;
  let disclaimerRemaining = 10000;
  let disclaimerDismissed = false;

  function dismissDisclaimer() {
    if (!disclaimer || disclaimerDismissed) return;
    disclaimerDismissed = true;
    disclaimerRemaining = 0;
    disclaimerTimer = null;
    disclaimer.classList.add("is-dismissing");
    disclaimer.setAttribute("aria-hidden", "true");
    window.setTimeout(() => disclaimer.classList.add("hidden"), 360);
  }

  function pauseDisclaimerTimer() {
    if (disclaimerTimer === null) return;
    window.clearTimeout(disclaimerTimer);
    disclaimerTimer = null;
    disclaimerRemaining = Math.max(0, disclaimerRemaining - (Date.now() - disclaimerTimerStartedAt));
  }

  function startDisclaimerTimer() {
    if (!disclaimer || disclaimerDismissed || disclaimer.classList.contains("hidden")) return;
    if (disclaimerTimer !== null || disclaimer.classList.contains("is-dismissing")) return;
    if (disclaimerRemaining <= 0) {
      dismissDisclaimer();
      return;
    }
    disclaimerTimerStartedAt = Date.now();
    disclaimerTimer = window.setTimeout(dismissDisclaimer, disclaimerRemaining);
  }

  // The notice starts its 10-second countdown only while the patient space is visible.
  window.addEventListener("healthchat:workspacechange", (event) => {
    if (event.detail && event.detail.role === "patient") startDisclaimerTimer();
    else pauseDisclaimerTimer();
  });

  if (window.matchMedia) {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionPreference.addEventListener?.("change", (event) => {
      if (safeGet("appReduceMotion") === null) setReducedMotion(event.matches);
    });
  }

  window.HealthChatI18n = {
    t,
    getLanguage: () => language,
    setLanguage,
    setFontSize: (size, persist = true) => setFontSize(size, persist),
    getFontSize: () => document.documentElement.dataset.fontSize || "medium",
    setReducedMotion: (reduced, persist = true) => setReducedMotion(reduced, persist),
    getReducedMotion: () => document.documentElement.dataset.reducedMotion === "true"
  };
})();
