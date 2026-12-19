/* =====================================================================
   1. FIREBASE CONFIGURATION (PASTE YOUR KEYS HERE)
   ===================================================================== */
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDDZFIH-4EkZ3vXvRvKkQPEOwzk1_MuxZ0",
  authDomain: "neas-pm-report-manager.firebaseapp.com",
  projectId: "neas-pm-report-manager",
  storageBucket: "neas-pm-report-manager.firebasestorage.app",
  messagingSenderId: "1015685833636",
  appId: "1:1015685833636:web:390c4486539e9c9e985731"
};

const COMPANY_INFO = {
    name: 'New England Air Systems',
    subtitle: 'Service PM Reporting',
    address: '43 Krupp Drive, Williston, VT 05495',
    phone: '802-864-5959'
};

const SESSION_KEY = 'neas_pm_user_id';

// Initialize Firebase & Offline Persistence
if (!firebase.apps.length) {
    firebase.initializeApp(FIREBASE_CONFIG);
}
const db = firebase.firestore();

db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
    if (err.code === 'failed-precondition') {
        console.warn('Offline persistence skipped: multiple tabs open.');
    } else if (err.code === 'unimplemented') {
        console.warn('Browser does not support offline persistence.');
    }
});

window.currentUserProfile = null;
window._pendingPageConfig = null;

function isAdmin() {
    return Boolean(window.currentUserProfile && window.currentUserProfile.role === 'Office Admin');
}

/* =====================================================================
   2. SHARED UTILITIES
   ===================================================================== */
function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function todayStr() {
    return new Date().toISOString().slice(0, 10);
}

function formatDate(dStr) {
    if (!dStr) return '—';
    try {
        const d = new Date(dStr + (dStr.length === 10 ? 'T12:00:00' : ''));
        if (isNaN(d.getTime())) return dStr;
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
        return dStr;
    }
}

function normalizeType(str) {
    return String(str || '').toLowerCase().replace(/[-_\s]+/g, ' ').trim();
}

