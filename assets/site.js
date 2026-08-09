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

/* Homepage product showcase.
   It auto-advances, so WCAG 2.2 SC 2.2.2 (Pause, Stop, Hide) applies: an explicit
   pause control, suspension while the visitor is hovering or has focus inside,
   a stop when the tab is hidden, and no auto-advance at all under reduced motion. */
(() => {
  const root = document.querySelector("[data-showcase]");
  if (!root) return;
  const track = root.querySelector(".showcase-track");
  const slides = Array.from(root.querySelectorAll(".showcase-slide"));
  const dots = Array.from(root.querySelectorAll(".showcase-dot"));
  const toggle = root.querySelector("[data-toggle]");
  if (slides.length < 2) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const interval = Number(root.dataset.interval) || 5000;
  let index = 0;
  let timer = null;
  let playing = false;
  let suspended = 0;   // hover/focus suspensions; auto-advance only resumes at 0

  const show = (next, moveFocus) => {
    const previous = slides[index];
    const hadFocus = previous && previous.contains(document.activeElement);
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const on = i === index;
      slide.classList.toggle("is-active", on);
      if (on) {
        slide.removeAttribute("aria-hidden");
        slide.removeAttribute("inert");
      } else {
        slide.setAttribute("aria-hidden", "true");
        slide.setAttribute("inert", "");
      }
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === index);
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    // Keep focus with the reader rather than dropping it to <body>.
    if (moveFocus && hadFocus) {
      const link = slides[index].querySelector("a");
      if (link) link.focus();
    }
  };

  const stop = () => { window.clearInterval(timer); timer = null; };
  const start = () => { stop(); if (playing && !suspended) timer = window.setInterval(() => show(index + 1), interval); };
  const suspend = () => { suspended += 1; stop(); };
  const release = () => { suspended = Math.max(0, suspended - 1); start(); };

  const setPlaying = next => {
    playing = next;
    if (toggle) {
      toggle.setAttribute("aria-label", playing ? "Pause the product slideshow" : "Play the product slideshow");
      const icon = toggle.querySelector("i");
      const label = toggle.querySelector("span");
      if (icon) icon.className = playing ? "ti ti-player-pause" : "ti ti-player-play";
      if (label) label.textContent = playing ? "Pause" : "Play";
    }
    // Announce slide changes only when the carousel is not rotating on its own.
    if (track) track.setAttribute("aria-live", playing ? "off" : "polite");
    if (playing) start(); else stop();
  };

  const prev = root.querySelector("[data-prev]");
  const next = root.querySelector("[data-next]");
  if (prev) prev.addEventListener("click", () => { show(index - 1); start(); });
  if (next) next.addEventListener("click", () => { show(index + 1); start(); });
  dots.forEach(dot => dot.addEventListener("click", () => { show(Number(dot.dataset.goto)); start(); }));
  if (toggle) toggle.addEventListener("click", () => setPlaying(!playing));

  root.addEventListener("mouseenter", suspend);
  root.addEventListener("mouseleave", release);
  root.addEventListener("focusin", () => { if (suspended === 0) suspend(); });
  root.addEventListener("focusout", event => {
    if (!root.contains(event.relatedTarget)) release();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(); else start();
  });
  root.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") { event.preventDefault(); show(index - 1, true); start(); }
    if (event.key === "ArrowRight") { event.preventDefault(); show(index + 1, true); start(); }
  });

  // Do not start the timer in a prerendering document — the visitor would arrive
  // mid-rotation without having interacted with anything.
  if (document.prerendering) {
    document.addEventListener("prerenderingchange", () => setPlaying(!reduce.matches), { once: true });
  } else {
    setPlaying(!reduce.matches);
  }
  // Respect a later switch *into* reduced motion; never override an explicit pause.
  if (reduce.addEventListener) reduce.addEventListener("change", e => { if (e.matches) setPlaying(false); });
})();

/* Scroll reveal.
   Progressive: the js-reveal class is only added when we are actually going to
   animate, so with JS disabled or reduced motion requested every section is
   visible from the start and nothing is trapped behind an observer. */
(() => {
  const motionOK = window.matchMedia("(prefers-reduced-motion: no-preference)");
  if (!motionOK.matches || !("IntersectionObserver" in window)) return;
  const targets = document.querySelectorAll("main > section");
  if (!targets.length) return;
  document.documentElement.classList.add("js-reveal");
  targets.forEach(el => el.classList.add("reveal"));
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      obs.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.04 });
  targets.forEach(el => io.observe(el));
  requestAnimationFrame(() => {
    targets.forEach(el => {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in");
    });
  });
})();


