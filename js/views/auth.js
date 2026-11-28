/* ===================================================
   INTERVIEW JOURNAL — Auth & Entry View
   Admin Sign In (hsgiri / ppanda) + Read-Only Guest Entry
   =================================================== */

window.AuthView = (() => {
  function render(ctx) {
    const el = ctx.el;

    // Inject theme-aware styles once
    if (!document.getElementById('auth-styles')) {
      const style = document.createElement('style');
      style.id = 'auth-styles';
      style.textContent = `
        .auth-wrap {
          min-height: 100dvh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          box-sizing: border-box;
        }
        .auth-card {
          width: 100%;
          max-width: 400px;
          background: var(--c-card);
          border: 1px solid var(--c-separator);
          border-radius: 20px;
          padding: 32px 28px 28px;
          box-shadow: var(--shadow-lg);
          animation: slideUpFade 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .auth-brand {
          text-align: center;
          margin-bottom: 24px;
        }
        .auth-logo {
          width: 56px;
          height: 56px;
          background: linear-gradient(135deg, #007AFF 0%, #5856D6 100%);
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 14px;
          box-shadow: 0 8px 20px rgba(0, 122, 255, 0.28);
          color: #FFFFFF;
        }
        .auth-title {
          font-size: 21px;
          font-weight: 700;
          color: var(--c-text);
          margin: 0 0 5px;
          letter-spacing: -0.02em;
        }
        .auth-subtitle {
          font-size: 13px;
          color: var(--c-text-3);
          margin: 0;
          line-height: 1.4;
        }
        .auth-fields {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 16px;
        }
        .auth-field {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .auth-field label {
          font-size: 11.5px;
          font-weight: 600;
          color: var(--c-text-2);
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .auth-input {
          width: 100%;
          height: 42px;
          background: var(--c-bg-2);
          border: 1px solid var(--c-separator-hard);
          border-radius: 10px;
          padding: 0 12px;
          font-size: 14px;
          color: var(--c-text);
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
          box-sizing: border-box;
          font-family: inherit;
        }
        .auth-input::placeholder {
          color: var(--c-text-4);
        }
        .auth-input:focus {
          background: var(--c-card);
          border-color: var(--c-accent);
          box-shadow: 0 0 0 3px var(--c-accent-soft);
        }
        .auth-submit {
          width: 100%;
          height: 42px;
          background: var(--c-accent);
          color: #FFFFFF;
          border: none;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          letter-spacing: -0.01em;
          transition: background 0.15s ease, transform 0.12s ease;
          font-family: inherit;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          box-shadow: 0 2px 8px rgba(0, 122, 255, 0.25);
        }
        .auth-submit:hover {
          background: var(--c-accent-hover);
        }
        .auth-submit:active {
          transform: scale(0.985);
        }
        .auth-submit:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }
        .auth-msg {
          font-size: 12.5px;
          text-align: center;
          padding: 9px 12px;
          border-radius: 8px;
          margin-bottom: 12px;
        }
        .auth-msg.error {
          background: var(--c-red-soft);
          color: var(--c-red);
          border: 1px solid rgba(255, 59, 48, 0.25);
        }
        .auth-hidden {
          display: none !important;
        }
        .auth-divider {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 18px 0;
          color: var(--c-text-4);
          font-size: 11.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .auth-divider::before,
        .auth-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--c-separator);
        }
        .auth-viewer-btn {
          width: 100%;
          height: 42px;
          background: var(--c-bg-2);
          color: var(--c-text);
          border: 1px solid var(--c-separator-hard);
          border-radius: 10px;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 0.15s ease;
        }
        .auth-viewer-btn:hover {
          background: var(--c-fill-3);
          border-color: var(--c-accent);
          color: var(--c-accent);
        }
        .auth-viewer-btn:active {
          transform: scale(0.985);
        }
        .auth-viewer-hint {
          margin-top: 8px;
          text-align: center;
          font-size: 11.5px;
          color: var(--c-text-3);
          line-height: 1.4;
        }
      `;
      document.head.appendChild(style);
    }

    el.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-card">

          <div class="auth-brand">
            <div class="auth-logo">
              ${Icons.journal(26)}
            </div>
            <h1 class="auth-title">Interview Journal</h1>
            <p class="auth-subtitle">Sign in as Admin for full access, or continue in read-only mode.</p>
          </div>

          <form id="auth-form" autocomplete="on">
            <div class="auth-fields">
              <div class="auth-field" id="username-field">
                <label for="auth-username">Admin Username</label>
                <input class="auth-input" type="text" id="auth-username" placeholder="hsgiri or ppanda" autocomplete="username" required />
              </div>

              <div class="auth-field" id="password-field">
                <label for="auth-password">Password</label>
                <input class="auth-input" type="password" id="auth-password" placeholder="••••••••" autocomplete="current-password" required />
              </div>
            </div>

            <div id="auth-msg" class="auth-hidden"></div>

            <button type="submit" class="auth-submit" id="auth-submit">
              ${Icons.lock(15)}
              <span>Sign In</span>
            </button>
          </form>

          <div class="auth-divider">or</div>

          <button type="button" class="auth-viewer-btn" id="auth-viewer-btn">
            ${Icons.eye(16)}
            <span>Continue as Read-Only Viewer</span>
          </button>
          <div class="auth-viewer-hint">
            Browse companies, interview rounds &amp; questions without editing permissions.
          </div>

        </div>
      </div>
    `;

    // ── Refs ──────────────────────────────────────────
    const form       = el.querySelector('#auth-form');
    const userInput  = el.querySelector('#auth-username');
    const passInput  = el.querySelector('#auth-password');
    const submitBtn  = el.querySelector('#auth-submit');
    const viewerBtn  = el.querySelector('#auth-viewer-btn');
    const msgDiv     = el.querySelector('#auth-msg');

    function showMsg(text, type) {
      msgDiv.textContent = text;
      msgDiv.className = `auth-msg ${type}`;
    }
    function clearMsg() {
      msgDiv.textContent = '';
      msgDiv.className = 'auth-hidden';
    }

    // ── Admin Login Submit ────────────────────────────
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearMsg();
      const username = userInput.value.trim();
      const password = passInput.value;

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Signing in…</span>';

      try {
        const user = await Store.login(username, password);
        Toast.show(`Signed in as ${user.username} (${user.initials})`, 'success');
        Router.replace('home');
      } catch (err) {
        showMsg(err.message || 'Invalid username or password.', 'error');
        submitBtn.innerHTML = `${Icons.lock(15)}<span>Sign In</span>`;
        submitBtn.disabled = false;
      }
    });

    // ── Read-Only Entry ───────────────────────────────
    viewerBtn.addEventListener('click', async () => {
      await Store.loginAsViewer();
      Toast.show('Viewing in Read-Only mode', 'info');
      Router.replace('home');
    });
  }

  return { render };
})();
