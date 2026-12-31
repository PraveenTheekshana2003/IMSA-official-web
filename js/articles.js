import * as F from "./fb.js";
import SAMPLES from "./samples.js";

const $ = s => document.querySelector(s), page = document.body.dataset.page;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = ms => new Date(ms).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
const cssUrl = u => encodeURI(u).replace(/['()]/g, c => "%" + c.charCodeAt(0).toString(16));
const CATS = ["Algebra", "Calculus", "Statistics", "Probability", "Geometry", "Trigonometry", "Industrial Maths", "Other"];
const math = el => window.renderMathInElement && renderMathInElement(el, {
  delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
  throwOnError: false
});
const body = t => String(t || "").split("\n").map(l => {
  const m = l.match(/^img:\s*(https?:\/\/\S+)/i);
  return m ? `<img src="${esc(m[1])}" alt="">` : l.startsWith("## ") ? `<h3>${esc(l.slice(3))}</h3>` : l.trim() ? `<p>${esc(l)}</p>` : "";
}).join("");
const card = a => `
  <a class="card-a" href="article.html?id=${a.id}">
    <div class="cover" ${a.image ? `style="background-image:url('${cssUrl(a.image)}')"` : ""}>${a.image ? "" : "∑"}</div>
    <div class="cb">
      <span class="tag">${esc(a.category || "Other")}</span>
      <h3>${esc(a.title)}</h3>
      <p>${esc(a.excerpt)}</p>
      <div class="meta">by ${esc(a.authorName || "Member")} · ${fmt(a.ms)} · 👍 ${(a.likes || []).length} 👎 ${(a.dislikes || []).length}</div>
    </div>
  </a>`;
const fail = (el, e) => el.innerHTML = `<div class="notice">Something went wrong: ${esc(e.code || e.message)}</div>`;

const guestId = () => {
  let id = localStorage.getItem("ms_guest_id");
  if (!id) {
    id = "guest_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("ms_guest_id", id);
  }
  return id;
};

/* ---------------- Articles list ---------------- */
if (page === "list") {
  let all = [], cat = "All";
  const chips = $("#chips");
  const draw = () => {
    const q = ($("#q")?.value || "").toLowerCase();
    const l = all.filter(a => (cat === "All" || a.category === cat) && (a.title + " " + (a.excerpt || "")).toLowerCase().includes(q));
    $("#grid").innerHTML = l.length ? l.map(card).join("") : '<p class="muted">No articles found. Be the first to write one!</p>';
    math($("#grid"));
  };
  if (chips) {
    chips.innerHTML = ["All", ...CATS].map(c => `<button class="chip ${c === "All" ? "on" : ""}">${c}</button>`).join("");
    chips.onclick = e => {
      if (!e.target.classList.contains("chip")) return;
      cat = e.target.textContent;
      chips.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === e.target));
      draw();
    };
  }
  if ($("#q")) $("#q").oninput = draw;
  F.ready
    .then(() => F.approved())
    .then(a => { all = a.length ? a : SAMPLES.map((s, idx) => ({ id: "sample-" + idx, ...s, authorName: "IMSA", ms: Date.now() - idx * 86400000, likes: [], dislikes: [], status: "approved" })); draw(); })
    .catch(() => { all = SAMPLES.map((s, idx) => ({ id: "sample-" + idx, ...s, authorName: "IMSA", ms: Date.now() - idx * 86400000, likes: [], dislikes: [], status: "approved" })); draw(); });
}

