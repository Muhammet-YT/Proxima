/* ==========================================
   1. VERİ & STATE YÖNETİMİ (LOCALSTORAGE)
   ========================================== */
let state = {
    tasks: [],
    habits: [],
    categories: [
        { id: 'cat1', name: 'Okul', color: '#FF9F43', emoji: '🎓' },
        { id: 'cat2', name: 'İş', color: '#8E44AD', emoji: '💼' },
        { id: 'cat3', name: 'Kişisel', color: '#4F8CFF', emoji: '👤' },
        { id: 'cat4', name: 'Sağlık', color: '#2ECC71', emoji: '❤️' }
    ],
    stats: { completedTasks: 0, pomodoroSessions: 0 },
    theme: 'dark'
};

function getTodayStr() { 
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function loadData() {
    const saved = localStorage.getItem('proxima_app_data');
    if (saved) {
        try { state = JSON.parse(saved); } catch(e) { console.error("Veri yükleme hatası", e); }
    } else {
        state.tasks = [
            { id: Date.now()+1, title: 'İstemci Taraflı Programlama Proje Teslimi', desc: 'JavaScript final projesi GitHub\'a yüklenecek.', category: 'Okul', priority: 'high', date: getTodayStr(), time: '23:59', recurrence: 'none', reminder: false, reminded: false, completed: false, completedDate: null },
            { id: Date.now()+2, title: 'Belediye Yazılım Stajı Başvurusu', desc: 'Gerekli evraklar toplanıp departmana iletilecek.', category: 'İş', priority: 'high', date: getTodayStr(), time: '14:00', recurrence: 'none', reminder: false, reminded: false, completed: false, completedDate: null }
        ];
        state.habits = [
            { id: Date.now()+10, name: 'Kodlama Pratiği', emoji: '💻', streak: 12, maxStreak: 12, totalDays: 15, lastDone: '', history: [] }
        ];
        saveData();
    }
    applyTheme(); updateCategoryDropdowns(); checkRecurringTasks(); 
}

function saveData() {
    localStorage.setItem('proxima_app_data', JSON.stringify(state));
    updateDashboardStats();
}

function getCategoryDetails(name) {
    return state.categories.find(c => c.name === name) || { color: '#6b7280', emoji: '📌' };
}

/* ==========================================
   2. YEDEKLEME VE DIŞA AKTARMA (JSON & CSV)
   ========================================== */
function exportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const a = document.createElement('a'); a.href = dataStr; a.download = "Proxima_Backup_" + getTodayStr() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    showToast("Yedekleme dosyası indirildi!"); closeModal('settingsModal');
}

function exportCSV() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Görev Adı,Kategori,Öncelik,Tarih,Saat,Durum\n";
    state.tasks.forEach(t => {
        const status = t.completed ? "Tamamlandı" : "Bekliyor";
        csvContent += `${t.id},"${t.title}","${t.category}","${t.priority}","${t.date}","${t.time || ''}","${status}"\n`;
    });
    const a = document.createElement("a"); a.href = encodeURI(csvContent); a.download = "Proxima_Gorevler.csv";
    document.body.appendChild(a); a.click(); a.remove();
    showToast("Görevler Excel (CSV) olarak indirildi!", "success"); closeModal('settingsModal');
}

function importData() {
    const file = document.getElementById('importFile').files[0];
    if (!file) return alert("Lütfen bir JSON dosyası seçin.");
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported && imported.tasks && imported.categories) {
                state = imported; saveData();
                showToast("Veriler başarıyla yüklendi. Yenileniyor...");
                setTimeout(() => location.reload(), 1500);
            } else { alert("Geçersiz format!"); }
        } catch (err) { alert("Dosya okuma hatası."); }
    };
    reader.readAsText(file);
}

/* ==========================================
   3. ARAYÜZ (UI) & BAŞLATMA
   ========================================== */
document.addEventListener('DOMContentLoaded', () => {
    loadData(); renderTasks(); renderHabits(); renderCalendar();
    document.getElementById('dash-date').innerText = new Date().toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    setInterval(checkReminders, 10000);

    const quickInput = document.getElementById('quickTaskInput');
    if(quickInput) {
        quickInput.removeAttribute('onkeypress');
        quickInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && this.value.trim()) {
                state.tasks.push({
                    id: Date.now(), title: this.value.trim(), desc: '', category: state.categories[0]?.name || 'Kişisel', priority: 'med',
                    date: getTodayStr(), time: '', recurrence: 'none', reminder: false, reminderDate: '', reminderTime: '', reminded: false, completed: false, completedDate: null
                });
                saveData(); renderTasks(); renderCalendar(); renderMiniTasks(); this.value = ''; 
            }
        });
    }
});

