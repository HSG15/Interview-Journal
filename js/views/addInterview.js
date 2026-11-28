/* ===================================================
   INTERVIEW JOURNAL — Add / Edit Interview View
   Redesigned: Compact, Modern SaaS UI (Linear/Notion style)
   Interactive Question Builder, Bulk Import & Clean Workflow
   =================================================== */

window.AddInterviewView = (() => {
  let editId = null;
  let questions = [];
  let editingQuestionIndex = null;
  let selectedMode = 'Online';
  let selectedOutcome = 'In Progress';
  let notesExpanded = false;

  const ROUNDS = [
    'Online Assessment',
    'Technical Round 1',
    'Technical Round 2',
    'Culture Fit',
    'HR',
    'Techno-Managerial'
  ];

  const TOPICS = [
    'AWS',
    'Python',
    'PySpark',
    'SQL',
    'System Design',
    'Spark Concept',
    'Project Related',
    'DE Concept',
    'Databricks',
    'Behavioural',
    'Other'
  ];

  const DURATIONS = [15, 30, 45, 60, 75, 90, 120];

  const OUTCOMES = [
    { value: 'Upcoming',    label: 'Upcoming',    icon: '📅' },
    { value: 'In Progress', label: 'In Progress', icon: '⏳' },
    { value: 'Passed',      label: 'Passed',      icon: '✓'  },
    { value: 'Rejected',    label: 'Rejected',    icon: '✕'  },
    { value: 'On Hold',     label: 'On Hold',     icon: '⏸️' },
    { value: 'Ghosted',     label: 'Ghosted',     icon: '👻' },
  ];

  const LOCATIONS = [
    '',
    'Mumbai, Maharashtra',
    'Pune, Maharashtra',
    'Bhubaneswar, Odisha',
    'Hyderabad, Telangana',
    'Bangalore, Karnataka',
    'Chandigarh',
    'Jaipur, Rajasthan',
    'Delhi',
    'Gurgaon, Haryana',
    'Kolkata, West Bengal',
    'Chennai, Tamil Nadu'
  ];

  async function render({ el, params }) {
    el.innerHTML = `
      <div style="height:100dvh; display:flex; align-items:center; justify-content:center; color:var(--c-text-3); font-size:var(--fs-subhead);">
        Loading form...
      </div>`;

    editId = params.id || null;
    editingQuestionIndex = null;

    try {
      const [existing, existingQuestions, companies] = await Promise.all([
        editId ? Store.getInterview(editId) : Promise.resolve(null),
        editId ? Store.getQuestionsByInterview(editId) : Promise.resolve([]),
        Store.getCompanies()
      ]);

      const prefilledCompany = params.company ? decodeURIComponent(params.company) : '';
      const today = Utils.toDateString(new Date());
      const i = existing || {};
      const defaultCompany = i.company || prefilledCompany || '';

      // Set initial values
      selectedMode = i.mode || 'Online';
      selectedOutcome = (i.outcome === 'Pending' || !i.outcome) ? 'In Progress' : i.outcome;
      notesExpanded = !!(i.notes && i.notes.trim().length > 0);

      // Initialize questions array
      questions = (existingQuestions || []).map(q => ({
        id: q.id || undefined,
        question: q.question || '',
        topic: q.topic || 'AWS',
        difficulty: q.difficulty || '',
        notes: q.notes || ''
      }));

      const existingCompanies = (companies || []).map(c => c.name);

      el.innerHTML = `
        <div class="add-view">
          <!-- 1. Sticky Compact Header -->
          <header class="rf-header">
            <div class="rf-header-inner">
              <button class="rf-btn-cancel" id="add-cancel-btn" type="button">
                ${Icons.chevronLeft(16)} Cancel
              </button>
              <div class="rf-header-title">${editId ? 'Edit Interview Round' : 'New Interview Round'}</div>
              <button class="rf-btn-save" id="add-save-btn" type="button">
                ${editId ? 'Save Changes' : 'Save Round'}
              </button>
            </div>
          </header>

          <div class="rf-container">

            <!-- 2. Interview Details Card (Compact 2-Column Grid) -->
            <div class="rf-card">
              <div class="rf-card-header">
                <span class="rf-card-title">${Icons.building(14)} Company & Schedule</span>
              </div>

              <div class="rf-grid">
                <!-- Row 1: Company Name (Full Width) -->
                <div class="rf-field rf-grid-full">
                  <label class="rf-label" for="f-company">Company Name *</label>
                  <input class="rf-input" id="f-company" type="text"
                    placeholder="e.g. Google, InfoObjects, Amazon, ConveGenius"
                    value="${Utils.escapeHtml(defaultCompany)}"
                    autocomplete="off"
                    list="company-datalist" />
                  <datalist id="company-datalist">
                    ${existingCompanies.map(n => `<option value="${Utils.escapeHtml(n)}">`).join('')}
                  </datalist>
                  <div class="rf-company-notice hidden" id="add-company-notice">
                    <span>${Icons.building(14)}</span>
                    <span id="add-company-notice-text"></span>
                  </div>
                </div>

                <!-- Row 2: Date & Time -->
                <div class="rf-field">
                  <label class="rf-label" for="f-date">Interview Date *</label>
                  <input class="rf-input" id="f-date" type="date" value="${i.date || today}" />
                </div>
                <div class="rf-field">
                  <label class="rf-label" for="f-time">Interview Time</label>
                  <input class="rf-input" id="f-time" type="time" value="${i.time || '10:00'}" />
                </div>

                <!-- Row 3: Round & Duration -->
                <div class="rf-field">
                  <label class="rf-label" for="f-round">Interview Round</label>
                  <select class="rf-select" id="f-round">
                    ${ROUNDS.map(r => `<option value="${r}" ${i.round === r ? 'selected' : ''}>${r}</option>`).join('')}
                  </select>
                </div>
                <div class="rf-field">
                  <label class="rf-label" for="f-duration">Duration</label>
                  <select class="rf-select" id="f-duration">
                    ${DURATIONS.map(d => `<option value="${d}" ${Number(i.duration) === d ? 'selected' : ''}>${d} min</option>`).join('')}
                  </select>
                </div>

                <!-- Row 4: Mode & Interviewer -->
                <div class="rf-field">
                  <label class="rf-label">Interview Mode</label>
                  <div class="rf-mode-toggle" id="f-mode-toggle">
                    <button type="button" class="rf-mode-btn ${selectedMode === 'Online' ? 'active' : ''}" data-mode="Online">
                      ${Icons.video(14)} Online
                    </button>
                    <button type="button" class="rf-mode-btn ${selectedMode === 'Onsite' ? 'active' : ''}" data-mode="Onsite">
                      ${Icons.building(14)} Onsite
                    </button>
                  </div>
                </div>
                <div class="rf-field">
                  <label class="rf-label" for="f-interviewer">Interviewer Name</label>
                  <input class="rf-input" id="f-interviewer" type="text" placeholder="Optional"
                    value="${Utils.escapeHtml(i.interviewer || '')}" />
                </div>

                <!-- Row 5: Location (conditional) -->
                <div class="rf-field rf-grid-full" id="f-location-group">
                  <label class="rf-label" for="f-location">Company Location</label>
                  <select class="rf-select" id="f-location">
                    ${LOCATIONS.map(loc => `<option value="${loc}" ${i.location === loc ? 'selected' : ''}>${loc || 'Select location...'}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>

            <!-- 3. Interview Outcome Card (Segmented Selector) -->
            <div class="rf-card">
              <div class="rf-card-header">
                <span class="rf-card-title">${Icons.statusTick(14)} Interview Outcome</span>
              </div>
              <div class="rf-outcome-selector" id="rf-outcome-selector">
                ${OUTCOMES.map(o => `
                  <button type="button" class="rf-outcome-btn ${selectedOutcome === o.value ? 'active' : ''}" data-outcome="${o.value}">
                    <span class="rf-outcome-icon">${o.icon}</span>
                    <span>${o.label}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- 4. Interactive Questions Asked Section (Question Builder) -->
            <div class="rf-card" id="rf-questions-card">
              <div class="rf-card-header">
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="rf-card-title">${Icons.questionMark(14)} Questions Asked</span>
                  <span class="rf-card-badge" id="qb-count">${questions.length}</span>
                </div>
                <div class="qb-header-actions">
                  <button type="button" class="qb-btn-action" id="qb-bulk-btn" title="Paste multiple questions at once">
                    ${Icons.clipboard(13)} Bulk Paste
                  </button>
                  <button type="button" class="qb-btn-action" id="qb-quick-add-focus" title="Add a single question">
                    ${Icons.plus(13)} Add Question
                  </button>
                </div>
              </div>

              <!-- Question List -->
              <div class="qb-list" id="qb-list"></div>

              <!-- Inline Question Composer -->
              <div class="qb-composer">
                <div class="qb-composer-main">
                  <input type="text" class="qb-composer-input" id="qb-input"
                    placeholder="Type question and press Enter..." autocomplete="off" />
                  <button type="button" class="qb-composer-opts-btn" id="qb-opts-toggle" title="Options (Topic, Difficulty, Notes)">
                    ${Icons.sliders(16)}
                  </button>
                  <button type="button" class="qb-composer-add-btn" id="qb-add-btn">
                    ${Icons.plus(14)} Add
                  </button>
                </div>

                <!-- Expandable Options Drawer -->
                <div class="qb-composer-drawer hidden" id="qb-drawer">
                  <div class="qb-drawer-field">
                    <label class="qb-drawer-label">Category / Topic</label>
                    <select class="qb-drawer-select" id="qb-drawer-topic">
                      ${TOPICS.map(t => `<option value="${t}">${t}</option>`).join('')}
                    </select>
                  </div>
                  <div class="qb-drawer-field">
                    <label class="qb-drawer-label">Difficulty</label>
                    <select class="qb-drawer-select" id="qb-drawer-diff">
                      <option value="">Standard</option>
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                  <div class="qb-drawer-field">
                    <label class="qb-drawer-label">Quick Note / Answer</label>
                    <input type="text" class="qb-drawer-input" id="qb-drawer-notes" placeholder="Optional key answer point..." />
                  </div>
                </div>
              </div>
            </div>

            <!-- 5. Collapsible Personal Notes -->
            <div class="rf-notes-card">
              <div class="rf-notes-header" id="rf-notes-header">
                <div class="rf-notes-title-group">
                  <span class="rf-notes-icon">${Icons.bookOpen(15)}</span>
                  <span>Personal Notes & Impressions</span>
                </div>
                <div class="rf-notes-chevron ${notesExpanded ? 'open' : ''}" id="rf-notes-chevron">
                  ${Icons.chevronDown(16)}
                </div>
              </div>
              <div class="rf-notes-body ${notesExpanded ? '' : 'hidden'}" id="rf-notes-body">
                <textarea class="rf-notes-textarea" id="f-notes"
                  placeholder="How did the round go? Interviewer vibe, areas to revise, next steps...">${Utils.escapeHtml(i.notes || '')}</textarea>
              </div>
            </div>

          </div>

          <!-- Bulk Paste Modal (Initially hidden) -->
          <div class="qb-modal-backdrop hidden" id="qb-bulk-modal">
            <div class="qb-modal-dialog">
              <div class="qb-modal-header">
                <span class="qb-modal-title">Bulk Add Questions</span>
                <button type="button" class="qb-modal-close" id="qb-modal-close">${Icons.xMark(16)}</button>
              </div>
              <div class="qb-modal-body">
                <div class="qb-modal-desc">
                  Paste questions from your notes or prep document. Each non-empty line becomes a separate question.
                </div>
                <div class="qb-modal-topic-row">
                  <label class="rf-label" for="qb-bulk-topic" style="margin:0;">Apply Topic:</label>
                  <select class="rf-select" id="qb-bulk-topic" style="width: auto; height: 34px; font-size: 13px;">
                    ${TOPICS.map(t => `<option value="${t}">${t}</option>`).join('')}
                  </select>
                </div>
                <textarea class="qb-modal-textarea" id="qb-bulk-textarea"
                  placeholder="1. What is High Availability vs Fault Tolerance?&#10;2. Explain Spark partitioning and shuffle mechanics&#10;3. How do you handle incremental loads in Delta Lake?"></textarea>
              </div>
              <div class="qb-modal-footer">
                <span class="qb-modal-count" id="qb-bulk-count">0 questions detected</span>
                <div class="qb-modal-actions">
                  <button type="button" class="btn btn-ghost btn-sm" id="qb-modal-cancel">Cancel</button>
                  <button type="button" class="btn btn-primary btn-sm" id="qb-modal-submit">Add Questions</button>
                </div>
              </div>
            </div>
          </div>

        </div>
      `;

      // ── Bind Mode Toggle ──
      const modeBtns = el.querySelectorAll('#f-mode-toggle .rf-mode-btn');
      modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          modeBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          selectedMode = btn.dataset.mode;
        });
      });

      // ── Bind Outcome Selector ──
      const outcomeBtns = el.querySelectorAll('#rf-outcome-selector .rf-outcome-btn');
      outcomeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          outcomeBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          selectedOutcome = btn.dataset.outcome;
        });
      });

      // ── Bind Collapsible Notes ──
      const notesHeader = el.querySelector('#rf-notes-header');
      const notesBody = el.querySelector('#rf-notes-body');
      const notesChevron = el.querySelector('#rf-notes-chevron');
      notesHeader.addEventListener('click', () => {
        notesExpanded = !notesExpanded;
        notesBody.classList.toggle('hidden', !notesExpanded);
        notesChevron.classList.toggle('open', notesExpanded);
        if (notesExpanded) {
          el.querySelector('#f-notes').focus();
        }
      });

      // ── Company Detection ──
      const companyInput = el.querySelector('#f-company');
      const notice = el.querySelector('#add-company-notice');
      const noticeText = el.querySelector('#add-company-notice-text');
      const locationGroup = el.querySelector('#f-location-group');

      async function checkCompany() {
        const val = companyInput.value.trim();
        if (!val) {
          notice.classList.add('hidden');
          locationGroup.style.display = 'flex';
          return;
        }

        const canonical = await Store.findCompany(val);
        if (canonical) {
          if (!editId) {
            const rounds = await Store.getCompanyRounds(canonical);
            noticeText.textContent = `"${canonical}" already tracked (${rounds.length} round${rounds.length !== 1 ? 's' : ''}) — saving will append a new round.`;
            notice.classList.remove('hidden');
          }
          locationGroup.style.display = 'none';
        } else {
          notice.classList.add('hidden');
          locationGroup.style.display = 'flex';
        }
      }

      companyInput.addEventListener('input', Utils.debounce(checkCompany, 250));
      if (defaultCompany) setTimeout(checkCompany, 0);

      // ── Interactive Question Builder Logic ──
      const qbList = el.querySelector('#qb-list');
      const qbCount = el.querySelector('#qb-count');
      const qbInput = el.querySelector('#qb-input');
      const qbOptsToggle = el.querySelector('#qb-opts-toggle');
      const qbDrawer = el.querySelector('#qb-drawer');
      const qbDrawerTopic = el.querySelector('#qb-drawer-topic');
      const qbDrawerDiff = el.querySelector('#qb-drawer-diff');
      const qbDrawerNotes = el.querySelector('#qb-drawer-notes');
      const qbAddBtn = el.querySelector('#qb-add-btn');
      const qbQuickAddFocus = el.querySelector('#qb-quick-add-focus');

      function renderQuestionList() {
        qbCount.textContent = questions.length;

        if (questions.length === 0) {
          qbList.innerHTML = `
            <div class="qb-empty">
              No questions added yet.<br>
              Type below and press <strong>Enter</strong> to quickly add, or click <strong>Bulk Paste</strong> to import many at once.
            </div>`;
          return;
        }

        qbList.innerHTML = questions.map((q, idx) => {
          const numStr = String(idx + 1).padStart(2, '0');
          const isEditing = editingQuestionIndex === idx;

          if (isEditing) {
            return `
              <div class="qb-row editing" data-idx="${idx}">
                <span class="qb-num">${numStr}</span>
                <div class="qb-inline-edit">
                  <input type="text" class="qb-inline-input" id="qb-inline-input-${idx}"
                    value="${Utils.escapeHtml(q.question)}" />
                  <button type="button" class="qb-inline-save" data-action="save-inline" data-idx="${idx}">Save</button>
                  <button type="button" class="qb-inline-cancel" data-action="cancel-inline">Cancel</button>
                </div>
              </div>`;
          }

          return `
            <div class="qb-row" data-idx="${idx}">
              <span class="qb-num">${numStr}</span>
              <div class="qb-body">
                <div class="qb-text">${Utils.escapeHtml(q.question)}</div>
                <div class="qb-meta">
                  <span class="qb-badge-topic">${Utils.escapeHtml(q.topic || 'General')}</span>
                  ${q.difficulty ? `<span class="qb-badge-diff ${q.difficulty}">${q.difficulty}</span>` : ''}
                  ${q.notes ? `<span class="qb-notes-hint">${Utils.escapeHtml(q.notes)}</span>` : ''}
                </div>
              </div>
              <div class="qb-actions">
                <button type="button" class="qb-action-btn" data-action="up" data-idx="${idx}"
                  title="Move Up" ${idx === 0 ? 'disabled' : ''}>
                  ${Icons.arrowUp(14)}
                </button>
                <button type="button" class="qb-action-btn" data-action="down" data-idx="${idx}"
                  title="Move Down" ${idx === questions.length - 1 ? 'disabled' : ''}>
                  ${Icons.arrowDown(14)}
                </button>
                <button type="button" class="qb-action-btn" data-action="edit" data-idx="${idx}"
                  title="Edit inline">
                  ${Icons.edit(14)}
                </button>
                <button type="button" class="qb-action-btn btn-delete" data-action="delete" data-idx="${idx}"
                  title="Delete question">
                  ${Icons.trash(14)}
                </button>
              </div>
            </div>`;
        }).join('');

        // If editing, auto-focus the inline input
        if (editingQuestionIndex !== null) {
          const inlineInput = qbList.querySelector(`#qb-inline-input-${editingQuestionIndex}`);
          if (inlineInput) {
            inlineInput.focus();
            inlineInput.select();
            inlineInput.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                saveInlineEdit(editingQuestionIndex, inlineInput.value);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                editingQuestionIndex = null;
                renderQuestionList();
              }
            });
          }
        }
      }

      function saveInlineEdit(idx, newText) {
        const trimmed = newText.trim();
        if (trimmed) {
          questions[idx].question = trimmed;
        }
        editingQuestionIndex = null;
        renderQuestionList();
      }

      // Delegate list actions (reorder, edit, delete, inline save/cancel)
      qbList.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        const idx = parseInt(btn.dataset.idx, 10);

        if (action === 'up' && idx > 0) {
          const temp = questions[idx];
          questions[idx] = questions[idx - 1];
          questions[idx - 1] = temp;
          renderQuestionList();
        } else if (action === 'down' && idx < questions.length - 1) {
          const temp = questions[idx];
          questions[idx] = questions[idx + 1];
          questions[idx + 1] = temp;
          renderQuestionList();
        } else if (action === 'edit') {
          editingQuestionIndex = idx;
          renderQuestionList();
        } else if (action === 'delete') {
          questions.splice(idx, 1);
          if (editingQuestionIndex === idx) editingQuestionIndex = null;
          renderQuestionList();
        } else if (action === 'save-inline') {
          const input = qbList.querySelector(`#qb-inline-input-${idx}`);
          if (input) saveInlineEdit(idx, input.value);
        } else if (action === 'cancel-inline') {
          editingQuestionIndex = null;
          renderQuestionList();
        }
      });

      // Quick focus from header button
      qbQuickAddFocus.addEventListener('click', () => {
        qbInput.focus();
        qbInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });

      // Options drawer toggle
      qbOptsToggle.addEventListener('click', () => {
        qbDrawer.classList.toggle('hidden');
        qbOptsToggle.classList.toggle('active', !qbDrawer.classList.contains('hidden'));
      });

      // Add question from inline composer
      function addQuestionFromComposer() {
        const text = qbInput.value.trim();
        if (!text) {
          qbInput.focus();
          return;
        }

        const topic = qbDrawerTopic.value || 'AWS';
        const difficulty = qbDrawerDiff.value || '';
        const notes = qbDrawerNotes.value.trim() || '';

        questions.push({
          question: text,
          topic,
          difficulty,
          notes
        });

        // Reset inputs and refocus for rapid entry
        qbInput.value = '';
        qbDrawerNotes.value = '';
        renderQuestionList();
        qbInput.focus();
      }

      qbAddBtn.addEventListener('click', addQuestionFromComposer);
      qbInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addQuestionFromComposer();
        }
      });

      // ── Bulk Paste Modal ──
      const bulkModal = el.querySelector('#qb-bulk-modal');
      const bulkBtn = el.querySelector('#qb-bulk-btn');
      const bulkClose = el.querySelector('#qb-modal-close');
      const bulkCancel = el.querySelector('#qb-modal-cancel');
      const bulkSubmit = el.querySelector('#qb-modal-submit');
      const bulkTextarea = el.querySelector('#qb-bulk-textarea');
      const bulkCount = el.querySelector('#qb-bulk-count');
      const bulkTopic = el.querySelector('#qb-bulk-topic');

      function parseBulkQuestions(rawText) {
        if (!rawText) return [];
        return rawText
          .split(/\r?\n/)
          .map(line => {
            // Strip leading bullet points or numbers e.g. "1. ", "1) ", "A. ", "- ", "* ", "Q1: "
            return line
              .replace(/^[\s]*([0-9]+|[a-zA-Z])[\.\)\:\-]\s*/, '')
              .replace(/^[\s]*[\-\*\•]\s*/, '')
              .trim();
          })
          .filter(line => line.length > 0);
      }

      function updateBulkCount() {
        const parsed = parseBulkQuestions(bulkTextarea.value);
        bulkCount.textContent = `${parsed.length} question${parsed.length !== 1 ? 's' : ''} detected`;
        bulkSubmit.disabled = parsed.length === 0;
      }

      bulkBtn.addEventListener('click', () => {
        bulkModal.classList.remove('hidden');
        bulkTextarea.value = '';
        updateBulkCount();
        bulkTextarea.focus();
      });

      function closeBulkModal() {
        bulkModal.classList.add('hidden');
      }

      bulkClose.addEventListener('click', closeBulkModal);
      bulkCancel.addEventListener('click', closeBulkModal);
      bulkModal.addEventListener('click', (e) => {
        if (e.target === bulkModal) closeBulkModal();
      });

      bulkTextarea.addEventListener('input', updateBulkCount);

      bulkSubmit.addEventListener('click', () => {
        const parsed = parseBulkQuestions(bulkTextarea.value);
        if (parsed.length === 0) return;

        const topic = bulkTopic.value || 'AWS';
        parsed.forEach(qText => {
          questions.push({
            question: qText,
            topic,
            difficulty: '',
            notes: ''
          });
        });

        renderQuestionList();
        closeBulkModal();
        Toast.show(`Added ${parsed.length} questions!`, 'success');
      });

      // Initial render of question list
      renderQuestionList();

      // ── Navigation & Save ──
      el.querySelector('#add-cancel-btn').addEventListener('click', () => Router.back());
      el.querySelector('#add-save-btn').addEventListener('click', (e) => saveInterview(el, e.target));

    } catch (e) {
      console.error(e);
      el.innerHTML = `<div style="padding:40px; text-align:center; color:var(--c-red);">Failed to load form.</div>`;
    }
  }

  async function saveInterview(el, btn) {
    const companyInput = el.querySelector('#f-company');
    const company = companyInput.value.trim();

    if (!company) {
      companyInput.focus();
      companyInput.style.borderColor = 'var(--c-red)';
      Toast.show('Company name is required', 'error');
      return;
    }

    const dateVal = el.querySelector('#f-date').value;
    if (!dateVal) {
      el.querySelector('#f-date').focus();
      Toast.show('Interview date is required', 'error');
      return;
    }

    // If user typed a question in the composer but forgot to click Add, automatically include it
    const pendingComposerText = el.querySelector('#qb-input').value.trim();
    if (pendingComposerText) {
      const topic = el.querySelector('#qb-drawer-topic').value || 'AWS';
      const difficulty = el.querySelector('#qb-drawer-diff').value || '';
      const notes = el.querySelector('#qb-drawer-notes').value.trim() || '';
      questions.push({
        question: pendingComposerText,
        topic,
        difficulty,
        notes
      });
      el.querySelector('#qb-input').value = '';
    }

    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      const canonicalCompany = (await Store.findCompany(company)) || company;

      const interviewData = {
        id: editId || undefined,
        company: canonicalCompany,
        date: dateVal,
        time: el.querySelector('#f-time').value,
        round: el.querySelector('#f-round').value,
        duration: Number(el.querySelector('#f-duration').value),
        mode: selectedMode,
        interviewer: el.querySelector('#f-interviewer').value.trim(),
        location: el.querySelector('#f-location').value.trim(),
        outcome: selectedOutcome,
        notes: el.querySelector('#f-notes').value.trim(),
      };

      const savedId = await Store.saveInterview(interviewData);

      // Save all questions in the question builder
      const questionsData = questions
        .filter(q => q.question && q.question.trim().length > 0)
        .map(q => ({
          id: q.id || undefined,
          question: q.question.trim(),
          topic: q.topic || 'AWS',
          difficulty: q.difficulty || '',
          status: 'Answered',
          notes: q.notes || ''
        }));

      await Store.saveQuestions(savedId, questionsData);

      Toast.show(editId ? 'Round updated!' : 'Interview round saved!', 'success');
      Router.replace(`company/${encodeURIComponent(canonicalCompany)}`);
    } catch (e) {
      console.error(e);
      Toast.show('Failed to save interview.', 'error');
      btn.disabled = false;
      btn.textContent = editId ? 'Save Changes' : 'Save Round';
    }
  }

  return { render };
})();
