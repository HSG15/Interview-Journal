/* ===================================================
   INTERVIEW JOURNAL — Settings View
   Redesigned: Compact SaaS Layout (Linear / Raycast / Apple)
   Role-Aware: HG / PP Admin vs Read-Only Viewer
   =================================================== */

window.SettingsView = (() => {

  function formatThemeBadge(theme) {
    if (theme === 'dark') return 'Dark Mode';
    if (theme === 'light') return 'Light Mode';
    return 'System Auto';
  }

  async function render({ el }) {
    el.innerHTML = `
      <div style="height:100dvh; display:flex; align-items:center; justify-content:center; color:var(--c-text-3); font-size:var(--fs-subhead);">
        Loading settings...
      </div>`;

    try {
      const settings = Store.getSettings();
      const stats = await Store.getStats();
      const user = Store.getUser();
      const isAdmin = Store.isAdmin();

      const username = user?.username || (isAdmin ? 'Admin' : 'Guest Viewer');
      const avatarText = user?.initials || (username.toLowerCase() === 'hsgiri' ? 'HG' : username.toLowerCase() === 'ppanda' ? 'PP' : 'RO');
      const avatarStyle = !isAdmin
        ? 'background:linear-gradient(135deg,#64748B,#475569);box-shadow:none;'
        : avatarText === 'PP'
          ? 'background:linear-gradient(135deg,#8B5CF6,#EC4899);'
          : 'background:linear-gradient(135deg,#007AFF,#5856D6);';

      const workspaceBadge = isAdmin ? 'Admin' : 'Read-Only Viewer';
      const badgeStyle = isAdmin
        ? ''
        : 'background:var(--c-fill-3);color:var(--c-text-2);';
      const accountSubtitle = isAdmin
        ? 'Full access · Add, edit, delete, import & clear enabled'
        : 'Read & export only · Editing, import & erase are hidden';

      el.innerHTML = `
        <div class="settings-view">
          <!-- 1. Sticky Compact Header -->
          <header class="st-header">
            <div class="st-header-inner">
              <h1 class="st-header-title">Settings</h1>
              <div class="st-sync-pill" title="Connected to Supabase cloud + local IndexedDB cache">
                <span class="st-sync-dot"></span>
                <span>Cloud &amp; Local Synced</span>
              </div>
            </div>
          </header>

          <div class="st-container">

            <!-- 2. Account Card -->
            <section class="st-card" aria-label="Account">
              <div class="st-account-row">
                <div class="st-avatar" style="${avatarStyle}">${Utils.escapeHtml(avatarText)}</div>
                <div class="st-account-info">
                  <div class="st-account-name-row">
                    <span class="st-account-name">${Utils.escapeHtml(username)}</span>
                    <span class="st-account-badge" style="${badgeStyle}">${workspaceBadge}</span>
                  </div>
                  <div class="st-account-sub">${Utils.escapeHtml(accountSubtitle)}</div>
                </div>
                <button type="button" class="st-btn-signout" id="logout-btn">
                  ${isAdmin ? Icons.logOut(14) : Icons.lock(14)}
                  <span>${isAdmin ? 'Sign Out' : 'Admin Sign In'}</span>
                </button>
              </div>
            </section>

            <!-- 3. Workspace Summary (Compact 3-Column Bento Strip) -->
            <section class="st-stats-grid" aria-label="Workspace summary">
              ${statTile('Companies', stats.totalCompanies, Icons.building(17), 'var(--c-green)', 'var(--c-green-soft)')}
              ${statTile('Interview Rounds', stats.totalInterviews, Icons.briefcase(17), 'var(--c-accent)', 'var(--c-accent-soft)')}
              ${statTile('Questions Logged', stats.totalQuestions, Icons.questionMark(17), 'var(--c-purple)', 'var(--c-purple-soft)')}
            </section>

            <!-- 4. Appearance / Theme Card -->
            <section class="st-card" aria-label="Appearance">
              <div class="st-card-header">
                <span class="st-card-title">${Icons.sun(13)} Appearance</span>
                <span class="st-mode-badge" id="st-active-theme-badge">${formatThemeBadge(settings.theme)}</span>
              </div>
              <div class="st-theme-grid" role="radiogroup" aria-label="Theme">
                ${themeCard('system', 'System', 'Match OS setting', settings.theme)}
                ${themeCard('light',  'Light',  'Crisp daylight',   settings.theme)}
                ${themeCard('dark',   'Dark',   'Low-light focus',  settings.theme)}
              </div>
            </section>

            <!-- 5. Data & Backup -->
            <section class="st-card st-card-flush" aria-label="Data and backup">
              <div class="st-card-band-header">
                <span class="st-card-title">${Icons.layers(13)} Data &amp; Backup</span>
              </div>

              <div class="st-action-row" id="export-btn" role="button" tabindex="0">
                <div class="st-action-left">
                  <div class="st-action-icon" style="background:var(--c-green-soft);color:var(--c-green)">
                    ${Icons.download(17)}
                  </div>
                  <div class="st-action-text">
                    <div class="st-action-title">Export Backup</div>
                    <div class="st-action-desc">Download all companies, rounds &amp; questions as JSON</div>
                  </div>
                </div>
                <span class="st-action-pill">${Icons.download(13)} Export JSON</span>
              </div>

              ${isAdmin ? `
              <div class="st-action-row" id="import-btn" role="button" tabindex="0">
                <div class="st-action-left">
                  <div class="st-action-icon" style="background:var(--c-accent-soft);color:var(--c-accent)">
                    ${Icons.upload(17)}
                  </div>
                  <div class="st-action-text">
                    <div class="st-action-title">Import Backup</div>
                    <div class="st-action-desc">Restore interviews and questions from a JSON backup file</div>
                  </div>
                </div>
                <span class="st-action-pill">${Icons.upload(13)} Choose File</span>
              </div>` : ''}
            </section>

            ${isAdmin ? `
            <!-- 6. Danger Zone (Admin Only) -->
            <section class="st-card st-card-flush st-card-danger" aria-label="Danger zone">
              <div class="st-card-band-header">
                <span class="st-card-title st-card-title-danger">${Icons.trash(13)} Danger Zone</span>
              </div>

              <div class="st-action-row st-action-row-danger" id="clear-btn" role="button" tabindex="0">
                <div class="st-action-left">
                  <div class="st-action-icon" style="background:var(--c-red-soft);color:var(--c-red)">
                    ${Icons.trash(17)}
                  </div>
                  <div class="st-action-text">
                    <div class="st-action-title" style="color:var(--c-red)">Clear All Data</div>
                    <div class="st-action-desc">Permanently delete all local interviews, rounds &amp; questions</div>
                  </div>
                </div>
                <span class="st-action-pill st-action-pill-danger">Clear Data</span>
              </div>
            </section>` : ''}

            <!-- 7. Compact About Footer -->
            <footer class="st-about-bar">
              <div class="st-about-brand">
                <div class="st-about-logo">${Icons.journal(15)}</div>
                <div>
                  <span class="st-about-title">Interview Journal</span>
                  <span class="st-about-sep">&middot;</span>
                  <span class="st-about-sub">Never forget an interview again.</span>
                </div>
              </div>
              <span class="st-about-meta">v1.0.0 · Cloud &amp; Local</span>
            </footer>

          </div>

          ${isAdmin ? '<input type="file" id="import-file-input" accept=".json" style="display:none" />' : ''}
        </div>
      `;

      // ── Theme selection ──
      const themeBadge = el.querySelector('#st-active-theme-badge');
      el.querySelectorAll('.theme-option').forEach(option => {
        const selectTheme = () => {
          const theme = option.dataset.theme;
          Store.saveSettings({ theme });
          applyTheme(theme);
          el.querySelectorAll('.theme-option').forEach(o => {
            o.classList.remove('active');
            o.setAttribute('aria-checked', 'false');
          });
          option.classList.add('active');
          option.setAttribute('aria-checked', 'true');
          if (themeBadge) themeBadge.textContent = formatThemeBadge(theme);
          Toast.show('Theme updated', 'success');
        };
        option.addEventListener('click', selectTheme);
      });

      // ── Keyboard helper for role="button" rows ──
      function bindButtonKey(element, handler) {
        if (!element) return;
        element.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handler();
          }
        });
      }

      // ── Logout / Switch to Login ──
      el.querySelector('#logout-btn').addEventListener('click', () => {
        if (!isAdmin) {
          Store.logout().then(() => Router.replace('auth'));
          return;
        }
        Modal.confirm({
          title: 'Sign Out?',
          message: 'You will be returned to the login screen.',
          confirmText: 'Sign Out',
          cancelText: 'Cancel',
          danger: false,
          onConfirm: async () => {
            try {
              await Store.logout();
              Router.replace('auth');
            } catch (err) {
              Toast.show('Sign out failed: ' + err.message, 'error');
            }
          }
        });
      });

      // ── Export ──
      const handleExport = async () => {
        try {
          await Store.exportData();
          Toast.show('Data exported successfully!', 'success');
        } catch (err) {
          Toast.show('Export failed: ' + err.message, 'error');
        }
      };
      const exportBtn = el.querySelector('#export-btn');
      exportBtn.addEventListener('click', handleExport);
      bindButtonKey(exportBtn, handleExport);

      // ── Admin-only Data Controls (Import & Clear All) ──
      if (isAdmin) {
        const fileInput = el.querySelector('#import-file-input');
        const importBtn = el.querySelector('#import-btn');
        importBtn?.addEventListener('click', () => fileInput.click());
        bindButtonKey(importBtn, () => fileInput.click());

        fileInput?.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = async (event) => {
            try {
              await Store.importData(event.target.result);
              Toast.show('Data imported! Syncing to cloud...', 'success');
              setTimeout(() => window.location.reload(), 1500);
            } catch (err) {
              Toast.show('Import failed: ' + err.message, 'error');
            }
          };
          reader.readAsText(file);
        });

        const handleClear = () => {
          Modal.confirm({
            title: 'Clear All Data?',
            message: 'This will permanently delete all your interviews, questions, and companies. This cannot be undone.',
            confirmText: 'Delete Everything',
            cancelText: 'Cancel',
            danger: true,
            onConfirm: async () => {
              try {
                await Store.clearAllData();
                Toast.show('All data cleared.', 'success');
                setTimeout(() => window.location.reload(), 1000);
              } catch (err) {
                Toast.show('Failed to clear data.', 'error');
              }
            }
          });
        };
        const clearBtn = el.querySelector('#clear-btn');
        clearBtn?.addEventListener('click', handleClear);
        bindButtonKey(clearBtn, handleClear);
      }

    } catch (e) {
      console.error(e);
      el.innerHTML = `<div style="padding:40px;text-align:center;color:var(--c-red);">Failed to load settings.</div>`;
    }
  }

  function statTile(label, value, icon, color, bg) {
    return `
      <div class="st-stat-tile">
        <div class="st-stat-meta">
          <div class="st-stat-value">${value}</div>
          <div class="st-stat-label">${label}</div>
        </div>
        <div class="st-stat-icon" style="background:${bg};color:${color}">${icon}</div>
      </div>
    `;
  }

  function themeCard(value, label, hint, current) {
    const isActive = (current || 'system') === value;
    return `
      <button type="button" class="theme-option st-theme-card ${isActive ? 'active' : ''}"
        data-theme="${value}" role="radio" aria-checked="${isActive}">
        <div class="st-theme-wireframe">
          ${themeWireframe(value)}
        </div>
        <div class="st-theme-footer">
          <div class="st-theme-text">
            <span class="st-theme-name">${label}</span>
            <span class="st-theme-hint">${hint}</span>
          </div>
          <span class="st-theme-check">${Icons.check(11)}</span>
        </div>
      </button>
    `;
  }

  function themeWireframe(theme) {
    if (theme === 'system') {
      return `
        <div class="st-wf-pane st-wf-light">
          <div class="st-wf-bar"></div>
          <div class="st-wf-block">
            <div class="st-wf-line"></div>
            <div class="st-wf-dot"></div>
          </div>
        </div>
        <div class="st-wf-split-divider"></div>
        <div class="st-wf-pane st-wf-dark">
          <div class="st-wf-bar"></div>
          <div class="st-wf-block">
            <div class="st-wf-line"></div>
            <div class="st-wf-dot"></div>
          </div>
        </div>
      `;
    }
    const modeClass = theme === 'dark' ? 'st-wf-dark' : 'st-wf-light';
    return `
      <div class="st-wf-pane ${modeClass}">
        <div class="st-wf-bar"></div>
        <div class="st-wf-block">
          <div class="st-wf-line"></div>
          <div class="st-wf-dot"></div>
        </div>
      </div>
    `;
  }

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else if (theme === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.removeAttribute('data-theme');
    }
  }

  return { render, applyTheme };
})();