function testNotification() {
    showToast("🔔 Bildirim Testi Başarılı!", "info");
    try { new Audio('https://actions.google.com/sounds/v1/alarms/bugle_tune.ogg').play().catch(()=>{}); } catch(e) {}
    if (Notification.permission === "granted") new Notification("Proxima Devrede", { body: "Proxima bildirimleri sorunsuz çalışıyor." });
}

document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        if(item.querySelector('.fa-tags') || item.querySelector('.fa-gear')) return; 
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        item.classList.add('active');
        const target = item.getAttribute('data-target');
        document.getElementById(target).classList.add('active');
        if(window.innerWidth <= 768) toggleMobileMenu();
        if(target === 'calendar') renderCalendar();
    });
});

function toggleTheme() { state.theme = state.theme === 'dark' ? 'light' : 'dark'; applyTheme(); saveData(); }
function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const themeBtn = document.querySelector('.theme-toggle i');
    if(themeBtn) themeBtn.className = `fa-solid ${state.theme === 'dark' ? 'fa-sun' : 'fa-moon'}`;
}
function toggleMobileMenu() { document.getElementById('sidebar').classList.toggle('open'); }
function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { 
    document.getElementById(id).classList.remove('active'); 
    if(['taskModal', 'habitModal', 'categoryModal'].includes(id)) document.getElementById(id.replace('Modal', 'Form')).reset();
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div'); toast.className = 'toast';
    toast.innerHTML = type === 'success' ? `<i class="fa-solid fa-circle-check" style="color:var(--success); font-size:20px;"></i> <span>${message}</span>` : `<i class="fa-solid fa-bell" style="color:var(--primary); font-size:20px;"></i> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('hiding'), 3700);
    setTimeout(() => toast.remove(), 4000);
}

/* ==========================================
   4. KATEGORİ SİSTEMİ
   ========================================== */
function updateCategoryDropdowns() {
    const taskCat = document.getElementById('taskCategory'), filterCat = document.getElementById('filterCategory');
    if(taskCat) taskCat.innerHTML = ''; if(filterCat) filterCat.innerHTML = '<option value="all">Tüm Kategoriler</option>';
    state.categories.forEach(cat => {
        const opt = `<option value="${cat.name}">${cat.emoji} ${cat.name}</option>`;
        if(taskCat) taskCat.innerHTML += opt; if(filterCat) filterCat.innerHTML += opt;
    });
    renderCategoryList();
}
function handleCategorySubmit(e) {
    e.preventDefault();
    const name = document.getElementById('catName').value.trim(), emoji = document.getElementById('catEmoji').value, color = document.getElementById('catColor').value;
    const idx = state.categories.findIndex(c => c.name.toLowerCase() === name.toLowerCase());
    if(idx > -1) { state.categories[idx].emoji = emoji; state.categories[idx].color = color; showToast('Güncellendi.'); } 
    else { state.categories.push({ id: 'cat_'+Date.now(), name, color, emoji }); showToast('Eklendi.'); }
    saveData(); updateCategoryDropdowns(); renderTasks(); renderCalendar(); closeModal('categoryModal');
}
function deleteCategory(name) {
    if(state.categories.length <= 1) return showToast('En az 1 kategori bırakmalısın!', 'error');
    if(confirm(`"${name}" silinsin mi?`)) {
        state.categories = state.categories.filter(c => c.name !== name);
        state.tasks.forEach(t => { if(t.category === name) t.category = state.categories[0].name; });
        saveData(); updateCategoryDropdowns(); renderTasks(); renderCalendar();
    }
}
function renderCategoryList() {
    const cont = document.getElementById('categoryListContainer'); if(!cont) return;
    cont.innerHTML = state.categories.map(cat => `<div class="tag" style="background:${cat.color}20; color:${cat.color}; border:1px solid ${cat.color}50; padding:8px 12px; border-radius: 8px;">${cat.emoji} ${cat.name} <i class="fa-solid fa-xmark" style="margin-left:12px; cursor:pointer; color:var(--text-muted);" onclick="deleteCategory('${cat.name}')"></i></div>`).join('');
}

/* ==========================================
   5. GÖREVLER & HATIRLATICI
   ========================================== */
let draggedTaskId = null;

function checkReminders() {
    const now = new Date(), todayStr = getTodayStr(), timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    let updated = false;
    state.tasks.forEach(task => {
        if (!task.completed && task.reminder && !task.reminded && task.reminderDate && task.reminderTime) {
            if (task.reminderDate < todayStr || (task.reminderDate === todayStr && task.reminderTime <= timeStr)) {
                showToast(`🔔 HATIRLATMA: ${task.title}`, 'info');
                try { new Audio('https://actions.google.com/sounds/v1/alarms/bugle_tune.ogg').play().catch(()=>{}); } catch(e) {}
                if (Notification.permission === "granted") new Notification("Proxima Hatırlatıcı", { body: task.title });
                task.reminded = true; updated = true;
            }
        }
    });
    if (updated) { saveData(); renderTasks(); }
}

function toggleReminderInputs() {
    const checked = document.getElementById('taskReminder').checked, div = document.getElementById('reminderInputsDiv');
    div.style.display = checked ? 'flex' : 'none';
    if(checked) document.getElementById('reminderDate').value = document.getElementById('taskDate').value || getTodayStr();
    else { document.getElementById('reminderDate').value = ''; document.getElementById('reminderTime').value = ''; }
}

function checkRecurringTasks() {
    const today = getTodayStr(); let added = false;
    state.tasks.forEach(task => {
        if(task.recurrence !== 'none' && task.completed && task.date < today) {
            let nD = new Date(task.date); nD.setDate(nD.getDate() + (task.recurrence === 'daily' ? 1 : 7));
            const nDStr = nD.toLocaleDateString('en-CA');
            if(!state.tasks.find(t => t.title === task.title && t.date === nDStr)) {
                state.tasks.push({ ...task, id: Date.now()+Math.random(), date: nDStr, completed: false, completedDate: null, reminded: false, reminderDate: task.reminder ? nDStr : '' });
                added = true;
            }
        }
    });
    if(added) saveData();
}

function openTaskModal(taskId = null) {
    document.getElementById('taskForm').reset();
    if(taskId) {
        document.getElementById('taskModalTitle').innerText = "Görevi Düzenle";
        const task = state.tasks.find(t => t.id === taskId);
        document.getElementById('taskId').value = task.id; document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDesc').value = task.desc || ''; document.getElementById('taskCategory').value = task.category;
        document.getElementById('taskPriority').value = task.priority; document.getElementById('taskDate').value = task.date;
        document.getElementById('taskTime').value = task.time || ''; document.getElementById('taskRecurrence').value = task.recurrence || 'none';
        document.getElementById('taskReminder').checked = task.reminder || false; document.getElementById('reminderDate').value = task.reminderDate || '';
        document.getElementById('reminderTime').value = task.reminderTime || ''; toggleReminderInputs();
    } else {
        document.getElementById('taskModalTitle').innerText = "Yeni Görev";
        document.getElementById('taskId').value = ''; document.getElementById('taskDate').value = getTodayStr();
        document.getElementById('taskReminder').checked = false; toggleReminderInputs();
    }
    openModal('taskModal');
}

function handleTaskSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('taskId').value, hasRem = document.getElementById('taskReminder').checked, rD = document.getElementById('reminderDate').value, rT = document.getElementById('reminderTime').value;
    if(hasRem && (!rD || !rT)) return alert("Tarih ve Saat zorunlu.");
    const data = { title: document.getElementById('taskTitle').value, desc: document.getElementById('taskDesc').value, category: document.getElementById('taskCategory').value, priority: document.getElementById('taskPriority').value, date: document.getElementById('taskDate').value, time: document.getElementById('taskTime').value, recurrence: document.getElementById('taskRecurrence').value, reminder: hasRem, reminderDate: hasRem ? rD : '', reminderTime: hasRem ? rT : '', reminded: false };
    
    if(id) { const idx = state.tasks.findIndex(t => t.id == id); state.tasks[idx] = { ...state.tasks[idx], ...data }; showToast('Güncellendi.'); } 
    else { state.tasks.push({ ...data, id: Date.now(), completed: false, completedDate: null }); showToast('Eklendi.'); }
    saveData(); renderTasks(); renderCalendar(); closeModal('taskModal'); if(window.pipWindow) renderMiniTasks();
}

function toggleTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if(task) {
        task.completed = !task.completed;
        if(task.completed) { state.stats.completedTasks++; task.completedDate = getTodayStr(); } 
        else { if(state.stats.completedTasks > 0) state.stats.completedTasks--; task.completedDate = null; }
        saveData(); renderTasks(); checkRecurringTasks(); renderCalendar(); if(window.pipWindow) renderMiniTasks();
    }
}

let deletedTaskCache = null;
function deleteTask(id) {
    const idx = state.tasks.findIndex(t => t.id === id); if(idx === -1) return;
    deletedTaskCache = state.tasks[idx]; state.tasks.splice(idx, 1);
    saveData(); renderTasks(); renderCalendar(); if(window.pipWindow) renderMiniTasks();
    showUndoToast('Görev silindi.', restoreTask);
}
function restoreTask() {
    if(deletedTaskCache) { state.tasks.push(deletedTaskCache); deletedTaskCache = null; saveData(); renderTasks(); renderCalendar(); if(window.pipWindow) renderMiniTasks(); showToast('Geri getirildi!'); }
}
function showUndoToast(msg, cb) {
    const cont = document.getElementById('toast-container'), t = document.createElement('div'); t.className = 'toast';
    t.innerHTML = `<div style="display:flex; align-items:center; gap:12px; flex:1;"><i class="fa-solid fa-trash-can" style="color:var(--danger); font-size:20px;"></i><span>${msg}</span></div><button class="btn btn-glass" style="padding:6px 12px;" id="undoBtn">Geri Al <i class="fa-solid fa-rotate-left"></i></button>`;
    cont.appendChild(t);
    t.querySelector('#undoBtn').onclick = () => { cb(); t.classList.add('hiding'); setTimeout(()=>t.remove(),300); };
    setTimeout(() => { if(t.parentElement) t.classList.add('hiding'); }, 4000); 
    setTimeout(() => { if(t.parentElement) t.remove(); deletedTaskCache = null; }, 4300);
}

function filterTasks() {
    const q = document.getElementById('searchInput')?.value.toLowerCase() || '', cF = document.getElementById('filterCategory')?.value || 'all', sF = document.getElementById('filterStatus')?.value || 'all';
    // DİKKAT: .sort() kaldırıldı ki kullanıcının sürükle bırak ile yaptığı manuel sıralama bozulmasın
    const filtered = state.tasks.filter(t => (t.title.toLowerCase().includes(q) || (t.desc && t.desc.toLowerCase().includes(q))) && (cF === 'all' || t.category === cF) && (sF === 'all' || (sF === 'completed' && t.completed) || (sF === 'pending' && !t.completed)));
    renderTaskListItems(filtered);
}
function renderTasks() { filterTasks(); updateDailyProgress(); }

function renderTaskListItems(arr) {
    const mainL = document.getElementById('main-task-list');
    const dashL = document.getElementById('dash-task-list');
    const today = getTodayStr();
    
    if(mainL) mainL.innerHTML = ''; 
    if(dashL) dashL.innerHTML = '';
    
    arr.forEach(t => {
        const cat = getCategoryDetails(t.category);
        const prio = t.priority === 'high' ? 'Yüksek' : t.priority === 'med' ? 'Orta' : 'Düşük';
        const html = `
            <div class="task-item glass ${t.completed ? 'completed' : ''}" draggable="true" ondragstart="drag(event, ${t.id})" ondragend="dragEnd(event)" ondragover="allowDropSort(event)" ondragleave="dragLeaveSort(event)" ondrop="dropSort(event, ${t.id})">
                <div class="task-checkbox" onclick="toggleTask(${t.id})"></div>
                <div class="task-content">
                    <div class="task-title">${t.title}</div>
                    ${t.desc ? `<div class="task-desc">${t.desc}</div>` : ''}
                    <div class="task-meta">
                        <span class="tag" style="background:${cat.color}20; color:${cat.color}">${cat.emoji} ${t.category}</span>
                        <span class="tag priority-${t.priority}">${prio}</span>
                        <span class="tag time-tag"><i class="fa-regular fa-calendar"></i> ${t.date} ${t.time ? '| ' + t.time : ''}</span>
                        ${t.reminder && !t.reminded && !t.completed ? `<span class="tag reminder-tag"><i class="fa-solid fa-bell"></i> ${t.reminderTime}</span>` : ''}
                        ${t.recurrence !== 'none' ? `<span class="tag recurring-tag"><i class="fa-solid fa-rotate"></i></span>` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn-icon" onclick="openTaskModal(${t.id})"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-icon" onclick="deleteTask(${t.id})"><i class="fa-solid fa-trash" style="color:var(--danger)"></i></button>
                </div>
            </div>`;
        
        if(mainL) mainL.innerHTML += html; 
        
        // GÜNCELLEME: Görev Dashboard'da görünmeli mi? (Bugünün görevleri + Gecikmişler + Bugün bitirdiğin eski görevler)
        if(dashL && (t.date === today || (!t.completed && t.date < today) || (t.completed && t.completedDate === today))) {
            dashL.innerHTML += html;
        }
    });
    
    if(mainL && !mainL.innerHTML) mainL.innerHTML = `<div class="empty-state"><i class="fa-solid fa-box-open"></i><p>Görev bulunamadı.</p></div>`;
    if(dashL && !dashL.innerHTML) dashL.innerHTML = `<div class="empty-state"><i class="fa-solid fa-mug-hot"></i><p>Bugün için bekleyen işin yok!</p></div>`;
}

/* ==========================================
   6. MİNİ MOD (PiP)
   ========================================== */
async function toggleMiniTasks() {
    const widget = document.getElementById('miniTasksWidget');
    if (!('documentPictureInPicture' in window)) return alert("Tarayıcınız masaüstü widget desteklemiyor.");
    if (window.pipWindow) return window.pipWindow.close();
    try {
        const pip = await documentPictureInPicture.requestWindow({ width: 340, height: 480 }); window.pipWindow = pip;
        [...document.styleSheets].forEach(s => {
            try { const style = document.createElement('style'); style.textContent = [...s.cssRules].map(r => r.cssText).join(''); pip.document.head.appendChild(style); } 
            catch(e) { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = s.href; pip.document.head.appendChild(link); }
        });
        pip.document.head.innerHTML += `<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">`;
        pip.document.body.setAttribute('data-theme', state.theme); pip.document.body.style.backgroundColor = 'var(--bg-color)'; pip.document.body.style.overflow = 'hidden';
        widget.style.cssText = 'display:flex; flex-direction:column; width:100vw; height:100vh; border-radius:0;'; pip.document.body.appendChild(widget); renderMiniTasks();
        
        // Mini Mod Ekleme Input'u için
        const pipInput = pip.document.getElementById('quickTaskInput');
        if(pipInput) {
            pipInput.onkeypress = function(e) {
                if (e.key === 'Enter' && this.value.trim()) {
                    state.tasks.push({ id: Date.now(), title: this.value.trim(), desc: '', category: state.categories[0]?.name || 'Kişisel', priority: 'med', date: getTodayStr(), time: '', recurrence: 'none', reminder: false, reminderDate: '', reminderTime: '', reminded: false, completed: false, completedDate: null });
                    saveData(); renderTasks(); renderCalendar(); renderMiniTasks(); this.value = ''; 
                }
            };
            setTimeout(() => pipInput.focus(), 300);
        }
        
        pip.addEventListener('pagehide', () => { widget.style.display = 'none'; document.body.appendChild(widget); window.pipWindow = null; renderTasks(); });
    } catch (e) { console.error("PiP Hatası:", e); }
}
function renderMiniTasks() {
    const doc = window.pipWindow ? window.pipWindow.document : document, list = doc.getElementById('mini-tasks-list'); if(!list) return;
    const sorted = [...state.tasks].sort((a,b) => (a.completed === b.completed) ? 0 : a.completed ? 1 : -1); list.innerHTML = '';
    sorted.forEach(t => {
        const d = doc.createElement('div'); d.className = `mini-task-item ${t.completed ? 'completed' : ''}`;
        d.innerHTML = `<div class="mini-task-checkbox"></div><div class="mini-task-title">${t.title}</div><i class="fa-solid fa-chevron-right" style="font-size: 10px; opacity: 0.3;"></i>`;
        d.querySelector('.mini-task-checkbox').onclick = () => toggleTask(t.id);
        d.querySelector('.mini-task-title').onclick = function() { this.classList.toggle('expanded'); }; list.appendChild(d);
    });
    if(!sorted.length) list.innerHTML = `<div style="text-align:center; padding: 40px 10px; color:var(--text-muted);">Görev yok.</div>`;
}

