// Portfolio client-side progressive enhancements (zero dependencies)

type Theme = "light" | "dark";

const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
const progressBar = document.getElementById("scroll-progress-bar");
const header = document.getElementById("site-header");
const clockEl = document.getElementById("casa-clock");
const toastEl = document.getElementById("toast");
const toastMsg = document.getElementById("toast-msg");

let toastTimer = 0;

function showToast(message: string) {
  if (!toastEl || !toastMsg) return;
  toastMsg.textContent = message;
  toastEl.hidden = false;
  toastEl.classList.remove("is-visible");
  void toastEl.offsetWidth;
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("is-visible");
    window.setTimeout(() => {
      toastEl.hidden = true;
    }, 220);
  }, 2200);
}

function getTheme(): Theme {
  return root.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme: Theme, announce = false) {
  root.dataset.theme = theme;
  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
    themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to Parchment light theme" : "Switch to Midnight Forest dark theme",
    );
  }
  if (themeMeta) {
    themeMeta.content = theme === "dark" ? "#101612" : "#f4f2ec";
  }
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // ignore storage errors
  }
  if (announce) {
    showToast(theme === "dark" ? "Midnight Forest theme" : "Parchment theme");
  }
}

applyTheme(getTheme(), false);

themeToggle?.addEventListener("click", () => {
  applyTheme(getTheme() === "dark" ? "light" : "dark", true);
});

// Live Casablanca clock
function updateClock() {
  if (!clockEl) return;
  try {
    const formatted = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Casablanca",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
    clockEl.textContent = formatted;
  } catch {
    clockEl.textContent = "MA";
  }
}
updateClock();
window.setInterval(updateClock, 30_000);

// Scroll progress bar & sticky header state
const onScroll = () => {
  const scrollTop = window.scrollY;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
  if (progressBar) {
    progressBar.style.transform = `scaleX(${ratio})`;
  }
  if (header) {
    header.classList.toggle("is-scrolled", scrollTop > 18);
  }
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Scroll-spy for header navigation
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>("[data-nav]")];
const sections = navLinks
  .map((link) => document.getElementById(link.dataset.nav || ""))
  .filter((el): el is HTMLElement => Boolean(el));

if ("IntersectionObserver" in window && sections.length) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = entry.target.id;
        navLinks.forEach((link) => {
          const active = link.dataset.nav === id;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
  );
  sections.forEach((sec) => navObserver.observe(sec));
}

// Gentle reveal-on-scroll choreography
const revealEls = [...document.querySelectorAll<HTMLElement>("[data-reveal]")];
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        obs.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -60px 0px", threshold: 0.05 },
  );
  revealEls.forEach((el) => revealObserver.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-revealed"));
}

// Copy-to-clipboard buttons
async function copyText(text: string, label: string, trigger?: HTMLElement | null) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  showToast(`${label} copied`);
  if (trigger) {
    trigger.classList.add("is-copied");
    window.setTimeout(() => trigger.classList.remove("is-copied"), 1600);
  }
}

document.querySelectorAll<HTMLButtonElement>("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const val = btn.dataset.copy || "";
    const label = btn.dataset.copyLabel || "Value";
    if (val) void copyText(val, label, btn);
  });
});

// Trigger Pong from outside the card
document.querySelectorAll<HTMLButtonElement>("[data-launch-pong]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const starter = (window as unknown as Record<string, unknown>).__startPongGame;
    if (typeof starter === "function") (starter as () => void)();
  });
});

// Command Palette
const cmdModal = document.getElementById("cmd-modal");
const cmdTrigger = document.getElementById("cmd-trigger");
const cmdClose = document.getElementById("cmd-close");
const cmdInput = document.getElementById("cmd-input") as HTMLInputElement | null;
const cmdEmpty = document.getElementById("cmd-empty");
const cmdItems = [...document.querySelectorAll<HTMLLIElement>("[data-cmd-item]")];
let cmdIndex = 0;
let lastFocus: HTMLElement | null = null;

function visibleCmdItems() {
  return cmdItems.filter((el) => !el.hidden);
}

function syncCmdSelection() {
  const visible = visibleCmdItems();
  if (!visible.length) {
    if (cmdEmpty) cmdEmpty.hidden = false;
    return;
  }
  if (cmdEmpty) cmdEmpty.hidden = true;
  cmdIndex = Math.max(0, Math.min(cmdIndex, visible.length - 1));
  cmdItems.forEach((item) => {
    const isSel = item === visible[cmdIndex];
    item.classList.toggle("is-selected", isSel);
    item.setAttribute("aria-selected", String(isSel));
    if (isSel) item.scrollIntoView({ block: "nearest" });
  });
}

