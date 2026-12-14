let DB = loadDB();
let currentUser = null;
let currentTab = "pyq";
let navStack = []; // tracks inner screens for Back button
let activeSubject = null;
let activeChapter = null;
let activeQIndex = 0;
let customSession = null;
let chatHistory = [
  { role: "ai", text: "Hi! I'm **vAyu AI**, your Class 10 Board Exam tutor. Ask any doubt or attach a question photo!" }
];
let pendingChatImage = "";
let adminSection = "overview";

// --- Init ---
window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    document.getElementById("splash-screen").classList.add("hide");
  }, 1100);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  const savedUid = localStorage.getItem("AYUEDU_SESSION_UID");
  if (savedUid) {
    const found = DB.users.find(u => u.id === savedUid);
    if (found && found.status === "active") {
      loginSuccess(found);
      return;
    }
  }
  showAuthScreen();
});

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

// Client-side Image Compression (<200KB for free tier)
function compressImage(file, maxWidth = 800, quality = 0.72) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// --- Auth ---
function showAuthScreen() {
  document.getElementById("auth-screen").classList.remove("hidden");
  document.getElementById("app-shell").classList.add("hidden");
  document.getElementById("admin-shell").classList.add("hidden");
}

function switchAuthTab(mode) {
  document.querySelectorAll(".auth-tab").forEach(b => b.classList.remove("active"));
  document.getElementById(`tab-btn-${mode}`).classList.add("active");
  document.getElementById("login-form").classList.toggle("hidden", mode !== "login");
  document.getElementById("signup-form").classList.toggle("hidden", mode !== "signup");
}

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const pass = document.getElementById("login-password").value;
  const user = DB.users.find(u => u.email.toLowerCase() === email && u.password === pass);
  if (!user) return toast("Invalid email or password!");
  if (user.status !== "active") return toast("Account suspended or terminated by Admin.");
  loginSuccess(user);
}

function handleSignup(e) {
  e.preventDefault();
  const name = document.getElementById("signup-name").value.trim();
  const email = document.getElementById("signup-email").value.trim().toLowerCase();
  const phone = document.getElementById("signup-phone").value.trim();
  const pass = document.getElementById("signup-password").value;

  if (DB.users.some(u => u.email.toLowerCase() === email)) {
    return toast("Email already registered. Please login.");
  }
  const newUser = {
    id: "stu-" + Date.now(),
    name, email, phone, password: pass,
    role: "student", status: "active", avatar: "",
    testSeriesStatus: "none", aiUsageDate: "", aiUsageCount: 0,
    progress: {}, improvementBook: []
  };
  DB.users.push(newUser);
  saveDB(DB);
  toast("Account created! Welcome to AyuEdu.");
  loginSuccess(newUser);
}

function loginSuccess(user) {
  currentUser = user;
  localStorage.setItem("AYUEDU_SESSION_UID", user.id);
  document.getElementById("auth-screen").classList.add("hidden");
  if (user.role === "admin") {
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("admin-shell").classList.remove("hidden");
    renderAdmin();
  } else {
    document.getElementById("admin-shell").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    navStack = [];
    switchTab("pyq");
    updateNotifBadge();
  }
}

function logout() {
  localStorage.removeItem("AYUEDU_SESSION_UID");
  currentUser = null;
  closeDrawer();
  showAuthScreen();
  toast("Logged out successfully.");
}

// --- Navigation & Shell ---
function updateTopBar(title = null) {
  const leftBtn = document.getElementById("top-left-btn");
  const titleEl = document.getElementById("top-title");
  if (navStack.length > 0) {
    leftBtn.innerHTML = "←";
    leftBtn.onclick = goBack;
    titleEl.innerHTML = `<span>${title || "Back"}</span>`;
  } else {
    leftBtn.innerHTML = "☰";
    leftBtn.onclick = openDrawer;
    titleEl.innerHTML = `<span class="brand-gradient">${DB.settings.appName}</span>`;
  }
}

function goBack() {
  if (navStack.length === 0) return;
  navStack.pop();
  if (navStack.length === 0) {
    activeSubject = null;
    activeChapter = null;
    customSession = null;
    renderCurrentTab();
  } else {
    const prev = navStack[navStack.length - 1];
    prev();
  }
}

function switchTab(tab) {
  currentTab = tab;
  navStack = [];
  activeSubject = null;
  activeChapter = null;
  customSession = null;
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  const activeEl = document.getElementById(`nav-${tab}`);
  if (activeEl) activeEl.classList.add("active");
  renderCurrentTab();
}

function renderCurrentTab() {
  updateTopBar();
  if (currentTab === "pyq") renderPYQSubjects();
  else if (currentTab === "custom") renderCustomPracticeSetup();
  else if (currentTab === "vayu") renderVayuAI();
  else if (currentTab === "test") renderTestSeries();
  else if (currentTab === "doubt") renderDoubtCommunity();
}

// --- Drawer & Notifications ---
function openDrawer() {
  document.getElementById("drawer-overlay").classList.remove("hidden");
  document.getElementById("side-drawer").classList.remove("hidden");
  document.getElementById("drawer-user-name").textContent = currentUser.name;
  document.getElementById("drawer-user-email").textContent = currentUser.email;
  const av = document.getElementById("drawer-avatar");
  av.innerHTML = currentUser.avatar
    ? `<img src="${currentUser.avatar}" style="width:46px;height:46px;border-radius:50%;object-fit:cover;">`
    : `<div style="width:46px;height:46px;border-radius:50%;background:var(--primary);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.2rem;">${currentUser.name[0].toUpperCase()}</div>`;
}

function closeDrawer() {
  document.getElementById("drawer-overlay").classList.add("hidden");
  document.getElementById("side-drawer").classList.add("hidden");
}