/* ==========================================
   7. TAKVİM
   ========================================== */
let currentCalDate = new Date();
function renderCalendar() {
    const grid = document.getElementById('calendar-grid'); if(!grid) return;
    grid.innerHTML = `<div class="day-name">Pzt</div><div class="day-name">Sal</div><div class="day-name">Çar</div><div class="day-name">Per</div><div class="day-name">Cum</div><div class="day-name">Cmt</div><div class="day-name">Paz</div>`;
    const y = currentCalDate.getFullYear(), m = currentCalDate.getMonth();
    document.getElementById('currentMonthYear').innerText = `${["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"][m]} ${y}`;
    const fDI = new Date(y, m, 1).getDay(), offset = fDI === 0 ? 6 : fDI - 1, dIM = new Date(y, m + 1, 0).getDate(), pMD = new Date(y, m, 0).getDate(), today = getTodayStr();
    for(let i=offset; i>0; i--) grid.innerHTML += `<div class="calendar-day other-month"><div class="date-number">${pMD - i + 1}</div></div>`;
    for(let i=1; i<=dIM; i++) {
        const dStr = `${y}-${String(m+1).padStart(2,'0')}-${String(i).padStart(2,'0')}`;
        const tHTML = state.tasks.filter(t => t.date === dStr).sort((a,b) => (a.time||"24:00").localeCompare(b.time||"24:00")).map(t => {
            const c = getCategoryDetails(t.category);
            return `<div class="cal-task" style="background:${c.color}${t.completed?'50':''}; text-decoration:${t.completed?'line-through':'none'}" onclick="event.stopPropagation(); openTaskModal(${t.id})">${t.time?`<b>${t.time}</b>`:c.emoji} ${t.title}</div>`;
        }).join('');
        grid.innerHTML += `<div class="calendar-day ${dStr===today?'today':''}" onclick="document.getElementById('taskDate').value='${dStr}'; openModal('taskModal');" ondragover="allowDrop(event)" ondragleave="dragLeave(event)" ondrop="drop(event, '${dStr}')"><div class="date-number">${i}</div>${tHTML}</div>`;
    }
    const rem = (Math.ceil((offset + dIM) / 7) * 7) - (offset + dIM);
    for(let i=1; i<=rem; i++) grid.innerHTML += `<div class="calendar-day other-month"><div class="date-number">${i}</div></div>`;
}
function changeMonth(dir) { currentCalDate.setMonth(currentCalDate.getMonth() + dir); renderCalendar(); }