function openCmd() {
  if (!cmdModal || !cmdInput) return;
  lastFocus = document.activeElement as HTMLElement | null;
  cmdModal.hidden = false;
  document.body.classList.add("modal-open");
  cmdInput.value = "";
  cmdItems.forEach((item) => (item.hidden = false));
  cmdIndex = 0;
  syncCmdSelection();
  window.setTimeout(() => cmdInput.focus(), 10);
}

function closeCmd() {
  if (!cmdModal) return;
  cmdModal.hidden = true;
  document.body.classList.remove("modal-open");
  lastFocus?.focus();
}

function runCmdItem(item: HTMLLIElement) {
  const action = item.dataset.action;
  const target = item.dataset.target || "";
  closeCmd();

  if (action === "scroll" && target) {
    const el = document.querySelector(target);
    el?.scrollIntoView({ behavior: "smooth" });
  } else if (action === "theme") {
    applyTheme(getTheme() === "dark" ? "light" : "dark", true);
  } else if (action === "copy" && target) {
    void copyText(target, target.includes("@") ? "Email" : "Phone");
  } else if (action === "download" && target) {
    const a = document.createElement("a");
    a.href = target;
    a.download = "";
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast("Downloading CV");
  } else if (action === "external" && target) {
    window.open(target, "_blank", "noopener,noreferrer");
  } else if (action === "pong") {
    const starter = (window as unknown as Record<string, unknown>).__startPongGame;
    if (typeof starter === "function") (starter as () => void)();
  }
}

cmdTrigger?.addEventListener("click", openCmd);
cmdClose?.addEventListener("click", closeCmd);
cmdModal?.addEventListener("click", (e) => {
  if (e.target === cmdModal) closeCmd();
});

cmdInput?.addEventListener("input", () => {
  const q = cmdInput.value.trim().toLowerCase();
  cmdItems.forEach((item) => {
    const hay = item.dataset.search || "";
    item.hidden = q.length > 0 && !hay.includes(q);
  });
  cmdIndex = 0;
  syncCmdSelection();
});

cmdInput?.addEventListener("keydown", (e) => {
  const visible = visibleCmdItems();
  if (e.key === "ArrowDown") {
    e.preventDefault();
    cmdIndex = (cmdIndex + 1) % Math.max(1, visible.length);
    syncCmdSelection();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    cmdIndex = (cmdIndex - 1 + Math.max(1, visible.length)) % Math.max(1, visible.length);
    syncCmdSelection();
  } else if (e.key === "Enter" && visible[cmdIndex]) {
    e.preventDefault();
    runCmdItem(visible[cmdIndex]);
  }
});

cmdItems.forEach((item) => {
  item.addEventListener("click", () => runCmdItem(item));
  item.addEventListener("mouseenter", () => {
    const visible = visibleCmdItems();
    const idx = visible.indexOf(item);
    if (idx !== -1) {
      cmdIndex = idx;
      syncCmdSelection();
    }
  });
});

// Lightbox modal for Quran Everywhere screenshot
const lightboxModal = document.getElementById("lightbox-modal");
const lightboxClose = document.getElementById("lightbox-close");
const lightboxOpenBtns = document.querySelectorAll<HTMLElement>("[data-open-lightbox]");

function openLightbox() {
  if (!lightboxModal) return;
  lastFocus = document.activeElement as HTMLElement | null;
  lightboxModal.hidden = false;
  document.body.classList.add("modal-open");
  window.setTimeout(() => lightboxClose?.focus(), 10);
}

function closeLightbox() {
  if (!lightboxModal) return;
  lightboxModal.hidden = true;
  document.body.classList.remove("modal-open");
  lastFocus?.focus();
}

lightboxOpenBtns.forEach((btn) => {
  btn.addEventListener("click", openLightbox);
});
lightboxClose?.addEventListener("click", closeLightbox);
lightboxModal?.addEventListener("click", (e) => {
  if (e.target === lightboxModal) closeLightbox();
});

// Global shortcuts
window.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (cmdModal && !cmdModal.hidden) closeCmd();
    else {
      if (lightboxModal && !lightboxModal.hidden) closeLightbox();
      openCmd();
    }
  } else if (e.key === "Escape") {
    if (cmdModal && !cmdModal.hidden) closeCmd();
    else if (lightboxModal && !lightboxModal.hidden) closeLightbox();
  }
});
