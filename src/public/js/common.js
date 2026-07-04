// Shared Client-Side Authentication and Header Injector

document.addEventListener('DOMContentLoaded', async () => {
  const pathname = window.location.pathname;
  
  // Skip auth checks on login and register pages
  if (pathname === '/login' || pathname === '/register') {
    return;
  }

  try {
    const res = await fetch('/api/auth/me');
    if (!res.ok) {
      window.location.href = '/login';
      return;
    }

    const data = await res.json();
    if (!data.authenticated) {
      window.location.href = '/login';
      return;
    }

    const user = data.user;
    
    // Enforce role-based routing boundary checks
    if (pathname === '/resident' && user.role !== 'RESIDENT') {
      window.location.href = '/admin';
      return;
    }
    if (pathname === '/admin' && user.role !== 'ADMIN') {
      window.location.href = '/resident';
      return;
    }

    // Inject shared header navbar
    injectHeader(user);
    
    // If the page-specific script has an initialization hook, call it
    if (typeof initPage === 'function') {
      initPage(user);
    }
  } catch (err) {
    console.error('Session authentication failed:', err);
    window.location.href = '/login';
  }
});

function injectHeader(user) {
  const headerContainer = document.getElementById('header-navbar');
  if (!headerContainer) return;

  const pathname = window.location.pathname;

  const adminLink = `<a href="/admin" class="nav-btn ${pathname === '/admin' ? 'active' : ''}">
    <i data-lucide="shield" style="width: 16px; height: 16px;"></i>
    <span>Admin Dashboard</span>
  </a>`;

  const residentLink = `<a href="/resident" class="nav-btn ${pathname === '/resident' ? 'active' : ''}">
    <i data-lucide="home" style="width: 16px; height: 16px;"></i>
    <span>Resident Portal</span>
  </a>`;

  headerContainer.innerHTML = `
    <header class="app-header">
      <div class="app-container flex-between">
        <a href="/" class="nav-brand">
          <i data-lucide="check-square" style="color: var(--accent-sage);"></i>
          <span>Daffodil Care</span>
        </a>
        <nav class="nav-links">
          ${user.role === 'ADMIN' ? adminLink : residentLink}
          
          <a href="/notices" class="nav-btn ${pathname === '/notices' ? 'active' : ''}">
            <i data-lucide="bell" style="width: 16px; height: 16px;"></i>
            <span>Notice Board</span>
          </a>
          
          <a href="/dev/emails" class="nav-btn ${pathname === '/dev/emails' ? 'active' : ''}">
            <i data-lucide="mail" style="width: 16px; height: 16px;"></i>
            <span>Simulated Mailbox</span>
          </a>

          <div class="user-profile-badge" style="margin-left: 10px;">
            <div class="avatar">${user.name.charAt(0).toUpperCase()}</div>
            <div style="display: flex; flex-direction: column;">
              <span style="font-weight: 600; font-size: 12px; line-height: 1.2; color: var(--text-primary);">${user.name}</span>
              <span style="font-size: 10px; color: var(--text-muted);">${user.role === 'ADMIN' ? 'Administrator' : 'Resident'}</span>
            </div>
          </div>

          <button id="logout-btn" class="nav-btn nav-btn-logout" style="margin-left: 6px;">
            <i data-lucide="log-out" style="width: 16px; height: 16px;"></i>
            <span>Sign Out</span>
          </button>
        </nav>
      </div>
    </header>
  `;

  // Attach logout handler
  document.getElementById('logout-btn').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        window.location.href = '/login';
      }
    } catch (err) {
      console.error('Logout error:', err);
    }
  });

  // Render icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
}
