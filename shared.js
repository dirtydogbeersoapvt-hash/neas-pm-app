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

/* =========================================================================
   COMPANY BRANDING, MASTER LISTS & GLOBAL STATE
   ========================================================================= */
const COMPANY_INFO = {
    name: 'New England Air Systems',
    address: '43 Krupp Drive, Williston, VT 05495',
    phone: '(802) 864-3800'
};

const STORAGE_USER_KEY = 'neas_pm_user_id';
window.currentUserProfile = null;

const MASTER_EQUIPMENT_TYPES = [
    'Package Unit',
    'Chiller',
    'Circulator Pump',
    'Cooling Tower',
    'Split System',
    'Reach-In Cooler/Freezer',
    'Unit Heater/Furnace',
    'Water Heater',
    'Exhaust Fan',
    'Fan Coil Unit',
    'Boiler',
    'Heat Pump',
    'HRU/ERU/MAU',
    'Ice Machine',
    'AHU',
    'Refrigeration Rack',
    'Radiant/Tube Heater',
    'Walk-In Cooler/Freezer',
    'BFP'
];

const MASTER_VISIT_TYPES = [
    'Visual',
    'Annual',
    'Heat',
    'Cool',
    'Spring Cooling Tower',
    'Fall Cooling Tower',
    'Refrigeration Diagnostic',
    'Refrigeration Walk-Thru',
    'Special'
];

const MASTER_VISIT_MONTHS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const MASTER_STATES = ['VT', 'NH', 'NY', 'MA'];

const MASTER_FILTER_TYPES = [
    'MERV 8',
    'MERV 11',
    'MERV 13',
    'MERV 15',
    'HEPA',
    'Special'
];

const MASTER_REFRIGERANTS = [
    'R-454B',
    'R-32',
    'R-410A',
    'R-22',
    'R-448A',
    'R-404A',
    'R-290',
    'R-744',
    'R-134A',
    'R-407C',
    'R-422B'
];

const TASK_COMPONENT_OPTIONS = ['', 'Outdoor', 'Indoor', 'Condenser', 'Evaporator'];

function getCompanyLogoSvg(cls = 'h-10') {
    const heightOnly = String(cls || 'h-10').replace(/\bw-\S+/g, '').trim() || 'h-10';
    return `<img src="NE_Air_Logo_red_white-1 (1).svg" alt="${esc(COMPANY_INFO.name)} Logo" class="${heightOnly} w-auto max-w-full object-contain">`;
}

/* =========================================================================
   GLOBAL TYPOGRAPHY, TOUCH OPTIMIZATION & STICKY RETURN-TO-TOP STYLES
   ========================================================================= */
function injectGlobalUiStyles() {
    if (document.getElementById('neas-global-ui-styles')) return;
    const style = document.createElement('style');
    style.id = 'neas-global-ui-styles';
    style.textContent = `
        /* ~10% larger base typography on desktop */
        html {
            font-size: 17.6px;
            scroll-behavior: smooth;
        }

        /* Optimized readability & touch targets on tablets and smartphones */
        @media (max-width: 1024px) {
            html {
                font-size: 18px;
            }
            #main-content button,
            #main-content a[class*="px-"],
            #main-content select,
            #main-content input[type="text"],
            #main-content input[type="date"],
            #main-content input[type="email"],
            #main-content input[type="number"],
            #main-content label[class*="cursor-pointer"],
            #modal-backdrop button,
            #modal-backdrop select,
            #modal-backdrop input[type="text"],
            #modal-backdrop input[type="date"],
            #modal-backdrop input[type="email"],
            #modal-backdrop input[type="number"] {
                min-height: 44px;
            }
            #main-content input[type="checkbox"],
            #modal-backdrop input[type="checkbox"] {
                width: 1.15rem;
                height: 1.15rem;
            }
        }

        @media print {
            html {
                font-size: 16px !important;
            }
            #scroll-top-btn {
                display: none !important;
            }
        }
    `;
    document.head.appendChild(style);
}

