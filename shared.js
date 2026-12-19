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
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`; }  function todayStr() { const d = new Date(); const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0'); return `${y}-${m}-${day}`;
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
            <div class="p-5 overflow-y-auto flex-1">${bodyHtml}</div>${footerHtml ? `<div class="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2 shrink-0">${footerHtml}</div>` : ''}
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
                    <i class="fa-solid fa-spinner fa-spin mr-1.5">
