(() => {
  "use strict";

  const IDLE_RESTORE_MS = 2 * 60 * 1000;
  const TZ = "Europe/Amsterdam";

  // ?now=2026-12-26T14:30 lets you preview any moment (the clock keeps running from there).
  const params = new URLSearchParams(location.search);
  const override = params.get("now");
  const offset = override ? new Date(override).getTime() - Date.now() : 0;
  const now = () => Date.now() + offset;

  const $list = document.getElementById("list");
  const $clock = document.getElementById("clock");
  const $nowLabel = document.getElementById("nowLabel");
  const $restore = document.getElementById("restore");
  const $start = document.getElementById("start");
  const $top = document.getElementById("top");

  const fmtClock = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
  const fmtDay = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
  const fmtHour = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });

  let hours = [];      // [{start, end, songs, el}]
  let currentIdx = -1;
  let userMode = false;
  let lastInteraction = 0;

  // ---------- rendering ----------
  function moveHtml(s) {
    if (s.status === "new") return `<div class="move new">NEW</div>`;
    if (s.status === "re-entry") return `<div class="move re">RE</div>`;
    const d = s.prev - s.rank;
    if (d > 0) return `<div class="move up">▲ ${d}<small>was ${s.prev}</small></div>`;
    if (d < 0) return `<div class="move down">▼ ${-d}<small>was ${s.prev}</small></div>`;
    return `<div class="move">=<small>was ${s.prev}</small></div>`;
  }

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function render(data) {
    const frag = document.createDocumentFragment();
    hours = data.hours.map((h) => {
      const start = new Date(h.start);
      const end = new Date(start.getTime() + 3600 * 1000);
      const el = document.createElement("section");
      el.className = "hour dim";
      const first = h.songs[0].rank, last = h.songs[h.songs.length - 1].rank;
      el.innerHTML =
        `<div class="hour-head"><h2>${esc(fmtDay.format(start))} · ${fmtHour.format(start)}–${fmtHour.format(end)}</h2>` +
        `<span class="range">${first}–${last}</span></div>` +
        `<ol class="songs">` +
        h.songs.map((s) =>
          `<li class="song"><div class="rank">${s.rank}</div>` +
          `<div class="meta"><div class="title">${esc(s.title)}</div>` +
          `<div class="artist">${esc(s.artist)}${s.year ? ` <span class="year">· ${s.year}</span>` : ""}</div></div>` +
          moveHtml(s) + `</li>`).join("") +
        `</ol>`;
      frag.appendChild(el);
      return { start: start.getTime(), end: end.getTime(), el };
    });
    $list.appendChild(frag);
  }

  // ---------- current hour ----------
  function findCurrentIdx(t) {
    if (t < hours[0].start) return 0;
    for (let i = 0; i < hours.length; i++) if (t < hours[i].end) return i;
    return hours.length - 1;
  }

  function updateLabel(t) {
    const first = hours[0], last = hours[hours.length - 1];
    let html;
    if (t < first.start) {
      const mins = Math.ceil((first.start - t) / 60000);
      const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
      html = `<strong>Starts in ${d ? d + "d " : ""}${h}h ${m}m</strong>${esc(fmtDay.format(new Date(first.start)))}`;
    } else if (t >= last.end) {
      html = `<strong>That's a wrap!</strong>See you next year`;
    } else {
      const h = hours[currentIdx];
      html = `<strong>On air now</strong>${esc(fmtDay.format(new Date(h.start)))}`;
    }
    if ($nowLabel.innerHTML !== html) $nowLabel.innerHTML = html;
  }

  function setCurrent(idx) {
    if (idx === currentIdx) return false;
    if (currentIdx >= 0) {
      hours[currentIdx].el.classList.remove("current");
      hours[currentIdx].el.classList.add("dim");
    }
    currentIdx = idx;
    hours[idx].el.classList.add("current");
    hours[idx].el.classList.remove("dim");
    fitRows();
    return true;
  }

  // Size rows so the whole current hour fits between the headers.
  const ROW_MIN = 44, ROW_MAX = 96;
  function fitRows() {
    if (currentIdx < 0) return;
    const sec = hours[currentIdx].el;
    const avail = window.innerHeight - $top.getBoundingClientRect().height
      - sec.querySelector(".hour-head").getBoundingClientRect().height;
    const n = sec.querySelectorAll("li.song").length;
    const h = Math.max(ROW_MIN, Math.min(ROW_MAX, Math.floor(avail / n)));
    document.documentElement.style.setProperty("--row-h", h + "px");
  }
  window.addEventListener("resize", () => { fitRows(); if (!userMode) scrollToCurrent(false); });

  function scrollToCurrent(smooth) {
    hours[currentIdx].el.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  }

  function isAligned() {
    const top = hours[currentIdx].el.getBoundingClientRect().top;
    return Math.abs(top - $top.getBoundingClientRect().bottom) < 12;
  }

  function restore() {
    userMode = false;
    $restore.hidden = true;
    scrollToCurrent(true);
  }

  // ---------- user scrolling ----------
  function onInteract() {
    userMode = true;
    lastInteraction = now();
  }
  ["touchstart", "wheel", "pointerdown", "keydown"].forEach((ev) =>
    window.addEventListener(ev, onInteract, { passive: true }));

  window.addEventListener("scroll", () => {
    if (!userMode) return;
    lastInteraction = now();
    $restore.hidden = isAligned();
  }, { passive: true });

  $restore.addEventListener("click", (e) => { e.stopPropagation(); restore(); });

  // ---------- tick ----------
  function tick() {
    const t = now();
    $clock.textContent = fmtClock.format(new Date(t));
    const changed = setCurrent(findCurrentIdx(t));
    updateLabel(t);
    if (changed && (!userMode || $restore.hidden)) restore();
    if (userMode && t - lastInteraction >= IDLE_RESTORE_MS) restore();
  }

  // ---------- keep screen awake ----------
  const noSleep = typeof NoSleep !== "undefined" ? new NoSleep() : null;
  let awake = false;
  function keepAwake() {
    if (!noSleep) return;
    noSleep.enable().then(() => { awake = true; }).catch(() => { awake = false; });
  }
  $start.addEventListener("click", () => {
    keepAwake();
    $start.hidden = true;
    restore();
  });
  // iOS may drop the lock when the app goes to the background; any tap re-arms it.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") { awake = false; keepAwake(); tick(); restore(); }
  });
  document.addEventListener("touchend", () => { if (!awake) keepAwake(); }, { passive: true });

  // ---------- boot ----------
  fetch("playlist.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((data) => {
      render(data);
      tick();
      scrollToCurrent(false);
      setInterval(tick, 1000);
    })
    .catch((err) => { $nowLabel.textContent = "Could not load playlist"; console.error(err); });
})();
