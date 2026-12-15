(() => {
  const grid = document.getElementById("category-grid");
  const dialog = document.getElementById("add-dialog");
  const form = document.getElementById("member-form");
  const search = document.getElementById("search");
  const sort = document.getElementById("sort");
  const categorySelect = document.getElementById("member-dere");
  const urlInput = document.getElementById("image-url");
  const fileInput = document.getElementById("image-file");
  const preview = document.getElementById("image-preview");
  const status = document.getElementById("form-status");
  const tabs = [...document.querySelectorAll(".tab")];
  const config = window.DERE_CONFIG || {};
  // Supabase JS expects the project root URL, never the Data API URL (/rest/v1).
  // Normalize older/mistaken config values before the SDK builds Storage URLs.
  const projectUrl = String(config.supabaseUrl || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/i, "");
  const validProjectUrl = (() => {
    try {
      const parsed = new URL(projectUrl);
      return parsed.protocol === "https:" && parsed.pathname === "/";
    } catch { return false; }
  })();
  const supabaseReady = !!(window.supabase && validProjectUrl && config.supabaseAnonKey && !String(config.supabaseAnonKey).includes("YOUR_"));
  const db = supabaseReady ? window.supabase.createClient(projectUrl, config.supabaseAnonKey) : null;
  let members = [];
  let imageMode = "url";
  let uploadedFile = null;

  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const categories = window.DERE_CATEGORIES || [];
  categories.forEach(c => categorySelect.add(new Option(c.name, c.id)));

  function render() {
    const query = search.value.trim().toLowerCase();
    let list = [...categories];
    if (sort.value === "az") list.sort((a,b) => a.name.localeCompare(b.name));
    if (sort.value === "members") list.sort((a,b) => count(b.id)-count(a.id));
    grid.innerHTML = "";
    list.forEach(category => {
      const matching = members.filter(m => m.dere_id === category.id &&
        (!query || m.username.toLowerCase().includes(query) || category.name.toLowerCase().includes(query)));
      if (query && !category.name.toLowerCase().includes(query) && matching.length === 0) return;
      const card = document.createElement("article");
      card.className = "category-card";
      card.style.setProperty("--tone", category.color);
      const art = category.image
        ? `<img class="category-art" src="${escapeHtml(category.image)}" alt="" loading="lazy">`
        : `<div class="category-art placeholder" aria-hidden="true">✦</div>`;
      card.innerHTML = `<div class="category-head">${art}<div class="category-title"><h3>${escapeHtml(category.name.toUpperCase())}</h3><p>${escapeHtml(category.description)}</p></div><span class="member-count">${count(category.id)}</span></div><div class="member-list">${matching.length ? matching.map(m => `<div class="member-row"><img class="member-avatar" src="${escapeHtml(m.avatar_url || fallbackAvatar(m.username))}" alt="" loading="lazy" onerror="this.src='${fallbackAvatar("Member")}'"><span class="member-name">${escapeHtml(m.username)}</span></div>`).join("") : `<div class="empty-state">No members here yet</div>`}</div>`;
      grid.appendChild(card);
    });
    document.getElementById("category-count").textContent = categories.length;
  }
  function count(id) { return members.filter(m => m.dere_id === id).length; }
  function fallbackAvatar(name) { return "https://ui-avatars.com/api/?name=" + encodeURIComponent(name) + "&background=382747&color=ead8ff&size=96"; }

  async function loadMembers() {
    if (!db) { render(); return; }
    const { data, error } = await db.from("members").select("id,username,dere_id,avatar_url,created_at").order("created_at", {ascending:true});
    if (error) { console.error(error); status.textContent = "Could not load shared entries. Check Supabase setup."; }
    else members = data || [];
    render();
  }

  function openDialog() { form.reset(); uploadedFile = null; imageMode = "url"; updateTabs(); updatePreview(""); status.textContent = ""; dialog.showModal(); }
  function updateTabs() { tabs.forEach(t => t.classList.toggle("active", t.dataset.mode === imageMode)); urlInput.classList.toggle("hidden", imageMode !== "url"); fileInput.classList.toggle("hidden", imageMode !== "upload"); }
  function updatePreview(src) { preview.innerHTML = src ? `<img src="${escapeHtml(src)}" alt="Selected profile preview">` : "<span>Picture preview</span>"; }
  document.getElementById("open-add-top").addEventListener("click", openDialog);
  document.getElementById("close-add").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  tabs.forEach(t => t.addEventListener("click", () => { imageMode = t.dataset.mode; updateTabs(); }));
  urlInput.addEventListener("input", () => updatePreview(urlInput.value.trim()));
  fileInput.addEventListener("change", () => {
    uploadedFile = fileInput.files[0] || null;
    if (!uploadedFile) return updatePreview("");
    if (!["image/jpeg","image/png","image/webp","image/gif"].includes(uploadedFile.type) || uploadedFile.size > 3*1024*1024) {
      status.textContent = "Choose a JPG, PNG, WEBP or GIF under 3 MB."; uploadedFile = null; fileInput.value = ""; return;
    }
    updatePreview(URL.createObjectURL(uploadedFile));
  });
  search.addEventListener("input", render); sort.addEventListener("change", render);

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const username = document.getElementById("member-name").value.trim();
    const dere_id = categorySelect.value;
    if (!username || !dere_id) return;
    if (!db) { status.textContent = "Connect Supabase first (see README). This preview cannot publish shared entries."; return; }
    let avatar_url = imageMode === "url" ? urlInput.value.trim() : "";
    if (imageMode === "upload") {
      if (!uploadedFile) { status.textContent = "Choose an image first."; return; }
      if (!config.storageBucket || /[\/]/.test(config.storageBucket)) {
        status.textContent = "Image upload failed: Check storageBucket in js/config.js. Use the bucket name only (member-avatars).";
        return;
      }
      const safeName = uploadedFile.name.replace(/[^a-zA-Z0-9._-]/g, "-") || "avatar-image";
      const path = `${crypto.randomUUID()}-${safeName}`;
      try {
        const storage = db.storage.from(config.storageBucket);
        const { error: uploadError } = await storage.upload(path, uploadedFile, {upsert:false, contentType:uploadedFile.type});
        if (uploadError) {
          const detail = uploadError.message || String(uploadError);
          status.textContent = /PGRST125|Invalid path specified in request URL/i.test(detail)
            ? "Image upload failed: Supabase is receiving a malformed API URL. The project URL has been normalized; refresh the published site and try again."
            : "Image upload failed: " + detail;
          console.error("Supabase Storage upload failed", { projectUrl, bucket: config.storageBucket, path, uploadError });
          return;
        }
        const { data } = storage.getPublicUrl(path);
        avatar_url = data.publicUrl;
      } catch (uploadException) {
        console.error("Supabase Storage upload exception", uploadException);
        status.textContent = "Image upload failed: " + (uploadException.message || "Unexpected upload error. Check the browser console.");
        return;
      }
    }
    const { error } = await db.from("members").insert({username, dere_id, avatar_url});
    if (error) { status.textContent = "Could not add member: " + error.message; return; }
    await loadMembers(); dialog.close();
  });

  loadMembers();
})();
