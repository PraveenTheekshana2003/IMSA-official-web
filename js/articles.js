import * as F from "./fb.js";
import SAMPLES from "./samples.js";

const $ = (s) => document.querySelector(s);
const page = document.body.dataset.page;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));
const fmt = (ms) => new Date(ms).toLocaleDateString(undefined, {
  year: "numeric", month: "short", day: "numeric"
});
const isSafeImgSrc = (u) => /^(https?:\/\/|data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,)/i.test(String(u || "").trim());
const cssUrl = (u) => encodeURI(String(u || "").trim()).replace(/['()]/g, (c) => "%" + c.charCodeAt(0).toString(16));
const CATS = ["Algebra", "Calculus", "Statistics", "Probability", "Geometry", "Trigonometry", "Industrial Maths", "Other"];
const ADMIN_STORE_KEY = "ms_admin_articles";

const math = (el) => window.renderMathInElement && renderMathInElement(el, {
  delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
  throwOnError: false
});

const body = (t) => String(t || "").split("\n").map((l) => {
  const m = l.match(/^img:\s*(https?:\/\/\S+)/i);
  return m
    ? `<img src="${esc(m[1])}" alt="">`
    : l.startsWith("## ")
      ? `<h3>${esc(l.slice(3))}</h3>`
      : l.trim()
        ? `<p>${esc(l)}</p>`
        : "";
}).join("");

const coverStyle = (img) => {
  if (!img || !isSafeImgSrc(img)) return "";
  return img.startsWith("data:image/")
    ? `style="background-image:url('${img.replace(/'/g, "%27")}')"`
    : `style="background-image:url('${cssUrl(img)}')"`;
};

const card = (a) => `
  <a class="card-a" href="article.html?id=${encodeURIComponent(a.id)}">
    <div class="cover" ${coverStyle(a.image)}>${a.image && isSafeImgSrc(a.image) ? "" : "∑"}</div>
    <div class="cb">
      <span class="tag">${esc(a.category || "Other")}</span>
      <h3>${esc(a.title)}</h3>
      <p>${esc(a.excerpt || "")}</p>
      <div class="meta">By ${esc(a.authorName || "IMSA Admin")} · ${fmt(a.ms)} · 👍 ${(a.likes || []).length} · 👎 ${(a.dislikes || []).length}</div>
    </div>
  </a>`;

const fail = (el, e) => {
  el.innerHTML = `<div class="notice">Unable to load articles right now: ${esc(e.code || e.message)}</div>`;
};

const guestId = () => {
  let id = localStorage.getItem("ms_guest_id");
  if (!id) {
    id = "guest_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("ms_guest_id", id);
  }
  return id;
};

// Articles live only in Firestore now (no browser-only copies)
const readAdminArticles = () => [];
const writeAdminArticles = () => {};

const mergeArticles = (remoteList) => {
  const localList = readAdminArticles();
  const map = new Map();
  for (const item of (remoteList || [])) {
    if (item && item.id) map.set(String(item.id), item);
  }
  for (const item of localList) {
    if (item && item.id) map.set(String(item.id), item);
  }
  return Array.from(map.values()).sort((a, b) => (b.ms || 0) - (a.ms || 0));
};

const makeExcerpt = (excerpt, content) => {
  const clean = String(excerpt || "").trim();
  if (clean) return clean;
  return String(content || "")
    .replace(/\$[^$]*\$/g, " ")
    .replace(/^img:.*$/gim, "")
    .replace(/^##\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
};

/* ---------------- Articles list (read-only for users) ---------------- */
if (page === "list") {
  let all = [];
  let cat = "All";
  const chips = $("#chips");
  const metaBar = $("#arMetaBar");
  const countEl = $("#arCount");

  const draw = () => {
    const q = ($("#q")?.value || "").trim().toLowerCase();
    const filtered = all.filter((a) =>
      (cat === "All" || a.category === cat) &&
      `${a.title || ""} ${a.excerpt || ""} ${a.category || ""}`.toLowerCase().includes(q)
    );

    if (metaBar && countEl) {
      metaBar.hidden = false;
      const topicLabel = cat === "All" ? "all topics" : cat;
      countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "article" : "articles"} in ${topicLabel}`;
    }

    const emptyMsg = cat === "All"
      ? "There are no published articles matching your search."
      : `There are no articles for ${esc(cat)}.`;

    $("#grid").innerHTML = filtered.length
      ? filtered.map(card).join("")
      : `<div class="ar-empty"><h3>No articles available</h3><p>${emptyMsg}</p></div>`;

    math($("#grid"));
  };

  if (chips) {
    chips.innerHTML = ["All", ...CATS]
      .map((c) => `<button type="button" class="chip ${c === "All" ? "on" : ""}">${c}</button>`)
      .join("");
    chips.onclick = (e) => {
      if (!e.target.classList.contains("chip")) return;
      cat = e.target.textContent;
      chips.querySelectorAll(".chip").forEach((x) => x.classList.toggle("on", x === e.target));
      draw();
    };
  }

  if ($("#q")) $("#q").oninput = draw;

  const fallbackSamples = () => SAMPLES.map((s, idx) => ({
    id: "sample-" + idx,
    ...s,
    authorName: "IMSA Admin",
    ms: Date.now() - idx * 86400000,
    likes: [],
    dislikes: [],
    status: "approved"
  }));

  F.ready
    .then(() => F.approved())
    .then((remote) => {
      const merged = mergeArticles(remote);
      all = merged.length ? merged : fallbackSamples();
      draw();
    })
    .catch(() => {
      const merged = mergeArticles([]);
      all = merged.length ? merged : fallbackSamples();
      draw();
    });
}

/* ---------------- Single article ---------------- */
if (page === "view") {
  const id = new URLSearchParams(location.search).get("id");
  let a = null;
  let unsub = null;
  const actor = guestId();
  const localRx = JSON.parse(localStorage.getItem("ms_local_rx") || "{}");

  const render = () => {
    const rxEntry = localRx[id] || { likes: 0, dislikes: 0, mine: null };
    const likeCount = (a.likes || []).length + rxEntry.likes;
    const dislikeCount = (a.dislikes || []).length + rxEntry.dislikes;
    const showHero = a.image && isSafeImgSrc(a.image);

    $("#art").innerHTML = `
      <span class="tag">${esc(a.category || "Other")}</span>
      <h1>${esc(a.title)}</h1>
      <div class="meta">By ${esc(a.authorName || "IMSA Admin")} · ${fmt(a.ms)}</div>
      ${showHero ? `<img class="hero-img" src="${esc(a.image)}" alt="${esc(a.title)}">` : ""}
      <div class="content">${body(a.content)}</div>
      <div class="react">
        <button id="bl" type="button" class="${rxEntry.mine === "like" ? "on" : ""}">👍 ${likeCount}</button>
        <button id="bd" type="button" class="${rxEntry.mine === "dislike" ? "on" : ""}">👎 ${dislikeCount}</button>
      </div>`;
    math($("#art"));

    const toggleRx = (type) => () => {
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
    if ($("#cmB")) {
      $("#cmB").onclick = async () => {
        const t = $("#cmT").value.trim();
        if (!t) return;
        try {
          await F.addComment(id, t);
          $("#cmT").value = "";
        } catch {
          const list = JSON.parse(localStorage.getItem("ms_cm_" + id) || "[]");
          list.push({ id: Date.now(), authorName: actor, text: t, ms: Date.now() });
          localStorage.setItem("ms_cm_" + id, JSON.stringify(list));
          $("#cmT").value = "";
          renderLocalComments();
        }
      };
    }

    const renderLocalComments = () => {
      const list = JSON.parse(localStorage.getItem("ms_cm_" + id) || "[]");
      if ($("#cmN")) $("#cmN").textContent = `(${list.length})`;
      if ($("#cmList")) {
        $("#cmList").innerHTML = list.map((c) => `
          <div class="cm">
            <div class="meta"><b>${esc(c.authorName)}</b> · ${fmt(c.ms)}</div>
            ${esc(c.text)}
          </div>`).join("") || '<p class="muted">No comments yet.</p>';
      }
    };

    if (!unsub) {
      unsub = F.watchComments(id, (cs) => {
        if (!cs.length) return renderLocalComments();
        if ($("#cmN")) $("#cmN").textContent = `(${cs.length})`;
        if ($("#cmList")) {
          $("#cmList").innerHTML = cs.map((c) => `
            <div class="cm">
              <div class="meta"><b>${esc(c.authorName)}</b> · ${fmt(c.ms)}</div>
              ${esc(c.text)}
            </div>`).join("");
        }
      });
    }
  };

  F.ready.then(async () => {
    const localMatch = readAdminArticles().find((x) => String(x.id) === String(id));
    if (localMatch) {
      a = localMatch;
      return render();
    }
    try { a = await F.getArticle(id); } catch { a = null; }
    if (!a && id?.startsWith("sample-")) {
      const s = SAMPLES[Number(id.split("-")[1])];
      if (s) a = { id, ...s, authorName: "IMSA Admin", ms: Date.now(), likes: [], dislikes: [], status: "approved" };
    }
    if (!a) {
      $("#art").innerHTML = '<div class="notice">Article not found.</div>';
      return;
    }
    render();
  });
}

/* ---------------- Admin panel (create, edit, publish, delete) ---------------- */
if (page === "admin") {
  let editingId = null;
  let uploadedImageData = "";
  let currentPublished = [];

  const catSelect = $("#admCategory");
  if (catSelect) {
    catSelect.innerHTML = CATS.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  }

  const getActiveImage = () => {
    const urlVal = ($("#admImageUrl")?.value || "").trim();
    return uploadedImageData || urlVal || "";
  };

  const syncImagePreview = () => {
    const prevImg = $("#admImgPreview");
    if (!prevImg) return;
    const img = getActiveImage();
    if (img && isSafeImgSrc(img)) {
      prevImg.src = img;
      prevImg.hidden = false;
    } else {
      prevImg.removeAttribute("src");
      prevImg.hidden = true;
    }
  };

  const syncContentPreview = () => {
    const pv = $("#admPreview");
    if (!pv) return;
    const img = getActiveImage();
    const text = $("#admContent")?.value || "";
    const title = ($("#admTitle")?.value || "").trim();
    pv.innerHTML = `
      ${title ? `<h4>${esc(title)}</h4>` : ""}
      ${img && isSafeImgSrc(img) ? `<img src="${esc(img)}" alt="Preview">` : ""}
      ${body(text) || '<p class="muted">Live article preview will appear here.</p>'}
    `;
    math(pv);
  };

  const resetForm = () => {
    editingId = null;
    uploadedImageData = "";
    if ($("#admTitle")) $("#admTitle").value = "";
    if ($("#admCategory")) $("#admCategory").value = CATS[0];
    if ($("#admAuthor")) $("#admAuthor").value = "IMSA Admin";
    if ($("#admImageUrl")) $("#admImageUrl").value = "";
    if ($("#admImageFile")) $("#admImageFile").value = "";
    if ($("#admExcerpt")) $("#admExcerpt").value = "";
    if ($("#admContent")) $("#admContent").value = "";
    if ($("#admFormTitle")) $("#admFormTitle").innerHTML = '<i class="bi bi-journal-plus"></i> Create &amp; Publish Article';
    if ($("#admPublishBtn")) $("#admPublishBtn").innerHTML = '<i class="bi bi-send-check"></i> Publish article';
    if ($("#admCancelEditBtn")) $("#admCancelEditBtn").hidden = true;
    syncImagePreview();
    syncContentPreview();
  };

  $("#admImageFile")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      uploadedImageData = String(reader.result || "");
      if ($("#admImageUrl")) $("#admImageUrl").value = "";
      syncImagePreview();
      syncContentPreview();
    };
    reader.readAsDataURL(file);
  });

  $("#admImageUrl")?.addEventListener("input", () => {
    if (($("#admImageUrl").value || "").trim()) uploadedImageData = "";
    syncImagePreview();
    syncContentPreview();
  });

  $("#admClearImg")?.addEventListener("click", () => {
    uploadedImageData = "";
    if ($("#admImageUrl")) $("#admImageUrl").value = "";
    if ($("#admImageFile")) $("#admImageFile").value = "";
    syncImagePreview();
    syncContentPreview();
  });

  ["#admTitle", "#admContent"].forEach((sel) => {
    $(sel)?.addEventListener("input", syncContentPreview);
  });

  $("#admCancelEditBtn")?.addEventListener("click", resetForm);

  const row = (a) => `
    <div class="row-i">
      <div>
        <a href="article.html?id=${encodeURIComponent(a.id)}">${esc(a.title)}</a>
        <div class="meta">By ${esc(a.authorName || "IMSA Admin")} · ${esc(a.category || "Other")} · ${fmt(a.ms)}</div>
      </div>
      <div class="acts">
        <button class="ar-btn ghost" type="button" data-edit="${esc(a.id)}"><i class="bi bi-pencil"></i> Edit</button>
        <button class="ar-btn red" type="button" data-del="${esc(a.id)}"><i class="bi bi-trash"></i> Delete</button>
      </div>
      <details class="full">
        <summary>Full article</summary>
        ${a.image && isSafeImgSrc(a.image) ? `<img class="hero-img" src="${esc(a.image)}" alt="${esc(a.title)}">` : ""}
        <div class="content">${body(a.content)}</div>
      </details>
    </div>`;

  const load = async () => {
    try {
      const [remoteApproved, msgs] = await Promise.all([
        F.approved().catch(() => []),
        F.messages().catch(() => [])
      ]);
      currentPublished = mergeArticles(remoteApproved);
      $("#appr").innerHTML = currentPublished.length
        ? currentPublished.map(row).join("")
        : '<p class="muted">No published articles.</p>';
      $("#msgs").innerHTML = msgs.length
        ? msgs.map((x) => `
          <div class="row-i">
            <div><b>${esc(x.name)}</b> &lt;${esc(x.email)}&gt;<div class="meta">${fmt(x.ms)}</div><p>${esc(x.message)}</p></div>
          </div>`).join("")
        : '<p class="muted">No messages.</p>';
      math($("#appr"));

      document.querySelectorAll("[data-edit]").forEach((btn) => {
        btn.onclick = () => {
          const target = currentPublished.find((x) => String(x.id) === String(btn.dataset.edit));
          if (!target) return;
          editingId = target.id;
          uploadedImageData = target.image?.startsWith("data:image/") ? target.image : "";
          if ($("#admTitle")) $("#admTitle").value = target.title || "";
          if ($("#admCategory")) $("#admCategory").value = CATS.includes(target.category) ? target.category : "Other";
          if ($("#admAuthor")) $("#admAuthor").value = target.authorName || "IMSA Admin";
          if ($("#admImageUrl")) $("#admImageUrl").value = uploadedImageData ? "" : (target.image || "");
          if ($("#admExcerpt")) $("#admExcerpt").value = target.excerpt || "";
          if ($("#admContent")) $("#admContent").value = target.content || "";
          if ($("#admFormTitle")) $("#admFormTitle").innerHTML = '<i class="bi bi-pencil-square"></i> Edit Published Article';
          if ($("#admPublishBtn")) $("#admPublishBtn").innerHTML = '<i class="bi bi-check2-circle"></i> Update &amp; publish';
          if ($("#admCancelEditBtn")) $("#admCancelEditBtn").hidden = false;
          syncImagePreview();
          syncContentPreview();
          document.getElementById("sec-composer")?.scrollIntoView({ behavior: "smooth" });
        };
      });

      document.querySelectorAll("[data-del]").forEach((btn) => {
        btn.onclick = async () => {
          const targetId = String(btn.dataset.del);
          if (!confirm("Delete this published article?")) return;
          const nextLocal = readAdminArticles().filter((x) => String(x.id) !== targetId);
          writeAdminArticles(nextLocal);
          try { await F.del(targetId); } catch (e) { alert("Delete failed: " + (e.code || e.message)); }
          if (String(editingId) === targetId) resetForm();
          load();
        };
      });
    } catch (e) {
      fail($("#appr"), e);
    }
  };

  $("#admArticleForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = ($("#admTitle")?.value || "").trim();
    const category = $("#admCategory")?.value || "Other";
    const authorName = ($("#admAuthor")?.value || "").trim() || "IMSA Admin";
    const image = getActiveImage();
    const content = ($("#admContent")?.value || "").trim();
    const excerpt = makeExcerpt($("#admExcerpt")?.value, content);

    if (!title || !content) {
      return alert("Please enter both an article title and content.");
    }
    if (image && !isSafeImgSrc(image)) {
      return alert("Please enter a valid http(s) image URL or upload an image file.");
    }

    const localList = readAdminArticles();
    const existing = editingId ? currentPublished.find((x) => String(x.id) === String(editingId)) : null;

    const record = {
      id: editingId || ("adm-" + Date.now()),
      title,
      category,
      authorName,
      image,
      excerpt,
      content,
      ms: existing?.ms || Date.now(),
      likes: existing?.likes || [],
      dislikes: existing?.dislikes || [],
      status: "approved"
    };

    const nextLocal = [record, ...localList.filter((x) => String(x.id) !== String(record.id))];
    writeAdminArticles(nextLocal);

    if (image.startsWith("data:")) {
      return alert("Uploaded files cannot be saved yet. Please paste an image URL instead.");
    }
    try {
      let id = editingId;
      if (id) await F.updateArticle(id, record);
      else id = (await F.createArticle(record)).id;
      await F.setStatus(id, "approved");
    } catch (err) {
      return alert("Not saved: " + (err.code || err.message));
    }

    alert(editingId ? "Article updated and published." : "Article published.");
    resetForm();
    load();
  });

  syncContentPreview();
  F.onUser((u) => {
    const isAdmin = u?.role === "admin";
    if (u && !isAdmin) return location.replace("index.html");
    document.querySelectorAll("[data-admin-link]").forEach((a) => (a.style.display = isAdmin ? "" : "none"));
    $("#aBox").hidden = !isAdmin;
    $("#admLogin").hidden = !!u;
    $("#admLogout").hidden = !u;
    $("#admWho").textContent = !u ? "Please sign in." : isAdmin ? "Signed in as " + u.name : u.name + " is not an admin.";
    if (isAdmin) load();
  });
  $("#admLogin").onclick = () => F.login().catch((e) => alert("Login failed: " + (e.code || e.message)));
  $("#admLogout").onclick = () => F.logout().then(() => location.reload());

  if ($("#seed")) {
    $("#seed").onclick = async () => {
      if (!confirm("Add 6 sample articles (published immediately)?")) return;
      $("#seed").disabled = true;
      try {
        const localList = readAdminArticles();
        const seeded = SAMPLES.map((s, i) => ({
          id: `sample-${i}`,
          ...s,
          authorName: "IMSA Admin",
          ms: Date.now() - i * 86400000,
          likes: [],
          dislikes: [],
          status: "approved"
        }));
        const byId = new Map(localList.map((x) => [String(x.id), x]));
        for (const item of seeded) byId.set(String(item.id), item);
        writeAdminArticles(Array.from(byId.values()));

        for (const s of SAMPLES) {
          const r = await F.createArticle(s);
          await F.setStatus(r.id, "approved");
        }
        alert("Sample articles published.");
        load();
      } catch (e) {
        alert("Failed: " + (e.code || e.message));
      }
      $("#seed").disabled = false;
    };
  }
}
