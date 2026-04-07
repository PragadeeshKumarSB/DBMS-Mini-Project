// ─── SIMS Global Utilities ───────────────────────────

const API = '/api';

// ─── Auth Helpers ────────────────────────────────────
function getToken() { return localStorage.getItem('sims_token'); }
function getUser()  { try { return JSON.parse(localStorage.getItem('sims_user')); } catch { return null; } }

function requireAuth() {
  if (!getToken()) { window.location.href = '/'; return false; }
  return true;
}

function logout() {
  localStorage.removeItem('sims_token');
  localStorage.removeItem('sims_user');
  window.location.href = '/';
}

// ─── API Helper ──────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + getToken(),
      ...(options.headers || {})
    }
  });
  const data = await res.json();
  if (res.status === 401 || res.status === 403) {
    logout();
    return;
  }
  return data;
}

// ─── Toast ───────────────────────────────────────────
function showToast(title, msg = '', type = 'info') {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const container = document.getElementById('toast-container');
  if (!container) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <div class="toast-info">
      <div class="title">${title}</div>
      ${msg ? `<div class="msg">${msg}</div>` : ''}
    </div>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `;
  container.appendChild(t);
  setTimeout(() => { if (t.parentElement) t.remove(); }, 4500);
}

// ─── Modal ───────────────────────────────────────────
function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('show');
}
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('show');
}

// Close modal on overlay click
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('show');
  }
});
// Close on Escape
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.show').forEach(m => m.classList.remove('show'));
});

// ─── Loader ──────────────────────────────────────────
function showLoader() {
  let l = document.getElementById('_loaderOverlay');
  if (!l) {
    l = document.createElement('div');
    l.id = '_loaderOverlay';
    l.className = 'loader-overlay';
    l.innerHTML = '<div class="loader"></div>';
    document.body.appendChild(l);
  }
  l.style.display = 'flex';
}
function hideLoader() {
  const l = document.getElementById('_loaderOverlay');
  if (l) l.style.display = 'none';
}

// ─── Sidebar Active Link ──────────────────────────────
function setActiveNav() {
  const path = window.location.pathname;
  document.querySelectorAll('.nav-item').forEach(item => {
    const href = item.getAttribute('href');
    if (href && path.startsWith(href) && href !== '/') {
      item.classList.add('active');
    } else if (href === '/' && path === '/') {
      item.classList.add('active');
    }
  });
}

// ─── User Avatar Initials ─────────────────────────────
function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
}

// ─── Avatar Color ────────────────────────────────────
const AVATAR_COLORS = [
  ['#4f6ef7','#7c3aed'], ['#06b6d4','#4f6ef7'],
  ['#10b981','#06b6d4'], ['#f59e0b','#ef4444'],
  ['#ec4899','#7c3aed'], ['#6366f1','#06b6d4'],
];
function avatarGradient(str = '') {
  const idx = str.charCodeAt(0) % AVATAR_COLORS.length;
  const [a, b] = AVATAR_COLORS[idx];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

// ─── Format Date ─────────────────────────────────────
function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function timeAgo(str) {
  if (!str) return '';
  const diff = Date.now() - new Date(str).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ─── Populate User in Sidebar ─────────────────────────
function populateSidebarUser() {
  const user = getUser();
  if (!user) return;
  const el = document.getElementById('sidebarUserName');
  const roleEl = document.getElementById('sidebarUserRole');
  const avatarEl = document.getElementById('sidebarUserAvatar');
  const headerAvatar = document.getElementById('headerAvatar');

  if (el) el.textContent = user.name;
  if (roleEl) roleEl.textContent = user.role === 'admin' ? '⚡ Administrator' : '👤 Staff';
  if (avatarEl) {
    avatarEl.textContent = getInitials(user.name);
    avatarEl.style.background = avatarGradient(user.name);
  }
  if (headerAvatar) {
    headerAvatar.textContent = getInitials(user.name);
  }
}

// ─── GPA Color ───────────────────────────────────────
function gpaColor(gpa) {
  if (gpa >= 9) return '#10b981';
  if (gpa >= 7.5) return '#4f6ef7';
  if (gpa >= 6) return '#f59e0b';
  return '#ef4444';
}

// ─── Status Badge HTML ────────────────────────────────
function statusBadge(status) {
  const map = {
    'Active': 'badge-active',
    'Inactive': 'badge-inactive',
    'Graduated': 'badge-graduated',
    'Suspended': 'badge-suspended'
  };
  const icons = { 'Active': '✓', 'Inactive': '✗', 'Graduated': '🎓', 'Suspended': '⚠' };
  return `<span class="badge ${map[status] || 'badge-inactive'}">${icons[status] || ''} ${status}</span>`;
}

// ─── Debounce ────────────────────────────────────────
function debounce(fn, ms = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// Run on load
document.addEventListener('DOMContentLoaded', () => {
  populateSidebarUser();
  setActiveNav();
});
