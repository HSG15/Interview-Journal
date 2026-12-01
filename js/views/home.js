/* ===================================================
   INTERVIEW JOURNAL — Home View (Company-First)
   Primary entity: Company. Shows one card per company.
   =================================================== */

window.HomeView = (() => {

  async function render({ el }) {
    // Initial Loading State
    el.innerHTML = `<div style="height:100dvh; display:flex; align-items:center; justify-content:center; color:var(--c-text-3); font-size:var(--fs-subhead);">Loading...</div>`;

    try {
      const [companies, stats, allRounds] = await Promise.all([
        Store.getCompanies(),
        Store.getStats(),
        Store.getAllInterviews()
      ]);

      const isAdmin = Store.isAdmin();
      const user = Store.getUser();
      const initials = user?.initials || (user?.username?.toLowerCase() === 'ppanda' ? 'PP' : user?.username?.toLowerCase() === 'hsgiri' ? 'HG' : 'RO');
      const roleBadgeHtml = isAdmin
        ? `<button type="button" id="home-profile-btn" title="Signed in as ${Utils.escapeHtml(user?.username || 'Admin')} (${initials})"
             style="height:38px;min-width:38px;padding:0 10px;border-radius:11px;border:none;cursor:pointer;font-family:var(--font);font-size:13px;font-weight:700;color:#fff;letter-spacing:0.02em;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 8px var(--c-accent-soft);background:${initials === 'PP' ? 'linear-gradient(135deg,#8B5CF6,#EC4899)' : 'linear-gradient(135deg,#007AFF,#5856D6)'};">${initials}</button>`
        : `<button type="button" id="home-profile-btn" title="Read-Only mode · Click to sign in as Admin"
             style="height:38px;padding:0 12px;border-radius:9999px;border:1px solid var(--c-separator-hard);background:var(--c-card);color:var(--c-text-2);font-family:var(--font);font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;box-shadow:var(--shadow-xs);">${Icons.eye(14)}<span>Read-Only</span></button>`;

      const upcoming = allRounds.filter(i => Utils.isFuture(i.date))
                                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                                  .slice(0, 3);

      el.innerHTML = `
      <!-- Header -->
      <div class="home-header stagger-item">
        <div>
          <div class="home-greeting">${Utils.getGreeting()} 👋</div>
          <div class="home-greeting-sub">Track every round. Never forget a question.</div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">
          ${roleBadgeHtml}
          <button class="home-search-btn" id="home-search-btn" aria-label="Search">
            ${Icons.search(20)}
          </button>
        </div>
      </div>

      <!-- Stats Strip -->
      <div class="home-section">
        <div class="stats-grid">
          ${statCard('Companies',      companies.length,       Icons.building(20),      'var(--c-accent)',  'var(--c-accent-soft)')}
          ${statCard('Total Rounds',   stats.totalInterviews,  Icons.briefcase(20),     'var(--c-purple)',  'var(--c-purple-soft)')}
          ${statCard('Questions',      stats.totalQuestions,   Icons.questionMark(20),  'var(--c-green)',   'var(--c-green-soft)')}
          ${statCard('This Month',     stats.thisMonthCount,   Icons.calendar(20),      'var(--c-orange)',  'var(--c-orange-soft)')}
        </div>
      </div>

      <!-- Upcoming Rounds -->
      ${upcoming.length ? `
      <div class="home-section">
        <div class="section-header stagger-item">
          <div class="section-title">Upcoming</div>
        </div>
        ${upcoming.map(renderUpcomingRound).join('')}
      </div>` : ''}

      <!-- Company Grid -->
      <div class="home-section" style="padding-bottom: calc(var(--nav-height) + var(--sp-6));">
        <div class="section-header stagger-item">
          <div class="section-title">Companies</div>
          ${isAdmin && companies.length > 0 ? `
          <span class="section-action" id="home-add-company">+ New</span>` : ''}
        </div>
        ${companies.length
          ? `<div class="companies-grid home-company-grid" id="home-company-grid">
              ${companies.map((c, i) => renderCompanyCard(c, i, isAdmin)).join('')}
             </div>`
          : renderEmptyState(isAdmin)
        }
      </div>
    `;

    // Stat card stagger
    el.querySelectorAll('.stat-card').forEach((card, i) => {
      card.style.animationDelay = `${50 + i * 60}ms`;
      card.classList.add('stagger-item');
    });

    // Events
    el.querySelector('#home-profile-btn')?.addEventListener('click', () => Router.push('settings'));
    el.querySelector('#home-search-btn')?.addEventListener('click', Search.open);
    el.querySelector('#home-add-company')?.addEventListener('click', () => Router.push('add'));
    el.querySelector('#home-empty-add')?.addEventListener('click', () => Router.push('add'));

    el.querySelectorAll('[data-company]').forEach(card => {
      card.addEventListener('click', () => {
        Router.push(`company/${encodeURIComponent(card.dataset.company)}`);
      });
    });

    el.querySelectorAll('[data-interview-id]').forEach(item => {
      item.addEventListener('click', () => {
        Router.push(`detail/${item.dataset.interviewId}`);
      });
    });

    } catch (e) {
      console.error(e);
      el.innerHTML = `<div style="padding:40px;text-align:center;color:var(--c-red);">Failed to load data.</div>`;
    }
  }

  // ── Sub-renderers ────────────────────────────────────

  function statCard(label, value, icon, color, bg) {
    return `
      <div class="stat-card pressable">
        <div class="hc-row1 stat-row1">
          <div class="stat-card-icon" style="background:${bg};color:${color}">${icon}</div>
          <div class="hc-name-block">
            <div class="stat-card-value">${value}</div>
          </div>
        </div>
        <div class="hc-meta-row stat-meta-row">
          <span class="hc-meta-chip stat-card-label-chip">${label}</span>
        </div>
      </div>`;
  }

  // ── Company Status Badge ───────────────────────────────
  function getCompanyStatusBadge(outcome) {
    return Utils.getCompanyStatusBadge(outcome);
  }

  // Uniform avatar color for all companies
  const AVATAR_BG = '#6366F1';

  function renderCompanyCard(company, idx, isAdmin = Store.isAdmin()) {
    const initials = Utils.getCompanyInitials(company.name);
    const badge    = isAdmin ? getCompanyStatusBadge(company.overallStatus) : null;
    const location = company.latestLocation ? Utils.escapeHtml(company.latestLocation) : '';
    const lastDate = company.latestDate ? Utils.formatDate(company.latestDate) : '';

    return `
      <div class="hc-card stagger-item pressable" data-company="${Utils.escapeHtml(company.name)}"
           style="animation-delay:${60 + idx * 40}ms">

        <!-- Row 1: Avatar + Name + Status badge (Admin only) -->
        <div class="hc-row1">
          <div class="hc-avatar-uniform">${initials}</div>
          <div class="hc-name-block">
            <div class="hc-company-name">${Utils.escapeHtml(company.name)}</div>
            ${location ? `<div class="hc-location">${location}</div>` : ''}
          </div>
          ${isAdmin && badge ? `
          <div class="hc-status-badge ${badge.cls}" title="${Utils.escapeHtml(company.overallStatus || badge.label)}">
            ${badge.icon ? `<span class="hc-status-icon">${badge.icon}</span>` : ''}
            <span>${badge.label}</span>
          </div>` : ''}
        </div>

        <!-- Row 2: Metadata chips -->
        <div class="hc-meta-row">
          <span class="hc-meta-chip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="18" rx="3"/><path d="M16 1v4M8 1v4M2 9h20"/></svg>
            ${company.rounds.length} Round${company.rounds.length !== 1 ? 's' : ''}
          </span>
          <span class="hc-meta-chip">
            ${Icons.questionMark(12)}
            ${company.totalQuestions} Question${company.totalQuestions !== 1 ? 's' : ''}
          </span>
          ${lastDate ? `
          <span class="hc-meta-chip hc-meta-date">
            Last Interview: ${lastDate}
          </span>` : ''}
        </div>
      </div>`;
  }

  function renderUpcomingRound(interview) {
    const d = new Date(interview.date + 'T00:00:00');
    return `
      <div class="upcoming-card stagger-item pressable" data-interview-id="${interview.id}">
        <div class="upcoming-date-badge">
          <div class="upcoming-date-day">${d.getDate()}</div>
          <div class="upcoming-date-month">${Utils.getMonthShort(d.getMonth())}</div>
        </div>
        <div style="flex:1;min-width:0">
          <div class="upcoming-company">${Utils.escapeHtml(interview.company)}</div>
          <div class="upcoming-meta">${Utils.escapeHtml(interview.round)} · ${Utils.formatTime(interview.time)}</div>
        </div>
        <div style="color:rgba(255,255,255,0.8)">${Icons.chevronRight(18)}</div>
      </div>`;
  }

  function renderEmptyState(isAdmin = true) {
    return `
      <div class="empty-state">
        <div class="empty-icon">${Icons.building(40)}</div>
        <div class="empty-title">No companies yet</div>
        <div class="empty-subtitle">${isAdmin ? 'Add your first interview to start tracking.' : 'No recorded companies yet.'}</div>
        ${isAdmin ? `
        <button class="btn btn-primary" id="home-empty-add">
          ${Icons.plus(16)} Add First Interview
        </button>` : ''}
      </div>`;
  }

  return { render };
})();