/* ---------------- Single article ---------------- */
if (page === "view") {
  const id = new URLSearchParams(location.search).get("id");
  let a = null, unsub = null;
  const actor = guestId();
  const localRx = JSON.parse(localStorage.getItem("ms_local_rx") || "{}");

  const render = () => {
    const rxEntry = localRx[id] || { likes: 0, dislikes: 0, mine: null };
    const likeCount = (a.likes || []).length + rxEntry.likes;
    const dislikeCount = (a.dislikes || []).length + rxEntry.dislikes;

    $("#art").innerHTML = `
      <span class="tag">${esc(a.category || "Other")}</span>
      <h1>${esc(a.title)}</h1>
      <div class="meta">by ${esc(a.authorName || "Member")} · ${fmt(a.ms)}</div>
      ${a.image ? `<img class="hero-img" src="${esc(a.image)}" alt="">` : ""}
      <div class="content">${body(a.content)}</div>
      <div class="react">
        <button id="bl" class="${rxEntry.mine === "like" ? "on" : ""}">👍 ${likeCount}</button>
        <button id="bd" class="${rxEntry.mine === "dislike" ? "on" : ""}">👎 ${dislikeCount}</button>
      </div>`;
    math($("#art"));

    const toggleRx = type => () => {
      const cur = localRx[id] || { likes: 0, dislikes: 0, mine: null };
      if (cur.mine === type) {
        cur[type === "like" ? "likes" : "dislikes"] = Math.max(0, cur[type === "like" ? "likes" : "dislikes"] - 1);
        cur.mine = null;
      } else {
        if (cur.mine === "like") cur.likes = Math.max(0, cur.likes - 1);
        if (cur.mine === "dislike") cur.dislikes = Math.max(0, cur.dislikes - 1);
        cur[type === "like" ? "likes" : "dislikes"] += 1;
        cur.mine = type;
      }
      localRx[id] = cur;
      localStorage.setItem("ms_local_rx", JSON.stringify(localRx));
      render();
    };
    $("#bl").onclick = toggleRx("like");
    $("#bd").onclick = toggleRx("dislike");

    if ($("#cmBox")) $("#cmBox").hidden = false;
    if ($("#cmB")) $("#cmB").onclick = async () => {
      const t = $("#cmT").value.trim();
      if (!t) return;
      try {
        await F.addComment(id, t);
        $("#cmT").value = "";
      } catch (e) {
        const list = JSON.parse(localStorage.getItem("ms_cm_" + id) || "[]");
        list.push({ id: Date.now(), authorName: actor, text: t, ms: Date.now() });
        localStorage.setItem("ms_cm_" + id, JSON.stringify(list));
        $("#cmT").value = "";
        renderLocalComments();
      }
    };

    const renderLocalComments = () => {
      const list = JSON.parse(localStorage.getItem("ms_cm_" + id) || "[]");
      if ($("#cmN")) $("#cmN").textContent = `(${list.length})`;
      if ($("#cmList")) {
        $("#cmList").innerHTML = list.map(c => `
          <div class="cm">
            <div class="meta"><b>${esc(c.authorName)}</b> · ${fmt(c.ms)}</div>
            ${esc(c.text)}
          </div>`).join("") || '<p class="muted">No comments yet.</p>';
      }
    };

    if (!unsub) {
      unsub = F.watchComments(id, cs => {
        if (!cs.length) return renderLocalComments();
        if ($("#cmN")) $("#cmN").textContent = `(${cs.length})`;
        if ($("#cmList")) {
          $("#cmList").innerHTML = cs.map(c => `
            <div class="cm">
              <div class="meta"><b>${esc(c.authorName)}</b> · ${fmt(c.ms)}</div>
              ${esc(c.text)}
            </div>`).join("");
        }
      });
    }
  };

  F.ready.then(async () => {
    try { a = await F.getArticle(id); } catch (e) { a = null; }
    if (!a && id?.startsWith("sample-")) {
      const s = SAMPLES[Number(id.split("-")[1])];
      if (s) a = { id, ...s, authorName: "IMSA", ms: Date.now(), likes: [], dislikes: [], status: "approved" };
    }
    if (!a) return $("#art").innerHTML = '<div class="notice">Article not found.</div>';
    render();
  });
}

/* ---------------- Write / My articles (open access) ---------------- */
if (page === "write") {
  let editId = null;
  if ($("#wc")) $("#wc").innerHTML = CATS.map(c => `<option>${c}</option>`).join("");
  const pv = () => {
    if ($("#pv") && $("#wb")) {
      $("#pv").innerHTML = body($("#wb").value);
      math($("#pv"));
    }
  };
  if ($("#wb")) $("#wb").oninput = pv;

  const reset = () => {
    editId = null;
    ["#wt", "#wi", "#wb"].forEach(s => { if ($(s)) $(s).value = ""; });
    if ($("#ws")) $("#ws").textContent = "Publish article";
    pv();
  };

  const loadLocal = () => JSON.parse(localStorage.getItem("ms_open_articles") || "[]");
  const saveLocal = items => localStorage.setItem("ms_open_articles", JSON.stringify(items));

  const loadMine = async () => {
    const items = loadLocal();
    if ($("#mine")) {
      $("#mine").innerHTML = items.map(a => `
        <div class="row-i">
          <div>
            <a href="article.html?id=${encodeURIComponent(a.id)}">${esc(a.title)}</a>
            <span class="badge approved">published</span>
            <div class="meta">${fmt(a.ms)} · ${esc(a.category)}</div>
          </div>
          <div class="acts">
            <button class="ar-btn ghost" data-e="${a.id}">Edit</button>
            <button class="ar-btn red" data-d="${a.id}">Delete</button>
          </div>
        </div>`).join("") || '<p class="muted">No articles published yet.</p>';

      $("#mine").querySelectorAll("[data-e]").forEach(b => b.onclick = () => {
        const a = items.find(x => String(x.id) === String(b.dataset.e));
        if (!a) return;
        editId = a.id;
        $("#wt").value = a.title;
        $("#wc").value = a.category;
        $("#wi").value = a.image || "";
        $("#wb").value = a.content;
        $("#ws").textContent = "Save changes";
        pv();
        scrollTo({ top: 0, behavior: "smooth" });
      });

      $("#mine").querySelectorAll("[data-d]").forEach(b => b.onclick = () => {
        if (!confirm("Delete this article?")) return;
        saveLocal(items.filter(x => String(x.id) !== String(b.dataset.d)));
        loadMine();
      });
    }
  };

  if ($("#wBox")) $("#wBox").hidden = false;
  if ($("#mineBox")) $("#mineBox").hidden = false;
  if ($("#ws")) $("#ws").textContent = "Publish article";
  loadMine();

  if ($("#ws")) $("#ws").onclick = async () => {
    const d = {
      title: $("#wt").value.trim(),
      category: $("#wc").value,
      image: $("#wi").value.trim(),
      content: $("#wb").value.trim()
    };
    if (!d.title || !d.content) return alert("Title and content are required.");
    const items = loadLocal();
    const record = {
      id: editId || ("local-" + Date.now()),
      ...d,
      excerpt: d.content.replace(/\$[^$]*\$/g, " ").replace(/^img:.*$/gim, "").replace(/\s+/g, " ").slice(0, 140),
      authorName: "IMSA Reader",
      ms: Date.now(),
      status: "approved",
      likes: [],
      dislikes: []
    };
    const next = editId ? items.map(x => x.id === editId ? record : x) : [record, ...items];
    saveLocal(next);
    try {
      await F.createArticle(d);
    } catch (_) {}
    alert("Article saved!");
    reset();
    loadMine();
  };
}