/* ==========================================
   8. ALIŞKANLIKLAR
   ========================================== */
function handleHabitSubmit(e) {
    e.preventDefault();
    state.habits.push({ id: Date.now(), name: document.getElementById('habitName').value, emoji: document.getElementById('habitEmoji').value, streak: 0, maxStreak: 0, totalDays: 0, lastDone: '', history: [] });
    saveData(); renderHabits(); closeModal('habitModal'); showToast('Başlatıldı!');
}
function checkHabit(id) {
    const h = state.habits.find(x => x.id === id), today = getTodayStr();
    if(h.lastDone !== today) {
        let yest = new Date(); yest.setDate(yest.getDate()-1);
        if(h.lastDone === yest.toLocaleDateString('en-CA')) h.streak++; else h.streak = 1;
        if(h.streak > h.maxStreak) h.maxStreak = h.streak;
        h.totalDays++; h.lastDone = today; h.history.push(today);
        saveData(); renderHabits(); showToast(`${h.name} +1 🔥`);
    }
}
function deleteHabit(id) { if(confirm('Silinsin mi?')) { state.habits = state.habits.filter(h => h.id !== id); saveData(); renderHabits(); } }
function renderHabits() {
    const g = document.getElementById('habit-grid'), d = document.getElementById('dash-habit-list'), today = getTodayStr();
    if(g) g.innerHTML = ''; if(d) d.innerHTML = '';
    state.habits.forEach(h => {
        const done = h.lastDone === today;
        if(g) g.innerHTML += `<div class="habit-card glass"><div style="position:absolute; top:16px; right:16px; cursor:pointer;" onclick="deleteHabit(${h.id})"><i class="fa-solid fa-trash hover-danger"></i></div><div class="habit-header"><div class="habit-icon">${h.emoji}</div><div class="habit-info"><h3>${h.name}</h3><p>Son: ${h.lastDone||'Hiç'}</p></div></div><div class="streak-badge"><i class="fa-solid fa-fire"></i> ${h.streak} Gün</div><div class="habit-stats"><div><span>Toplam</span><strong>${h.totalDays||0}</strong></div><div><span>En İyi</span><strong>${h.maxStreak||0}</strong></div></div><button class="habit-btn ${done?'done':''}" onclick="checkHabit(${h.id})" ${done?'disabled':''}>${done?'Tamamlandı':'Yaptım'}</button></div>`;
        if(d) d.innerHTML += `<div class="habit-compact-item"><div style="display:flex; align-items:center; gap:12px; font-weight:500;"><span style="font-size:24px;">${h.emoji}</span><span>${h.name}</span></div><div style="display:flex; align-items:center; gap:16px;"><span style="color:var(--warning); font-weight:700;"><i class="fa-solid fa-fire"></i> ${h.streak}</span>${done?'<i class="fa-solid fa-circle-check" style="color:var(--success); font-size:24px;"></i>':`<button class="btn-icon" style="background:var(--success); color:white; padding:6px 12px; border-radius:8px;" onclick="checkHabit(${h.id})">Yap</button>`}</div></div>`;
    });
    if(g && !g.innerHTML) g.innerHTML = '<div class="empty-state w-full" style="grid-column: 1/-1"><p>Alışkanlık yok.</p></div>';
}

