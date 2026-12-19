/* =====================================================================
1. FIREBASE CONFIGURATION (PASTE YOUR KEYS HERE)
   ===================================================================== */
const firebaseConfig = {
    apiKey: "AIzaSyDDZFIH-4EkZ3vXvRvKkQPEOwzk1_MuxZ0",
  authDomain: "neas-pm-report-manager.firebaseapp.com",
  projectId: "neas-pm-report-manager",
  storageBucket: "neas-pm-report-manager.firebasestorage.app",
  messagingSenderId: "1015685833636",
  appId: "1:1015685833636:web:390c4486539e9c9e985731"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();
db.enablePersistence({ synchronizeTabs: true }).catch(() => {});

/* =====================================================================
2. COMPANY BRANDING & CORE UTILITIES
   ===================================================================== */
const COMPANY_INFO = {
    name: 'New England Air Systems',
    division: 'Service Department',
    address: 'Williston, VT',
    phone: '(802) 864-3800',
    website: 'www.neas.com'
};

const SESSION_STORAGE_KEY = 'neas_pm_user_profile_v1';
window.currentUserProfile = null;

function getCompanyLogoSvg(sizeClass = 'w-10 h-10') {
    return `
        <svg viewBox="0 0 64 64" class="${sizeClass} shrink-0" xmlns="http://www.w3.org/2000/svg" aria-label="NEAS Logo">
            <rect width="64" height="64" rx="14" fill="#b91c1c"/>
            <path d="M16 44V20h6l12 16V20h6v24h-6L22 28v16h-6z" fill="#ffffff"/>
            <circle cx="48" cy="20" r="4" fill="#fca5a5"/>
        </svg>
    `;
}

function isAdmin() {
    return window.currentUserProfile?.role === 'Office Admin';
}

function esc(val) {
    return String(val === null || val === undefined ? '' : val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function formatDate(val) {
    if (!val) return '—';
    const raw = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        const [y, m, d] = raw.split('-').map(Number);
        return new Date(y, m - 1, d).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw;
    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

function normalizeType(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function matchesSearchQuery(fields, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    const haystack = (Array.isArray(fields) ? fields : [fields])
        .map(f => String(f || '').toLowerCase())
        .join(' ');
    return q.split(/\s+/).every(token => haystack.includes(token));
}

function getStatusBadgeClass(status) {
    switch (status) {
        case 'Approved & Closed':
            return 'bg-emerald-100 text-emerald-800';
        case 'Pending Office Review':
            return 'bg-amber-100 text-amber-800';
        case 'In Progress':
            return 'bg-blue-100 text-blue-800';
        case 'Open':
        default:
            return 'bg-slate-200 text-slate-800';
    }
}

function compressImage(file, maxDim = 1280, quality = 0.72) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.onload = (e) => {
            const img = new Image();
            img.onerror = () => reject(new Error('Invalid image file.'));
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    if (width > height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

/* =====================================================================
3. TOAST NOTIFICATIONS & CENTERED MODALS
   ===================================================================== */
function showToast(message, type = 'info', duration = 3200) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none';
        document.body.appendChild(container);
    }

    const palette = {
        success: 'bg-emerald-600 text-white border-emerald-700',
        error: 'bg-rose-600 text-white border-rose-700',
        warning: 'bg-amber-500 text-slate-950 border-amber-600',
        info: 'bg-slate-900 text-white border-slate-800'
    };
    const icon = {
        success: 'fa-circle-check',
        error: 'fa-circle-exclamation',
        warning: 'fa-triangle-exclamation',
        info: 'fa-circle-info'
    };

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-xs font-bold transition-all duration-300 ${palette[type] || palette.info}`;
    toast.innerHTML = `
        <i class="fa-solid ${icon[type] || icon.info} text-sm shrink-0"></i>
        <span class="leading-snug">${esc(message)}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

function openModal(title, bodyHtml, footerHtml = '', maxWidthClass = 'max-w-lg') {
    let backdrop = document.getElementById('modal-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'modal-backdrop';
        document.body.appendChild(backdrop);
    }
    backdrop.className = 'fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto';
    backdrop.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full ${maxWidthClass} max-h-[90vh] flex flex-col overflow-hidden my-auto" onclick="event.stopPropagation()">
            <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50 shrink-0">
                <h3 class="text-sm font-extrabold text-slate-900 truncate">${esc(title)}</h3>
                <button type="button" onclick="closeModal()" class="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 flex items-center justify-center transition">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="p-5 overflow-y-auto flex-1">${bodyHtml}</div>
            ${footerHtml ? `<div class="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2 shrink-0">${footerHtml}</div>` : ''}
        </div>
    `;
    backdrop.onclick = () => closeModal();
}

function closeModal() {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) {
        backdrop.className = 'hidden';
        backdrop.innerHTML = '';
    }
}

/* =====================================================================
4. AUTHENTICATION (PIN LOGIN) & APP SHELL
   ===================================================================== */
function getStoredUser() {
    try {
        const raw = localStorage.getItem(SESSION_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function setStoredUser(profile) {
    window.currentUserProfile = profile;
    try {
        if (profile) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(profile));
        else localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {}
}

function logoutUser() {
    setStoredUser(null);
    window.location.reload();
}

function toggleMobileSidebar(open) {
    const sidebar = document.getElementById('app-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (!sidebar || !overlay) return;
    const shouldOpen = open !== undefined ? open : sidebar.classList.contains('-translate-x-full');
    sidebar.classList.toggle('-translate-x-full', !shouldOpen);
    overlay.classList.toggle('hidden', !shouldOpen);
}

function initPage(config = {}) {
    const start = () => {
        ensureBaseContainers();
        const stored = getStoredUser();
        if (stored && stored.id) {
            window.currentUserProfile = stored;
            mountAppShell(config);
            refreshUserProfileInBackground(stored.id);
        } else {
            renderLoginScreen(config);
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
}

function ensureBaseContainers() {
    if (!document.getElementById('app-shell')) {
        const shell = document.createElement('div');
        shell.id = 'app-shell';
        document.body.appendChild(shell);
    }
    if (!document.getElementById('modal-backdrop')) {
        const modal = document.createElement('div');
        modal.id = 'modal-backdrop';
        modal.className = 'hidden';
        document.body.appendChild(modal);
    }
    if (!document.getElementById('toast-container')) {
        const toast = document.createElement('div');
        toast.id = 'toast-container';
        toast.className = 'fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none';
        document.body.appendChild(toast);
    }
    if (!document.getElementById('print-container')) {
        const printEl = document.createElement('div');
        printEl.id = 'print-container';
        printEl.className = 'hidden p-6 bg-white';
        document.body.appendChild(printEl);
    }
}

async function refreshUserProfileInBackground(userId) {
    try {
        const doc = await db.collection('users').doc(userId).get();
        if (doc.exists) {
            const data = { id: doc.id, ...doc.data() };
            if (data.active === false) {
                showToast('Your account has been deactivated.', 'error');
                logoutUser();
                return;
            }
            setStoredUser(data);
        }
    } catch {}
}

async function renderLoginScreen(config) {
    const shell = document.getElementById('app-shell');
    shell.innerHTML = `
        <div class="min-h-screen flex items-center justify-center p-4 bg-slate-900">
            <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 space-y-5">
                <div class="flex items-center gap-3">
                    ${getCompanyLogoSvg('w-12 h-12')}
                    <div>
                        <div class="text-base font-extrabold text-slate-900">${esc(COMPANY_INFO.name)}</div>
                        <div class="text-xs font-semibold text-red-700">PM Report Manager</div>
                    </div>
                </div>
                <div id="login-form-area" class="text-xs text-slate-500 py-4 text-center">
                    <i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Loading team directory...
                </div>
            </div>
        </div>
    `;

    let usersList = [];
    try {
        const snap = await db.collection('users').get();
        usersList = snap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .filter(u => u.active !== false)
            .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    } catch (err) {
        console.error(err);
    }

    const area = document.getElementById('login-form-area');
    if (!area) return;

    if (usersList.length === 0) {
        area.innerHTML = `
            <div class="text-left space-y-3">
                <p class="text-xs text-slate-600">No users found in Firestore yet. Sign in as initial Office Admin to set up your team.</p>
                <button type="button" id="bootstrap-admin-btn" class="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow-sm">
                    Continue as Office Admin
                </button>
            </div>
        `;
        document.getElementById('bootstrap-admin-btn').onclick = () => {
            setStoredUser({ id: 'bootstrap_admin', name: 'Office Admin', role: 'Office Admin', active: true });
            mountAppShell(config);
        };
        return;
    }

    area.innerHTML = `
        <form id="pin-login-form" class="text-left space-y-4">
            <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Select Your Name</label>
                <select id="login-user-select" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold bg-white">
                    <option value="">— Choose Team Member —</option>
                    ${usersList.map(u => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(u.role || 'Field Technician')})</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">PIN</label>
                <input id="login-pin-input" type="password" inputmode="numeric" autocomplete="current-password" placeholder="Enter your PIN" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono tracking-widest">
            </div>
            <div id="login-err-msg" class="hidden text-xs font-bold text-rose-600"></div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow-sm transition">
                Sign In
            </button>
        </form>
    `;

    document.getElementById('pin-login-form').onsubmit = (e) => {
        e.preventDefault();
        const userId = document.getElementById('login-user-select').value;
        const pin = String(document.getElementById('login-pin-input').value || '').trim();
        const errEl = document.getElementById('login-err-msg');

        const user = usersList.find(u => u.id === userId);
        if (!user) {
            errEl.textContent = 'Please select your name.';
            errEl.classList.remove('hidden');
            return;
        }
        if (String(user.pin || '').trim() && String(user.pin || '').trim() !== pin) {
            errEl.textContent = 'Incorrect PIN. Please try again.';
            errEl.classList.remove('hidden');
            return;
        }

        setStoredUser(user);
        mountAppShell(config);
    };
}

function mountAppShell(config) {
    const {
        activePage = 'workorders',
        title = 'PM Report Manager',
        subtitle = '',
        adminOnly = false,
        onReady = () => {}
    } = config;

    const admin = isAdmin();
    const user = window.currentUserProfile || { name: 'User', role: 'Field Technician' };

    const navLink = (href, pageKey, icon, label, badgeId = '', badgeColor = 'bg-rose-500 text-white') => {
        const active = activePage === pageKey;
        return `
            <a href="${href}" class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition ${active ? 'bg-red-600 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}">
                <i class="fa-solid ${icon} w-4 text-center shrink-0"></i>
                <span class="truncate">${label}</span>
                ${badgeId ? `<span id="${badgeId}" class="hidden ml-auto px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${badgeColor}">0</span>` : ''}
            </a>
        `;
    };

    const shell = document.getElementById('app-shell');
    shell.innerHTML = `
        <div class="min-h-screen flex bg-slate-100">
            <div id="sidebar-overlay" onclick="toggleMobileSidebar(false)" class="hidden fixed inset-0 z-40 bg-slate-950/50 lg:hidden"></div>

            <aside id="app-sidebar" class="fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-slate-900 text-white flex flex-col shrink-0 transform -translate-x-full lg:translate-x-0 transition-transform duration-200">
                <div class="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
                    <a href="index.html" class="flex items-center gap-2.5 min-w-0">
                        ${getCompanyLogoSvg('w-9 h-9')}
                        <div class="min-w-0">
                            <div class="text-xs font-extrabold tracking-tight truncate">${esc(COMPANY_INFO.name)}</div>
                            <div class="text-[10px] font-semibold text-red-400">PM Report Manager</div>
                        </div>
                    </a>
                    <button type="button" onclick="toggleMobileSidebar(false)" class="lg:hidden w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <nav class="flex-1 overflow-y-auto p-3 space-y-1">
                    ${navLink('index.html', 'workorders', 'fa-clipboard-list', 'PM Work Orders')}
                    ${navLink('sites.html', 'sites', 'fa-building', 'Sites & Equipment')}

                    <div class="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Queues</div>
                    ${admin ? navLink('queues.html#review', 'review', 'fa-file-pdf', 'Office Review', 'badge-review', 'bg-amber-400 text-slate-950') : ''}
                    ${admin ? navLink('queues.html#changes', 'changes', 'fa-code-pull-request', 'Change Queue', 'badge-changes', 'bg-blue-500 text-white') : ''}
                    ${admin ? navLink('queues.html#parts', 'parts', 'fa-gears', 'Parts Queue', 'badge-parts', 'bg-indigo-500 text-white') : ''}
                    ${admin ? navLink('queues.html#worequests', 'worequests', 'fa-file-circle-plus', 'WO Requests', 'badge-worequests', 'bg-amber-500 text-slate-950') : ''}
                    ${navLink('queues.html#deficiencies', 'deficiencies', 'fa-triangle-exclamation', 'Fail Queue', 'badge-deficiencies', 'bg-rose-500 text-white')}

                    ${admin ? `
                        <div class="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Administration</div>
                        ${navLink('admin.html', 'admin', 'fa-sliders', 'Admin & Settings')}
                    ` : ''}
                </nav>

                <div class="p-3 border-t border-slate-800">
                    <div class="p-2.5 rounded-xl bg-slate-800/80 flex items-center justify-between gap-2">
                        <div class="min-w-0">
                            <div class="text-xs font-extrabold text-white truncate">${esc(user.name)}</div>
                            <div class="text-[10px] font-semibold text-slate-400 truncate">${esc(user.role)}</div>
                        </div>
                        <button type="button" onclick="logoutUser()" title="Sign Out" class="w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 flex items-center justify-center shrink-0 transition">
                            <i class="fa-solid fa-right-from-bracket text-xs"></i>
                        </button>
                    </div>
                </div>
            </aside>

            <div class="flex-1 flex flex-col min-w-0">
                <header class="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                        <button type="button" onclick="toggleMobileSidebar(true)" class="lg:hidden w-9 h-9 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center justify-center shrink-0">
                            <i class="fa-solid fa-bars"></i>
                        </button>
                        <div class="min-w-0">
                            <h1 class="text-sm sm:text-base font-extrabold text-slate-900 truncate flex items-center flex-wrap gap-1">${esc(title)}</h1>
                            ${subtitle ? `<p class="text-[11px] text-slate-500 truncate">${esc(subtitle)}</p>` : `<p class="text-[11px] text-slate-500 truncate"></p>`}
                        </div>
                    </div>
                </header>

                <main id="main-content" class="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5"></main>
            </div>
        </div>
    `;

    if (adminOnly && !admin) {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3 max-w-md mx-auto mt-10">
                <i class="fa-solid fa-lock text-3xl text-rose-500"></i>
                <h2 class="text-base font-extrabold text-slate-900">Office Admin Access Required</h2>
                <p class="text-xs text-slate-500">This page is restricted to Office Administrators.</p>
                <a href="index.html" class="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Back to Work Orders</a>
            </div>
        `;
        return;
    }

    startSidebarBadgeListeners();
    onReady();
}

function startSidebarBadgeListeners() {
    const admin = isAdmin();
    const myId = window.currentUserProfile?.id;
    const myName = window.currentUserProfile?.name;

    let cachedWorkOrders = [];
    let cachedDeficiencies = [];

    const updateDefBadge = () => {
        let visible = cachedDeficiencies;
        if (!admin) {
            const myWoIds = new Set(
                cachedWorkOrders
                    .filter(wo => Array.isArray(wo.assignedTechIds) && wo.assignedTechIds.includes(myId))
                    .map(wo => wo.id)
            );
            visible = cachedDeficiencies.filter(d => myWoIds.has(d.woId) || (myName && d.reportedBy === myName));
        }
        const count = visible.filter(d => {
            const st = d.status || 'Open';
            return st === 'Open' || st === 'Open / In Progress' || st === 'Quoted / In Progress';
        }).length;
        const el = document.getElementById('badge-deficiencies');
        if (el) {
            el.textContent = count;
            el.classList.toggle('hidden', count === 0);
        }
    };

    db.collection('workOrders').onSnapshot((snap) => {
        cachedWorkOrders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (admin) {
            const revCount = cachedWorkOrders.filter(w => w.status === 'Pending Office Review').length;
            const el = document.getElementById('badge-review');
            if (el) {
                el.textContent = revCount;
                el.classList.toggle('hidden', revCount === 0);
            }
        }
        updateDefBadge();
    }, () => {});

    db.collection('deficiencies').onSnapshot((snap) => {
        cachedDeficiencies = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        updateDefBadge();
    }, () => {});

    if (admin) {
        db.collection('changeQueue').onSnapshot((snap) => {
            const count = snap.docs.filter(d => (d.data().status || 'Pending') === 'Pending').length;
            const el = document.getElementById('badge-changes');
            if (el) {
                el.textContent = count;
                el.classList.toggle('hidden', count === 0);
            }
        }, () => {});

        db.collection('partsRequests').onSnapshot((snap) => {
            const count = snap.docs.filter(d => {
                const st = d.data().status || 'Pending';
                return st !== 'Received / Complete' && st !== 'Cancelled';
            }).length;
            const el = document.getElementById('badge-parts');
            if (el) {
                el.textContent = count;
                el.classList.toggle('hidden', count === 0);
            }
        }, () => {});

        db.collection('woRequests').onSnapshot((snap) => {
            const count = snap.docs.filter(d => {
                const st = d.data().status || 'Pending';
                return st !== 'WO Created' && st !== 'Completed' && st !== 'Cancelled';
            }).length;
            const el = document.getElementById('badge-worequests');
            if (el) {
                el.textContent = count;
                el.classList.toggle('hidden', count === 0);
            }
        }, () => {});
    }
}
