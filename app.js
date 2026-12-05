(function () {
  "use strict";

  // ---------- 저장 키 (기존 기록 키는 절대 바꾸지 않는다) ----------
  const STORE_KEY = "aimom.records.v1";
  const DRAFT_KEY = "aimom.draft.v1"; // sessionStorage
  const ONBOARD_KEY = "aimom.onboarded.v1";
  const CLOTH_KEY = "aimom.lastCloth.v1";
  const STAMPS_KEY = "aimom.stamps.v1";
  const IOS_HINT_KEY = "aimom.iosHint.v1";
  const LOGTAB_KEY = "aimom.logTab.v1"; // sessionStorage
  const VERSION = "2.0.0";

  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const toastEl = document.getElementById("toast");
  const reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const motionOK = () => !reduceMQ.matches;

  const QUESTIONS = [
    { key: "fabric", title: "옷 소재가 뭔가요?", sub: "옷 안쪽 라벨에 적혀 있어요. 섞여 있으면 가장 많은 것을 골라요.", list: FABRICS },
    { key: "color", title: "옷 색깔은요?", sub: "표백제를 쓸 수 있는지가 달라져요.", list: COLORS },
    { key: "time", title: "얼룩이 묻은 지 얼마나 됐나요?", sub: "오래될수록 반복이 필요할 수 있어요.", list: TIMES },
    { key: "prior", title: "이미 해본 게 있나요?", sub: "해본 처리에 따라 피해야 할 것이 달라져요.", list: PRIORS }
  ];

  const STATUS = {
    pending: "결과 기록 전",
    solved: "해결",
    partial: "부분 해결",
    failed: "실패",
    skipped: "시도 안 함"
  };

  const GROUP_CLASS = { 음식: "g-food", 음료: "g-drink", 몸: "g-body", 화장품: "g-beauty", 생활: "g-life" };

  // ---------- 아이콘 (인라인 SVG) ----------
  const svg = (p, cls) => `<svg class="i${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
  const I = {
    back: svg('<path d="M15 5l-7 7 7 7"/>'),
    book: svg('<path d="M4 5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 1h12v-3"/><path d="M9 7h5"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    clock: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/>', "i-sm"),
    shop: svg('<path d="M12 4a2 2 0 0 1 2 2c0 1-1 1.6-2 2.3V10"/><path d="M12 10l-9 6.5c-.8.6-.4 1.5.5 1.5h17c.9 0 1.3-.9.5-1.5z"/>'),
    camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    share: svg('<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7h14v-7"/>'),
    bolt: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
    chevR: svg('<path d="M9 6l6 6-6 6"/>', "i-sm"),
    chevD: svg('<path d="M6 9l6 6 6-6"/>', "chev"),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    alert: svg('<path d="M12 3l10 18H2z"/><path d="M12 10v5"/><path d="M12 18h.01"/>'),
    lock: svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18.5h4"/><path d="M9.5 11V9.5a2.5 2.5 0 0 1 5 0V11"/><rect x="8.5" y="11" width="7" height="4.5" rx="1"/>'),
    plus: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>'),
    drop: svg('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
    list: svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'),
    shield: svg('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
    trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    note: svg('<path d="M12 8v5"/><path d="M12 16h.01"/><circle cx="12" cy="12" r="9"/>')
  };
  const LOGO = `<svg class="logo" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <circle cx="24" cy="24" r="22" fill="#2F6F5E"/>
    <path d="M15 20l5-5h8l5 5-3.5 3-1.5-1.5V33H20V21.5L18.5 23z" fill="#F6F3EE"/>
    <circle cx="33.5" cy="13.5" r="4.5" fill="#9FD3E6" stroke="#F6F3EE" stroke-width="1.5"/>
    <circle cx="38" cy="22" r="2.4" fill="#9FD3E6" stroke="#F6F3EE" stroke-width="1"/>
    <circle cx="27" cy="27" r="2" fill="#C4553A" opacity=".85"/>
  </svg>`;

  // ---------- 유틸 ----------
  const byId = (list, id) => list.find((x) => x.id === id);
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (t) => {
    const d = new Date(t);
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  const shortName = (s) => s.name.split(/[·(]/)[0].trim();
  const groupClass = (s) => GROUP_CLASS[s.group] || "g-life";
  const icon = (s, size) => `<span class="ic ${groupClass(s)}${size ? " " + size : ""}" aria-hidden="true">${s.icon}</span>`;
  const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
  const wait = (ms) => new Promise((r) => setTimeout(r, motionOK() ? ms : 0));

  function relDay(t) {
    const a = new Date(t);
    const b = new Date();
    a.setHours(0, 0, 0, 0);
    b.setHours(0, 0, 0, 0);
    const days = Math.round((b - a) / 86400000);
    if (days <= 0) return "오늘";
    if (days === 1) return "어제";
    return `${days}일 전`;
  }

  function lsGet(k) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? null : JSON.parse(v);
    } catch (e) {
      return null;
    }
  }
  function lsSet(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  }
  function ssGet(k) {
    try {
      const v = sessionStorage.getItem(k);
      return v == null ? null : JSON.parse(v);
    } catch (e) {
      return null;
    }
  }
  function ssSet(k, v) {
    try {
      if (v == null) sessionStorage.removeItem(k);
      else sessionStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* 저장 못 해도 진행에는 문제 없음 */
    }
  }

  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2800);
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveRecords(list) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  // 사진을 작게 줄이고 다시 그려서 위치 정보 등 메타데이터를 없앤다. (서버로 보내지 않음)
  function shrinkPhoto(file, maxSide = 800) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("사진을 읽지 못했어요."));
      };
      img.src = url;
    });
  }

  // ---------- 진행 중인 안내 (sessionStorage에 보관해서 새로고침해도 이어감) ----------
  let draft = (function () {
    const d = ssGet(DRAFT_KEY);
    if (!d || typeof d !== "object") return null;
    if (d.stainId && !byId(STAINS, d.stainId)) return null;
    return d;
  })();
  function saveDraft() {
    ssSet(DRAFT_KEY, draft);
  }
  function startDraft(stainId) {
    draft = { stainId, photoBefore: draft && draft.photoBefore ? draft.photoBefore : null };
    clearAllTimers();
    saveDraft();
  }

  // ---------- 안내 만들기 (안전 로직: 기존 그대로) ----------
  function buildGuide(rec) {
    const stain = byId(STAINS, rec.stainId);
    const fabric = byId(FABRICS, rec.fabric);
    const color = byId(COLORS, rec.color);
    const time = byId(TIMES, rec.time);
    const prior = byId(PRIORS, rec.prior);
    const notes = [];
    const warns = [];

    if (fabric.stop) {
      return {
        stain,
        stop: true,
        steps: [
          "마른 키친타월로 얼룩을 꾹꾹 눌러 남은 물기와 덩어리만 흡수해요. 문지르지 마세요.",
          "세제·표백제·물을 더 쓰지 말고 그대로 두세요.",
          `세탁소에 가서 "${stain.name} 얼룩이고, ${time.label.replace(/ \(.*\)/, "")} 묻었어요"라고 알려주세요.`
        ],
        avoid: stain.avoid,
        warns: [fabric.note].concat(prior.note ? [prior.note] : []),
        notes: [],
        removed: [],
        removedKeys: [],
        cond: condText(rec)
      };
    }

    const blocked = new Set([].concat(fabric.blocks || [], color.blocks || [], prior.blocks || []));
    const removedNeeds = new Set();
    const steps = [];

    if (prior.rinseFirst) steps.push("먼저 깨끗한 찬물로 3~4번 충분히 헹궈 락스를 빼요.");

    stain.steps.forEach((s) => {
      const hit = s.needs.filter((n) => blocked.has(n));
      if (hit.length) hit.forEach((n) => removedNeeds.add(n));
      else steps.push(s.text);
    });

    if (fabric.note) notes.push(fabric.note);
    if (rec.color === "colored" && stain.steps.some((s) => s.needs.some((n) => color.blocks.includes(n) || n === "oxy"))) {
      notes.push(color.note);
    }
    if (time.note) notes.push(time.note);
    if (prior.note) (prior.heat || prior.rinseFirst ? warns : notes).push(prior.note);

    // 실제 처리 단계가 너무 적게 남으면 세탁소 쪽으로 무게를 둔다
    const realSteps = steps.length - 1;
    const weak = realSteps < 3;

    return {
      stain,
      stop: false,
      steps,
      avoid: stain.avoid,
      warns,
      notes,
      removed: [...removedNeeds].map((n) => NEEDS_LABEL[n]),
      removedKeys: [...removedNeeds],
      weak,
      cond: condText(rec)
    };
  }

  function condText(rec) {
    return [
      byId(FABRICS, rec.fabric).label,
      byId(COLORS, rec.color).label,
      byId(TIMES, rec.time).label,
      byId(PRIORS, rec.prior).label
    ].join(" · ");
  }

  // 기록이 손상됐거나 모르는 id면 안내를 만들지 않는다
  function canGuide(rec) {
    return !!(
      rec &&
      byId(STAINS, rec.stainId) &&
      byId(FABRICS, rec.fabric) &&
      byId(COLORS, rec.color) &&
      byId(TIMES, rec.time) &&
      byId(PRIORS, rec.prior)
    );
  }

  // 뺀 방법마다 어떤 조건 때문에 뺐는지
  function removedReasons(rec, keys) {
    const f = byId(FABRICS, rec.fabric);
    const c = byId(COLORS, rec.color);
    const p = byId(PRIORS, rec.prior);
    return keys.map((k) => {
      const why = [];
      if ((f.blocks || []).includes(k)) why.push(`소재(${f.label})`);
      if ((c.blocks || []).includes(k)) why.push(`색(${c.label})`);
      if ((p.blocks || []).includes(k)) why.push(`처리 이력(${p.label})`);
      return { label: NEEDS_LABEL[k] || k, why: why.join(", ") };
    });
  }

  function condChips(rec) {
    const f = byId(FABRICS, rec.fabric);
    const c = byId(COLORS, rec.color);
    const t = byId(TIMES, rec.time);
    const p = byId(PRIORS, rec.prior);
    const chips = [
      `<span class="chip plain">${esc(f.label)}</span>`,
      `<span class="chip plain">${f.stop ? "색 무관" : esc(c.label)}</span>`,
      `<span class="chip plain">${esc(t.label)}</span>`,
      `<span class="chip ${p.heat || p.rinseFirst || p.id === "rubbed" ? "warn" : "plain"}">${esc(p.label)}</span>`
    ];
    return `<div class="chips">${chips.join("")}</div>`;
  }

  // ---------- 단계 타이머 ----------
  const timers = {}; // key -> { endAt, label, done }
  let tickHandle = null;
  const TIME_RE = /(\d+)\s*(분|시간)/;

  function stepTime(text) {
    const m = TIME_RE.exec(text);
    if (!m) return null;
    const n = Number(m[1]);
    if (!n) return null;
    return { secs: m[2] === "시간" ? n * 3600 : n * 60, label: `${n}${m[2]}` };
  }
  function fmtLeft(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
  }
  function startTimer(key, secs, label) {
    timers[key] = { endAt: Date.now() + secs * 1000, label, done: false };
    if (!tickHandle) tickHandle = setInterval(tick, 500);
    paintTimers();
    toast(`${label} 타이머를 시작했어요. 다른 화면에 가도 계속 재요.`);
  }
  function clearAllTimers() {
    Object.keys(timers).forEach((k) => delete timers[k]);
    if (tickHandle) clearInterval(tickHandle);
    tickHandle = null;
  }
  function tick() {
    const now = Date.now();
    let running = false;
    Object.keys(timers).forEach((k) => {
      const t = timers[k];
      if (t.done) return;
      if (now >= t.endAt) {
        t.done = true;
        try {
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        } catch (e) {
          /* 진동 미지원 */
        }
        toast(`${t.label}이 지났어요. 다음 단계로 넘어가세요.`);
      } else running = true;
    });
    paintTimers();
    if (!running && tickHandle) {
      clearInterval(tickHandle);
      tickHandle = null;
    }
  }
  function paintTimers() {
    app.querySelectorAll("[data-timer]").forEach((b) => {
      const t = timers[b.dataset.timer];
      b.classList.toggle("running", !!t && !t.done);
      b.classList.toggle("finished", !!t && t.done);
      let txt;
      if (!t) txt = `${b.dataset.label} 타이머 시작`;
      else if (t.done) txt = "시간 끝! 다시 재기";
      else txt = `${fmtLeft(t.endAt - Date.now())} 남음 · 멈추기`;
      const span = b.querySelector("span");
      if (span && span.textContent !== txt) span.textContent = txt;
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Object.keys(timers).length) tick();
  });

  // ---------- 안내 블록 렌더링 ----------
  function stepsHTML(steps, opts) {
    const interactive = !!opts.interactive;
    return `<ol class="step-list${interactive ? "" : " static"}">${steps
      .map((t, i) => {
        const done = interactive && opts.checks && opts.checks[i];
        const tm = interactive ? stepTime(t) : null;
        const head = interactive
          ? `<button type="button" class="step-check" data-i="${i}" aria-pressed="${done ? "true" : "false"}" aria-label="${i + 1}단계 했어요 표시"><span class="step-num">${i + 1}</span>${I.check}</button>`
          : `<span class="step-check static" aria-hidden="true">${i + 1}</span>`;
        return `<li class="step${interactive ? " interactive" : ""}${done ? " done" : ""}" data-i="${i}">
          ${head}
          <div class="step-body"><p>${esc(t)}</p>${
            tm
              ? `<div><button type="button" class="timer-btn" data-timer="r:${i}" data-secs="${tm.secs}" data-label="${tm.label}">${I.clock}<span>${tm.label} 타이머 시작</span></button></div>`
              : ""
          }</div>
        </li>`;
      })
      .join("")}</ol>`;
  }

  function guideRestHTML(g, rec, opts) {
    const s = g.stain;
    let h = "";
    g.warns.forEach((w) => (h += `<div class="box warn">${I.alert}<div><strong>주의</strong><p>${esc(w)}</p></div></div>`));

    h += `<section class="sec"><div class="sec-head"><h2>하면 안 되는 것</h2></div>
      <div class="card"><ul class="avoid-list">${g.avoid
        .map((t) => `<li><span class="x-dot">${I.x}</span><span>${esc(t)}</span></li>`)
        .join("")}</ul></div></section>`;

    g.notes.forEach((n) => (h += `<div class="box note">${I.note}<p>${esc(n)}</p></div>`));

    if (g.removed.length) {
      const reasons = removedReasons(rec, g.removedKeys || []);
      h += `<details class="fold">
        <summary><span class="grow">이번 안내에서 뺀 방법 ${g.removed.length}가지<small>고른 조건에서는 옷이 상하거나 위험할 수 있어서 뺐어요</small></span>${I.chevD}</summary>
        <div class="fold-body"><ul class="removed-list">${reasons
          .map((r) => `<li><b>${esc(r.label)}</b><span>${r.why ? esc(r.why) + " 때문에 뺐어요" : "고른 조건 때문에 뺐어요"}</span></li>`)
          .join("")}</ul></div>
      </details>`;
    }

    const shopText = g.stop
      ? "이 옷은 세탁소에 맡기는 것이 가장 안전해요."
      : g.weak
      ? "고른 조건에서 집에서 할 수 있는 방법이 많지 않아요. " + s.pro
      : s.pro;
    h += `<div class="shop-box${g.stop || g.weak ? " warn" : ""}">
      <h2>${I.shop}세탁소에 맡길 때</h2>
      <p>${esc(shopText)}</p>
      ${opts.shopBtn ? `<button type="button" class="btn btn-ghost" data-act="shop">${I.shop}세탁소에 보여주기</button>` : ""}
    </div>`;

    h += `<div class="cond-foot">기준
      ${condChips(rec)}
      <div class="chips"><span class="chip draft">전문가 검토 전 초안</span><span class="chip">${esc(s.kind)}</span></div>
    </div>`;
    return h;
  }

  // ---------- 세탁소에 보여주기 카드 ----------
  let overlayEl = null;
  let overlayReturn = null;
  function setInert(on) {
    ["app", "siteHeader", "siteFooter"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (on) el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    });
  }

  function openShop(rec) {
    if (!canGuide(rec)) return;
    const s = byId(STAINS, rec.stainId);
    const f = byId(FABRICS, rec.fabric);
    const c = byId(COLORS, rec.color);
    const t = byId(TIMES, rec.time);
    const p = byId(PRIORS, rec.prior);
    const hotPrior = p.heat || p.rinseFirst || p.id === "rubbed";
    const rows = [
      ["얼룩", s.name],
      ["성분", s.kind],
      ["묻은 시간", t.label + (rec.createdAt ? ` · ${fmtDate(rec.createdAt)} 기록` : "")],
      ["소재", f.label]
    ];
    if (!f.stop) rows.push(["색", c.label]);
    const timeShort = t.label.replace(/ \(.*\)/, "");
    const say =
      `${s.name} 얼룩이고, ${timeShort} 묻었어요. ` +
      (p.id === "none" ? "아직 아무 처리도 안 했어요." : `${p.label}.`);

    closeOverlay(true);
    overlayReturn = document.activeElement;
    overlayEl = document.createElement("div");
    overlayEl.className = "overlay";
    overlayEl.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-labelledby="shopTitle">
        <p class="shop-kicker">세탁소에 이 화면을 보여 주세요</p>
        <h2 id="shopTitle">얼룩 맡기기 메모</h2>
        <dl class="shop-rows">
          ${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}
          <div class="${hotPrior ? "hot" : ""}"><dt>해본 처리</dt><dd>${esc(p.label)}${hotPrior ? "<small>꼭 말씀해 주세요</small>" : ""}</dd></div>
        </dl>
        <p class="shop-say"><b>이렇게 말하면 돼요</b>"${esc(say)}"</p>
        ${
          rec.photoBefore
            ? `<figure class="shop-photo"><img src="${rec.photoBefore}" alt="처리 전 얼룩 사진" width="800" height="600" loading="lazy"><figcaption>처리 전 사진 (내 폰에만 저장된 사진)</figcaption></figure>`
            : ""
        }
        <p><span class="chip draft">전문가 검토 전 초안</span></p>
        <button type="button" class="btn btn-primary btn-lg" data-close>닫기</button>
      </div>`;
    document.body.appendChild(overlayEl);
    setInert(true);
    overlayEl.addEventListener("click", (e) => {
      if (e.target === overlayEl || e.target.closest("[data-close]")) closeOverlay();
    });
    overlayEl.querySelector("[data-close]").focus();
  }

  function closeOverlay(instant) {
    if (!overlayEl) return;
    const el = overlayEl;
    overlayEl = null;
    setInert(false);
    if (instant || !motionOK()) el.remove();
    else {
      el.classList.add("closing");
      setTimeout(() => el.remove(), 200);
    }
    if (overlayReturn && document.contains(overlayReturn)) overlayReturn.focus();
    overlayReturn = null;
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlayEl) closeOverlay();
  });

  // ---------- 인트로 + 온보딩 ----------
  const SLIDES = [
    {
      title: "얼룩 고르고, 질문 4개만",
      body: "얼룩 종류를 고르고 소재·색·묻은 시간·해본 처리를 답하면 지금 할 일과 하면 안 되는 것을 알려 드려요. 사진을 분석하는 앱이 아니라, 정리된 세탁 규칙으로 차근차근 안내해요.",
      badge: I.list + "질문 4개면 끝",
      pos: "50% 75%"
    },
    {
      title: "위험한 방법은 자동으로 빼요",
      body: "옷 소재와 색, 이미 해본 처리에 맞지 않는 표백제·알코올·뜨거운 물 같은 방법은 빼고 이유도 보여 드려요. 울·실크·드라이 전용은 흡수까지만 하고 세탁소로 안내해요.",
      badge: I.shield + "안전한 단계만",
      pos: "20% 60%"
    },
    {
      title: "사진은 내 폰에만",
      body: "전후 사진은 서버로 보내지 않고 크기를 줄이며 위치 정보도 지워요. 모든 안내는 일반 세탁 상식을 바탕으로 한 초안이고, 아직 전문가 검토 전이에요.",
      badge: I.lock + "전문가 검토 전 초안",
      pos: "80% 40%"
    }
  ];

  function startIntro(force) {
    if (!force && lsGet(ONBOARD_KEY)) return;
    showOnboarding();
    if (!motionOK() || force) return;
    const intro = document.createElement("div");
    intro.className = "intro";
    intro.setAttribute("aria-hidden", "true");
    intro.innerHTML = `${[1, 2, 3, 4, 5, 6, 7].map((n) => `<span class="bub b${n}"></span>`).join("")}
      <div class="intro-logo">${LOGO}<b>AI Mom</b><span>엄마처럼 차근차근, 얼룩 도우미</span></div>`;
    document.body.appendChild(intro);
    setTimeout(() => {
      intro.classList.add("out");
      setTimeout(() => intro.remove(), 320);
    }, 1500);
  }

  function showOnboarding() {
    let idx = 0;
    const ob = document.createElement("div");
    ob.className = "ob";
    ob.setAttribute("role", "dialog");
    ob.setAttribute("aria-modal", "true");
    ob.setAttribute("aria-label", "AI Mom 얼룩 도우미 소개");
    ob.innerHTML = `
      <button type="button" class="ob-skip" data-skip>건너뛰기</button>
      <div class="ob-viewport"><div class="ob-track">
        ${SLIDES.map(
          (s, i) => `<section class="ob-slide" aria-roledescription="slide" aria-label="${i + 1} / ${SLIDES.length}">
            <div class="ob-art">
              <img src="assets/hero.jpg" width="540" height="720" alt="${
                i === 0 ? "흰 셔츠의 얼룩을 키친타월로 누르고, 옆에 비눗물과 스펀지가 놓인 세탁 테이블 그림" : ""
              }" loading="lazy" data-pos="${s.pos}">
              <span class="bub b1"></span><span class="bub b3"></span><span class="bub b4"></span>
              <span class="ob-badge">${s.badge}</span>
            </div>
            <div class="ob-copy">
              <p class="ob-step">${i + 1} / ${SLIDES.length}</p>
              <h2>${esc(s.title)}</h2>
              <p>${esc(s.body)}</p>
            </div>
          </section>`
        ).join("")}
      </div></div>
      <div class="ob-foot">
        <div class="dots" aria-hidden="true">${SLIDES.map(() => "<span></span>").join("")}</div>
        <button type="button" class="btn btn-primary" data-next>다음</button>
      </div>`;
    document.body.appendChild(ob);
    setInert(true);
    ob.querySelectorAll("img[data-pos]").forEach((img) => (img.style.objectPosition = img.dataset.pos));

    const track = ob.querySelector(".ob-track");
    const slides = [...ob.querySelectorAll(".ob-slide")];
    const dots = [...ob.querySelectorAll(".dots span")];
    const next = ob.querySelector("[data-next]");

    const paint = () => {
      track.style.transform = `translateX(${-idx * 100}%)`;
      slides.forEach((s, i) => {
        s.setAttribute("aria-hidden", i === idx ? "false" : "true");
        if (i === idx) s.removeAttribute("inert");
        else s.setAttribute("inert", "");
      });
      dots.forEach((d, i) => d.classList.toggle("on", i === idx));
      next.textContent = idx === SLIDES.length - 1 ? "시작하기" : "다음";
    };
    const finish = () => {
      lsSet(ONBOARD_KEY, { at: Date.now(), v: VERSION });
      setInert(false);
      if (motionOK()) {
        ob.classList.add("closing");
        setTimeout(() => ob.remove(), 200);
      } else ob.remove();
      app.focus({ preventScroll: true });
    };
    const goTo = (n) => {
      idx = Math.max(0, Math.min(SLIDES.length - 1, n));
      paint();
    };

    next.addEventListener("click", () => (idx === SLIDES.length - 1 ? finish() : goTo(idx + 1)));
    ob.querySelector("[data-skip]").addEventListener("click", finish);
    ob.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") goTo(idx + 1);
      else if (e.key === "ArrowLeft") goTo(idx - 1);
      else if (e.key === "Escape") finish();
    });
    let sx = null;
    ob.addEventListener("pointerdown", (e) => (sx = e.clientX));
    ob.addEventListener("pointercancel", () => (sx = null));
    ob.addEventListener("pointerup", (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 50) goTo(idx + (dx < 0 ? 1 : -1));
    });
    paint();
    next.focus({ preventScroll: true });
  }

  // ---------- 설치 안내 ----------
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvt = e;
    paintInstall();
  });
  window.addEventListener("appinstalled", () => {
    installEvt = null;
    paintInstall();
    toast("홈 화면에 추가했어요");
  });
  const isStandalone = () =>
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function installHTML(where) {
    if (isStandalone()) return "";
    if (installEvt) {
      return `<div class="card install-card">${I.plus}<div class="meta"><b>홈 화면에 추가</b>앱처럼 바로 열고, 인터넷이 없어도 쓸 수 있어요.</div>
        <button type="button" class="btn btn-soft btn-sm" data-act="install">추가</button></div>`;
    }
    if (isIOS() && (where === "about" || !lsGet(IOS_HINT_KEY))) {
      return `<div class="card install-card">${I.share}<div class="meta"><b>홈 화면에 추가하기</b>Safari 아래쪽 공유 버튼을 누르고 '홈 화면에 추가'를 고르세요.</div>
        ${where === "home" ? `<button type="button" class="icon-btn" data-act="hideIos" aria-label="설치 안내 닫기">${I.x}</button>` : ""}</div>`;
    }
    return "";
  }
  function paintInstall() {
    const slot = document.getElementById("installSlot");
    if (slot) slot.innerHTML = installHTML(slot.dataset.where);
  }
  async function runInstall() {
    if (!installEvt) return;
    const e = installEvt;
    installEvt = null;
    try {
      e.prompt();
      await e.userChoice;
    } catch (err) {
      /* 사용자가 닫음 */
    }
    paintInstall();
  }

  // ---------- 화면: 홈 ----------
  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return "늦은 밤에도 괜찮아요";
    if (h < 11) return "좋은 아침이에요";
    if (h < 14) return "점심 먹다 튀었나요?";
    if (h < 18) return "오후도 깨끗하게";
    return "오늘 하루 수고했어요";
  }

  // 계절 칩: 정적인 날짜 분기
  function popularIds() {
    const m = new Date().getMonth() + 1;
    let lead = [];
    if (m >= 6 && m <= 8) lead = ["sweat", "foundation"];
    else if (m >= 9 && m <= 10) lead = ["grass", "mud"];
    else if (m >= 11 || m <= 2) lead = ["kimchi", "curry"];
    else lead = ["mud", "coffee"];
    return [...new Set(lead.concat(["kimchi", "coffee", "oil", "blood", "pen", "lipstick", "tomato"]))]
      .filter((id) => byId(STAINS, id))
      .slice(0, 6);
  }

  function nextHashForDraft(d) {
    if (!d || !d.stainId) return null;
    for (let i = 0; i < QUESTIONS.length; i++) if (!d[QUESTIONS[i].key]) return `#/q/${i}`;
    return "#/result";
  }

  function viewHome() {
    const recs = loadRecords();
    const pendings = recs.filter((r) => r.status === "pending" && byId(STAINS, r.stainId));
    const pending = pendings[0];
    const resume = nextHashForDraft(draft);
    const ps = pending && byId(STAINS, pending.stainId);
    const showIos = isIOS() && !isStandalone() && !installEvt && !lsGet(IOS_HINT_KEY);

    app.innerHTML = `
      <section class="hero-card">
        <div class="hero-art">
          <img src="assets/hero.jpg" width="540" height="720" alt="흰 셔츠의 얼룩을 키친타월로 누르고, 옆에 비눗물과 스펀지가 놓인 세탁 테이블 그림" loading="lazy">
          <span class="bub b1"></span><span class="bub b2"></span><span class="bub b3"></span><span class="bub b4"></span><span class="bub b5"></span>
        </div>
        <div class="hero-copy">
          <p class="eyebrow">${greeting()}</p>
          <h1 class="display">옷에 뭐가 묻었나요?</h1>
          <p>문지르기 전에 먼저 열어 보세요. 몇 가지만 묻고, 지금 할 일과 하면 안 되는 것을 알려 드려요.</p>
          <a class="btn btn-primary btn-lg" href="#/pick">얼룩 해결 시작</a>
          <a class="btn btn-sky" href="#/sos">${I.bolt}30초 응급처치 · 방금 쏟았어요</a>
        </div>
      </section>

      ${
        resume
          ? `<a class="card resume-card" href="${resume}">${icon(byId(STAINS, draft.stainId))}
              <span class="meta"><b>하던 안내 이어 보기</b><small>${esc(byId(STAINS, draft.stainId).name)}</small></span>${I.chevR}</a>`
          : ""
      }

      ${
        pending
          ? `<section class="card pending-card" aria-labelledby="pendTitle">
              <div class="pending-head">${icon(ps)}
                <div><b id="pendTitle">${relDay(pending.createdAt)} ${esc(shortName(ps))} 얼룩, 어떻게 됐어요?</b>
                <small>${pendings.length > 1 ? `결과를 기다리는 기록 ${pendings.length}개 · ` : ""}눌러서 바로 기록해요</small></div>
              </div>
              <div class="quick-seg" data-id="${esc(pending.id)}">
                <button type="button" data-st="solved">해결</button>
                <button type="button" data-st="partial">부분 해결</button>
                <button type="button" data-st="failed">실패</button>
              </div>
              <a class="more-link" href="#/log/${encodeURIComponent(pending.id)}">사진·메모 남기기 ${I.chevR}</a>
            </section>`
          : ""
      }

      <h2 class="h-sec">자주 찾는 얼룩</h2>
      <div class="chip-row">
        ${popularIds()
          .map((id) => {
            const s = byId(STAINS, id);
            return `<a class="stain-chip" href="#/pick/${id}">${icon(s, "sm")}${esc(shortName(s))}</a>`;
          })
          .join("")}
      </div>

      <div id="installSlot" data-where="home">${installHTML("home")}</div>

      <div class="trust"><span class="badge">${I.lock}</span>
        <div><b>사진은 내 폰에만</b><span>서버로 보내지 않고, 크기를 줄이면서 위치 정보도 지워요.</span></div>
      </div>
      <p class="draft-note"><span class="chip draft">전문가 검토 전 초안</span>안내는 일반 세탁 상식을 바탕으로 한 초안이에요.</p>
    `;
    if (showIos) lsSet(IOS_HINT_KEY, Date.now()); // iOS 안내는 한 번만

    const qs = app.querySelector(".quick-seg");
    if (qs)
      qs.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-st]");
        if (!b) return;
        const list = loadRecords();
        const r = list.find((x) => x.id === qs.dataset.id);
        if (!r) return;
        r.status = b.dataset.st;
        r.updatedAt = Date.now();
        if (!saveRecords(list)) return toast("저장 공간이 부족해요.");
        toast(r.status === "solved" ? "해결! 도감에 도장이 찍혔어요" : "기록했어요. 고마워요");
        viewHome();
      });
  }

  // ---------- 화면: 30초 응급처치 ----------
  function viewSos() {
    const A = window.FIRST_AID;
    const mud = byId(STAINS, "mud");
    const mudFirst = mud && mud.steps[0] ? mud.steps[0].text : "";
    const oil = byId(STAINS, "oil");
    const pen = byId(STAINS, "pen");
    const waterWarn = [oil && oil.avoid[0], pen && pen.avoid[0]].filter(Boolean);
    app.innerHTML = `
      <div class="sos-head">
        <h1 class="display">지금 바로 이것만</h1>
        <p class="sub">얼룩 종류를 몰라도 괜찮아요. 막 쏟았다면 이 순서로.</p>
        <div><span class="chip draft">전문가 검토 전 초안</span></div>
      </div>
      <ol class="sos-list">
        <li class="sos-card"><span class="sos-num" aria-hidden="true">1</span>
          <div><h2>눌러서 흡수</h2><p>${esc(A.blot)}</p>
          <p class="aside">덩어리가 있으면 먼저 — ${esc(A.scrape)}${mudFirst ? `<br>진흙이라면 — ${esc(mudFirst)}` : ""}</p></div>
        </li>
        <li class="sos-card"><span class="sos-num" aria-hidden="true">2</span>
          <div><h2>찬물로 뒷면 헹굼</h2><p>${esc(A.coldBack)}</p>
          ${waterWarn.length ? `<p class="aside">이럴 땐 물을 대지 말고 1번까지만: ${waterWarn.map(esc).join(", ")}. 울·실크·드라이클리닝 전용 옷도 물을 대지 마세요.</p>` : ""}</div>
        </li>
        <li class="sos-card stop"><span class="sos-num" aria-hidden="true">3</span>
          <div><h2>이건 하지 마세요</h2>
            <ul>
              <li>${I.x}<span>뜨거운 물 쓰지 않기</span></li>
              <li>${I.x}<span>얼룩이 남은 채로 건조기에 넣지 않기</span></li>
              <li>${I.x}<span>울·실크·드라이클리닝 전용 옷은 눌러 흡수까지만 하고 세탁소에 맡기기</span></li>
            </ul>
          </div>
        </li>
      </ol>
      <div class="action-bar">
        <a class="btn btn-primary btn-lg" href="#/pick">얼룩 종류 골라 자세히 보기</a>
      </div>
    `;
  }

  // ---------- 화면: 얼룩 고르기 ----------
  function searchStains(q) {
    const nq = norm(q);
    if (!nq) return STAINS.slice();
    return STAINS.filter((s) => [s.name, s.kind, s.group].concat(s.aliases || []).some((t) => norm(t).includes(nq)));
  }
  function similarStains(q) {
    const chars = [...new Set(norm(q).split(""))];
    const scored = STAINS.map((s) => {
      const hay = norm([s.name, s.kind].concat(s.aliases || []).join(""));
      return { s, score: chars.filter((c) => hay.includes(c)).length };
    })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.s);
    return scored.length ? scored : popularIds().slice(0, 4).map((id) => byId(STAINS, id));
  }
  const tileHTML = (s) =>
    `<button type="button" class="tile" data-id="${s.id}">${icon(s)}<span class="nm">${esc(s.name)}</span></button>`;

  function photoPickHTML(id, title, sub, src) {
    return `<label class="photo-pick">
      <span class="ph" id="${id}Ph">${src ? `<img src="${src}" alt="고른 사진 미리보기" width="56" height="56" loading="lazy">` : I.camera}</span>
      <span><b>${title}</b><small>${sub}</small></span>
      <input type="file" accept="image/*" id="${id}">
    </label>`;
  }

  function bindPhotoInput(id, onPhoto) {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const data = await shrinkPhoto(f);
        if (onPhoto(data) === false) {
          e.target.value = "";
          return;
        }
        const ph = document.getElementById(id + "Ph");
        if (ph) ph.innerHTML = `<img src="${data}" alt="고른 사진 미리보기" width="56" height="56">`;
        toast("사진을 폰에만 저장했어요 (위치 정보 제거)");
      } catch (err) {
        toast(err.message);
      }
      e.target.value = "";
    });
  }

  function viewPick() {
    const groups = [...new Set(STAINS.map((s) => s.group))];
    const photo = draft && draft.photoBefore;
    app.innerHTML = `
      <h1 class="display">어떤 얼룩인가요?</h1>
      <p class="sub">딱 맞는 게 없으면 가장 비슷한 걸 골라요.</p>
      <div class="search-wrap"><div class="search-box">${I.search}
        <input class="search" id="q" type="search" placeholder="예: 김치, 라떼, 선크림, 볼펜" autocomplete="off" aria-label="얼룩 이름으로 찾기">
      </div></div>
      <div id="list" aria-live="polite"></div>
      <details class="fold"${photo ? " open" : ""}>
        <summary>${I.camera}<span class="grow">얼룩 사진 남기기 (선택)<small>나중에 전후 비교, 세탁소 카드에 써요</small></span>${I.chevD}</summary>
        <div class="fold-body">${photoPickHTML("photoIn", photo ? "사진 바꾸기" : "처리 전 사진 고르기", "사진은 내 폰에만 저장돼요", photo)}</div>
      </details>
    `;
    const list = document.getElementById("list");
    const render = (q) => {
      const hits = searchStains(q);
      if (!hits.length) {
        list.innerHTML = `<div class="empty-search">
            <span class="ic lg g-life" aria-hidden="true">🔎</span>
            <p>'${esc(q)}'에 맞는 사례가 아직 없어요.<br>비슷한 얼룩을 골라 보세요.</p>
          </div>
          <div class="group-label">비슷할 수 있는 얼룩</div>
          <div class="grid">${similarStains(q).map(tileHTML).join("")}</div>
          <div class="box sky">${I.shop}<div><strong>잘 모르겠다면</strong><p>문지르지 말고 눌러 흡수만 한 뒤, 옷이 소중하면 세탁소에 물어보세요.</p></div></div>
          <p><a class="more-link" href="#/sos">30초 응급처치 보기 ${I.chevR}</a></p>`;
        return;
      }
      list.innerHTML = groups
        .map((g) => {
          const items = hits.filter((s) => s.group === g);
          if (!items.length) return "";
          return `<div class="group-label">${esc(g)}</div><div class="grid">${items.map(tileHTML).join("")}</div>`;
        })
        .join("");
    };
    render("");
    document.getElementById("q").addEventListener("input", (e) => render(e.target.value.trim()));
    list.addEventListener("click", (e) => {
      const b = e.target.closest(".tile");
      if (!b) return;
      startDraft(b.dataset.id);
      go("#/q/0");
    });
    bindPhotoInput("photoIn", (data) => {
      if (!draft) draft = { stainId: null, photoBefore: null };
      draft.photoBefore = data;
      saveDraft();
    });
  }

  // ---------- 화면: 질문 ----------
  function viewQuestion(i) {
    if (!draft || !draft.stainId) return go("#/pick");
    const q = QUESTIONS[i];
    if (!q) return go("#/result");
    const fabric = byId(FABRICS, draft.fabric || "");
    const skipColor = !!(fabric && fabric.stop);
    if (q.key === "color" && skipColor) return replaceHash("#/q/2");
    const stain = byId(STAINS, draft.stainId);

    const last = lsGet(CLOTH_KEY);
    const lf = last && byId(FABRICS, last.fabric);
    const lc = last && byId(COLORS, last.color);
    const shortcut =
      i === 0 && lf && lc
        ? `<button type="button" class="choice shortcut" data-last="1"><span class="txt"><b>지난번과 같은 옷</b><small>${esc(lf.label)}${
            lf.stop ? "" : " · " + esc(lc.label)
          }</small></span><span class="tick">${I.chevR}</span></button>`
        : "";

    app.innerHTML = `
      <div class="q-top"><span class="chip">${icon(stain, "sm")}${esc(stain.name)}</span><span class="q-count">질문 ${i + 1} / ${QUESTIONS.length}</span></div>
      <div class="progress" aria-hidden="true">${QUESTIONS.map((qq, k) => {
        const cls = k === 1 && skipColor ? "skip" : k < i ? "done" : k === i ? "now" : "";
        return `<span class="${cls}"></span>`;
      }).join("")}</div>
      <h1>${esc(q.title)}</h1>
      ${q.sub ? `<p class="sub">${esc(q.sub)}</p>` : ""}
      ${skipColor && i > 1 ? `<p class="sub">색 질문은 건너뛰었어요. 이 소재는 색과 상관없이 세탁소 안내라서요.</p>` : ""}
      <div class="choices" role="group" aria-label="${esc(q.title)}">
        ${shortcut}
        ${q.list
          .map((o) => {
            const on = draft[q.key] === o.id;
            return `<button type="button" class="choice${on ? " on" : ""}" data-id="${o.id}" aria-pressed="${on}"><span class="txt"><b>${esc(
              o.label
            )}</b>${o.hint ? `<small>${esc(o.hint)}</small>` : ""}</span><span class="tick">${I.check}</span></button>`;
          })
          .join("")}
      </div>
    `;
    let busy = false;
    app.querySelector(".choices").addEventListener("click", async (e) => {
      const b = e.target.closest(".choice");
      if (!b || busy) return;
      busy = true;
      b.classList.add("picked");

      if (b.dataset.last) {
        delete draft.checks;
        clearAllTimers();
        draft.fabric = lf.id;
        draft.color = lf.stop ? "colored" : lc.id;
        saveDraft();
        await wait(160);
        if (lf.stop) toast("이 소재는 색과 상관없이 세탁소 안내라 색 질문을 건너뛰어요");
        return go("#/q/2");
      }

      app.querySelectorAll(".choice").forEach((x) => {
        if (x !== b) x.classList.remove("on");
      });
      if (draft[q.key] && draft[q.key] !== b.dataset.id) {
        // 답을 바꾸면 단계가 달라질 수 있으니 체크·타이머를 새로 시작한다
        delete draft.checks;
        clearAllTimers();
      }
      draft[q.key] = b.dataset.id;
      saveDraft();
      const f = byId(FABRICS, draft.fabric || "");
      if (q.key === "fabric" && f && f.stop) {
        // 드라이클리닝 전용·울/실크는 색과 상관없이 세탁소 안내라서 색 질문을 건너뛴다
        draft.color = "colored";
        saveDraft();
        lsSet(CLOTH_KEY, { fabric: f.id, color: "colored" });
        await wait(160);
        toast("이 소재는 색과 상관없이 세탁소 안내라 색 질문을 건너뛰어요");
        return go(`#/q/${i + 2}`);
      }
      if (q.key === "color") lsSet(CLOTH_KEY, { fabric: draft.fabric, color: draft.color });
      await wait(160);
      go(`#/q/${i + 1}`);
    });
  }

  // ---------- 화면: 결과 ----------
  function viewResult() {
    if (!draft || !draft.stainId || QUESTIONS.some((q) => !draft[q.key]) || !canGuide(draft)) return go("#/pick");
    const g = buildGuide(draft);
    if (!Array.isArray(draft.checks) || draft.checks.length !== g.steps.length) {
      draft.checks = g.steps.map(() => false);
      saveDraft();
    }
    const photo = draft.photoBefore;

    app.innerHTML = `
      <div class="result-head">${icon(g.stain, "lg")}
        <div class="meta"><p class="eyebrow">${esc(g.stain.name)}</p>
        <h1 class="display">${g.stop ? "집에서는 여기까지만 하세요" : "이렇게 해보세요"}</h1></div>
      </div>
      ${condChips(draft)}

      ${
        g.stop
          ? `<div class="banner-stop">${I.alert}<div><strong>세탁소에 맡겨야 하는 옷이에요</strong><p>세제·표백제·물을 더 쓰면 옷이 상할 수 있어요. 흡수까지만 하고 세탁소에 이 카드를 보여 주세요.</p></div></div>
             <button type="button" class="btn btn-warn btn-lg" data-act="shop">${I.shop}세탁소에 보여주기</button>`
          : ""
      }

      <section class="sec">
        <div class="sec-head"><h2>${g.stop ? "지금 할 일 (여기까지만)" : "지금 할 일"}</h2><span class="prog-text" id="progText"></span></div>
        <div class="meter" aria-hidden="true"><span id="meterBar"></span></div>
        <p class="sub">한 단계씩 하고 눌러서 체크해요. 시간이 적힌 단계는 타이머를 쓸 수 있어요.</p>
        <div id="stepsBox">${stepsHTML(g.steps, { interactive: true, checks: draft.checks })}</div>
      </section>

      ${guideRestHTML(g, draft, { shopBtn: !g.stop })}

      <details class="fold">
        <summary>${I.camera}<span class="grow">${photo ? "처리 전 사진 남겨 둠" : "처리 전 사진 남기기 (선택)"}<small>전후 비교와 세탁소 카드에 써요</small></span>${I.chevD}</summary>
        <div class="fold-body">${photoPickHTML("photoIn2", photo ? "사진 바꾸기" : "사진 고르기", "사진은 내 폰에만 저장돼요", photo)}</div>
      </details>

      <div class="action-bar">
        <button type="button" class="btn btn-primary btn-lg" id="saveBtn">${g.stop ? "세탁소에 맡길게요 · 기록 남기기" : "해볼게요 · 기록 남기기"}</button>
        <a class="btn btn-ghost" href="#/pick">다른 얼룩 보기</a>
      </div>
    `;

    const paintProgress = () => {
      const done = draft.checks.filter(Boolean).length;
      const total = draft.checks.length;
      document.getElementById("progText").textContent = `${done} / ${total} 완료`;
      document.getElementById("meterBar").style.width = `${total ? (done / total) * 100 : 0}%`;
    };
    paintProgress();
    paintTimers();

    document.getElementById("stepsBox").addEventListener("click", (e) => {
      const tb = e.target.closest(".timer-btn");
      if (tb) {
        const key = tb.dataset.timer;
        const t = timers[key];
        if (t && !t.done) {
          delete timers[key];
          paintTimers();
          toast("타이머를 멈췄어요");
        } else startTimer(key, Number(tb.dataset.secs), tb.dataset.label);
        return;
      }
      const li = e.target.closest(".step.interactive");
      if (!li) return;
      const i = Number(li.dataset.i);
      draft.checks[i] = !draft.checks[i];
      saveDraft();
      li.classList.toggle("done", draft.checks[i]);
      const btn = li.querySelector(".step-check");
      if (btn) btn.setAttribute("aria-pressed", draft.checks[i] ? "true" : "false");
      paintProgress();
      if (draft.checks.every(Boolean)) toast("모든 단계를 마쳤어요! 결과를 기록하면 도감에 도장이 찍혀요");
    });

    app.querySelectorAll('[data-act="shop"]').forEach((b) => b.addEventListener("click", () => openShop(draft)));

    bindPhotoInput("photoIn2", (data) => {
      draft.photoBefore = data;
      saveDraft();
    });

    document.getElementById("saveBtn").addEventListener("click", () => {
      const rec = {
        id: Date.now().toString(36),
        createdAt: Date.now(),
        stainId: draft.stainId,
        fabric: draft.fabric,
        color: draft.color,
        time: draft.time,
        prior: draft.prior,
        photoBefore: draft.photoBefore || null,
        photoAfter: null,
        status: g.stop ? "skipped" : "pending",
        helpful: null,
        memo: ""
      };
      const recs = loadRecords();
      recs.unshift(rec);
      if (!saveRecords(recs)) {
        rec.photoBefore = null;
        if (!saveRecords(recs)) return toast("저장 공간이 부족해요. 내 기록에서 오래된 사진을 정리해 주세요.");
        toast("저장 공간이 부족해 사진은 빼고 저장했어요.");
      } else {
        toast(g.stop ? "기록했어요. 세탁소에 잘 맡기세요!" : "기록했어요. 해보고 결과를 남겨주세요!");
      }
      draft = null;
      saveDraft();
      go(`#/log/${rec.id}`);
    });
  }

  // ---------- 화면: 내 기록 / 도감 ----------
  function fmtSize(chars) {
    // localStorage 한도는 보통 문자 수 기준 약 5백만 자
    const mb = chars / (1024 * 1024);
    return mb >= 0.1 ? `${mb.toFixed(1)}MB` : `${Math.max(1, Math.round(chars / 1024))}KB`;
  }

  function viewLog() {
    const recs = loadRecords();
    const count = (st) => recs.filter((r) => r.status === st).length;
    const tab = ssGet(LOGTAB_KEY) === "dex" ? "dex" : "list";
    app.innerHTML = `
      <h1 class="display">내 기록</h1>
      <div class="stats">
        <div><b>${recs.length}</b><small>전체</small></div>
        <div class="s-solved"><b>${count("solved")}</b><small>해결</small></div>
        <div class="s-partial"><b>${count("partial")}</b><small>부분</small></div>
        <div class="s-failed"><b>${count("failed")}</b><small>실패</small></div>
      </div>
      <div class="tabs" role="tablist" aria-label="기록 보기 방식">
        <button type="button" role="tab" id="tab-list" aria-controls="panel" aria-selected="${tab === "list"}" data-tab="list">기록</button>
        <button type="button" role="tab" id="tab-dex" aria-controls="panel" aria-selected="${tab === "dex"}" data-tab="dex">얼룩 도감</button>
      </div>
      <div id="panel" role="tabpanel" aria-labelledby="tab-${tab}"></div>
    `;
    const panel = document.getElementById("panel");
    const renderTab = (t) => {
      ssSet(LOGTAB_KEY, t);
      app.querySelectorAll("[role=tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
      panel.setAttribute("aria-labelledby", `tab-${t}`);
      if (t === "dex") renderDex(panel, recs);
      else renderList(panel, recs);
    };
    app.querySelector(".tabs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-tab]");
      if (b) renderTab(b.dataset.tab);
    });
    app.querySelector(".tabs").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const next = ssGet(LOGTAB_KEY) === "dex" ? "list" : "dex";
      renderTab(next);
      document.getElementById(`tab-${next}`).focus();
    });
    renderTab(tab);
  }

  function renderList(panel, recs) {
    if (!recs.length) {
      panel.innerHTML = `<div class="empty-state">
          <img src="assets/empty-log.jpg" width="720" height="720" alt="깨끗한 수건이 놓인 빈 빨래 바구니 그림" loading="lazy">
          <h2>아직 기록이 없어요</h2>
          <p>얼룩을 해결하고 기록을 남기면 여기에 쌓여요.<br>해결한 얼룩은 도감에 도장이 찍혀요.</p>
          <a class="btn btn-primary" href="#/pick">얼룩 해결 시작</a>
        </div>`;
      return;
    }
    const raw = (function () {
      try {
        return localStorage.getItem(STORE_KEY) || "";
      } catch (e) {
        return "";
      }
    })();
    const quota = 5 * 1024 * 1024;
    const pct = Math.min(100, (raw.length / quota) * 100);
    const oldWithPhoto = recs.slice(10).filter((r) => r.photoBefore || r.photoAfter).length;

    panel.innerHTML = `
      <div class="log-list">${recs
        .map((r) => {
          const s = byId(STAINS, r.stainId) || { name: "알 수 없는 얼룩", icon: "❔", group: "생활" };
          const f = byId(FABRICS, r.fabric);
          const st = STATUS[r.status] ? r.status : "pending";
          return `<a class="card log-item" href="#/log/${encodeURIComponent(r.id)}">
            ${r.photoBefore ? `<img class="thumb" src="${r.photoBefore}" alt="" width="56" height="56" loading="lazy">` : icon(s)}
            <span class="meta"><b>${esc(s.name)}</b><small>${fmtDate(r.createdAt)}${f ? " · " + esc(f.label) : ""}</small></span>
            <span class="status st-${st}">${STATUS[st]}</span>
          </a>`;
        })
        .join("")}</div>

      <div class="card storage">
        <b>저장 공간</b>
        <div class="bar${pct > 70 ? " high" : ""}" aria-hidden="true"><span id="storeBar"></span></div>
        <p>기록과 사진이 약 ${fmtSize(raw.length)} 쓰고 있어요. 브라우저 저장 한도는 보통 5MB 안팎이에요.</p>
        ${
          oldWithPhoto
            ? `<button type="button" class="btn btn-ghost btn-sm" id="cleanBtn">${I.trash}오래된 기록 ${oldWithPhoto}개의 사진만 지우기</button>`
            : ""
        }
      </div>

      <div class="sec"><button type="button" class="btn btn-ghost" id="exportBtn">${I.share}기록 내보내기 (JSON, 사진 제외)</button></div>
    `;
    const bar = document.getElementById("storeBar");
    if (bar) requestAnimationFrame(() => (bar.style.width = `${Math.max(2, pct)}%`));

    const clean = document.getElementById("cleanBtn");
    if (clean)
      clean.addEventListener("click", () => {
        if (!confirm(`최근 10개를 뺀 오래된 기록 ${oldWithPhoto}개의 사진만 지울까요?\n기록 내용은 남고, 지운 사진은 되돌릴 수 없어요.`)) return;
        const list = loadRecords();
        list.slice(10).forEach((r) => {
          r.photoBefore = null;
          r.photoAfter = null;
        });
        if (!saveRecords(list)) return toast("정리하지 못했어요.");
        toast("오래된 사진을 정리했어요");
        viewLog();
      });

    document.getElementById("exportBtn").addEventListener("click", () => {
      const data = recs.map(({ photoBefore, photoAfter, ...rest }) => ({
        ...rest,
        stain: (byId(STAINS, rest.stainId) || {}).name,
        hasPhoto: !!(photoBefore || photoAfter)
      }));
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `aimom-records-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  }

  function renderDex(panel, recs) {
    const solvedBy = {};
    recs.forEach((r) => {
      if (r.status === "solved") solvedBy[r.stainId] = (solvedBy[r.stainId] || 0) + 1;
    });
    const seen = lsGet(STAMPS_KEY) || {};
    const got = STAINS.filter((s) => solvedBy[s.id]).length;
    panel.innerHTML = `
      <div class="dex-head"><b>${got} / ${STAINS.length}종 해결</b><span>'해결'로 기록하면 도장이 찍혀요</span></div>
      <div class="dex">${STAINS.map((s) => {
        const n = solvedBy[s.id] || 0;
        const isNew = n && !seen[s.id];
        return `<a class="dex-cell${n ? " got" : ""}" href="#/pick/${s.id}" aria-label="${esc(s.name)}${n ? `, ${n}번 해결` : ", 아직 해결 전"}">
          ${icon(s)}<span class="nm">${esc(shortName(s))}</span>
          ${n ? `<span class="stamp${isNew ? " new" : ""}" aria-hidden="true">${n > 1 ? `해결<br>×${n}` : "해결"}</span>` : ""}
        </a>`;
      }).join("")}</div>
      ${got ? "" : `<div class="box sky">${I.info}<p>아직 도장이 없어요. 얼룩을 해결하고 내 기록에서 '해결'을 고르면 첫 도장이 찍혀요.</p></div>`}
    `;
    const nextSeen = Object.assign({}, seen);
    Object.keys(solvedBy).forEach((id) => (nextSeen[id] = solvedBy[id]));
    lsSet(STAMPS_KEY, nextSeen);
  }

  // ---------- 화면: 기록 상세 ----------
  function viewRecord(id) {
    const recs = loadRecords();
    const rec = recs.find((r) => r.id === id);
    if (!rec || !canGuide(rec)) {
      if (rec) toast("이 기록은 열 수 없어요.");
      return go("#/log");
    }
    const g = buildGuide(rec);
    const st = STATUS[rec.status] ? rec.status : "pending";
    const statusBtns = ["solved", "partial", "failed", "skipped"]
      .map((k) => `<button type="button" data-st="${k}" class="${rec.status === k ? "on" : ""}" aria-pressed="${rec.status === k}">${STATUS[k]}</button>`)
      .join("");
    const helpBtns = [
      ["yes", "도움이 됐어요"],
      ["no", "별로였어요"]
    ]
      .map(([k, l]) => `<button type="button" data-help="${k}" class="${rec.helpful === k ? "on" : ""}" aria-pressed="${rec.helpful === k}">${l}</button>`)
      .join("");

    app.innerHTML = `
      <div class="rec-head"><span class="chip">${icon(g.stain, "sm")}${esc(g.stain.name)}</span><span class="status st-${st}" id="stBadge">${STATUS[st]}</span></div>
      <h1 class="display">어떻게 됐나요?</h1>
      <p class="sub">${fmtDate(rec.createdAt)}에 받은 안내예요.${rec.updatedAt ? ` · ${fmtDate(rec.updatedAt)} 수정` : ""}</p>

      <div class="card">
        <span class="field-label">결과<span class="field-hint">${rec.status === "pending" ? "하나를 골라 주세요" : ""}</span></span>
        <div class="seg four" id="stSeg" role="group" aria-label="결과">${statusBtns}</div>
        <span class="field-label">안내가 도움이 됐나요?</span>
        <div class="seg" id="helpSeg" role="group" aria-label="도움 여부">${helpBtns}</div>
        <span class="field-label">처리 후 사진 <span class="field-hint">선택</span></span>
        ${photoPickHTML("afterIn", rec.photoAfter ? "처리 후 사진 바꾸기" : "처리 후 사진 추가", "사진은 내 폰에만 저장돼요", rec.photoAfter)}
        <div id="thumbs"></div>
        <label class="field-label" for="memo">메모</label>
        <textarea id="memo" placeholder="몇 번 반복했는지, 뭘 썼는지 등">${esc(rec.memo)}</textarea>
        <button type="button" class="btn btn-primary" id="saveRec">저장</button>
      </div>

      <button type="button" class="btn btn-ghost" data-act="shop">${I.shop}세탁소에 보여주기</button>

      <details class="fold">
        <summary>${I.list}<span class="grow">받은 안내 다시 보기<small>${g.stop ? "집에서는 흡수까지만" : `지금 할 일 ${g.steps.length}단계`}</small></span>${I.chevD}</summary>
        <div class="fold-body">
          ${stepsHTML(g.steps, { interactive: false })}
          ${guideRestHTML(g, rec, { shopBtn: false })}
        </div>
      </details>

      <p><button type="button" class="link-btn danger" id="delRec">이 기록 삭제</button></p>
    `;

    const renderThumbs = () => {
      const box = document.getElementById("thumbs");
      if (rec.photoBefore && rec.photoAfter) {
        box.innerHTML = `<div class="compare" id="cmp">
            <img class="cmp-after" src="${rec.photoAfter}" alt="처리 후 사진" width="800" height="600" loading="lazy">
            <img class="cmp-before" src="${rec.photoBefore}" alt="처리 전 사진" width="800" height="600" loading="lazy">
            <span class="cmp-handle" aria-hidden="true"></span>
            <span class="cmp-tag l">처리 전</span><span class="cmp-tag r">처리 후</span>
            <input type="range" min="0" max="100" value="50" aria-label="처리 전후 비교 위치 (왼쪽 처리 전, 오른쪽 처리 후)">
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="cmpShare">${I.share}비교 이미지 저장·공유</button>`;
        const cmp = document.getElementById("cmp");
        const range = cmp.querySelector("input");
        range.addEventListener("input", () => cmp.style.setProperty("--pos", range.value + "%"));
        document.getElementById("cmpShare").addEventListener("click", () => shareCompare(rec, g.stain));
      } else {
        box.innerHTML =
          rec.photoBefore || rec.photoAfter
            ? `<div class="thumbs">${
                rec.photoBefore ? `<figure><img src="${rec.photoBefore}" alt="처리 전 사진" width="96" height="96" loading="lazy">처리 전</figure>` : ""
              }${rec.photoAfter ? `<figure><img src="${rec.photoAfter}" alt="처리 후 사진" width="96" height="96" loading="lazy">처리 후</figure>` : ""}</div>`
            : "";
      }
    };
    renderThumbs();

    const segToggle = (segId, attr, field) => {
      document.getElementById(segId).addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        rec[field] = b.dataset[attr];
        [...e.currentTarget.children].forEach((x) => {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-pressed", String(x === b));
        });
        if (field === "status") {
          const badge = document.getElementById("stBadge");
          badge.className = `status st-${rec.status}`;
          badge.textContent = STATUS[rec.status];
        }
      });
    };
    segToggle("stSeg", "st", "status");
    segToggle("helpSeg", "help", "helpful");

    bindPhotoInput("afterIn", (data) => {
      // 고른 즉시 기기에 저장한다 (저장 버튼을 안 누르고 나가도 사진이 남도록)
      const prev = rec.photoAfter;
      rec.photoAfter = data;
      rec.updatedAt = Date.now();
      if (!saveRecords(recs)) {
        rec.photoAfter = prev;
        toast("저장 공간이 부족해 사진을 저장하지 못했어요. 내 기록에서 오래된 사진을 정리해 주세요.");
        return false;
      }
      renderThumbs();
    });

    app.querySelector('[data-act="shop"]').addEventListener("click", () => openShop(rec));

    document.getElementById("saveRec").addEventListener("click", () => {
      rec.memo = document.getElementById("memo").value.slice(0, 1000);
      rec.updatedAt = Date.now();
      if (!saveRecords(recs)) return toast("저장 공간이 부족해요. 사진을 빼고 다시 시도해주세요.");
      if (rec.status === "pending") {
        const seg = document.getElementById("stSeg");
        seg.classList.remove("nudge");
        void seg.offsetWidth;
        seg.classList.add("nudge");
        seg.scrollIntoView({ block: "center", behavior: motionOK() ? "smooth" : "auto" });
        return toast("메모는 저장했어요. 결과도 골라 주시면 기록이 마무리돼요");
      }
      toast(rec.status === "solved" ? "저장했어요. 도감에 도장이 찍혔어요!" : "저장했어요");
      go("#/log");
    });

    document.getElementById("delRec").addEventListener("click", () => {
      if (!confirm("이 기록과 사진을 삭제할까요? 되돌릴 수 없어요.")) return;
      saveRecords(recs.filter((r) => r.id !== id));
      toast("기록을 삭제했어요");
      go("#/log");
    });
  }

  // 사용자가 누를 때만: 전후 사진을 기기 안에서 한 장으로 합쳐 저장하거나 공유
  function loadImg(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    });
  }
  async function shareCompare(rec, stain) {
    try {
      const [a, b] = await Promise.all([loadImg(rec.photoBefore), loadImg(rec.photoAfter)]);
      const H = 600;
      const wa = Math.round((a.width / a.height) * H);
      const wb = Math.round((b.width / b.height) * H);
      const pad = 16;
      const c = document.createElement("canvas");
      c.width = wa + wb + pad * 3;
      c.height = H + pad * 2 + 48;
      const x = c.getContext("2d");
      x.fillStyle = "#F6F3EE";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(a, pad, pad, wa, H);
      x.drawImage(b, pad * 2 + wa, pad, wb, H);
      x.fillStyle = "#23262B";
      x.font = "bold 26px 'Noto Sans KR', sans-serif";
      x.textBaseline = "middle";
      x.fillText("처리 전", pad, H + pad + 26);
      x.fillText("처리 후", pad * 2 + wa, H + pad + 26);
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
      if (!blob) throw new Error("no blob");
      const name = `aimom-${rec.stainId}-비교.jpg`;
      const file = typeof File === "function" ? new File([blob], name, { type: "image/jpeg" }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${stain.name} 얼룩 전후` });
        } catch (e) {
          /* 사용자가 공유를 취소함 */
        }
        return;
      }
      const a2 = document.createElement("a");
      a2.href = URL.createObjectURL(blob);
      a2.download = name;
      a2.click();
      setTimeout(() => URL.revokeObjectURL(a2.href), 1000);
      toast("비교 이미지를 기기에 저장했어요");
    } catch (e) {
      toast("비교 이미지를 만들지 못했어요");
    }
  }

  // ---------- 화면: 정보 ----------
  function viewAbout() {
    app.innerHTML = `
      <h1 class="display">AI Mom 얼룩 도우미</h1>
      <p class="sub">엄마처럼 차근차근 알려 주는 얼룩 도우미예요.</p>
      <div class="about-list stack">
        <div class="card"><h2>${I.list}어떻게 안내하나요?</h2>
          <p>사진을 AI로 분석하지 않아요. 얼룩 ${STAINS.length}종의 사례와 소재·색·처리 이력 규칙으로 안내를 만들어요. 고른 조건에 위험한 방법은 자동으로 빼고 이유를 보여 드려요.</p></div>
        <div class="card"><h2>${I.lock}사진과 기록은 내 폰에만</h2>
          <p>사진은 서버로 보내지 않아요. 크기를 줄여 다시 그리면서 위치 정보 같은 메타데이터를 지우고, 이 브라우저에만 저장해요. 회원가입도 없어요.</p></div>
        <div class="card"><h2>${I.alert}전문가 검토 전 초안</h2>
          <p>모든 사례는 일반 세탁 상식을 바탕으로 한 초안이고, 아직 세탁 전문가의 검토를 받지 않았어요. 옷이 상할 것 같으면 멈추고 세탁소에 맡기세요.</p></div>
        <div id="installSlot" data-where="about">${installHTML("about")}</div>
        <div class="card"><h2>${I.info}처음 안내 다시 보기</h2>
          <p>앱을 처음 열 때 나온 소개 화면을 다시 볼 수 있어요.</p>
          <button type="button" class="btn btn-ghost" id="replayOb">소개 다시 보기</button></div>
      </div>
      <p class="version">버전 ${VERSION} · 비용 0원 · 오프라인 지원</p>
    `;
    document.getElementById("replayOb").addEventListener("click", () => startIntro(true));
  }

  // ---------- 공통 클릭 (설치 등) ----------
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "install") runInstall();
    else if (b.dataset.act === "hideIos") {
      lsSet(IOS_HINT_KEY, Date.now());
      const slot = document.getElementById("installSlot");
      if (slot) slot.innerHTML = "";
    }
  });

  // ---------- 라우터 ----------
  const TITLES = {
    home: "얼룩 도우미",
    sos: "30초 응급처치",
    pick: "얼룩 고르기",
    q: "질문",
    result: "안내",
    log: "내 기록",
    about: "정보"
  };
  let lastRank = 0;
  function rankOf(parts) {
    switch (parts[0]) {
      case undefined:
        return 0;
      case "sos":
      case "about":
      case "pick":
        return 1;
      case "log":
        return parts[1] ? 2 : 1;
      case "q":
        return 2 + (Number(parts[1]) || 0);
      case "result":
        return 6;
      default:
        return 0;
    }
  }

  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  // 앱 안에서 몇 화면 들어왔는지 기억해서, 공유 링크로 바로 들어온 경우 뒤로 버튼이 앱 밖으로 나가지 않게 한다.
  let navDepth = 0;
  let replacing = false;
  function replaceHash(hash) {
    if (location.hash === hash) return route();
    replacing = true;
    location.replace(hash);
  }
  (function initDepth() {
    try {
      const st = history.state;
      if (st && typeof st.aimomDepth === "number") navDepth = st.aimomDepth;
      else history.replaceState(Object.assign({}, st, { aimomDepth: 0 }), "");
    } catch (e) {
      /* history API 제한 환경 */
    }
  })();
  function onHashChange() {
    try {
      const st = history.state;
      if (st && typeof st.aimomDepth === "number") navDepth = st.aimomDepth;
      else {
        if (!replacing) navDepth += 1;
        history.replaceState({ aimomDepth: navDepth }, "");
      }
    } catch (e) {
      /* history API 제한 환경 */
    }
    replacing = false;
    route();
  }

  function route() {
    closeOverlay(true);
    const h = location.hash.replace(/^#/, "") || "/";
    const parts = h.split("/").filter(Boolean).map((p) => {
      try {
        return decodeURIComponent(p);
      } catch (e) {
        return p;
      }
    });

    // #/pick/:stainId → 얼룩을 고른 채로 바로 질문 시작 (홈 칩, 공유 링크용)
    if (parts[0] === "pick" && parts[1]) {
      if (byId(STAINS, parts[1])) {
        startDraft(parts[1]);
        replaceHash("#/q/0");
      } else replaceHash("#/pick");
      return;
    }

    const rank = rankOf(parts);
    const dir = rank < lastRank ? "back" : "fwd";
    lastRank = rank;
    const view = parts[0] || "home";
    backBtn.hidden = parts.length === 0;
    document.body.dataset.view = view;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      if (a.dataset.nav === view) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = `${TITLES[view] || TITLES.home} · AI Mom`;

    if (parts[0] === "pick") viewPick();
    else if (parts[0] === "sos") viewSos();
    else if (parts[0] === "about") viewAbout();
    else if (parts[0] === "q") viewQuestion(Number(parts[1]) || 0);
    else if (parts[0] === "result") viewResult();
    else if (parts[0] === "log" && parts[1]) viewRecord(parts[1]);
    else if (parts[0] === "log") viewLog();
    else viewHome();

    if (motionOK()) {
      app.classList.remove("enter-fwd", "enter-back");
      void app.offsetWidth;
      app.classList.add(`enter-${dir}`);
    }
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }

  backBtn.innerHTML = I.back;
  document.getElementById("navLog").innerHTML = I.book;
  document.getElementById("navAbout").innerHTML = I.info;
  document.getElementById("brandLogo").innerHTML = LOGO;

  backBtn.addEventListener("click", () => {
    if (navDepth > 0) history.back();
    else go("#/");
  });
  window.addEventListener("hashchange", onHashChange);
  route();
  startIntro(false);
})();