/* ==========================================
   9. POMODORO
   ========================================== */
let pomoTimer = null, targetTime = 0, initialDuration = 25*60, isRunning = false;
function toggleCustomTimer() { const d = document.getElementById('customTimerDiv'); d.style.display = d.style.display === 'none' ? 'flex' : 'none'; }
function updateTimerDisplay(sL) {
    if(sL < 0) sL = 0; const m = Math.floor(sL/60), s = sL%60;
    document.getElementById('time-display').innerText = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    document.title = isRunning ? `(${m}:${String(s).padStart(2,'0')}) Odaklan!` : "Proxima";
    const circle = document.getElementById('timerCircle');
    if(circle) circle.style.boxShadow = `inset 0 -${((initialDuration-sL)/initialDuration)*320}px 0 0 ${document.getElementById('timer-type').innerText.includes('MOLA') ? 'rgba(46,213,115,0.4)' : 'rgba(79,140,255,0.4)'}, 0 0 40px rgba(0,0,0,0.1)`;
}
function setTimer(m, tN, btn) {
    clearInterval(pomoTimer); isRunning = false; document.getElementById('startTimerBtn').innerHTML = '<i class="fa-solid fa-play"></i> Başlat';
    initialDuration = m * 60; targetTime = Date.now() + (initialDuration * 1000); 
    document.getElementById('timer-type').innerText = tN.toUpperCase(); 
    document.querySelectorAll('.btn-timer-opt').forEach(b => b.classList.remove('active')); if(btn) btn.classList.add('active');
    updateTimerDisplay(initialDuration); 
}
function setCustomTimer() { 
    const m = parseInt(document.getElementById('customMin').value)||0, s = parseInt(document.getElementById('customSec').value)||0;
    if(m||s) { setTimer(m+(s/60), 'ÖZEL SÜRE', null); document.getElementById('customTimerDiv').style.display = 'none'; }
}
function toggleTimer() {
    const btn = document.getElementById('startTimerBtn');
    if(isRunning) { clearInterval(pomoTimer); btn.innerHTML = '<i class="fa-solid fa-play"></i> Devam Et'; initialDuration = Math.max(0, Math.round((targetTime-Date.now())/1000)); } 
    else {
        targetTime = Date.now() + (initialDuration * 1000);
        pomoTimer = setInterval(() => {
            let left = Math.round((targetTime - Date.now())/1000); updateTimerDisplay(left);
            if(left <= 0) {
                clearInterval(pomoTimer); if(document.getElementById('timer-type').innerText === 'POMODORO') { state.stats.pomodoroSessions++; saveData(); }
                showToast('Zaman doldu! Harika.', 'info'); try{new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg').play();}catch(e){} resetTimer();
            }
        }, 1000);
        btn.innerHTML = '<i class="fa-solid fa-pause"></i> Duraklat';
    }
    isRunning = !isRunning;
}
function resetTimer() { clearInterval(pomoTimer); isRunning = false; document.getElementById('startTimerBtn').innerHTML = '<i class="fa-solid fa-play"></i> Başlat'; updateTimerDisplay(initialDuration); }

/* ==========================================
   10. İSTATİSTİKLER VE GRAFİK
   ========================================== */
function updateDashboardStats() {
    if(document.getElementById('stat-completed')) document.getElementById('stat-completed').innerText = state.stats.completedTasks;
    if(document.getElementById('stat-pending')) document.getElementById('stat-pending').innerText = state.tasks.filter(t => !t.completed).length;
    if(document.getElementById('stat-pomo')) document.getElementById('stat-pomo').innerText = state.stats.pomodoroSessions;
    const c = document.getElementById('weekly-chart'); if(!c) return; c.innerHTML = '';
    const counts = [];
    for(let i=6; i>=0; i--) {
        let d = new Date(); d.setDate(d.getDate()-i); const dS = d.toLocaleDateString('en-CA');
        counts.push({ l: d.toLocaleDateString('tr-TR', {weekday:'short'}), v: state.tasks.filter(t => t.completed && t.completedDate === dS).length });
    }
    const max = Math.max(...counts.map(x=>x.v), 1);
    counts.forEach(x => { c.innerHTML += `<div class="chart-col"><div class="chart-bar" style="height:${x.v===0?5:(x.v/max)*90}%;" data-val="${x.v}"></div><div class="chart-label">${x.l}</div></div>`; });
}

/* ==========================================
   11. GÜNLÜK İLERLEME ÇUBUĞU (GÜNCELLENDİ)
   ========================================== */
function updateDailyProgress() {
    const today = getTodayStr();
    
    // Dashboard'da görünmesi gereken tüm görevleri bul (Bugünün görevleri + Gecikmişler + Bugün tamamlanan tüm eski görevler)
    const dashboardTasks = state.tasks.filter(t => 
        t.date === today || 
        (t.date < today && !t.completed) || 
        (t.completed && t.completedDate === today)
    );

    const total = dashboardTasks.length;
    // Bu liste içinden 'completed' olanları say
    const completed = dashboardTasks.filter(t => t.completed).length;

    const pT = document.getElementById('progress-text');
    const pF = document.getElementById('progress-fill');
    const pI = document.getElementById('progress-icon');

    if(pT && pF && pI) {
        pT.innerText = `${completed} / ${total}`;
        const pct = total === 0 ? 0 : (completed / total) * 100;
        pF.style.width = `${pct}%`;

        // Yüzde 100 olunca kupa ikonu ve yeşil renk
        if(pct === 100 && total > 0) { 
            pF.style.background = 'var(--success)'; 
            pT.style.color = 'var(--success)'; 
            pI.style.color = 'var(--success)'; 
            pI.style.transform = 'scale(1.2) rotate(-10deg)'; 
            pI.innerHTML = '<i class="fa-solid fa-trophy"></i>'; 
        } else { 
            pF.style.background = 'var(--primary)'; 
            pT.style.color = 'var(--primary)'; 
            pI.style.color = 'var(--text-muted)'; 
            pI.style.transform = 'scale(1)'; 
            pI.innerHTML = '<i class="fa-solid fa-rocket"></i>'; 
        }
    }
}

/* ==========================================
   12. SÜRÜKLE BIRAK (DRAG & DROP)
   ========================================== */
function drag(ev, id) { draggedTaskId = id; ev.target.classList.add('dragging'); }
function dragEnd(ev) { ev.target.classList.remove('dragging'); draggedTaskId = null; document.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('drag-over')); }
function allowDrop(ev) { ev.preventDefault(); ev.currentTarget.classList.add('drag-over'); }
function dragLeave(ev) { ev.currentTarget.classList.remove('drag-over'); }

