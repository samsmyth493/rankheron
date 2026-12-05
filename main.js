(function () {
  // ---------------------------------------------------------------
  // WHERE TRIAL SIGN-UPS GO
  // Paste a form endpoint below to receive sign-ups automatically,
  // e.g. a free Formspree form: "https://formspree.io/f/abcdwxyz".
  // While it's empty, visitors get a pop-up to send their details
  // by Gmail, Outlook, their email app, or by copying them.
  // ---------------------------------------------------------------
  var FORM_ENDPOINT = "";
  var CONTACT_EMAIL = "hi@rankheron.com";

  // ---------------------------------------------------------------
  // CONTACT POP-UP
  // Email links only work if the visitor has an email app set up,
  // so every mailto: link opens this pop-up instead, with Gmail,
  // Outlook, email-app and copy options.
  // ---------------------------------------------------------------
  var dialog = null;

  function query(params) {
    return Object.keys(params)
      .filter(function (k) { return params[k]; })
      .map(function (k) { return k + "=" + encodeURIComponent(params[k]); })
      .join("&");
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(area);
      ok ? resolve() : reject();
    });
  }

  function buildDialog() {
    dialog = document.createElement("dialog");
    dialog.className = "contact-dialog";
    dialog.setAttribute("aria-labelledby", "cd-title");
    dialog.innerHTML =
      '<form method="dialog" class="cd-close-form"><button class="cd-close" aria-label="Close">&times;</button></form>' +
      '<h2 id="cd-title" class="cd-title"></h2>' +
      '<p class="cd-text"></p>' +
      '<p class="cd-email"></p>' +
      '<div class="cd-actions">' +
      '<a class="cd-btn primary cd-gmail" target="_blank" rel="noopener">Open in Gmail</a>' +
      '<a class="cd-btn cd-outlook" target="_blank" rel="noopener">Open in Outlook</a>' +
      '<a class="cd-btn cd-app">Use my email app</a>' +
      '<button type="button" class="cd-btn cd-copy"></button>' +
      "</div>" +
      '<p class="cd-copied" role="status" aria-live="polite"></p>';
    document.body.appendChild(dialog);
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close(); // click on the dimmed background
    });
  }

  function openContact(opts) {
    if (!dialog) buildDialog();
    var subject = opts.subject || "";
    var body = opts.body || "";
    dialog.querySelector(".cd-title").textContent = opts.title;
    dialog.querySelector(".cd-text").textContent = opts.text;
    dialog.querySelector(".cd-email").textContent = CONTACT_EMAIL;
    dialog.querySelector(".cd-gmail").href =
      "https://mail.google.com/mail/?" + query({ view: "cm", fs: "1", to: CONTACT_EMAIL, su: subject, body: body });
    dialog.querySelector(".cd-outlook").href =
      "https://outlook.office.com/mail/deeplink/compose?" + query({ to: CONTACT_EMAIL, subject: subject, body: body });
    dialog.querySelector(".cd-app").href = "mailto:" + CONTACT_EMAIL + (subject || body ? "?" + query({ subject: subject, body: body }) : "");
    var copyBtn = dialog.querySelector(".cd-copy");
    var copied = dialog.querySelector(".cd-copied");
    copyBtn.textContent = opts.copyLabel || "Copy email address";
    copied.textContent = "";
    copyBtn.onclick = function () {
      copyText(opts.copy || CONTACT_EMAIL).then(
        function () { copied.textContent = opts.copiedNote || "Copied: " + CONTACT_EMAIL; },
        function () { copied.textContent = "Couldn't copy. Please select the address above."; }
      );
    };
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      window.location.href = dialog.querySelector(".cd-app").href; // very old browsers
    }
  }

  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (!link || link.closest(".contact-dialog")) return;
    e.preventDefault();
    var subject = "";
    var match = link.getAttribute("href").match(/[?&]subject=([^&]*)/i);
    if (match) subject = decodeURIComponent(match[1]);
    openContact({
      title: subject ? subject : "Get in touch",
      text: "Choose how you'd like to email us:",
      subject: subject
    });
  });

  // ---------------------------------------------------------------
  // TRIAL SIGN-UP FORMS
  // Step 1 asks for the website only; step 2 reveals the competitor
  // and email fields.
  // ---------------------------------------------------------------
  document.querySelectorAll("[data-trial-form]").forEach(function (form) {
    var status = form.querySelector(".form-status");
    var button = form.querySelector('button[type="submit"]');
    var label = form.querySelector(".btn-label");
    var finalLabel = label ? label.textContent : "";
    var step2Inputs = form.querySelectorAll(".step-2 input");

    function showStep(first) {
      form.classList.toggle("is-step-1", first);
      step2Inputs.forEach(function (input) { input.disabled = first; });
      if (label) label.textContent = first ? "Get started" : finalLabel;
    }
    if (step2Inputs.length) showStep(true);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.classList.contains("is-step-1")) {
        showStep(false);
        step2Inputs[0].focus();
        return;
      }
      var data = new FormData(form);
      if (data.get("_gotcha")) return; // spam bot

      if (FORM_ENDPOINT) {
        button.disabled = true;
        status.textContent = "Sending…";
        fetch(FORM_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            form.reset();
            showStep(true);
            status.textContent = "You're in! Your 14-day free trial has started. Look out for your competitor audit within 48 hours.";
          })
          .catch(function () {
            status.textContent = "Sorry, that didn't send. Please email " + CONTACT_EMAIL + " and we'll get you started.";
          })
          .then(function () {
            button.disabled = false;
          });
      } else {
        var details =
          "Please start my 14-day free trial.\n\n" +
          "Website: " + data.get("website") + "\n" +
          "Competitor: " + data.get("competitor") + "\n" +
          "Email: " + data.get("email") + "\n";
        openContact({
          title: "Almost done",
          text: "Send us your details to start your free trial. Choose how you'd like to send them:",
          subject: "14-day free trial",
          body: details,
          copy: details,
          copyLabel: "Copy my details",
          copiedNote: "Copied. Paste them into an email to " + CONTACT_EMAIL + "."
        });
        status.textContent = "Almost done: send your details using the window that just opened.";
      }
    });
  });
})();
