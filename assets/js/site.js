(function () {
  "use strict";

  /**
   * Local 330 forwarding number (NumberBarn).
   * Display value stays human-readable; tel value uses +1XXXXXXXXXX form.
   */
  var PHONE_DISPLAY = "(330) 353-9107";
  var PHONE_TEL = "+13303539107";

  /**
   * FormSubmit endpoint for quote requests.
   * Default inbox: hello@starkcountyseptic.com
   * The form must be activated via FormSubmit's confirmation email before submissions are delivered.
   */
  var FORM_ENDPOINT = "https://formsubmit.co/ajax/hello@starkcountyseptic.com";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function applyPhone() {
    document.querySelectorAll("[data-phone-display]").forEach(function (el) {
      el.textContent = PHONE_DISPLAY;
    });
    document.querySelectorAll("[data-phone-link]").forEach(function (el) {
      el.setAttribute("href", "tel:" + PHONE_TEL);
    });
  }

  function setupNav() {
    var toggle = document.querySelector("[data-nav-toggle]");
    var nav = document.querySelector("[data-site-nav]");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  function digits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function setError(field, message) {
    var error = document.getElementById(field.id + "-error");
    field.setAttribute("aria-invalid", message ? "true" : "false");
    if (error) error.textContent = message || "";
  }

  function validateForm(form) {
    var valid = true;
    var name = form.elements.namedItem("name");
    var phone = form.elements.namedItem("phone");
    var location = form.elements.namedItem("location");
    var service = form.elements.namedItem("service");

    if (!name.value.trim() || name.value.trim().length < 2) {
      setError(name, "Please enter your name.");
      valid = false;
    } else {
      setError(name, "");
    }

    var phoneDigits = digits(phone.value);
    if (phoneDigits.length === 11 && phoneDigits.charAt(0) === "1") {
      phoneDigits = phoneDigits.slice(1);
    }
    if (phoneDigits.length !== 10) {
      setError(phone, "Please enter a 10-digit phone number.");
      valid = false;
    } else {
      setError(phone, "");
    }

    var loc = location.value.trim();
    var zipMatch = loc.match(/\b(44[67]\d{2})\b/);
    var looksLikeCity = /[a-zA-Z]{3,}/.test(loc);
    if (!loc || (!zipMatch && !looksLikeCity)) {
      setError(location, "Enter a Stark County city or ZIP code.");
      valid = false;
    } else {
      setError(location, "");
    }

    if (!service.value) {
      setError(service, "Please choose the service you need.");
      valid = false;
    } else {
      setError(service, "");
    }

    return valid;
  }

  function setupForms() {
    document.querySelectorAll("[data-quote-form]").forEach(function (form) {
      var status = form.querySelector("[data-form-status]");
      var submitBtn = form.querySelector("[type='submit']");

      form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (status) {
          status.textContent = "";
          status.className = "form-status";
        }

        if (!validateForm(form)) {
          if (status) {
            status.textContent = "Please fix the highlighted fields and try again.";
            status.className = "form-status is-error";
          }
          return;
        }

        var honey = form.elements.namedItem("_honey");
        if (honey && honey.value) {
          return;
        }

        var payload = {
          name: form.elements.namedItem("name").value.trim(),
          phone: form.elements.namedItem("phone").value.trim(),
          location: form.elements.namedItem("location").value.trim(),
          service: form.elements.namedItem("service").value,
          page: window.location.href,
          _subject: "Stark County Septic quote request",
          _template: "table",
          _captcha: "false"
        };

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Sending…";
        }

        var controller = typeof AbortController === "function" ? new AbortController() : null;
        var timer = controller
          ? window.setTimeout(function () {
              controller.abort();
            }, 20000)
          : null;

        function showSendError() {
          if (status) {
            status.innerHTML =
              'We could not send the form just now. Please call <a data-phone-link href="tel:' +
              PHONE_TEL +
              '"><span data-phone-display>' +
              PHONE_DISPLAY +
              '</span></a> or email <a href="mailto:hello@starkcountyseptic.com">hello@starkcountyseptic.com</a>.';
            status.className = "form-status is-error";
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Request a callback";
          }
        }

        fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined
        })
          .then(function (response) {
            return response
              .json()
              .catch(function () {
                return {};
              })
              .then(function (data) {
                // FormSubmit can answer 200 OK with {"success":"false"} (e.g. form not activated).
                var ok =
                  response.ok &&
                  data &&
                  (data.success === "true" || data.success === true);
                if (!ok) throw new Error("Form submit failed");
                return data;
              });
          })
          .then(function () {
            form.reset();
            if (status) {
              status.textContent = "Thank you. Your request was sent. We will follow up shortly.";
              status.className = "form-status is-ok";
            }
            form.querySelectorAll("input, select, button").forEach(function (el) {
              if (el.name !== "_honey") el.disabled = true;
            });
          })
          .catch(showSendError)
          .then(function () {
            if (timer) window.clearTimeout(timer);
          });
      });
    });
  }

  function setYear() {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  ready(function () {
    applyPhone();
    setupNav();
    setupForms();
    setYear();
  });
})();