// Takvim üzerine bırakma işlemi
function drop(ev, dateStr) { 
    ev.preventDefault(); ev.currentTarget.classList.remove('drag-over');
    if(draggedTaskId) {
        const t = state.tasks.find(x => x.id == draggedTaskId);
        if(t && t.date !== dateStr) { t.date = dateStr; t.reminded = false; saveData(); renderTasks(); renderCalendar(); showToast('Tarih güncellendi.'); }
    }
}

// Görevleri listesinde sıralamak (Drag & Drop Sorting)
function allowDropSort(ev) { 
    ev.preventDefault(); const mid = ev.currentTarget.getBoundingClientRect().top + (ev.currentTarget.getBoundingClientRect().height / 2);
    if(ev.clientY < mid) { ev.currentTarget.classList.add('drag-over-top'); ev.currentTarget.classList.remove('drag-over-bottom'); } 
    else { ev.currentTarget.classList.add('drag-over-bottom'); ev.currentTarget.classList.remove('drag-over-top'); }
}
function dragLeaveSort(ev) { ev.currentTarget.classList.remove('drag-over-top', 'drag-over-bottom'); }
function dropSort(ev, targetId) { 
    ev.preventDefault(); ev.stopPropagation(); // Takvime düşmesini engeller
    ev.currentTarget.classList.remove('drag-over-top', 'drag-over-bottom');
    if (!draggedTaskId || draggedTaskId == targetId) return;
    const dI = state.tasks.findIndex(t => t.id == draggedTaskId); let tI = state.tasks.findIndex(t => t.id == targetId);
    if (dI > -1 && tI > -1) {
        const after = ev.clientY >= (ev.currentTarget.getBoundingClientRect().top + ev.currentTarget.getBoundingClientRect().height / 2);
        const [item] = state.tasks.splice(dI, 1);
        tI = state.tasks.findIndex(t => t.id == targetId); // Splice sonrası index kayabilir
        state.tasks.splice(after ? tI + 1 : tI, 0, item);
        saveData(); renderTasks(); if(window.pipWindow) renderMiniTasks();
    }
}

