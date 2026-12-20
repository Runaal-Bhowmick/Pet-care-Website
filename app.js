const COCOS_CONFIG = {
  // Set your WhatsApp number with country code (digits only, e.g. "919876543210")
  whatsappNumber: "916000601801",
  businessName: "Coco’s Day Care and Pet House",
  location: "Near Adabari Park, Guwahati, Assam",
  defaultMessage:
    "Hi Coco’s Day Care and Pet House, I visited your website and would like to ask about your pet daycare and supplies near Adabari Park."
};

const THEME_STORAGE_KEY = "cocos-theme-pref";

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function buildWhatsAppUrl(message) {
  const cleanNumber = String(COCOS_CONFIG.whatsappNumber || "").replace(/\D/g, "");
  const encoded = encodeURIComponent(message);
  return cleanNumber
    ? `https://wa.me/${cleanNumber}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

function formatDisplayPhone(digits) {
  if (!digits) return null;
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

function getAutoModeFromClock(date = new Date()) {
  const hour = date.getHours();
  return hour >= 6 && hour < 19 ? "light" : "dark";
}

function bindTablistKeyboard(container, tabs, onSelect) {
  if (!container || !tabs.length) return;
  container.addEventListener("keydown", (event) => {
    const currentIndex = Array.from(tabs).indexOf(document.activeElement);
    if (currentIndex === -1) return;

    let nextIndex = null;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      tabs[nextIndex].focus();
      onSelect(tabs[nextIndex]);
    }
  });
}

// 1. Automatic Time-of-Day Theme + Manual Day/Night Toggle
function initThemeController() {
  const toggleBtn = document.getElementById("theme-toggle");
  const labelEl = document.getElementById("theme-label");
  const autoBtn = document.getElementById("theme-auto-btn");
  const statusNote = document.getElementById("theme-status-note");
  const metaTheme = document.getElementById("meta-theme-color");

  const applyThemeUI = (mode, source) => {
    document.documentElement.dataset.mode = mode;
    document.documentElement.dataset.themeSource = source;
    const isDark = mode === "dark";

    if (metaTheme) {
      metaTheme.setAttribute("content", isDark ? "#15120F" : "#FBF8F1");
    }
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-pressed", String(isDark));
      toggleBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to Day mode" : "Switch to Night mode"
      );
    }
    if (labelEl) {
      labelEl.textContent = isDark ? "Night" : "Day";
    }
    if (statusNote) {
      const hour = new Date().getHours();
      const timePeriod = hour >= 6 && hour < 19 ? "daytime" : "nighttime";
      statusNote.textContent =
        source === "auto"
          ? `Theme synced automatically with your local ${timePeriod} clock (Day 6 AM to 7 PM, Night after 7 PM).`
          : `Showing ${isDark ? "Night" : "Day"} mode (manual override).`;
    }
  };

  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }

  const initialSource = saved === "light" || saved === "dark" ? "manual" : "auto";
  const initialMode = initialSource === "manual" ? saved : getAutoModeFromClock();
  applyThemeUI(initialMode, initialSource);

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const current = document.documentElement.dataset.mode === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      applyThemeUI(next, "manual");
    });
  }

  if (autoBtn) {
    autoBtn.addEventListener("click", () => {
      try {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      applyThemeUI(getAutoModeFromClock(), "auto");
    });
  }

  window.setInterval(() => {
    if (document.documentElement.dataset.themeSource === "auto") {
      const clockMode = getAutoModeFromClock();
      if (clockMode !== document.documentElement.dataset.mode) {
        applyThemeUI(clockMode, "auto");
      }
    }
  }, 60000);
}

// 2. Direct WhatsApp buttons & display slot
function initDirectWhatsAppLinks() {
  const numberDisplay = document.getElementById("wa-number-display");
  if (numberDisplay) {
    const formatted = formatDisplayPhone(
      String(COCOS_CONFIG.whatsappNumber || "").replace(/\D/g, "")
    );
    if (formatted) {
      numberDisplay.textContent = formatted;
    }
  }

  document.querySelectorAll("[data-wa-direct]").forEach((anchor) => {
    anchor.setAttribute("href", buildWhatsAppUrl(COCOS_CONFIG.defaultMessage));
    anchor.setAttribute("target", "_blank");
    anchor.setAttribute("rel", "noopener noreferrer");
  });

  document.querySelectorAll("[data-wa-item]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.getAttribute("data-wa-item") || "pet supplies";
      const message = `Hi Coco’s Day Care and Pet House, could you share details on ${item} near Adabari Park?`;
      window.open(buildWhatsAppUrl(message), "_blank", "noopener,noreferrer");
    });
  });
}

// 3. Mobile menu drawer
function initMobileMenu() {
  const toggle = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-drawer");
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    drawer.hidden = !open;
  };

  toggle.addEventListener("click", () => {
    const isExpanded = toggle.getAttribute("aria-expanded") === "true";
    setOpen(!isExpanded);
  });

  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
}

// 4. Pauseable ribbon, offscreen 3D animation pause, & interactive Toss Ball replay
function init3DPetsAndRibbon() {
  const ribbon = document.querySelector(".ribbon");
  const ribbonToggle = document.getElementById("ribbon-toggle");
  if (ribbon && ribbonToggle) {
    ribbonToggle.addEventListener("click", () => {
      const paused = ribbon.classList.toggle("is-paused");
      ribbonToggle.setAttribute("aria-pressed", String(paused));
      ribbonToggle.setAttribute("aria-label", paused ? "Play moving banner" : "Pause moving banner");
      ribbonToggle.textContent = paused ? "Play" : "Pause";
    });
  }

  // Pause 3D pet CSS animations when scrolled offscreen to save mobile battery
  const animatedPets = document.querySelectorAll(".pet3d, .pet3d-chase-lane");
  if ("IntersectionObserver" in window && animatedPets.length) {
    const petObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
        });
      },
      { threshold: 0.01 }
    );
    animatedPets.forEach((el) => petObserver.observe(el));
  }

  // Replay 3D fetch ball throw & pup leap when clicking any "Toss ball" button
  document.querySelectorAll("[data-toss-replay]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targets = document.querySelectorAll(
        ".pet3d-ball-throw, .pet3d-story-dog, .pet3d-chapter-fetch .pet3d-leap"
      );
      targets.forEach((el) => {
        el.style.animation = "none";
        void el.getBoundingClientRect();
        el.style.animation = "";
      });
    });
  });
}

// 5. Scroll Story Choreography (#scroll-story sticky diptych)
function initScrollStory() {
  const chapters = document.querySelectorAll(".chapter-card[data-chapter]");
  const scenes = document.querySelectorAll(".story-scene[data-scene]");
  const stageCard = document.getElementById("story-stage-card");
  const progressFill = document.getElementById("story-progress-fill");
  if (!chapters.length || !scenes.length) return;

  let activeIdx = 0;

  const activateChapter = (idx) => {
    if (idx === activeIdx || idx < 0 || idx >= scenes.length) return;
    activeIdx = idx;

    chapters.forEach((ch) => {
      ch.classList.toggle("is-active", Number(ch.getAttribute("data-chapter")) === idx);
    });
    scenes.forEach((sc) => {
      sc.classList.toggle("is-active", Number(sc.getAttribute("data-scene")) === idx);
    });
    if (stageCard) {
      stageCard.setAttribute("data-active-chapter", String(idx));
    }
    if (progressFill) {
      const ratio = (idx + 1) / scenes.length;
      progressFill.style.transform = `scaleX(${ratio})`;
    }
  };

  chapters.forEach((ch) => {
    ch.addEventListener("click", () => {
      activateChapter(Number(ch.getAttribute("data-chapter")));
    });
  });

  if ("IntersectionObserver" in window) {
    const storyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-chapter"));
            if (!Number.isNaN(idx)) activateChapter(idx);
          }
        });
      },
      { rootMargin: "-30% 0px -45% 0px", threshold: 0.1 }
    );
    chapters.forEach((ch) => storyObserver.observe(ch));
  }
}

// 6. Offerings pill filter
function initOfferingsFilter() {
  const tablist = document.querySelector(".pill-toggle");
  const grid = document.getElementById("offerings-grid");
  const buttons = document.querySelectorAll("[data-offer]");
  const cards = document.querySelectorAll(".offer-card");
  if (!buttons.length || !cards.length) return;

  const applyFilter = (btn) => {
    const filter = btn.getAttribute("data-offer") || "all";

    buttons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
      b.setAttribute("tabindex", active ? "0" : "-1");
    });

    let visibleCount = 0;
    cards.forEach((card) => {
      const match = filter === "all" || card.getAttribute("data-offer-kind") === filter;
      card.classList.toggle("is-hidden", !match);
      if (match) visibleCount += 1;
    });
    if (grid) {
      grid.dataset.count = String(visibleCount);
    }
  };

  buttons.forEach((btn) => btn.addEventListener("click", () => applyFilter(btn)));
  bindTablistKeyboard(tablist, buttons, applyFilter);
}

// 7. Interactive WhatsApp Message Composer (+ playful 3D pup excited hop!)
function initWhatsAppComposer() {
  const topicButtons = document.querySelectorAll("[data-topic]");
  const petButtons = document.querySelectorAll("[data-pet]");
  const nameInput = document.getElementById("pet-name-input");
  const noteInput = document.getElementById("pet-note-input");
  const previewText = document.getElementById("wa-preview-text");
  const bubble = document.getElementById("wa-bubble");
  const composerPup = document.getElementById("composer-pup");
  const launchBtn = document.getElementById("wa-launch-btn");
  const copyBtn = document.getElementById("copy-wa-btn");
  if (!previewText || !launchBtn) return;

  const state = {
    topic: "daycare",
    pet: "dog",
    name: "",
    note: ""
  };
  let popTimer = null;
  let pupTimer = null;

  const popFeedback = () => {
    if (prefersReducedMotion()) return;
    if (bubble) {
      if (popTimer !== null) window.clearTimeout(popTimer);
      bubble.classList.add("is-popped");
      popTimer = window.setTimeout(() => {
        popTimer = null;
        bubble.classList.remove("is-popped");
      }, 220);
    }
    if (composerPup) {
      if (pupTimer !== null) window.clearTimeout(pupTimer);
      composerPup.classList.remove("is-excited");
      void composerPup.offsetWidth;
      composerPup.classList.add("is-excited");
      pupTimer = window.setTimeout(() => {
        pupTimer = null;
        composerPup.classList.remove("is-excited");
      }, 540);
    }
  };

  const renderMessage = (animate = false) => {
    const cleanName = state.name.trim();
    const cleanNote = state.note.trim();
    const petLabel =
      state.pet === "both" ? "my dog and cat" : `my ${state.pet}`;
    const who = cleanName ? `${petLabel} (${cleanName})` : petLabel;

    let body = "";
    switch (state.topic) {
      case "food":
        body = `Hi Coco’s Day Care and Pet House, I’d like to check what pet food options you currently have in stock for ${who}.`;
        break;
      case "supplies":
        body = `Hi Coco’s Day Care and Pet House, I’m looking for pet supplies and accessories for ${who}. Could you share what’s available?`;
        break;
      case "visit":
        body = `Hi Coco’s Day Care and Pet House, I’d like to drop by near Adabari Park for a first visit and meet-and-greet with ${who}.`;
        break;
      case "daycare":
      default:
        body = `Hi Coco’s Day Care and Pet House, I’d like to enquire about daycare availability and rates for ${who}.`;
        break;
    }

    if (cleanNote) {
      body += ` Note: ${cleanNote}`;
    }

    previewText.textContent = body;
    launchBtn.setAttribute("href", buildWhatsAppUrl(body));
    if (animate) popFeedback();
  };

  const setTopic = (topic) => {
    state.topic = topic;
    topicButtons.forEach((b) => {
      const active = b.getAttribute("data-topic") === topic;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    renderMessage(true);
  };

  topicButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setTopic(btn.getAttribute("data-topic") || "daycare");
    });
  });

  petButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.pet = btn.getAttribute("data-pet") || "dog";
      petButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderMessage(true);
    });
  });

  if (nameInput) {
    nameInput.addEventListener("input", () => {
      state.name = nameInput.value;
      renderMessage(false);
    });
  }

  if (noteInput) {
    noteInput.addEventListener("input", () => {
      state.note = noteInput.value;
      renderMessage(false);
    });
  }

  document.querySelectorAll("[data-compose-preset]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const preset = trigger.getAttribute("data-compose-preset") || "daycare";
      setTopic(preset);
      const visitSection = document.getElementById("visit");
      if (visitSection) {
        visitSection.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start"
        });
      }
    });
  });

  if (copyBtn) {
    let copyTimer = null;
    copyBtn.addEventListener("click", async () => {
      if (copyTimer !== null) window.clearTimeout(copyTimer);
      try {
        await navigator.clipboard.writeText(previewText.textContent || "");
        copyBtn.textContent = "Copied";
        copyTimer = window.setTimeout(() => {
          copyTimer = null;
          copyBtn.textContent = "Copy text";
        }, 1800);
      } catch {
        copyBtn.textContent = "Select & copy";
      }
    });
  }

  renderMessage(false);
}

// 8. FAQ Accordion
function initFaqAccordion() {
  const items = document.querySelectorAll(".faq-item");
  if (!items.length) return;

  items.forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    const panel = item.querySelector(".faq-panel");
    if (!trigger || !panel) return;

    trigger.addEventListener("click", () => {
      const isOpen = trigger.getAttribute("aria-expanded") === "true";
      items.forEach((other) => {
        const otherBtn = other.querySelector(".faq-trigger");
        const otherPanel = other.querySelector(".faq-panel");
        if (!otherBtn || !otherPanel) return;
        other.classList.remove("is-open");
        otherBtn.setAttribute("aria-expanded", "false");
        otherPanel.hidden = true;
      });

      if (!isOpen) {
        item.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        panel.hidden = false;
      }
    });
  });
}

// 9. Scroll reveals & focus-safe Mobile WhatsApp dock
function initScrollAndDock() {
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion() && reveals.length) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  const dock = document.getElementById("mobile-dock");
  const dockBtn = document.getElementById("dock-wa-btn");
  const heroCta = document.getElementById("hero-cta-anchor");
  const footer = document.querySelector(".site-footer");
  if (!dock || !dockBtn || !heroCta || !("IntersectionObserver" in window)) return;

  let passedHero = false;
  let footerVisible = false;

  const syncDock = () => {
    const visible = passedHero && !footerVisible;
    dock.classList.toggle("is-visible", visible);
    dock.setAttribute("aria-hidden", String(!visible));
    dockBtn.setAttribute("tabindex", visible ? "0" : "-1");
  };

  const heroObserver = new IntersectionObserver(
    ([entry]) => {
      passedHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      syncDock();
    },
    { threshold: 0 }
  );
  heroObserver.observe(heroCta);

  if (footer) {
    const footerObserver = new IntersectionObserver(
      ([entry]) => {
        footerVisible = entry.isIntersecting;
        syncDock();
      },
      { threshold: 0.08 }
    );
    footerObserver.observe(footer);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initThemeController();
  initDirectWhatsAppLinks();
  initMobileMenu();
  init3DPetsAndRibbon();
  initScrollStory();
  initOfferingsFilter();
  initWhatsAppComposer();
  initFaqAccordion();
  initScrollAndDock();
});