function updateNotifBadge() {
  const unread = DB.notifications.filter(n => (n.target === "all" || n.target === currentUser.id) && !n.read).length;
  document.getElementById("notif-dot").classList.toggle("hidden", unread === 0);
}

function openNotifications() {
  navStack.push(() => openNotifications());
  updateTopBar("Notifications");
  const list = DB.notifications.filter(n => n.target === "all" || n.target === currentUser.id);
  list.forEach(n => n.read = true);
  saveDB(DB);
  updateNotifBadge();

  document.getElementById("main-content").innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      ${list.length === 0 ? `<div class="glass-card" style="text-align:center;color:var(--text-muted);">No notifications yet.</div>` :
        list.slice().reverse().map(n => `
          <div class="glass-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <strong>🔔 ${n.title}</strong>
              <span style="font-size:0.75rem;color:var(--text-muted);">${n.time}</span>
            </div>
            <p style="font-size:0.88rem;color:var(--text-muted);">${n.body}</p>
          </div>
        `).join("")}
    </div>
  `;
}

// --- Drawer Pages: Edit Profile, Improvement Book, Routine Planner, Delete Account ---
function openEditProfile() {
  closeDrawer();
  navStack.push(() => openEditProfile());
  updateTopBar("Edit Profile");
  document.getElementById("main-content").innerHTML = `
    <div class="glass-card">
      <div style="text-align:center;margin-bottom:16px;">
        ${currentUser.avatar ? `<img src="${currentUser.avatar}" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:2px solid var(--primary-light);">` : `<div style="width:80px;height:80px;margin:0 auto;border-radius:50%;background:var(--primary);display:flex;align-items:center;justify-content:center;font-size:2rem;font-weight:800;">${currentUser.name[0]}</div>`}
        <div style="margin-top:10px;">
          <label class="btn btn-outline btn-sm" style="display:inline-flex;width:auto;cursor:pointer;">
            📷 Change Photo
            <input type="file" accept="image/*" style="display:none;" onchange="handleAvatarUpload(event)">
          </label>
        </div>
      </div>
      <div class="form-group"><label>Full Name</label><input id="prof-name" value="${currentUser.name}"></div>
      <div class="form-group"><label>Phone</label><input id="prof-phone" value="${currentUser.phone || ""}"></div>
      <div class="form-group"><label>New Password (leave blank to keep)</label><input id="prof-pass" type="password" placeholder="••••••••"></div>
      <button class="btn btn-primary btn-full" onclick="saveProfile()">Save Changes</button>
    </div>
  `;
}

async function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  currentUser.avatar = await compressImage(file, 300, 0.7);
  saveDB(DB);
  toast("Profile photo updated!");
  openEditProfile();
}

function saveProfile() {
  currentUser.name = document.getElementById("prof-name").value.trim() || currentUser.name;
  currentUser.phone = document.getElementById("prof-phone").value.trim();
  const np = document.getElementById("prof-pass").value;
  if (np) currentUser.password = np;
  saveDB(DB);
  toast("Profile updated!");
  goBack();
}

function openImprovementBook() {
  closeDrawer();
  navStack.push(() => openImprovementBook());
  updateTopBar("Improvement Book");
  const ids = currentUser.improvementBook || [];
  const qs = DB.questions.filter(q => ids.includes(q.id));

  document.getElementById("main-content").innerHTML = `
    <div style="margin-bottom:12px;color:var(--text-muted);font-size:0.86rem;">
      Questions you got wrong or starred appear here for focused revision.
    </div>
    ${qs.length === 0 ? `<div class="glass-card" style="text-align:center;padding:30px;">🎉 Your Improvement Book is empty! Keep practicing.</div>` :
      qs.map(q => `
        <div class="glass-card" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="pill">${q.subject} • ${q.chapter}</span>
            <span class="pill pill-warn">${q.year}</span>
          </div>
          <p style="font-weight:600;margin-bottom:8px;">${q.question}</p>
          <details style="margin-bottom:10px;">
            <summary style="cursor:pointer;color:var(--primary-light);font-size:0.86rem;">Reveal Answer</summary>
            <div class="answer-dropdown"><strong>Ans:</strong> ${q.answer}<br><small style="color:var(--text-muted);">${q.explanation || ""}</small></div>
          </details>
          <button class="btn btn-success btn-sm" onclick="removeFromImprovement('${q.id}')">✓ Mark as Mastered</button>
        </div>
      `).join("")}
  `;
}

function removeFromImprovement(qid) {
  currentUser.improvementBook = (currentUser.improvementBook || []).filter(id => id !== qid);
  saveDB(DB);
  toast("Marked as Mastered!");
  openImprovementBook();
}

function openRoutinePlanner() {
  closeDrawer();
  navStack.push(() => openRoutinePlanner());
  updateTopBar("Routine Planner");
  document.getElementById("main-content").innerHTML = `
    <div class="glass-card" style="text-align:center;padding:36px 20px;">
      <div style="font-size:3rem;margin-bottom:10px;">📅</div>
      <span class="pill pill-warn" style="margin-bottom:10px;display:inline-block;">UPCOMING FEATURE</span>
      <h2 style="margin-bottom:8px;">Smart Routine Planner</h2>
      <p style="color:var(--text-muted);font-size:0.9rem;line-height:1.5;">${DB.settings.routineText}</p>
    </div>
  `;
}

function confirmDeleteAccount() {
  if (!confirm("Are you sure you want to permanently delete your AyuEdu account? This cannot be undone.")) return;
  DB.users = DB.users.filter(u => u.id !== currentUser.id);
  saveDB(DB);
  logout();
  toast("Account permanently deleted.");
}

// --- TAB 1: PYQs ---
function renderPYQSubjects() {
  updateTopBar();
  document.getElementById("main-content").innerHTML = `
    <div class="glass-card" style="margin-bottom:14px;background:linear-gradient(135deg, rgba(14,165,233,0.22), rgba(15,34,62,0.85));">
      <div style="font-size:0.8rem;color:var(--primary-light);font-weight:700;">CLASS 10 BOARD PYQs (2019–2024)</div>
      <h2 style="font-size:1.25rem;margin-top:4px;">Select a Subject</h2>
      <p style="font-size:0.84rem;color:var(--text-muted);margin-top:4px;">Your chapter progress is auto-saved even if you close the app.</p>
    </div>
    <div class="subject-grid">
      ${DB.subjects.map(s => {
        const count = DB.questions.filter(q => q.subject === s.id).length;
        return `
          <div class="glass-card subject-card" onclick="openSubjectChapters('${s.id}')">
            <span class="subject-emoji">${s.emoji}</span>
            <div style="font-weight:700;font-size:0.95rem;">${s.name}</div>
            <div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px;">${s.chapters.length} Chapters • ${count} PYQs</div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function openSubjectChapters(subId) {
  activeSubject = DB.subjects.find(s => s.id === subId);
  navStack.push(() => openSubjectChapters(subId));
  updateTopBar(activeSubject.name);

  document.getElementById("main-content").innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      ${activeSubject.chapters.map(ch => {
        const qs = DB.questions.filter(q => q.subject === subId && q.chapter === ch);
        const key = `${subId}::${ch}`;
        const savedIdx = (currentUser.progress && currentUser.progress[key]) || 0;
        const pct = qs.length ? Math.min(100, Math.round(((savedIdx + 1) / qs.length) * 100)) : 0;
        return `
          <div class="glass-card" style="cursor:pointer;" onclick="openChapterPYQs('${subId}', '${ch.replace(/'/g, "\'")}')">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>${ch}</strong>
              <span class="pill">${qs.length} Qs</span>
            </div>
            <div style="font-size:0.76rem;color:var(--text-muted);margin-top:4px;">
              ${qs.length ? `Resume from Q${Math.min(savedIdx + 1, qs.length)} of ${qs.length}` : "No questions uploaded yet"}
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${qs.length ? pct : 0}%"></div></div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function openChapterPYQs(subId, chapter) {
  activeChapter = chapter;
  const qs = DB.questions.filter(q => q.subject === subId && q.chapter === chapter);
  const key = `${subId}::${chapter}`;
  activeQIndex = (currentUser.progress && currentUser.progress[key]) || 0;
  if (activeQIndex >= qs.length) activeQIndex = 0;

  navStack.push(() => renderQuestionView(qs, key, chapter));
  renderQuestionView(qs, key, chapter);
}

function renderQuestionView(qs, progressKey, title) {
  updateTopBar(title);
  if (!qs.length) {
    document.getElementById("main-content").innerHTML = `<div class="glass-card" style="text-align:center;padding:30px;">No questions available for this chapter yet. Admin can bulk upload via CSV/Excel!</div>`;
    return;
  }

  const q = qs[activeQIndex];
  if (progressKey) {
    currentUser.progress = currentUser.progress || {};
    currentUser.progress[progressKey] = activeQIndex;
    saveDB(DB);
  }
  const isStarred = (currentUser.improvementBook || []).includes(q.id);

  document.getElementById("main-content").innerHTML = `
    <div class="glass-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span class="pill">Q ${activeQIndex + 1} / ${qs.length} • ${q.year}</span>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="pill pill-warn">${q.difficulty || "Board"}</span>
          <button class="icon-btn" style="width:34px;height:34px;font-size:1rem;" onclick="toggleStar('${q.id}', this)" title="Add to Improvement Book">
            ${isStarred ? "⭐" : "☆"}
          </button>
        </div>
      </div>

      <p style="font-size:1rem;font-weight:600;line-height:1.5;margin-bottom:12px;">${q.question}</p>
      ${q.image ? `<img src="${q.image}" style="width:100%;border-radius:10px;margin-bottom:12px;">` : ""}

      ${q.type === "MCQ" ? `
        <div id="mcq-options">
          ${q.options.map((opt, idx) => `
            <button class="option-btn" onclick="checkMCQ(this, '${q.id}', '${opt.replace(/'/g, "\'")}', '${q.answer.replace(/'/g, "\'")}')">
              <strong>${String.fromCharCode(65 + idx)}.</strong> ${opt}
            </button>
          `).join("")}
        </div>
        <div id="mcq-feedback" class="answer-dropdown hidden"></div>
      ` : `
        <button class="btn btn-outline btn-full" onclick="document.getElementById('subj-ans').classList.toggle('hidden')">
          🔽 Reveal Answer
        </button>
        <div id="subj-ans" class="answer-dropdown hidden">
          <strong>Model Answer:</strong><br>${q.answer}
          ${q.explanation ? `<div style="margin-top:6px;color:var(--text-muted);font-size:0.82rem;">💡 ${q.explanation}</div>` : ""}
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button class="btn btn-success btn-sm" style="flex:1;" onclick="toast('Awesome! Marked as Right.')">✓ Got it Right</button>
            <button class="btn btn-danger btn-sm" style="flex:1;" onclick="addToImprovement('${q.id}');toast('Added to Improvement Book for revision!')">✕ Got it Wrong</button>
          </div>
        </div>
      `}

      <div style="display:flex;justify-content:space-between;gap:10px;margin-top:18px;">
        <button class="btn btn-outline" style="flex:1;" ${activeQIndex === 0 ? "disabled style='opacity:0.4;flex:1;'" : ""} onclick="stepQuestion(-1)">← Prev</button>
        <button class="btn btn-primary" style="flex:1;" ${activeQIndex === qs.length - 1 ? "disabled style='opacity:0.4;flex:1;'" : ""} onclick="stepQuestion(1)">Next →</button>
      </div>
    </div>
  `;

  window._activeQs = qs;
  window._activeKey = progressKey;
  window._activeTitle = title;
}

function stepQuestion(dir) {
  activeQIndex = Math.max(0, Math.min(window._activeQs.length - 1, activeQIndex + dir));
  renderQuestionView(window._activeQs, window._activeKey, window._activeTitle);
}

function checkMCQ(btn, qid, chosen, correct) {
  const parent = document.getElementById("mcq-options");
  if (parent.dataset.answered) return;
  parent.dataset.answered = "1";
  const q = DB.questions.find(x => x.id === qid);
  const fb = document.getElementById("mcq-feedback");
  fb.classList.remove("hidden");

  if (chosen === correct) {
    btn.classList.add("correct");
    fb.innerHTML = `<strong>✅ Correct!</strong><br>${q.explanation || ""}`;
  } else {
    btn.classList.add("wrong");
    addToImprovement(qid);
    fb.innerHTML = `<strong>❌ Wrong!</strong> Correct Answer: <strong>${correct}</strong><br>${q.explanation || ""}<br><span style="color:#fbbf24;font-size:0.8rem;">📌 Automatically added to Improvement Book.</span>`;
  }
}

function addToImprovement(qid) {
  currentUser.improvementBook = currentUser.improvementBook || [];
  if (!currentUser.improvementBook.includes(qid)) {
    currentUser.improvementBook.push(qid);
    saveDB(DB);
  }
}

function toggleStar(qid, btn) {
  currentUser.improvementBook = currentUser.improvementBook || [];
  if (currentUser.improvementBook.includes(qid)) {
    currentUser.improvementBook = currentUser.improvementBook.filter(id => id !== qid);
    btn.textContent = "☆";
    toast("Removed from Improvement Book.");
  } else {
    currentUser.improvementBook.push(qid);
    btn.textContent = "⭐";
    toast("Starred to Improvement Book!");
  }
  saveDB(DB);
}

// --- TAB 2: CUSTOM PRACTICE ---
function renderCustomPracticeSetup() {
  updateTopBar();
  document.getElementById("main-content").innerHTML = `
    <div class="glass-card">
      <h2 style="font-size:1.2rem;margin-bottom:4px;">🎯 Custom Practice Paper</h2>
      <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:14px;">Pick chapters & difficulty to test yourself.</p>
      <div class="form-group">
        <label>Subject</label>
        <select id="cp-subject" onchange="populateCPChapters()">
          ${DB.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Select Chapters</label>
        <div id="cp-chapters" style="display:flex;flex-direction:column;gap:6px;max-height:160px;overflow-y:auto;padding:8px;background:rgba(7,19,36,0.5);border-radius:10px;"></div>
      </div>
      <div class="form-group">
        <label>Difficulty Level</label>
        <select id="cp-diff">
          <option value="All">Mixed (Board Level)</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>
      </div>
      <button class="btn btn-primary btn-full" onclick="startCustomPractice()">Generate Practice Paper</button>
    </div>
  `;
  populateCPChapters();
}

function populateCPChapters() {
  const subId = document.getElementById("cp-subject").value;
  const sub = DB.subjects.find(s => s.id === subId);
  document.getElementById("cp-chapters").innerHTML = sub.chapters.map(ch => `
    <label style="display:flex;align-items:center;gap:8px;color:var(--text-main);cursor:pointer;margin:0;">
      <input type="checkbox" class="cp-ch-cb" value="${ch}" checked style="width:auto;"> ${ch}
    </label>
  `).join("");
}

function startCustomPractice() {
  const subId = document.getElementById("cp-subject").value;
  const diff = document.getElementById("cp-diff").value;
  const chosenChs = Array.from(document.querySelectorAll(".cp-ch-cb:checked")).map(c => c.value);
  if (!chosenChs.length) return toast("Select at least one chapter!");

  let qs = DB.questions.filter(q => q.subject === subId && chosenChs.includes(q.chapter));
  if (diff !== "All") qs = qs.filter(q => (q.difficulty || "Medium") === diff);

  if (!qs.length) return toast("No questions match that filter. Try 'Mixed' difficulty.");
  activeQIndex = 0;
  navStack.push(() => renderQuestionView(qs, null, "Custom Practice"));
  renderQuestionView(qs, null, "Custom Practice");
}

// --- TAB 3: vAyu AI ---
function renderVayuAI() {
  updateTopBar();
  const today = new Date().toDateString();
  if (currentUser.aiUsageDate !== today) {
    currentUser.aiUsageDate = today;
    currentUser.aiUsageCount = 0;
    saveDB(DB);
  }
  const left = Math.max(0, DB.settings.dailyAiLimit - currentUser.aiUsageCount);

  document.getElementById("main-content").innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong>✨ vAyu AI Tutor</strong>
      <span class="pill">${left}/${DB.settings.dailyAiLimit} free today</span>
    </div>
    <div class="chat-box" id="vayu-chat-box">
      ${chatHistory.map(m => `
        <div class="msg ${m.role === "user" ? "msg-user" : "msg-ai"}">
          ${m.image ? `<img src="${m.image}" style="max-width:100%;border-radius:8px;margin-bottom:6px;display:block;">` : ""}
          <div>${m.text.replace(/\n/g, "<br>")}</div>
        </div>
      `).join("")}
    </div>
    <div id="vayu-img-preview" class="hidden" style="margin-bottom:8px;font-size:0.8rem;color:var(--primary-light);">📷 Image attached</div>
    <div style="display:flex;gap:8px;align-items:center;margin-top:8px;">
      <label class="icon-btn" style="cursor:pointer;flex-shrink:0;" title="Attach Question Image">
        📷
        <input type="file" accept="image/*" style="display:none;" onchange="attachVayuImage(event)">
      </label>
      <input id="vayu-input" placeholder="Ask any Class 10 doubt..." onkeydown="if(event.key==='Enter') sendVayuMessage()">
      <button class="btn btn-primary" style="flex-shrink:0;" onclick="sendVayuMessage()">Send</button>
    </div>
  `;
  const box = document.getElementById("vayu-chat-box");
  box.scrollTop = box.scrollHeight;
}

async function attachVayuImage(e) {
  const file = e.target.files[0];
  if (!file) return;
  pendingChatImage = await compressImage(file, 700, 0.7);
  document.getElementById("vayu-img-preview").classList.remove("hidden");
  toast("Question image attached!");
}

async function sendVayuMessage() {
  const input = document.getElementById("vayu-input");
  const text = input.value.trim();
  if (!text && !pendingChatImage) return;

  if (currentUser.aiUsageCount >= DB.settings.dailyAiLimit) {
    return toast("Daily free AI limit reached! Try again tomorrow.");
  }

  const imgToSend = pendingChatImage;
  pendingChatImage = "";
  chatHistory.push({ role: "user", text: text || "Solve this attached question.", image: imgToSend });
  currentUser.aiUsageCount += 1;
  saveDB(DB);
  renderVayuAI();

  const reply = await queryGeminiOrFallback(text || "Solve this Class 10 question step by step.", imgToSend);
  chatHistory.push({ role: "ai", text: reply });
  renderVayuAI();
}

async function queryGeminiOrFallback(prompt, base64Img = "") {
  const apiKey = DB.settings.geminiApiKey;
  if (apiKey) {
    try {
      const parts = [{ text: "You are vAyu AI, a helpful Class 10 CBSE board exam tutor. Answer concisely and clearly step-by-step: " + prompt }];
      if (base64Img) {
        parts.push({ inline_data: { mime_type: "image/jpeg", data: base64Img.split(",")[1] } });
      }
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts }] })
      });
      const data = await res.json();
      const out = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (out) return out;
    } catch (e) {}
  }
  return `**vAyu AI (Demo Mode):** I received your doubt${base64Img ? " + image" : ""}! To enable live AI answers, paste your free Google Gemini API key inside **Admin Panel → App Settings**.`;
}

// --- TAB 4: TEST SERIES ---
function renderTestSeries() {
  updateTopBar();
  const s = DB.settings;
  const status = currentUser.testSeriesStatus;

  if (status === "approved") {
    document.getElementById("main-content").innerHTML = `
      <div class="glass-card" style="margin-bottom:14px;border-color:var(--success);">
        <span class="pill pill-success">✓ ENROLLED & UNLOCKED</span>
        <h2 style="margin-top:8px;">${s.testSeriesTitle}</h2>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-top:4px;">Access your 2 exclusive board-level probable question papers below.</p>
      </div>
      ${DB.testPapers.map((p, idx) => `
        <div class="glass-card" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>📄 ${p.title}</strong>
            <span class="pill">${p.duration}</span>
          </div>
          <button class="btn btn-primary btn-sm" style="margin-top:10px;" onclick="openTestPaper(${idx})">Open Paper</button>
        </div>
      `).join("")}
    `;
    return;
  }

  if (status === "pending") {
    document.getElementById("main-content").innerHTML = `
      <div class="glass-card" style="text-align:center;padding:30px 18px;">
        <div style="font-size:2.8rem;">⏳</div>
        <h2 style="margin:10px 0 6px;">Verification Pending</h2>
        <p style="color:var(--text-muted);font-size:0.88rem;">Your registration & UPI payment details have been submitted. Once Admin approves it, your 2 Board Probable Papers will unlock automatically!</p>
      </div>
    `;
    return;
  }

  document.getElementById("main-content").innerHTML = `
    <div class="glass-card" style="margin-bottom:14px;">
      ${s.bannerImage ? `<img src="${s.bannerImage}" style="width:100%;border-radius:12px;margin-bottom:12px;">` : ""}
      <span class="pill pill-warn">BOARD BOOSTER</span>
      <h2 style="margin-top:8px;">${s.testSeriesTitle}</h2>
      <p style="font-size:0.86rem;color:var(--text-muted);margin:6px 0 12px;">Get 2 fresh, high-probability Board-level question papers with complete model solutions.</p>
      <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:14px;">
        <span style="font-size:1.8rem;font-weight:800;color:var(--primary-light);">₹${s.testSeriesPrice}</span>
        <span style="text-decoration:line-through;color:var(--text-muted);font-size:1.05rem;">₹${s.testSeriesOldPrice}</span>
        <span class="pill pill-success">79% OFF</span>
      </div>

      <form onsubmit="submitTestSeriesPayment(event)">
        ${s.regFormFields.map(f => `
          <div class="form-group">
            <label>${f.label} ${f.required ? "*" : ""}</label>
            <input id="ts-field-${f.id}" type="${f.type}" ${f.required ? "required" : ""}>
          </div>
        `).join("")}

        <div class="glass-card" style="text-align:center;margin:14px 0;background:rgba(2,132,199,0.12);">
          <div style="font-weight:700;margin-bottom:6px;">Scan QR to Pay ₹${s.testSeriesPrice}</div>
          ${s.qrImage
            ? `<img src="${s.qrImage}" style="width:170px;height:170px;object-fit:contain;border-radius:10px;background:#fff;padding:6px;">`
            : `<div style="width:150px;height:150px;margin:0 auto;background:#fff;color:#000;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.8rem;padding:10px;">Upload UPI QR in Admin Panel</div>`
          }
          <div style="margin-top:8px;font-size:0.85rem;color:var(--primary-light);">UPI ID: <strong>${s.upiId}</strong></div>
        </div>

        <div class="form-group">
          <label>UPI Transaction ID / UTR Number *</label>
          <input id="ts-utr" required placeholder="e.g. 432198765432">
        </div>
        <button class="btn btn-primary btn-full" type="submit">Submit Registration & Verify</button>
      </form>
    </div>
  `;
}

function submitTestSeriesPayment(e) {
  e.preventDefault();
  const formData = {};
  DB.settings.regFormFields.forEach(f => {
    formData[f.label] = document.getElementById(`ts-field-${f.id}`).value;
  });
  const utr = document.getElementById("ts-utr").value.trim();

  DB.payments.push({
    id: "pay-" + Date.now(),
    userId: currentUser.id,
    userName: currentUser.name,
    userEmail: currentUser.email,
    utr,
    formData,
    status: "pending",
    date: new Date().toLocaleString()
  });
  currentUser.testSeriesStatus = "pending";
  saveDB(DB);
  toast("Submitted! Waiting for Admin approval.");
  renderTestSeries();
}

function openTestPaper(idx) {
  const paper = DB.testPapers[idx];
  navStack.push(() => openTestPaper(idx));
  updateTopBar(paper.title);
  document.getElementById("main-content").innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      ${paper.questions.map((item, i) => `
        <div class="glass-card">
          <div style="font-weight:700;margin-bottom:6px;">Q${i + 1}. ${item.q}</div>
          <details>
            <summary style="cursor:pointer;color:var(--primary-light);font-size:0.85rem;">Reveal Model Solution</summary>
            <div class="answer-dropdown">${item.ans}</div>
          </details>
        </div>
      `).join("")}
    </div>
  `;
}

// --- TAB 5: DOUBT SOLVING COMMUNITY ---
let pendingDoubtImg = "";
function renderDoubtCommunity() {
  updateTopBar();
  document.getElementById("main-content").innerHTML = `
    <div class="glass-card" style="margin-bottom:14px;">
      <h3 style="margin-bottom:10px;">💬 Ask a Community Doubt</h3>
      <div class="form-group"><input id="doubt-title" placeholder="Short doubt title..."></div>
      <div class="form-group"><textarea id="doubt-body" rows="2" placeholder="Describe your question..."></textarea></div>
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;">
        <select id="doubt-subject" style="flex:1;">
          ${DB.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join("")}
        </select>
        <label class="btn btn-outline btn-sm" style="width:auto;cursor:pointer;margin:0;">
          📷 Image
          <input type="file" accept="image/*" style="display:none;" onchange="attachDoubtImage(event)">
        </label>
      </div>
      <button class="btn btn-primary btn-full" onclick="postDoubt()">Post Doubt (Auto-AI Reply Included)</button>
    </div>

    <div style="display:flex;flex-direction:column;gap:12px;">
      ${DB.doubts.slice().reverse().map(d => `
        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="pill">${d.subject}</span>
            <span style="font-size:0.74rem;color:var(--text-muted);">${d.userName} • ${d.createdAt}</span>
          </div>
          <h4 style="margin-bottom:4px;">${d.title}</h4>
          <p style="font-size:0.88rem;color:var(--text-muted);margin-bottom:8px;">${d.body}</p>
          ${d.image ? `<img src="${d.image}" style="width:100%;border-radius:10px;margin-bottom:8px;">` : ""}

          <div class="answer-dropdown" style="margin-bottom:10px;">
            <div style="font-size:0.75rem;font-weight:700;color:var(--accent);margin-bottom:4px;">🤖 vAyu AI Auto-Reply</div>
            <div>${d.aiReply}</div>
          </div>

          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px;">
            ${(d.replies || []).map(r => `
              <div style="padding:8px 10px;border-radius:9px;background:rgba(255,255,255,0.04);font-size:0.84rem;">
                <strong>${r.userName}:</strong> ${r.text}
              </div>
            `).join("")}
          </div>

          <div style="display:flex;gap:6px;">
            <input id="reply-in-${d.id}" placeholder="Write a helpful reply...">
            <button class="btn btn-outline btn-sm" onclick="addDoubtReply('${d.id}')">Reply</button>
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

async function attachDoubtImage(e) {
  const file = e.target.files[0];
  if (!file) return;
  pendingDoubtImg = await compressImage(file, 700, 0.7);
  toast("Doubt image attached!");
}

async function postDoubt() {
  const title = document.getElementById("doubt-title").value.trim();
  const body = document.getElementById("doubt-body").value.trim();
  const subject = document.getElementById("doubt-subject").value;
  if (!title) return toast("Enter a doubt title!");

  toast("Posting & generating vAyu AI reply...");
  const aiReply = await queryGeminiOrFallback(`${subject} Doubt: ${title}. ${body}`, pendingDoubtImg);

  DB.doubts.push({
    id: "d-" + Date.now(),
    userId: currentUser.id,
    userName: currentUser.name,
    subject, title, body,
    image: pendingDoubtImg,
    createdAt: new Date().toLocaleDateString(),
    upvotes: 0,
    aiReply,
    replies: []
  });
  pendingDoubtImg = "";
  saveDB(DB);
  renderDoubtCommunity();
  toast("Doubt posted with AI reply!");
}

function addDoubtReply(doubtId) {
  const inp = document.getElementById(`reply-in-${doubtId}`);
  const text = inp.value.trim();
  if (!text) return;
  const d = DB.doubts.find(x => x.id === doubtId);
  d.replies.push({ id: "r-" + Date.now(), userName: currentUser.name, text, time: "Just now" });
  saveDB(DB);
  renderDoubtCommunity();
}

// ==========================================
// SUPER ADMIN PANEL
// ==========================================
function setAdminSection(sec) {
  adminSection = sec;
  renderAdmin();
}

function renderAdmin() {
  const container = document.getElementById("admin-content");
  const students = DB.users.filter(u => u.role !== "admin");
  const pendingPays = DB.payments.filter(p => p.status === "pending");

  if (adminSection === "overview") {
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;">
        <div class="glass-card"><div style="color:var(--text-muted);font-size:0.8rem;">Total Students</div><h2>${students.length}</h2></div>
        <div class="glass-card"><div style="color:var(--text-muted);font-size:0.8rem;">Total PYQs</div><h2>${DB.questions.length}</h2></div>
        <div class="glass-card"><div style="color:var(--text-muted);font-size:0.8rem;">Pending Payments</div><h2 style="color:var(--warning);">${pendingPays.length}</h2></div>
        <div class="glass-card"><div style="color:var(--text-muted);font-size:0.8rem;">Community Doubts</div><h2>${DB.doubts.length}</h2></div>
      </div>
      <div class="glass-card" style="margin-top:16px;">
        <h3 style="margin-bottom:10px;">📢 Broadcast Notification to All Students</h3>
        <div class="form-group"><input id="bc-title" placeholder="Notification Title"></div>
        <div class="form-group"><input id="bc-body" placeholder="Message body..."></div>
        <button class="btn btn-primary" onclick="sendBroadcast()">Send Notification</button>
      </div>
    `;
  } else if (adminSection === "upload") {
    container.innerHTML = `
      <div class="glass-card" style="margin-bottom:16px;">
        <h3 style="margin-bottom:8px;">📂 Bulk Upload PYQs (CSV / Excel .xlsx)</h3>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:12px;">
          Columns: <code>subject, chapter, year, type, difficulty, question, option_a, option_b, option_c, option_d, answer, explanation</code>
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
          <input type="file" accept=".csv,.xlsx,.xls" onchange="handleBulkUpload(event)" style="max-width:300px;">
          <button class="btn btn-outline btn-sm" onclick="downloadSampleCSV()">⬇ Download Sample CSV</button>
        </div>
      </div>
      <div class="glass-card">
        <h3 style="margin-bottom:10px;">Manage Questions (${DB.questions.length})</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Subject</th><th>Chapter</th><th>Year</th><th>Type</th><th>Question</th><th>Action</th></tr></thead>
            <tbody>
              ${DB.questions.map(q => `
                <tr>
                  <td>${q.subject}</td><td>${q.chapter}</td><td>${q.year}</td><td>${q.type}</td>
                  <td>${q.question.slice(0, 55)}...</td>
                  <td><button class="btn btn-danger btn-sm" onclick="adminDeleteQ('${q.id}')">Delete</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (adminSection === "users") {
    container.innerHTML = `
      <div class="glass-card">
        <h3 style="margin-bottom:10px;">👥 Registered Students (${students.length})</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Password</th><th>Status</th><th>Test Series</th><th>Actions</th></tr></thead>
            <tbody>
              ${students.map(u => `
                <tr>
                  <td>${u.name}</td>
                  <td>${u.email}</td>
                  <td><code>${u.password}</code></td>
                  <td><span class="pill ${u.status === "active" ? "pill-success" : "pill-danger"}">${u.status}</span></td>
                  <td>${u.testSeriesStatus}</td>
                  <td style="display:flex;gap:6px;">
                    <button class="btn btn-outline btn-sm" onclick="adminToggleSuspend('${u.id}')">${u.status === "active" ? "Suspend" : "Activate"}</button>
                    <button class="btn btn-danger btn-sm" onclick="adminDeleteUser('${u.id}')">Terminate</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (adminSection === "payments") {
    container.innerHTML = `
      <div class="glass-card">
        <h3 style="margin-bottom:10px;">💳 Test Series Payments & Approvals</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Student</th><th>UTR / Txn ID</th><th>Form Details</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${DB.payments.length === 0 ? `<tr><td colspan="5">No payment submissions yet.</td></tr>` :
                DB.payments.map(p => `
                  <tr>
                    <td>${p.userName}<br><small>${p.userEmail}</small></td>
                    <td><code>${p.utr}</code></td>
                    <td><small>${JSON.stringify(p.formData)}</small></td>
                    <td><span class="pill">${p.status}</span></td>
                    <td style="display:flex;gap:6px;">
                      <button class="btn btn-success btn-sm" onclick="adminPaymentAction('${p.id}','approved')">Approve</button>
                      <button class="btn btn-danger btn-sm" onclick="adminPaymentAction('${p.id}','rejected')">Reject</button>
                    </td>
                  </tr>
                `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (adminSection === "community") {
    container.innerHTML = `
      <div class="glass-card">
        <h3 style="margin-bottom:10px;">🛡️ Community Moderation (${DB.doubts.length})</h3>
        ${DB.doubts.map(d => `
          <div style="padding:12px;border:1px solid var(--border-glass);border-radius:10px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <strong>${d.title}</strong> <span class="pill">${d.subject}</span>
              <div style="font-size:0.82rem;color:var(--text-muted);">By ${d.userName}: ${d.body}</div>
            </div>
            <button class="btn btn-danger btn-sm" onclick="adminDeleteDoubt('${d.id}')">Delete</button>
          </div>
        `).join("")}
      </div>
    `;
  } else if (adminSection === "settings") {
    const s = DB.settings;
    container.innerHTML = `
      <div class="glass-card">
        <h3 style="margin-bottom:12px;">⚙️ Dynamic App & CMS Settings</h3>
        <div class="form-group"><label>App Name</label><input id="set-appname" value="${s.appName}"></div>
        <div class="form-group"><label>Test Series Offer Price (₹)</label><input id="set-price" type="number" value="${s.testSeriesPrice}"></div>
        <div class="form-group"><label>Test Series Cut Price (₹)</label><input id="set-oldprice" type="number" value="${s.testSeriesOldPrice}"></div>
        <div class="form-group"><label>UPI ID</label><input id="set-upi" value="${s.upiId}"></div>
        <div class="form-group"><label>Upload UPI QR Code Image</label><input type="file" accept="image/*" onchange="adminUploadSettingImg(event, 'qrImage')"></div>
        <div class="form-group"><label>Upload Test Series Banner Image</label><input type="file" accept="image/*" onchange="adminUploadSettingImg(event, 'bannerImage')"></div>
        <div class="form-group"><label>Google Gemini API Key (Free Tier from aistudio.google.com)</label><input id="set-gemini" type="password" value="${s.geminiApiKey}" placeholder="AIzaSy..."></div>
        <div class="form-group"><label>Daily Free vAyu AI Limit per Student</label><input id="set-ailimit" type="number" value="${s.dailyAiLimit}"></div>
        <button class="btn btn-primary" onclick="saveAdminSettings()">Save All Settings</button>
      </div>
    `;
  }
}

function sendBroadcast() {
  const title = document.getElementById("bc-title").value.trim();
  const body = document.getElementById("bc-body").value.trim();
  if (!title || !body) return toast("Fill title and message.");
  DB.notifications.push({ id: "n-" + Date.now(), target: "all", title, body, read: false, time: "Just now" });
  saveDB(DB);
  toast("Broadcast sent to all students!");
  renderAdmin();
}

function handleBulkUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const wb = XLSX.read(ev.target.result, { type: "binary" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);
    let added = 0;
    rows.forEach(r => {
      if (!r.subject || !r.question) return;
      const opts = [r.option_a, r.option_b, r.option_c, r.option_d].filter(Boolean).map(String);
      DB.questions.push({
        id: "q-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        subject: String(r.subject).trim(),
        chapter: String(r.chapter || "General").trim(),
        year: Number(r.year) || 2024,
        type: String(r.type || (opts.length ? "MCQ" : "Subjective")).trim(),
        difficulty: String(r.difficulty || "Medium").trim(),
        question: String(r.question),
        options: opts,
        answer: String(r.answer || ""),
        explanation: String(r.explanation || ""),
        image: String(r.image_url || "")
      });
      added++;
    });
    saveDB(DB);
    toast(`Successfully imported ${added} questions!`);
    renderAdmin();
  };
  reader.readAsBinaryString(file);
}

function downloadSampleCSV() {
  const csv = `subject,chapter,year,type,difficulty,question,option_a,option_b,option_c,option_d,answer,explanation
Maths,Real Numbers,2024,MCQ,Easy,"What is the LCM of 12 and 18?",24,36,48,72,36,"12=2^2*3, 18=2*3^2 => LCM=36"
Science,Electricity,2023,Subjective,Medium,"Define 1 Ohm resistance.",,,,,"If 1 Ampere current flows through a conductor under 1 Volt potential difference, resistance is 1 Ohm.","V = IR"`;
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "AyuEdu_PYQ_Template.csv";
  a.click();
}

function adminDeleteQ(id) {
  DB.questions = DB.questions.filter(q => q.id !== id);
  saveDB(DB);
  toast("Question deleted.");
  renderAdmin();
}

function adminToggleSuspend(uid) {
  const u = DB.users.find(x => x.id === uid);
  u.status = u.status === "active" ? "suspended" : "active";
  saveDB(DB);
  toast(`User ${u.status}.`);
  renderAdmin();
}

function adminDeleteUser(uid) {
  if (!confirm("Permanently terminate this student account?")) return;
  DB.users = DB.users.filter(x => x.id !== uid);
  saveDB(DB);
  toast("Account permanently terminated.");
  renderAdmin();
}

function adminPaymentAction(pid, status) {
  const p = DB.payments.find(x => x.id === pid);
  p.status = status;
  const u = DB.users.find(x => x.id === p.userId);
  if (u) {
    u.testSeriesStatus = status;
    DB.notifications.push({
      id: "n-" + Date.now(),
      target: u.id,
      title: status === "approved" ? "Test Series Unlocked! 🎉" : "Payment Rejected",
      body: status === "approved" ? "Your ₹21 Test Series is now active. Open the Test Series tab to attempt both papers." : "Your UPI transaction could not be verified. Please contact support.",
      read: false,
      time: "Just now"
    });
  }
  saveDB(DB);
  toast(`Payment ${status}!`);
  renderAdmin();
}

function adminDeleteDoubt(id) {
  DB.doubts = DB.doubts.filter(d => d.id !== id);
  saveDB(DB);
  toast("Doubt deleted.");
  renderAdmin();
}

async function adminUploadSettingImg(e, key) {
  const file = e.target.files[0];
  if (!file) return;
  DB.settings[key] = await compressImage(file, 600, 0.75);
  saveDB(DB);
  toast("Image updated!");
}

function saveAdminSettings() {
  DB.settings.appName = document.getElementById("set-appname").value.trim() || "AyuEdu";
  DB.settings.testSeriesPrice = Number(document.getElementById("set-price").value) || 21;
  DB.settings.testSeriesOldPrice = Number(document.getElementById("set-oldprice").value) || 100;
  DB.settings.upiId = document.getElementById("set-upi").value.trim();
  DB.settings.geminiApiKey = document.getElementById("set-gemini").value.trim();
  DB.settings.dailyAiLimit = Number(document.getElementById("set-ailimit").value) || 25;
  saveDB(DB);
  toast("All settings saved!");
}
