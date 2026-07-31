(() => {
  const button = document.querySelector(".menu-btn");
  const nav = document.getElementById("primary-navigation");
  const closeMenu = () => {
    if (!button || !nav) return;
    nav.classList.remove("nav-open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Open navigation");
  };
  if (button && nav) {
    button.addEventListener("click", () => {
      const opening = !nav.classList.contains("nav-open");
      nav.classList.toggle("nav-open", opening);
      button.setAttribute("aria-expanded", String(opening));
      button.setAttribute("aria-label", opening ? "Close navigation" : "Open navigation");
    });
    nav.addEventListener("click", event => {
      if (event.target.closest("a")) closeMenu();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && nav.classList.contains("nav-open")) {
        closeMenu();
        button.focus();
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1080) closeMenu();
    });
  }
  const updateSticky = () => document.body.classList.toggle("sticky-ready", window.scrollY > 240);
  updateSticky();
  window.addEventListener("scroll", updateSticky, { passive: true });

  const buildMailto = form => {
    const entries = Array.from(new FormData(form).entries())
      .filter(([, value]) => String(value).trim())
      .map(([name, value]) => {
        const label = name.replace(/[_-]+/g, " ").replace(/^./, char => char.toUpperCase());
        return label + ": " + String(value).trim();
      });
    entries.push("Page: " + window.location.href.split("#")[0]);
    return "mailto:info@jaipurtissues.com?subject=" + encodeURIComponent(form.dataset.subject || "Seal King website enquiry")
      + "&body=" + encodeURIComponent(entries.join("\n"));
  };
  window.SealKingForms = { buildMailto };
  document.documentElement.dataset.formsReady = "true";
  document.querySelectorAll("[data-enquiry-form]").forEach(form => {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = form.querySelector('button[type="submit"]');
      const status = form.querySelector(".form-status");
      const endpoint = form.dataset.endpoint;
      if (!endpoint) {
        status.textContent = "Opening your email app…";
        window.location.href = buildMailto(form);
        return;
      }
      const originalLabel = button.innerHTML;
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      button.textContent = "Sending…";
      status.className = "form-status";
      status.textContent = "Sending your enquiry…";
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
          signal: controller.signal
        });
        if (!response.ok) throw new Error("Request failed");
        form.reset();
        status.className = "form-status success";
        status.textContent = "Thank you — your enquiry has been sent. We’ll respond as soon as possible.";
      } catch {
        status.className = "form-status error";
        status.textContent = controller.signal.aborted
          ? "The request timed out. Please try again, call, or WhatsApp us."
          : "We couldn’t send this enquiry. Please call, WhatsApp, or try again.";
      } finally {
        window.clearTimeout(timeout);
        button.disabled = false;
        button.removeAttribute("aria-busy");
        button.innerHTML = originalLabel;
      }
    });
  });
})();