/* =========================================================================
   UTILITIES & STANDARDIZED DATA FORMATTERS
   ========================================================================= */
function esc(str) {
    return String(str === null || str === undefined ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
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
    const dateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const d = dateOnly
        ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
        : new Date(raw);
    if (Number.isNaN(d.getTime())) return raw;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function normalizeType(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function formatUpperCode(val) {
    return String(val || '').trim().toUpperCase();
}

function formatUnitTag(val) {
    return String(val || '').toUpperCase().replace(/[^A-Z0-9\-# ]/g, '').trim();
}

function formatBeltSize(val) {
    return String(val || '').toUpperCase().replace(/-/g, '').trim();
}

function formatTitleCase(val) {
    return String(val || '')
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/(^|[\s\-'])([a-zA-Z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

function formatPhone(val) {
    const digits = String(val || '').replace(/\D/g, '').slice(0, 10);
    if (!digits) return '';
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function formatFilterSize(val) {
    return String(val || '')
        .trim()
        .replace(/\s*[xX×]\s*/g, 'x')
        .replace(/[^0-9.x]/g, '');
}

function isValidFilterSize(val) {
    const cleaned = formatFilterSize(val);
    if (!cleaned) return true;
    return /^\d{1,2}(\.\d{1,3})?x\d{1,2}(\.\d{1,3})?x\d{1,2}(\.\d{1,3})?$/.test(cleaned);
}

function parseFilterSizeAndType(raw) {
    const str = String(raw || '').trim();
    if (!str) return { size: '', type: 'MERV 8' };
    let type = 'MERV 8';
    let remainder = str;
    for (const opt of MASTER_FILTER_TYPES) {
        const re = new RegExp(`\\b${opt.replace(/\s+/g, '\\s*')}\\b`, 'i');
        if (re.test(remainder)) {
            type = opt;
            remainder = remainder.replace(re, '').trim();
            break;
        }
    }
    return { size: formatFilterSize(remainder), type };
}

function getSeasonalInspectionLabel(dateOrMonth) {
    if (!dateOrMonth) return 'Preventative Maintenance Inspection';
    let monthIdx = -1;
    const raw = String(dateOrMonth).trim();

    if (typeof dateOrMonth === 'number' && dateOrMonth >= 1 && dateOrMonth <= 12) {
        monthIdx = dateOrMonth - 1;
    } else if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
        monthIdx = Number(raw.slice(5, 7)) - 1;
    } else {
        const abbr = raw.slice(0, 3).toLowerCase();
        monthIdx = MASTER_VISIT_MONTHS.findIndex(m => m.toLowerCase() === abbr);
        if (monthIdx === -1) {
            const parsed = new Date(raw);
            if (!Number.isNaN(parsed.getTime())) monthIdx = parsed.getMonth();
        }
    }

    if (monthIdx === 11 || monthIdx === 0 || monthIdx === 1) return 'Winter Inspection';
    if (monthIdx >= 2 && monthIdx <= 4) return 'Spring Inspection';
    if (monthIdx >= 5 && monthIdx <= 7) return 'Summer Inspection';
    if (monthIdx >= 8 && monthIdx <= 10) return 'Fall Inspection';
    return 'Preventative Maintenance Inspection';
}

function formatSiteAddress(site) {
    if (!site) return '';
    const streetParts = [site.address1 || site.Site_Address_1, site.address2 || site.Site_Address_2]
        .map(s => String(s || '').trim())
        .filter(Boolean);
    const city = String(site.city || site.City || '').trim();
    const state = String(site.state || site.State || '').trim();
    const zip = String(site.zip || site.Zip_Code || '').trim();
    const cityStateZip = [city, [state, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    const combined = [...streetParts, cityStateZip].filter(Boolean).join(', ');
    return combined || String(site.Site_Address || site.address || '').trim();
}

function getSiteContacts(site) {
    if (!site) return [];
    const list = [];
    const pName = String(site.Primary_Contact_Name || site.primaryContactName || '').trim();
    const pPhone = String(site.Primary_Contact_Phone || site.primaryContactPhone || '').trim();
    const pEmail = String(site.Primary_Contact_Email || site.primaryContactEmail || '').trim();
    if (pName || pPhone || pEmail) {
        list.push({ name: pName, phone: pPhone, email: pEmail, isPrimary: true });
    }
    if (Array.isArray(site.additionalContacts)) {
        site.additionalContacts.forEach(c => {
            const name = String(c?.name || '').trim();
            const phone = String(c?.phone || '').trim();
            const email = String(c?.email || '').trim();
            if (name || phone || email) {
                list.push({ name, phone, email, isPrimary: false });
            }
        });
    }
    return list;
}

function matchesSearchQuery(fields, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    const haystack = (fields || []).map(f => String(f || '').toLowerCase()).join(' ');
    return q.split(/\s+/).every(tok => haystack.includes(tok));
}

function getStatusBadgeClass(status) {
    switch (status) {
        case 'Open': return 'bg-slate-200 text-slate-800';
        case 'In Progress': return 'bg-blue-100 text-blue-800';
        case 'Pending Office Review': return 'bg-amber-100 text-amber-800';
        case 'Approved & Closed': return 'bg-emerald-100 text-emerald-800';
        default: return 'bg-slate-100 text-slate-700';
    }
}

function isAdmin() {
    return window.currentUserProfile?.role === 'Office Admin';
}

function isHomePage() {
    const p = (window.location.pathname || '').toLowerCase();
    return p.endsWith('/home.html') || p === 'home.html';
}

/* =========================================================================
   TOASTS & MODALS
   ========================================================================= */
function showToast(message, type = 'info', duration = 3800) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none';
        document.body.appendChild(container);
    }

    const styles = {
        success: 'bg-emerald-600 text-white',
        error: 'bg-rose-600 text-white',
        warning: 'bg-amber-500 text-slate-950',
        info: 'bg-slate-900 text-white'
    };
    const icons = {
        success: 'fa-circle-check',
        error: 'fa-circle-exclamation',
        warning: 'fa-triangle-exclamation',
        info: 'fa-circle-info'
    };

    const el = document.createElement('div');
    el.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2.5 transition-all duration-300 ${styles[type] || styles.info}`;
    el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span class="flex-1">${esc(message)}</span>`;
    container.appendChild(el);

    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(-6px)';
        setTimeout(() => el.remove(), 280);
    }, duration);
}

function openModal(title, bodyHtml, footerHtml = '', maxWidthCls = 'max-w-2xl') {
    const backdrop = document.getElementById('modal-backdrop');
    const dialog = document.getElementById('modal-dialog');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    const footerEl = document.getElementById('modal-footer');
    if (!backdrop || !dialog) return;

    dialog.className = `bg-white rounded-2xl shadow-2xl border border-slate-200 w-full ${maxWidthCls} max-h-[90vh] flex flex-col overflow-hidden`;
    if (titleEl) titleEl.textContent = title || '';
    if (bodyEl) bodyEl.innerHTML = bodyHtml || '';
    if (footerEl) {
        footerEl.innerHTML = footerHtml || '';
        footerEl.classList.toggle('hidden', !footerHtml);
    }
    backdrop.classList.remove('hidden');
}

function closeModal() {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
}

/* =========================================================================
   STICKY RETURN TO TOP BUTTON
   ========================================================================= */
function setupReturnToTopButton() {
    if (document.getElementById('scroll-top-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'scroll-top-btn';
    btn.type = 'button';
    btn.title = 'Return to Top';
    btn.setAttribute('aria-label', 'Return to Top');
    btn.className = 'hidden fixed bottom-5 right-5 z-40 px-3.5 py-2.5 rounded-full bg-slate-900/90 hover:bg-red-600 text-white text-xs font-extrabold shadow-lg border border-white/15 backdrop-blur flex items-center gap-1.5 transition-all';
    btn.innerHTML = '<i class="fa-solid fa-arrow-up"></i><span>Top</span>';
    btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    document.body.appendChild(btn);

    const toggleBtn = () => {
        btn.classList.toggle('hidden', window.scrollY < 260);
    };
    window.addEventListener('scroll', toggleBtn, { passive: true });
    toggleBtn();
}

/* =========================================================================
   SIDEBAR NAVIGATION & LIVE BADGE COUNTS
   ========================================================================= */
function buildSidebarLinksHtml(activePage, admin) {
    const linkCls = (id) => activePage === id
        ? 'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition bg-red-600 text-white shadow-sm'
        : 'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition text-slate-300 hover:bg-slate-800 hover:text-white';

    const badgeSpan = (badgeId, colorCls) =>
        `<span id="${badgeId}" class="hidden ml-auto px-2 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${colorCls}"></span>`;

    const primaryLinks = [
        `<a href="home.html" class="${linkCls('home')}">
            <i class="fa-solid fa-house w-4 text-center"></i>
            <span>Home</span>
        </a>`,
        `<a href="index.html" class="${linkCls('workorders')}">
            <i class="fa-solid fa-clipboard-list w-4 text-center"></i>
            <span>Work Orders</span>
            ${badgeSpan('nav-badge-wo', 'bg-blue-500 text-white')}
        </a>`
    ];

    if (admin) {
        primaryLinks.push(
            `<a href="sites.html" class="${linkCls('sites')}">
                <i class="fa-solid fa-building w-4 text-center"></i>
                <span>Sites &amp; Contracts</span>
            </a>`,
            `<a href="queues.html#review" class="${linkCls('review')}">
                <i class="fa-solid fa-file-pdf w-4 text-center"></i>
                <span>Office Review</span>
                ${badgeSpan('nav-badge-review', 'bg-amber-400 text-slate-950')}
            </a>`,
            `<a href="queues.html#changes" class="${linkCls('changes')}">
                <i class="fa-solid fa-code-pull-request w-4 text-center"></i>
                <span>Change Queue</span>
                ${badgeSpan('nav-badge-changes', 'bg-sky-400 text-slate-950')}
            </a>`,
            `<a href="queues.html#parts" class="${linkCls('parts')}">
                <i class="fa-solid fa-gears w-4 text-center"></i>
                <span>Parts Queue</span>
                ${badgeSpan('nav-badge-parts', 'bg-indigo-400 text-slate-950')}
            </a>`,
            `<a href="queues.html#worequests" class="${linkCls('worequests')}">
                <i class="fa-solid fa-file-circle-plus w-4 text-center"></i>
                <span>WO Requests</span>
                ${badgeSpan('nav-badge-worequests', 'bg-amber-400 text-slate-950')}
            </a>`
        );
    }

    primaryLinks.push(
        `<a href="queues.html#deficiencies" class="${linkCls('deficiencies')}">
            <i class="fa-solid fa-triangle-exclamation w-4 text-center"></i>
            <span>Fail Queue</span>
            ${badgeSpan('nav-badge-fail', 'bg-rose-500 text-white')}
        </a>`
    );

    const adminSection = admin ? `
        <div class="pt-4 mt-4 border-t border-slate-800">
            <div class="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Admin</div>
            <div class="space-y-1">
                <a href="admin.html#users" class="${linkCls('users')}">
                    <i class="fa-solid fa-users-gear w-4 text-center"></i>
                    <span>Team &amp; Roles</span>
                </a>
                <a href="admin.html#tasks" class="${linkCls('tasks')}">
                    <i class="fa-solid fa-list-check w-4 text-center"></i>
                    <span>Task Matrix</span>
                </a>
                <a href="admin.html#import" class="${linkCls('import')}">
                    <i class="fa-solid fa-file-csv w-4 text-center"></i>
                    <span>CSV Import</span>
                </a>
            </div>
        </div>
    ` : '';

    return `<div class="space-y-1">${primaryLinks.join('')}</div>${adminSection}`;
}

function setSidebarBadge(id, count) {
    const ids = [id, id.replace(/^nav-badge-/, 'home-badge-')];
    ids.forEach(targetId => {
        const el = document.getElementById(targetId);
        if (!el) return;
        if (count > 0) {
            el.textContent = String(count);
            el.classList.remove('hidden');
        } else {
            el.textContent = '';
            el.classList.add('hidden');
        }
    });
}

function subscribeSidebarBadges() {
    const admin = isAdmin();
    const myId = window.currentUserProfile?.id || '';
    const myName = window.currentUserProfile?.name || '';

    let latestWos = [];
    let latestDefs = [];

    const recomputeWoAndFailBadges = () => {
        const visibleWos = admin
            ? latestWos
            : latestWos.filter(wo => Array.isArray(wo.assignedTechIds) && wo.assignedTechIds.includes(myId));

        const woActiveCount = visibleWos.filter(w => w.status === 'Open' || w.status === 'In Progress').length;
        setSidebarBadge('nav-badge-wo', woActiveCount);

        if (admin) {
            const reviewCount = latestWos.filter(w => w.status === 'Pending Office Review').length;
            setSidebarBadge('nav-badge-review', reviewCount);
        }

        const myWoIds = new Set(visibleWos.map(w => w.id));
        const visibleDefs = admin
            ? latestDefs
            : latestDefs.filter(d => myWoIds.has(d.woId) || (myName && d.reportedBy === myName));

        const failActiveCount = visibleDefs.filter(d => {
            const st = d.status || 'Open';
            return st === 'Open' || st === 'Open / In Progress' || st === 'Quoted / In Progress';
        }).length;
        setSidebarBadge('nav-badge-fail', failActiveCount);
    };

    db.collection('workOrders').onSnapshot((snap) => {
        latestWos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        recomputeWoAndFailBadges();
    }, (err) => console.error(err));

    db.collection('deficiencies').onSnapshot((snap) => {
        latestDefs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        recomputeWoAndFailBadges();
    }, (err) => console.error(err));

    if (admin) {
        db.collection('changeQueue').onSnapshot((snap) => {
            const pendingCount = snap.docs
                .map(d => d.data())
                .filter(c => (c.status || 'Pending') === 'Pending').length;
            setSidebarBadge('nav-badge-changes', pendingCount);
        }, (err) => console.error(err));

        db.collection('partsRequests').onSnapshot((snap) => {
            const count = snap.docs.filter(d => {
                const st = String(d.data()?.status || 'Pending').trim().toLowerCase();
                return st !== 'closed';
            }).length;
            setSidebarBadge('nav-badge-parts', count);
        }, (err) => console.error(err));

        db.collection('woRequests').onSnapshot((snap) => {
            const count = snap.docs.filter(d => {
                const st = String(d.data()?.status || 'Pending').trim().toLowerCase();
                return st !== 'closed';
            }).length;
            setSidebarBadge('nav-badge-worequests', count);
        }, (err) => console.error(err));
    }
}

function toggleMobileSidebar(forceOpen = null) {
    const sidebar = document.getElementById('app-sidebar');
    const overlay = document.getElementById('mobile-sidebar-overlay');
    if (!sidebar || !overlay) return;
    const isClosed = sidebar.classList.contains('-translate-x-full');
    const open = forceOpen !== null ? forceOpen : isClosed;
    sidebar.classList.toggle('-translate-x-full', !open);
    overlay.classList.toggle('hidden', !open);
}

/* =========================================================================
   AUTHENTICATION (SESSION-ONLY PIN SIGN-IN) & PAGE SHELL BOOTSTRAP
   ========================================================================= */
function signOutUser() {
    sessionStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    window.currentUserProfile = null;
    if (isHomePage()) {
        window.location.reload();
    } else {
        window.location.href = 'home.html';
    }
}

function renderPinLoginScreen(onSuccess) {
    document.body.innerHTML = `
        <div class="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div class="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
                <div class="flex flex-col items-center text-center space-y-4">
                    <div class="w-full bg-slate-900 rounded-2xl px-5 py-4 flex items-center justify-center">
                        ${getCompanyLogoSvg('h-16')}
                    </div>
                    <h1 class="text-xl font-extrabold text-slate-900 tracking-tight">NEAS PM Service Portal</h1>
                </div>

                <div id="portal-landing-actions">
                    <button type="button" id="show-pin-login-btn" class="w-full py-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold shadow-sm transition">
                        Log In
                    </button>
                </div>

                <form id="pin-login-form" class="hidden space-y-4">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1.5">Team PIN (4–6 digits)</label>
                        <input id="pin-input" type="password" inputmode="numeric" maxlength="6" autocomplete="off"
                            placeholder="••••"
                            class="w-full text-center tracking-[0.5em] text-xl font-mono font-extrabold rounded-2xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500">
                    </div>
                    <div id="pin-error" class="hidden text-xs font-bold text-rose-600 text-center"></div>
                    <button type="submit" id="pin-submit-btn" class="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold shadow-sm transition">
                        Sign In
                    </button>
                    <button type="button" id="cancel-pin-login-btn" class="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition">
                        Back
                    </button>
                </form>

                <div id="first-admin-setup" class="hidden pt-4 border-t border-slate-200 space-y-3 text-xs">
                    <p class="font-bold text-slate-800 text-center">No team members found yet. Create the first Office Admin:</p>
                    <input id="setup-admin-name" type="text" placeholder="Full Name" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                    <input id="setup-admin-pin" type="text" inputmode="numeric" maxlength="6" placeholder="4–6 Digit PIN" class="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-bold">
                    <button type="button" id="setup-admin-btn" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold">
                        Create First Office Admin
                    </button>
                </div>
            </div>
        </div>
        <div id="toast-container" class="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"></div>
    `;

    const landingActions = document.getElementById('portal-landing-actions');
    const pinForm = document.getElementById('pin-login-form');
    const pinInput = document.getElementById('pin-input');
    const pinError = document.getElementById('pin-error');

    document.getElementById('show-pin-login-btn')?.addEventListener('click', () => {
        landingActions?.classList.add('hidden');
        pinForm?.classList.remove('hidden');
        pinInput?.focus();
    });

    document.getElementById('cancel-pin-login-btn')?.addEventListener('click', () => {
        pinForm?.classList.add('hidden');
        landingActions?.classList.remove('hidden');
        if (pinInput) pinInput.value = '';
        pinError?.classList.add('hidden');
    });

    db.collection('users').limit(1).get().then((snap) => {
        if (snap.empty) {
            const box = document.getElementById('first-admin-setup');
            if (box) box.classList.remove('hidden');
        }
    }).catch(() => {});

    document.getElementById('pin-login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const pin = (document.getElementById('pin-input').value || '').trim();
        const errEl = document.getElementById('pin-error');
        const btn = document.getElementById('pin-submit-btn');
        errEl.classList.add('hidden');

        if (!/^\d{4,6}$/.test(pin)) {
            errEl.textContent = 'Enter a valid 4–6 digit PIN.';
            errEl.classList.remove('hidden');
            return;
        }

        btn.disabled = true;
        btn.textContent = 'Signing in...';
        try {
            const snap = await db.collection('users').where('pin', '==', pin).get();
            const match = snap.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .find(u => (u.status || 'Active') !== 'Inactive');

            if (!match) {
                errEl.textContent = 'Invalid or inactive PIN. Please try again.';
                errEl.classList.remove('hidden');
                btn.disabled = false;
                btn.textContent = 'Sign In';
                return;
            }

            localStorage.removeItem(STORAGE_USER_KEY);
            sessionStorage.setItem(STORAGE_USER_KEY, match.id);
            window.currentUserProfile = match;
            onSuccess();
        } catch (err) {
            errEl.textContent = err.message || 'Sign-in failed.';
            errEl.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Sign In';
        }
    });

    const setupBtn = document.getElementById('setup-admin-btn');
    if (setupBtn) {
        setupBtn.addEventListener('click', async () => {
            const name = formatTitleCase(document.getElementById('setup-admin-name').value || '');
            const pin = (document.getElementById('setup-admin-pin').value || '').trim();
            if (!name || !/^\d{4,6}$/.test(pin)) {
                return showToast('Enter a name and a 4–6 digit PIN.', 'error');
            }
            const id = uid('usr');
            const profile = {
                id,
                name,
                role: 'Office Admin',
                pin,
                status: 'Active',
                createdAt: new Date().toISOString()
            };
            await db.collection('users').doc(id).set(profile);
            localStorage.removeItem(STORAGE_USER_KEY);
            sessionStorage.setItem(STORAGE_USER_KEY, id);
            window.currentUserProfile = profile;
            onSuccess();
        });
    }
}

function renderAppShell({ activePage, title, subtitle, adminOnly, onReady }) {
    const user = window.currentUserProfile;
    const admin = isAdmin();

    document.body.innerHTML = `
        <div id="app-shell" class="min-h-screen flex bg-slate-100 text-slate-900">
            <div id="mobile-sidebar-overlay" onclick="toggleMobileSidebar(false)" class="hidden fixed inset-0 bg-slate-950/50 z-40 lg:hidden"></div>

            <aside id="app-sidebar" class="fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-slate-900 text-white flex flex-col transform -translate-x-full lg:translate-x-0 transition-transform duration-200">
                <div class="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
                    <a href="home.html" class="block flex-1 min-w-0">
                        ${getCompanyLogoSvg('max-h-20 object-left')}
                    </a>
                    <button onclick="toggleMobileSidebar(false)" class="lg:hidden p-1.5 text-slate-400 hover:text-white shrink-0">
                        <i class="fa-solid fa-xmark text-base"></i>
                    </button>
                </div>

                <nav class="flex-1 overflow-y-auto p-3">
                    ${buildSidebarLinksHtml(activePage, admin)}
                </nav>

                <div class="p-3 border-t border-slate-800 bg-slate-950/40 space-y-2">
                    <div class="px-2">
                        <div class="text-xs font-extrabold text-white truncate">${esc(user?.name || 'User')}</div>
                        <div class="text-[10px] font-bold text-slate-400">${esc(user?.role || '')}</div>
                    </div>
                    <button onclick="signOutUser()" class="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition">
                        <i class="fa-solid fa-right-from-bracket"></i>
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            <div class="flex-1 min-w-0 flex flex-col">
                <header class="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                        <button onclick="toggleMobileSidebar(true)" class="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50">
                            <i class="fa-solid fa-bars"></i>
                        </button>
                        <div class="min-w-0">
                            <h1 class="text-base sm:text-lg font-extrabold text-slate-900 truncate">${esc(title || '')}</h1>
                            ${subtitle ? `<p class="text-[11px] text-slate-500 truncate">${esc(subtitle)}</p>` : ''}
                        </div>
                    </div>
                    <div class="hidden sm:flex items-center gap-2 text-xs font-bold text-slate-600 shrink-0">
                        <span class="px-2.5 py-1 rounded-full ${admin ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'} text-[11px]">${esc(user?.role || '')}</span>
                    </div>
                </header>

                <main id="main-content" class="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5"></main>
            </div>
        </div>

        <div id="modal-backdrop" class="hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6 flex items-center justify-center">
            <div id="modal-dialog" class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
                <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
                    <h3 id="modal-title" class="text-sm font-extrabold text-slate-900 truncate"></h3>
                    <button onclick="closeModal()" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div id="modal-body" class="p-5 overflow-y-auto flex-1"></div>
                <div id="modal-footer" class="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2"></div>
            </div>
        </div>

        <div id="toast-container" class="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"></div>
        <div id="print-container" class="hidden p-6"></div>
    `;

    setupReturnToTopButton();
    subscribeSidebarBadges();

    if (adminOnly && !admin) {
        const main = document.getElementById('main-content');
        if (main) {
            main.innerHTML = `
                <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs space-y-3">
                    <i class="fa-solid fa-lock text-3xl text-slate-400"></i>
                    <p class="text-sm font-extrabold text-slate-900">Office Admin Access Required</p>
                    <p class="text-slate-500">This page is restricted to Office Administrators.</p>
                    <a href="home.html" class="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white font-bold">Return to Home</a>
                </div>
            `;
        }
        return;
    }

    if (typeof onReady === 'function') {
        onReady();
    }
}

async function initPage(config) {
    injectGlobalUiStyles();

    const start = () => renderAppShell(config);
    const afterLogin = () => {
        if (!isHomePage()) {
            window.location.href = 'home.html';
        } else {
            start();
        }
    };

    // Clear any legacy localStorage login so every fresh browser session prompts for PIN
    localStorage.removeItem(STORAGE_USER_KEY);
    const savedId = sessionStorage.getItem(STORAGE_USER_KEY);

    if (savedId) {
        try {
            const doc = await db.collection('users').doc(savedId).get();
            if (doc.exists) {
                const profile = { id: doc.id, ...doc.data() };
                if ((profile.status || 'Active') !== 'Inactive') {
                    window.currentUserProfile = profile;
                    start();
                    return;
                }
            }
        } catch (err) {
            console.error('Session restore failed:', err);
        }
        sessionStorage.removeItem(STORAGE_USER_KEY);
    }

    renderPinLoginScreen(afterLogin);
}

/* =====================================================================
   GLOBAL SCROLL-TO-TOP (ALL PAGES & MODALS)
   ===================================================================== */
(function () {
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }

    function scrollPageToTop() {
        window.scrollTo(0, 0);
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
        document.querySelectorAll('main, #main-content, #app-shell').forEach(el => {
            if (el && el.scrollTop) el.scrollTop = 0;
        });
    }

    function scrollModalToTop() {
        const backdrop = document.getElementById('modal-backdrop');
        const body = document.getElementById('modal-body');
        if (backdrop) {
            backdrop.scrollTop = 0;
            backdrop.querySelectorAll('*').forEach(el => {
                if (el.scrollTop) el.scrollTop = 0;
            });
        }
        if (body) body.scrollTop = 0;
    }

    window.scrollPageToTop = scrollPageToTop;
    window.scrollModalToTop = scrollModalToTop;

    scrollPageToTop();
    window.addEventListener('DOMContentLoaded', scrollPageToTop);
    window.addEventListener('load', () => requestAnimationFrame(scrollPageToTop));
    window.addEventListener('pageshow', () => requestAnimationFrame(scrollPageToTop));
    window.addEventListener('hashchange', () => requestAnimationFrame(scrollPageToTop));

    if (typeof window.openModal === 'function') {
        const _origOpenModal = window.openModal;
        window.openModal = function (...args) {
            const res = _origOpenModal.apply(this, args);
            scrollModalToTop();
            requestAnimationFrame(scrollModalToTop);
            return res;
        };
    }

    if (typeof window.initPage === 'function') {
        const _origInitPage = window.initPage;
        window.initPage = function (opts = {}) {
            const origOnReady = opts.onReady;
            return _origInitPage.call(this, {
                ...opts,
                onReady: (...readyArgs) => {
                    scrollPageToTop();
                    const out = typeof origOnReady === 'function' ? origOnReady(...readyArgs) : undefined;
                    requestAnimationFrame(scrollPageToTop);
                    return out;
                }
            });
        };
    }
})();