function matchesSearchQuery(fields, query) {
    const tokens = String(query || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return true;
    const haystack = (fields || [])
        .filter(f => f !== null && f !== undefined && f !== '')
        .map(f => String(f).toLowerCase())
        .join(' ');
    return tokens.every(tok => haystack.includes(tok));
}

function getStatusBadgeClass(status) {
    if (status === 'Approved & Closed') return 'bg-emerald-100 text-emerald-800';
    if (status === 'Pending Office Review') return 'bg-amber-100 text-amber-800';
    if (status === 'In Progress') return 'bg-blue-100 text-blue-800';
    return 'bg-slate-200 text-slate-700';
}

function getCompanyLogoSvg(sizeClass = 'w-11 h-11') {
    return `
        <svg class="${sizeClass} shrink-0 rounded-md shadow-sm" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-label="New England Air Systems">
            <rect width="64" height="64" fill="#ffffff" rx="4"/>
            <polygon points="0,0 64,64 0,64" fill="#b91c1c"/>
            <rect x="1.5" y="1.5" width="61" height="61" fill="none" stroke="#b91c1c" stroke-width="3" rx="3"/>
            <path d="M24,24 A11,11 0 0,1 40,40 Z" fill="#b91c1c"/>
            <g stroke="#b91c1c" stroke-width="2.5" stroke-linecap="round">
                <line x1="32" y1="8" x2="32" y2="17"/><line x1="42" y1="10" x2="38" y2="18"/>
                <line x1="51" y1="15" x2="44" y2="22"/><line x1="56" y1="24" x2="47" y2="27"/>
                <line x1="56" y1="34" x2="47" y2="34"/><line x1="53" y1="43" x2="45" y2="40"/>
                <line x1="22" y1="10" x2="26" y2="18"/>
            </g>
            <g stroke="#ffffff" stroke-width="2.2" stroke-linecap="round">
                <line x1="25" y1="39" x2="10" y2="54"/><line x1="15" y1="43" x2="15" y2="49"/>
                <line x1="15" y1="49" x2="21" y2="49"/><line x1="28" y1="44" x2="28" y2="58"/>
                <line x1="24" y1="53" x2="28" y2="50"/><line x1="32" y1="53" x2="28" y2="50"/>
                <line x1="20" y1="36" x2="6" y2="36"/><line x1="11" y1="32" x2="14" y2="36"/>
                <line x1="11" y1="40" x2="14" y2="36"/><line x1="21" y1="29" x2="10" y2="22"/>
                <line x1="35" y1="43" x2="42" y2="54"/>
            </g>
        </svg>
    `;
}

/* =====================================================================
   3. TOASTS, MODALS & SIDEBAR HELPERS
   ===================================================================== */
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const styles = {
        success: 'bg-emerald-600 text-white border-emerald-500',
        error: 'bg-rose-600 text-white border-rose-500',
        warning: 'bg-amber-500 text-slate-950 border-amber-400',
        info: 'bg-slate-900 text-white border-slate-700'
    };
    const icons = {
        success: 'fa-circle-check',
        error: 'fa-circle-exclamation',
        warning: 'fa-triangle-exclamation',
        info: 'fa-circle-info'
    };
    const el = document.createElement('div');
    el.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-xs font-bold flex items-center gap-2.5 transition-all duration-200 ${styles[type] || styles.info}`;
    el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} shrink-0"></i><span class="flex-1">${esc(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(6px)';
        setTimeout(() => el.remove(), 220);
    }, 3400);
}

function openModal(title, bodyHtml, footerHtml = '', sizeClass = 'max-w-2xl') {
    const backdrop = document.getElementById('modal-backdrop');
    const dialog = document.getElementById('modal-dialog');
    if (!backdrop || !dialog) return;
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-footer').innerHTML = footerHtml;
    dialog.className = `bg-white rounded-2xl shadow-2xl border border-slate-200 w-full ${sizeClass} overflow-hidden my-auto`;
    backdrop.classList.remove('hidden');
}

function closeModal() {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
}

function toggleMobileSidebar(forceState) {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('mobile-sidebar-backdrop');
    if (!sidebar || !backdrop) return;
    const isOpen = !sidebar.classList.contains('-translate-x-full');
    const openNext = typeof forceState === 'boolean' ? forceState : !isOpen;
    sidebar.classList.toggle('-translate-x-full', !openNext);
    backdrop.classList.toggle('hidden', !openNext);
}

function updateNetworkStatus() {
    const pill = document.getElementById('network-status-pill');
    const dot = document.getElementById('network-dot');
    const lbl = document.getElementById('network-label');
    if (!pill || !dot || !lbl) return;
    if (navigator.onLine) {
        pill.className = 'px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center gap-1.5';
        dot.className = 'w-2 h-2 rounded-full bg-emerald-500';
        lbl.textContent = 'Online • Synced';
    } else {
        pill.className = 'px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold flex items-center gap-1.5';
        dot.className = 'w-2 h-2 rounded-full bg-amber-500';
        lbl.textContent = 'Offline Mode';
    }
}

/* =====================================================================
   4. SHARED LAYOUT SHELL & PIN SIGN-IN GATE
   ===================================================================== */
function mountAppShell(activePage, title, subtitle) {
    const admin = isAdmin();
    const profile = window.currentUserProfile || { name: 'User', role: 'Field Technician' };

    const navLink = (id, href, icon, label, adminOnly = false) => {
        if (adminOnly && !admin) return '';
        const isActive = activePage === id;
        const cls = isActive
            ? 'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition bg-red-600 text-white shadow-sm'
            : 'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition text-slate-300 hover:bg-slate-800 hover:text-white';
        return `<a href="${href}" class="${cls}"><i class="fa-solid ${icon} w-4 text-center"></i><span>${label}</span></a>`;
    };

    document.body.innerHTML = `
        <div id="app-shell" class="min-h-screen flex flex-col lg:flex-row">
            <!-- Mobile Top Bar -->
            <div class="lg:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-md">
                <div class="flex items-center gap-2.5">
                    ${getCompanyLogoSvg('w-8 h-8')}
                    <div>
                        <div class="text-sm font-extrabold tracking-tight leading-tight">${esc(COMPANY_INFO.name)}</div>
                        <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-300">${esc(COMPANY_INFO.subtitle)}</div>
                    </div>
                </div>
                <button onclick="toggleMobileSidebar()" class="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200" aria-label="Toggle Menu">
                    <i class="fa-solid fa-bars text-lg"></i>
                </button>
            </div>

            <div id="mobile-sidebar-backdrop" onclick="toggleMobileSidebar(false)" class="fixed inset-0 bg-slate-950/60 z-30 hidden lg:hidden"></div>

            <!-- Left Sidebar -->
            <aside id="app-sidebar" class="fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 bg-slate-900 text-slate-100 flex flex-col justify-between shadow-xl transform -translate-x-full lg:translate-x-0 transition-transform duration-200">
                <div class="flex flex-col flex-1 min-h-0">
                    <div class="p-5 border-b border-slate-800">
                        <div class="flex items-center gap-3">
                            ${getCompanyLogoSvg('w-11 h-11')}
                            <div class="min-w-0">
                                <div class="text-[13px] font-extrabold tracking-tight text-white leading-snug">New England<br>Air Systems</div>
                                <div class="text-[10px] font-bold uppercase tracking-wider text-red-400 mt-1">${esc(COMPANY_INFO.subtitle)}</div>
                            </div>
                        </div>
                    </div>

                    <nav class="p-3 space-y-1 flex-1 overflow-y-auto">
                        ${navLink('workorders', 'index.html', 'fa-clipboard-check', 'PM Work Orders')}
                        ${navLink('deficiencies', 'queues.html#deficiencies', 'fa-triangle-exclamation', 'Deficiency / Fail Queue')}
                        ${navLink('sites', 'sites.html', 'fa-building', 'Sites & Contracts', true)}
                        ${navLink('review', 'queues.html#review', 'fa-file-pdf', 'Office Review', true)}
                        ${navLink('changes', 'queues.html#changes', 'fa-code-pull-request', 'Change Queue', true)}
                        ${admin ? '<div class="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Administration</div>' : ''}
                        ${navLink('tasks', 'admin.html#tasks', 'fa-list-check', 'Task Matrix', true)}
                        ${navLink('import', 'admin.html#import', 'fa-file-csv', 'CSV Import & Backup', true)}
                        ${navLink('users', 'admin.html#users', 'fa-users-gear', 'Team & Roles', true)}
                    </nav>
                </div>

                <div class="p-4 border-t border-slate-800 bg-slate-950/60 text-[11px] text-slate-400 space-y-1">
                    <p class="font-bold text-slate-200">${esc(COMPANY_INFO.name)}</p>
                    <p><i class="fa-solid fa-location-dot w-3.5 text-red-400"></i> ${esc(COMPANY_INFO.address)}</p>
                    <p><i class="fa-solid fa-phone w-3.5 text-red-400"></i> Service Dept: ${esc(COMPANY_INFO.phone)}</p>
                    <p class="pt-1 text-[10px] text-emerald-400 font-semibold"><i class="fa-solid fa-cloud mr-1"></i>Firebase Cloud Sync Active</p>
                </div>
            </aside>

            <!-- Main Column -->
            <div class="flex-1 flex flex-col min-w-0">
                <header class="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-[56px] lg:top-0 z-20">
                    <div>
                        <h1 class="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">${esc(title)}</h1>
                        <p class="text-xs text-slate-500">${esc(subtitle)}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2.5">
                        <div id="network-status-pill">
                            <span id="network-dot"></span>
                            <span id="network-label"></span>
                        </div>
                        <div class="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
                            <i class="fa-solid fa-user-shield text-slate-500"></i>
                            <span class="font-bold text-slate-800">${esc(profile.name)}</span>
                            <span class="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">${admin ? 'Admin' : 'Tech'}</span>
                            <button onclick="signOutUser()" title="Sign Out" class="ml-1 text-slate-400 hover:text-rose-600"><i class="fa-solid fa-right-from-bracket"></i></button>
                        </div>
                    </div>
                </header>
                <main id="main-content" class="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
                    <div class="text-center py-12 text-xs text-slate-500"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading workspace...</div>
                </main>
            </div>
        </div>

        <!-- Modal -->
        <div id="modal-backdrop" class="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px] z-50 hidden flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div id="modal-dialog" class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-auto">
                <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                    <h2 id="modal-title" class="text-base font-extrabold text-slate-900">Modal</h2>
                    <button onclick="closeModal()" class="w-8 h-8 rounded-lg hover:bg-slate-200 text-slate-500 flex items-center justify-center transition"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div id="modal-body" class="p-5 max-h-[75vh] overflow-y-auto"></div>
                <div id="modal-footer" class="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2"></div>
            </div>
        </div>

        <!-- Print & Toast Containers -->
        <div id="print-container" class="hidden p-8 bg-white text-slate-900"></div>
        <div id="toast-container" class="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"></div>
    `;

    updateNetworkStatus();
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
}

function renderPinScreen(isFirstSetup = false) {
    document.body.innerHTML = `
        <div class="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm p-6 sm:p-8 space-y-5">
                <div class="flex items-center gap-3">
                    ${getCompanyLogoSvg('w-12 h-12')}
                    <div>
                        <h1 class="text-lg font-extrabold text-slate-900 leading-tight">${esc(COMPANY_INFO.name)}</h1>
                        <p class="text-[11px] font-bold uppercase tracking-wider text-red-600">${esc(COMPANY_INFO.subtitle)}</p>
                    </div>
                </div>

                ${isFirstSetup ? `
                    <div class="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                        <p class="font-bold">First-Time Setup</p>
                        <p class="mt-0.5 text-[11px]">Create your Office Admin name and 4–6 digit PIN to unlock the app.</p>
                    </div>
                ` : ''}

                <div class="space-y-3 text-xs">
                    ${isFirstSetup ? `
                        <div>
                            <label class="block font-bold text-slate-700 mb-1">Your Full Name</label>
                            <input id="pin-name" type="text" placeholder="e.g., Chris Soons" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-semibold">
                        </div>
                    ` : ''}
                    <div>
                        <label class="block font-bold text-slate-700 mb-1">${isFirstSetup ? 'Choose Admin PIN (4–6 digits)' : 'Enter Your PIN'}</label>
                        <input id="pin-input" type="password" inputmode="numeric" maxlength="6" placeholder="••••" autofocus
                            onkeydown="if(event.key==='Enter') handlePinSubmit(${isFirstSetup});"
                            class="w-full rounded-xl border border-slate-300 px-3 py-3 text-center text-2xl tracking-[0.5em] font-mono font-extrabold">
                    </div>
                    <p id="pin-error" class="hidden text-rose-600 font-semibold text-center"></p>
                    <button id="pin-submit-btn" onclick="handlePinSubmit(${isFirstSetup})" class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-sm transition">
                        ${isFirstSetup ? 'Create Admin PIN & Enter' : 'Sign In'}
                    </button>
                </div>
            </div>
        </div>
        <div id="toast-container" class="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"></div>
    `;
}

async function handlePinSubmit(isFirstSetup) {
    const pin = (document.getElementById('pin-input')?.value || '').trim();
    const errEl = document.getElementById('pin-error');
    const btn = document.getElementById('pin-submit-btn');
    errEl.classList.add('hidden');

    if (!/^\d{4,6}$/.test(pin)) {
        errEl.textContent = 'Please enter a 4 to 6 digit numeric PIN.';
        errEl.classList.remove('hidden');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Checking...';

    try {
        if (isFirstSetup) {
            const name = (document.getElementById('pin-name')?.value || '').trim();
            if (!name) {
                errEl.textContent = 'Please enter your full name.';
                errEl.classList.remove('hidden');
                btn.disabled = false;
                btn.textContent = 'Create Admin PIN & Enter';
                return;
            }
            const userId = uid('usr');
            const profile = {
                id: userId,
                name,
                pin,
                role: 'Office Admin',
                techNumber: 'ADM-01',
                phone: '',
                status: 'Active',
                createdAt: new Date().toISOString()
            };
            await db.collection('users').doc(userId).set(profile);
            localStorage.setItem(SESSION_KEY, userId);
            finishPageBoot(profile);
        } else {
            const snap = await db.collection('users').where('pin', '==', pin).get();
            const match = snap.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .find(u => u.status !== 'Inactive');

            if (!match) {
                errEl.textContent = 'Invalid PIN. Please try again.';
                errEl.classList.remove('hidden');
                btn.disabled = false;
                btn.textContent = 'Sign In';
                return;
            }
            localStorage.setItem(SESSION_KEY, match.id);
            finishPageBoot(match);
        }
    } catch (err) {
        console.error(err);
        errEl.textContent = 'Could not reach Firebase. Check your config keys and Firestore setup.';
        errEl.classList.remove('hidden');
        btn.disabled = false;
        btn.textContent = isFirstSetup ? 'Create Admin PIN & Enter' : 'Sign In';
    }
}

function finishPageBoot(profile) {
    window.currentUserProfile = profile;
    const cfg = window._pendingPageConfig;
    if (!cfg) return;
    if (cfg.adminOnly && !isAdmin()) {
        window.location.href = 'index.html';
        return;
    }
    mountAppShell(cfg.activePage, cfg.title, cfg.subtitle);
    if (typeof cfg.onReady === 'function') cfg.onReady(profile);
}

function signOutUser() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
}

async function initPage(config) {
    window._pendingPageConfig = config;
    const savedId = localStorage.getItem(SESSION_KEY);

    try {
        if (savedId) {
            const snap = await db.collection('users').doc(savedId).get();
            if (snap.exists && snap.data().status !== 'Inactive') {
                finishPageBoot({ id: snap.id, ...snap.data() });
                return;
            }
            localStorage.removeItem(SESSION_KEY);
        }

        const anyUsers = await db.collection('users').limit(1).get();
        renderPinScreen(anyUsers.empty);
    } catch (err) {
        console.error(err);
        renderPinScreen(false);
        const errEl = document.getElementById('pin-error');
        if (errEl) {
            errEl.textContent = 'Unable to connect to Firestore. Make sure Firestore Database is created and your keys in shared.js are correct.';
            errEl.classList.remove('hidden');
        }
    }
}