/* ==========================================
   13. ODAK SESLERİ (AMBIENT NOISE)
   ========================================== */
const ambientAudio = {
    rain: new Audio('https://actions.google.com/sounds/v1/water/rain_on_roof.ogg'),
    cafe: new Audio('https://actions.google.com/sounds/v1/crowds/cafe_chatter.ogg'),
    fire: new Audio('https://actions.google.com/sounds/v1/foley/crackling_fire.ogg')
};
Object.values(ambientAudio).forEach(a => a.loop = true);
let activeSoundId = null;

function toggleSound(soundId, btn) {
    document.querySelectorAll('.sound-btn').forEach(b => { b.style.color = 'var(--text-muted)'; b.style.background = 'transparent'; });
    if (activeSoundId === soundId) { ambientAudio[soundId].pause(); activeSoundId = null; } 
    else {
        if (activeSoundId) ambientAudio[activeSoundId].pause();
        ambientAudio[soundId].play().catch(e => console.log("Ses engellendi."));
        activeSoundId = soundId;
        btn.style.color = 'var(--primary)'; btn.style.background = 'var(--primary-glow)'; btn.style.borderRadius = '12px'; btn.style.padding = '8px 12px';
    }
}

/* ==========================================
   14. KLAVYE KISAYOLLARI
   ========================================== */
document.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key.toLowerCase() === 'n') { e.preventDefault(); openTaskModal(); }
    if (e.key.toLowerCase() === 'p') { e.preventDefault(); document.querySelector('[data-target="pomodoro"]').click(); }
    if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
});