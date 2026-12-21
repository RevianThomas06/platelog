(() => {
  "use strict";
  const P = PlateLog,
    $ = (id) => document.getElementById(id),
    key = "platelog.demo.v1";
  const mk = (t, s, c) => {
    const x = document.createElement(t);
    if (s != null) x.textContent = s;
    if (c) x.className = c;
    return x;
  };
  let items = P.demo(),
    which = "Recent events",
    method = "manual",
    guess = "",
    imageReady = true,
    storage = true;
  try {
    let raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(items));
    } else {
      const a = JSON.parse(raw);
      if (Array.isArray(a) && a.length <= 1000) items = a.map(P.validate);
      else storage = false;
    }
  } catch (e) {
    storage = false;
  }
  const say = (id, s, warn = false) => {
    $(id).textContent = s;
    $(id).dataset.tone = warn ? "warn" : "good";
  };
  function save(next) {
    if (storage) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch (e) {
        throw Error(
          "Browser storage is full or unavailable. No event was saved.",
        );
      }
    }
    items = next;
    render();
  }
  const raw = document.createElement("canvas");
  raw.width = 720;
  raw.height = 210;
  const rc = raw.getContext("2d", { willReadFrequently: true }),
    sc = $("image").getContext("2d");
  const W = raw.width,
    H = raw.height;
  function sample(hard) {
    setImageLabel(hard ? "Glare sample" : "Clear sample");
    rc.fillStyle = "#182739";
    rc.fillRect(0, 0, W, H);
    rc.fillStyle = "#ffda67";
    rc.fillRect(26, 16, 668, 178);
    rc.textAlign = "center";
    rc.textBaseline = "middle";
    rc.font = "800 88px Arial";
    rc.fillStyle = "#142332";
    const str = hard ? "ZZ09PQ8052" : "ZZ08LM4826";
    [...str].forEach((c, i) => rc.fillText(c, 76 + 63 * i, 107));
    if (hard) {
      rc.fillStyle = "#ffda67";
      rc.fillRect(262, 63, 95, 89);
      rc.globalAlpha = 0.55;
      rc.fillStyle = "#fff7ca";
      rc.fillRect(430, 47, 92, 109);
      rc.globalAlpha = 1;
    }
    $("side").value = 5;
    $("top").value = 22;
    $("bottom").value = 22;
    clearGuess();
    imageReady = true;
    paint();
  }
  function clearGuess() {
    guess = "";
    method = "manual";
    $("plate").value = "";
    say("ocr", "Image ready. Select Read plate to review the result.");
  }
  function crop() {
    const x = Math.round((W * Number($("side").value)) / 100),
      y = Math.round((H * Number($("top").value)) / 100);
    return [
      x,
      y,
      W - x * 2,
      H - y - Math.round((H * Number($("bottom").value)) / 100),
    ];
  }
  function paint() {
    sc.drawImage(raw, 0, 0);
    const [x, y, w, h] = crop();
    if (h >= 12 && $("crop").open) {
      sc.strokeStyle = "#0450eb";
      sc.lineWidth = 2;
      sc.setLineDash([9, 6]);
      sc.strokeRect(x, y, w, h);
      sc.setLineDash([]);
    }
  }
  function mask(dat, w, h) {
    const gray = new Uint8Array(w * h),
      bins = new Uint32Array(256);
    for (let i = 0; i < gray.length; i++) {
      const k = i * 4,
        v = (dat[k] * 77 + dat[k + 1] * 150 + dat[k + 2] * 29) >> 8;
      gray[i] = v;
      bins[v]++;
    }
    let num = gray.length,
      all = 0,
      sum = 0,
      count = 0,
      best = -1,
      cut = 128;
    for (let i = 0; i < 256; i++) all += bins[i] * i;
    for (let i = 0; i < 256; i++) {
      count += bins[i];
      sum += bins[i] * i;
      if (!count || count === num) continue;
      const d = sum / count - (all - sum) / (num - count),
        score = count * (num - count) * d * d;
      if (score > best) {
        best = score;
        cut = i;
      }
    }
    return gray.map((v) => (v <= cut ? 1 : 0));
  }
  const templates = {};
  function build() {
    const cn = document.createElement("canvas");
    cn.width = 160;
    cn.height = 130;
    const ctx = cn.getContext("2d", { willReadFrequently: true });
    for (const ch of P.chars) {
      templates[ch] = [];
      for (const f of [
        "800 88px Arial",
        "700 88px Arial",
        "700 88px monospace",
      ]) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 160, 130);
        ctx.fillStyle = "#000";
        ctx.font = f;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(ch, 80, 65);
        const m = mask(ctx.getImageData(0, 0, 160, 130).data, 160, 130),
          b = P.bounds(m, 160, 130);
        if (b) templates[ch].push(P.shape(m, 160, b));
      }
    }
  }
  function read() {
    if (!imageReady) return;
    if (!Object.keys(templates).length) build();
    const [x, y, w, h] = crop();
    if (w < 20 || h < 22) {
      say(
        "ocr",
        "The crop is too small. Open Adjust crop and include the whole plate.",
        true,
      );
      return;
    }
    const bits = mask(rc.getImageData(x, y, w, h).data, w, h),
      r = P.recognize(bits, w, h, templates);
    if (!r.text || r.score < 74 || r.margin < 0.035 || !P.isDemo(r.text)) {
      guess = "";
      method = "manual";
      $("plate").value = "";
      say(
        "ocr",
        "Needs manual review. The reader couldn't reliably identify a fictional plate. Adjust the crop, retake the test photo, or type the confirmed plate.",
        true,
      );
      return;
    }
    guess = r.text;
    method = "ocr";
    $("plate").value = P.shown(guess);
    say(
      "ocr",
      "Suggested: " +
        P.shown(guess) +
        " · Shape match " +
        r.score +
        "%. Confirm every character before logging.",
    );
  }
  function loadPhoto(f) {
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > 12 * 1024 * 1024) {
      say("ocr", "Choose an image under 12 MB.", true);
      return;
    }
    const u = URL.createObjectURL(f),
      img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(W / img.width, H / img.height),
          w = img.width * scale,
          h = img.height * scale;
        rc.fillStyle = "#fafafa";
        rc.fillRect(0, 0, W, H);
        rc.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
        $("side").value = 5;
        $("top").value = 5;
        $("bottom").value = 5;
        imageReady = true;
        setImageLabel("Uploaded image");
        clearGuess();
        paint();
        $("crop").open = true;
      } finally {
        URL.revokeObjectURL(u);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      say("ocr", "This image couldn't be opened. Try a JPEG or PNG.", true);
    };
    img.src = u;
  }
  const paths = {
    desk: "M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z",
    flag: "M5 21V4Q9 2 13 4T21 4V15Q17 17 13 15T5 15",
    log: "M3 5h18v14H3zM3 10h18M9 10v9M3 14.5h18",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 118 0v3M12 14v3",
    export: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    reset: "M3 10a9 9 0 119 11 9 9 0 01-8-5M3 4v6h6",
    calendar: "M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h2M13 14h2M7 17h2",
    upload: "M12 15V3M7 8l5-5 5 5M4 15v5h16v-5",
    scan: "M4 9V4H9M15 4H20V9M4 15V20H9M15 20H20V15M2 12h20",
    arrow: "M3 12h17M14 6l6 6-6 6",
    plus: "M12 5v14M5 12h14",
    search: "M17 17l5 5M18 11a7 7 0 11-14 0 7 7 0 0114 0",
    car: "M4 11l2-6h12l2 6M3 11h18v7H3zM5 18v2M19 18v2M7 14h1M16 14h1",
    check: "M21 12a9 9 0 11-18 0 9 9 0 0118 0M8 12l3 3 5-6",
    clock: "M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 7v5l3 2",
    alert: "M12 3L2 21H22ZM12 10v4M12 17v.3",
    entry: "M5 5l14 14M6 19h13V6",
    exit: "M5 19L19 5M6 5h13v13",
  };
  function paintIcon(node, type) {
    node.setAttribute("aria-hidden", "true");
    node.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      paths[type] +
      '"/></svg>';
    return node;
  }
  const icon = (t) => paintIcon(mk("i"), t);
  document
    .querySelectorAll("[data-i]")
    .forEach((el) => paintIcon(el, el.dataset.i));
  let page = 0,
    panel = "desk";
  const perPage = 10;
  function setImageLabel(label) {
    $("feed").textContent = label;
    for (const id of ["clean", "difficult"])
      $(id).setAttribute("aria-pressed", String($(id).textContent === label));
  }
  function human(t, full = false) {
    const d = new Date(t);
    const h = d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return full || d.toDateString() !== new Date().toDateString()
      ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) +
          " · " +
          h
      : h;
  }
  function duration(v) {
    if (v === null) return "—";
    const m = Math.round(v);
    return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + (m % 60) + "m";
  }
  function grid(headers, rows) {
    if (!rows.length)
      return mk(
        "p",
        "No matching visits. Try a different plate or gate.",
        "empty",
      );
    const wrap = mk("div", null, "tablebox"),
      t = mk("table"),
      thead = mk("thead"),
      tr = mk("tr"),
      body = mk("tbody");
    headers.forEach((x) => {
      const th = mk("th", x);
      th.scope = "col";
      tr.append(th);
    });
    thead.append(tr);
    for (const row of rows) {
      const tr = mk("tr");
      row.forEach((x, i) => {
        const td = mk("td", null, i === 0 ? "id" : null);
        td.dataset.label = headers[i];
        if (x === "ENTRY" || x === "EXIT") {
          const sign = mk("span", null, "mark " + x.toLowerCase());
          sign.append(icon(x.toLowerCase()), x === "ENTRY" ? "Entry" : "Exit");
          td.append(sign);
        } else td.textContent = x;
        tr.append(td);
      });
      body.append(tr);
    }
    t.append(thead, body);
    wrap.append(t);
    return wrap;
  }
  function show(tab, plate = "") {
    panel = tab;
    document.querySelectorAll("[data-panel]").forEach((b) => {
      const active = b.dataset.panel === panel;
      $(b.dataset.panel).hidden = !active;
      if (active) {
        b.setAttribute("aria-current", "page");
        $("crumb").textContent = $("deskTitle").textContent = b.dataset.title;
      } else b.removeAttribute("aria-current");
    });
    if (panel === "visits") {
      $("filter").value = plate;
      $("gateFilter").value = "";
      which = "Recent events";
      page = 0;
    }
    document.title = $("deskTitle").textContent + " · PlateLog";
    render();
    window.scrollTo(0, 0);
    $("deskTitle").focus({ preventScroll: true });
  }
  function inspect(p) {
    const b = mk("button", null, "link");
    b.setAttribute("aria-label", "Inspect " + P.shown(p));
    b.append(icon("arrow"));
    b.onclick = () => show("visits", p);
    return b;
  }
  function issue(e, full) {
    const box = mk("article", null, "issue"),
      content = mk("div");
    content.append(
      mk("h3", e.type),
      mk("p", P.shown(e.plate) + " · " + e.gate, "id"),
    );
    if (full) content.append(mk("p", e.details, "muted"));
    box.append(
      icon(e.type.startsWith("Long") ? "clock" : "alert"),
      content,
      inspect(e.plate),
    );
    return box;
  }
  const labels = [
    "Recent events",
    "Inside now",
    "Completed visits",
    "Review stays",
  ];
  for (const label of labels) {
    const b = mk("button", label);
    b.onclick = () => {
      which = label;
      page = 0;
      render();
    };
    $("tabs").append(b);
  }
  function visitLog(result, now, recent) {
    const filter = P.plate($("filter").value),
      gate = $("gateFilter").value;
    const matches = (e) =>
      e.plate.includes(filter) && (!gate || gate === e.gate);
    for (const b of $("tabs").children)
      b.setAttribute("aria-pressed", String(b.textContent === which));
    let rows, headers;
    if (which === "Review stays" || which === "Inside now") {
      headers = ["Plate", "Entry gate", "Entered", "Open for"];
      rows = (
        which === "Review stays" ? result.flagged : [...result.parked.values()]
      )
        .filter(matches)
        .map((e) => [
          P.shown(e.plate),
          e.gate,
          human(e.time, true),
          duration((now - e.time) / 60000),
        ]);
    } else if (which === "Completed visits") {
      headers = ["Plate", "Entry", "Exit", "Duration"];
      rows = result.sessions
        .filter((s) => matches(s.entry) || matches(s.exit))
        .reverse()
        .map((e) => [
          P.shown(e.plate),
          e.entry.gate + " · " + human(e.entry.time, true),
          e.exit.gate + " · " + human(e.exit.time, true),
          duration(e.mins),
        ]);
    } else {
      headers = ["Plate", "Direction", "Gate", "Time", "Source"];
      rows = recent
        .filter(matches)
        .map((e) => [
          P.shown(e.plate),
          e.direction,
          e.gate,
          human(e.time, true),
          e.method === "ocr" ? "Confirmed OCR" : "Manual",
        ]);
    }
    const pages = Math.max(1, Math.ceil(rows.length / perPage));
    page = Math.min(Math.max(0, page), pages - 1);
    $("total").textContent =
      rows.length + (rows.length === 1 ? " record" : " records");
    $("page").textContent = "Page " + (page + 1) + " of " + pages;
    $("prev").disabled = page === 0;
    $("next").disabled = page === pages - 1;
    $("body").replaceChildren(
      grid(headers, rows.slice(page * perPage, (page + 1) * perPage)),
    );
  }
  function render() {
    const now = Date.now(),
      hours = Number($("limit").value),
      result = P.reviewQueue(items, now, hours);
    $("date").textContent = new Date(now).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    $("count").textContent = result.exceptions.length;
    $("store").textContent = storage ? "Browser storage" : "Session only";
    $("kpis").replaceChildren();
    for (const [l, v, pic] of [
      ["Inside now", result.parked.size, "car"],
      ["Completed visits", result.sessions.length, "check"],
      ["Median stay", duration(result.median), "clock"],
      ["Exceptions", result.exceptions.length, "alert"],
    ]) {
      const el = mk("div", null, "kpi");
      el.append(mk("span", l), icon(pic), mk("b", v));
      $("kpis").append(el);
    }
    const recent = [...items].sort((a, b) => b.time - a.time),
      issues = result.exceptions.slice().sort((a, b) => a.time - b.time);
    if (panel === "desk") {
      $("activity").replaceChildren(
        grid(
          ["Plate", "Event", "Gate", "Time"],
          recent
            .slice(0, 6)
            .map((e) => [P.shown(e.plate), e.direction, e.gate, human(e.time)]),
        ),
      );
      $("alerts").replaceChildren(
        ...(issues.length
          ? issues.slice(0, 3).map((e) => issue(e, false))
          : [mk("p", "No exceptions to review.", "empty")]),
      );
    } else if (panel === "visits") visitLog(result, now, recent);
    else {
      const l = result.flagged.length;
      $("queueStatus").textContent =
        l +
        (l === 1 ? " stay has" : " stays have") +
        " reached the " +
        hours +
        "-hour mark. Check the event history before treating a stay as a missed exit.";
      const max = Math.max(1, ...result.flagged.map((e) => now - e.time));
      $("age").replaceChildren(
        ...result.flagged.map((e) => {
          const row = mk("div", null, "flagged"),
            bar = mk("progress");
          bar.max = max;
          bar.value = now - e.time;
          bar.setAttribute(
            "aria-label",
            "Stay relative to the longest open visit",
          );
          const btn = inspect(e.plate);
          btn.prepend("History");
          row.append(
            mk("span", P.shown(e.plate), "id"),
            mk("span", e.gate),
            bar,
            mk("b", duration((now - e.time) / 60000)),
            btn,
          );
          return row;
        }),
      );
      $("issues").replaceChildren(
        ...(issues.length
          ? issues.map((e) => issue(e, true))
          : [mk("p", "No exceptions to review.", "empty")]),
      );
    }
  }
  document
    .querySelectorAll("[data-panel]")
    .forEach((b) => (b.onclick = () => show(b.dataset.panel)));
  $("queueLink").onclick = () => show("review");
  $("viewAll").onclick = () => show("visits");
  $("prev").onclick = () => {
    page--;
    render();
  };
  $("next").onclick = () => {
    page++;
    render();
  };
  $("gateFilter").onchange = () => {
    page = 0;
    render();
  };
  $("limit").onchange = render;
  $("upload").onclick = () => $("photo").click();
  $("crop").ontoggle = paint;
  setInterval(() => {
    if (
      !document.hidden &&
      !document.activeElement?.closest("#issues,#alerts,#age")
    )
      render();
  }, 60000);
  $("clean").onclick = () => sample(false);
  $("difficult").onclick = () => {
    sample(true);
    say(
      "ocr",
      "Glare sample loaded. Try Read plate and see how it handles missing characters.",
    );
  };
  $("read").onclick = read;
  $("photo").onchange = (e) => {
    loadPhoto(e.target.files?.[0]);
    e.target.value = "";
  };
  $("filter").oninput = () => {
    page = 0;
    render();
  };
  for (const id of ["side", "top", "bottom"])
    $(id).oninput = () => {
      clearGuess();
      paint();
    };
  $("add").onsubmit = (e) => {
    e.preventDefault();
    try {
      const v = P.plate($("plate").value),
        r = P.register(items, {
          plate: v,
          gate: $("gate").value,
          direction: $("direction").value,
          time: Date.now(),
          method: method === "ocr" && v === guess ? "ocr" : "manual",
        });
      if (r.duplicate) {
        say(
          "post",
          "Duplicate ignored: same plate, checkpoint and direction within 90 seconds.",
          true,
        );
        return;
      }
      save(r.items);
      say(
        "post",
        "Event recorded for " +
          P.shown(v) +
          (storage ? "." : " in this session only; export it before closing."),
      );
    } catch (err) {
      say("post", err.message, true);
    }
  };
  $("csv").onclick = () => {
    const url = URL.createObjectURL(
      new Blob([P.csv(items)], { type: "text/csv" }),
    );
    const a = mk("a");
    a.href = url;
    a.download = "platelog-demo.csv";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1700);
  };
  $("reset").onclick = () => {
    if (
      !window.confirm(
        "Replace this browser’s event log with fictional demo records?",
      )
    )
      return;
    try {
      save(P.demo());
      $("limit").value = "6";
      show("desk");
      sample(false);
      say("post", "Fictional demo restored.");
      render();
    } catch (e) {
      say("post", e.message, true);
    }
  };
  sample(false);
  render();
})();