/* ---------------- Admin (open access) ---------------- */
if (page === "admin") {
  const row = (a, acts, open) => `
    <div class="row-i">
      <div>
        <a href="article.html?id=${a.id}">${esc(a.title)}</a>
        <div class="meta">by ${esc(a.authorName || "Member")} · ${esc(a.category || "Other")} · ${fmt(a.ms)}</div>
      </div>
      <div class="acts">${acts}</div>
      <details class="full" ${open ? "open" : ""}>
        <summary>👁 Full article</summary>
        ${a.image ? `<img class="hero-img" src="${esc(a.image)}" alt="">` : ""}
        <div class="content">${body(a.content)}</div>
      </details>
    </div>`;

  const load = async () => {
    try {
      const [p, ap, m] = await Promise.all([
        F.pending().catch(() => []),
        F.approved().catch(() => []),
        F.messages().catch(() => [])
      ]);
      $("#pend").innerHTML = p.map(a => row(a, `<button class="ar-btn green" data-s="approved" data-id="${a.id}">Approve</button><button class="ar-btn red" data-s="rejected" data-id="${a.id}">Reject</button>`, true)).join("") || '<p class="muted">No articles waiting for approval.</p>';
      $("#appr").innerHTML = ap.map(a => row(a, `<button class="ar-btn red" data-x="${a.id}">Delete</button>`, false)).join("") || '<p class="muted">Nothing published yet.</p>';
      $("#msgs").innerHTML = m.map(x => `<div class="row-i"><div><b>${esc(x.name)}</b> &lt;${esc(x.email)}&gt;<div class="meta">${fmt(x.ms)}</div><p>${esc(x.message)}</p></div></div>`).join("") || '<p class="muted">No messages.</p>';
      math($("#pend"));
      math($("#appr"));

      document.querySelectorAll("[data-s]").forEach(b => b.onclick = async () => {
        let reason = "";
        if (b.dataset.s === "rejected") {
          reason = (prompt("Reason for rejecting this article:") || "").trim();
          if (!reason) return alert("A reason is required to reject.");
        }
        try { await F.setStatus(b.dataset.id, b.dataset.s, reason); load(); } catch (e) { alert(e.code || e.message); }
      });
      document.querySelectorAll("[data-x]").forEach(b => b.onclick = async () => {
        if (!confirm("Delete this article?")) return;
        try { await F.del(b.dataset.x); load(); } catch (e) { alert(e.code || e.message); }
      });
    } catch (e) {
      fail($("#pend"), e);
    }
  };

  if ($("#aBox")) $("#aBox").hidden = false;
  load();
  if ($("#seed")) {
    $("#seed").onclick = async () => {
      if (!confirm("Add 6 sample articles (published immediately)?")) return;
      $("#seed").disabled = true;
      try {
        for (const s of SAMPLES) {
          const r = await F.createArticle(s);
          await F.setStatus(r.id, "approved");
        }
        alert("Sample articles added!");
        load();
      } catch (e) {
        alert("Failed: " + (e.code || e.message));
      }
      $("#seed").disabled = false;
    };
  }
}