/* ===================================================
   INTERVIEW JOURNAL — All Questions Bank View
   Redesigned: Compact SaaS Layout (Linear / Notion / Raycast)
   Quick Topic Pills, Smart Long-Prompt Folding & Quick Copy
   =================================================== */

window.QuestionsView = (() => {
  const TOPIC_PRIORITY = {
    'python': 1,
    'sql': 2,
    'aws': 3,
    'pyspark': 4,
    'spark concept': 5,
    'de concept': 6,
    'databricks': 7,
    'databricks project related': 7,
    'system design': 8,
    'project related': 9,
    'behavioural': 10
  };

  function getTopicPriority(topic) {
    if (!topic) return 99;
    return TOPIC_PRIORITY[topic.trim().toLowerCase()] || 99;
  }

  function getTopicBadgeClass(topic) {
    const t = (topic || '').toLowerCase();
    if (t.includes('aws') || t.includes('databricks')) return 't-aws';
    if (t.includes('python')) return 't-python';
    if (t.includes('sql')) return 't-sql';
    if (t.includes('spark')) return 't-spark';
    if (t.includes('system') || t.includes('de concept') || t.includes('project')) return 't-system';
    if (t.includes('behav')) return 't-behav';
    return '';
  }

  function formatInlineCode(escapedText) {
    return escapedText.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  }

  function splitHeadingAndBody(rawText) {
    const trimmed = (rawText || '').trim();
    const match = trimmed.match(/^([^\r\n]{1,90})\r?\n\s*\r?\n([\s\S]+)$/);
    if (match && !match[1].trim().endsWith('?')) {
      return { heading: match[1].trim(), body: match[2].trim() };
    }
    return { heading: '', body: trimmed };
  }

  function isLongQuestion(rawText) {
    const t = (rawText || '').trim();
    return t.length > 260 || t.split(/\r?\n/).length > 4;
  }

  async function render({ el }) {
    el.innerHTML = `
      <div style="height:100dvh; display:flex; align-items:center; justify-content:center; color:var(--c-text-3); font-size:var(--fs-subhead);">
        Loading questions...
      </div>`;

    try {
      const [questions, interviews] = await Promise.all([
        Store.getAllQuestions(),
        Store.getAllInterviews()
      ]);

      const interviewMap = {};
      interviews.forEach(i => {
        interviewMap[i.id] = i;
      });

      // Decorate questions with round & company metadata
      const allQs = questions.map((q, idx) => {
        const interview = interviewMap[q.interview_id] || {};
        return {
          ...q,
          _uid: q.id || `q-${idx}`,
          companyName: interview.company || q.company || 'Unknown Company',
          roundName:   interview.round   || '',
          roundDate:   interview.date    || '',
        };
      });

      const companies = [...new Set(allQs.map(q => q.companyName))].filter(Boolean).sort();

      // Build topic counts sorted by priority then count
      const topicCounts = {};
      allQs.forEach(q => {
        if (q.topic) topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1;
      });
      const topics = Object.keys(topicCounts).sort((a, b) => {
        const pA = getTopicPriority(a);
        const pB = getTopicPriority(b);
        if (pA !== pB) return pA - pB;
        return topicCounts[b] - topicCounts[a];
      });

      const hasLongQuestions = allQs.some(q => isLongQuestion(q.question));

      // View state
      let state = {
        search: '',
        company: 'ALL',
        topic: 'ALL',
        sort: 'TOPIC'
      };
      const expandedIds = new Set();
      let allExpanded = false;

      el.innerHTML = `
        <div class="qt-view">
          <!-- 1. Sticky Compact Header -->
          <header class="qt-header">
            <div class="qt-header-inner">
              <div class="qt-header-left">
                <h1 class="qt-header-title">Questions</h1>
                <span class="qt-count-pill" id="q-count-label">${allQs.length}</span>
              </div>
              <div class="qt-header-actions">
                ${hasLongQuestions ? `
                  <button type="button" class="qt-btn-ghost" id="btn-toggle-expand-all">
                    ${Icons.chevronDown(13)} <span id="expand-all-label">Expand All</span>
                  </button>` : ''}
                <button type="button" class="qt-btn-export" id="btn-export-pdf">
                  ${Icons.printer(14)}
                  <span>Export PDF</span>
                </button>
              </div>
            </div>
          </header>

          <div class="qt-container">
            <!-- 2. Search, Filters & Topic Chips Toolbar -->
            <div class="qt-toolbar">
              <div class="qt-controls-row">
                <div class="qt-search-wrap">
                  ${Icons.search(15)}
                  <input type="text" class="qt-search-input" id="q-search"
                    placeholder="Search questions, keywords, companies..." autocomplete="off" />
                  <button type="button" class="qt-search-clear hidden" id="q-search-clear" aria-label="Clear search">
                    ${Icons.xMark(12)}
                  </button>
                </div>
                <div class="qt-select-group">
                  <select class="qt-select" id="q-filter-company" aria-label="Filter by company">
                    <option value="ALL">All Companies</option>
                    ${companies.map(c => `<option value="${Utils.escapeHtml(c)}">${Utils.escapeHtml(c)}</option>`).join('')}
                  </select>
                  <select class="qt-select" id="q-sort" aria-label="Sort questions">
                    <option value="TOPIC">Sort: By Topic</option>
                    <option value="NEWEST">Sort: Newest</option>
                    <option value="COMPANY">Sort: Company A–Z</option>
                  </select>
                </div>
              </div>

              ${topics.length > 0 ? `
                <div class="qt-topic-bar" id="qt-topic-bar">
                  <button type="button" class="qt-topic-chip active" data-topic="ALL">
                    <span>All</span>
                    <span class="qt-topic-chip-cnt">${allQs.length}</span>
                  </button>
                  ${topics.map(t => `
                    <button type="button" class="qt-topic-chip" data-topic="${Utils.escapeHtml(t)}">
                      <span>${Utils.escapeHtml(t)}</span>
                      <span class="qt-topic-chip-cnt">${topicCounts[t]}</span>
                    </button>
                  `).join('')}
                  <button type="button" class="qt-reset-btn hidden" id="q-reset-filters">Reset</button>
                </div>` : ''}
            </div>

            <!-- 3. Questions Feed -->
            <div class="qt-list" id="q-list"></div>

            <!-- Empty / No Match States -->
            <div id="q-empty-state" class="${allQs.length === 0 ? '' : 'hidden'} empty-state" style="padding:48px 16px;">
              <div class="empty-icon">${Icons.messageCircle(36)}</div>
              <div class="empty-title">No questions yet</div>
              <div class="empty-subtitle">Add questions to an interview round to see them here.</div>
            </div>

            <div id="q-no-results" class="hidden empty-state" style="padding:44px 16px;">
              <div class="empty-icon">${Icons.search(30)}</div>
              <div class="empty-title">No matching questions</div>
              <div class="empty-subtitle">Try clearing filters or searching another keyword.</div>
            </div>
          </div>
        </div>
      `;

      // ── DOM Refs ──
      const searchInp   = el.querySelector('#q-search');
      const searchClear = el.querySelector('#q-search-clear');
      const compSel     = el.querySelector('#q-filter-company');
      const sortSel     = el.querySelector('#q-sort');
      const topicBar    = el.querySelector('#qt-topic-bar');
      const resetBtn    = el.querySelector('#q-reset-filters');
      const listEl      = el.querySelector('#q-list');
      const noResEl     = el.querySelector('#q-no-results');
      const countEl     = el.querySelector('#q-count-label');
      const expandAllBtn = el.querySelector('#btn-toggle-expand-all');
      const expandAllLabel = el.querySelector('#expand-all-label');

      function getFilteredAndSorted() {
        const qText = state.search.toLowerCase().trim();

        const filtered = allQs.filter(q => {
          if (state.company !== 'ALL' && q.companyName !== state.company) return false;
          if (state.topic !== 'ALL' && (q.topic || '') !== state.topic) return false;
          if (qText) {
            const hay = `${q.question} ${q.topic || ''} ${q.companyName || ''} ${q.roundName || ''}`.toLowerCase();
            if (!hay.includes(qText)) return false;
          }
          return true;
        });

        filtered.sort((a, b) => {
          if (state.sort === 'NEWEST') {
            return new Date(b.roundDate || b.created_at || 0) - new Date(a.roundDate || a.created_at || 0);
          }
          if (state.sort === 'COMPANY') {
            const cmp = a.companyName.localeCompare(b.companyName);
            if (cmp !== 0) return cmp;
            return getTopicPriority(a.topic) - getTopicPriority(b.topic);
          }
          // Default: TOPIC priority, then newest round date
          const pA = getTopicPriority(a.topic);
          const pB = getTopicPriority(b.topic);
          if (pA !== pB) return pA - pB;
          return new Date(b.roundDate || 0) - new Date(a.roundDate || 0);
        });

        return filtered;
      }

      function updateFilterChrome(visibleCount) {
        const isFiltered = state.search.trim() !== '' || state.company !== 'ALL' || state.topic !== 'ALL';
        countEl.textContent = isFiltered ? `${visibleCount} / ${allQs.length}` : `${allQs.length}`;
        searchClear?.classList.toggle('hidden', state.search.trim() === '');
        resetBtn?.classList.toggle('hidden', !isFiltered);
      }

      function renderCardHtml(q, idx) {
        const numStr = String(idx + 1).padStart(2, '0');
        const longQ = isLongQuestion(q.question);
        const isExpanded = allExpanded || expandedIds.has(q._uid);
        const { heading, body } = splitHeadingAndBody(q.question);
        const bodyHtml = formatInlineCode(Utils.escapeHtml(body));
        const topicCls = getTopicBadgeClass(q.topic);
        const roundSnippet = q.roundName ? ` · ${q.roundName}` : '';

        return `
          <article class="qt-card" data-uid="${Utils.escapeHtml(q._uid)}">
            <span class="qt-num">${numStr}</span>
            <div class="qt-card-body">
              <div class="qt-q-content">
                ${heading ? `<div class="qt-q-heading">${formatInlineCode(Utils.escapeHtml(heading))}</div>` : ''}
                <div class="qt-q-text ${heading ? 'has-heading' : ''} ${longQ && !isExpanded ? 'clamped' : ''}">${bodyHtml}</div>
                ${longQ ? `
                  <button type="button" class="qt-expand-btn" data-expand-uid="${Utils.escapeHtml(q._uid)}">
                    ${isExpanded ? 'Show less ↑' : 'Show full prompt ↓'}
                  </button>` : ''}
              </div>
              <div class="qt-card-footer">
                <div class="qt-meta-left">
                  ${q.topic ? `<span class="qt-topic-tag ${topicCls}">${Utils.escapeHtml(q.topic)}</span>` : ''}
                  <button type="button" class="qt-source-pill" data-goto-detail="${Utils.escapeHtml(q.interview_id)}">
                    ${Icons.briefcase(11)}
                    <span>${Utils.escapeHtml(q.companyName)}</span>
                    ${roundSnippet ? `<span class="qt-source-round">${Utils.escapeHtml(roundSnippet)}</span>` : ''}
                  </button>
                </div>
                <button type="button" class="qt-copy-btn" data-copy-uid="${Utils.escapeHtml(q._uid)}" title="Copy question">
                  ${Icons.clipboard(12)}
                  <span>Copy</span>
                </button>
              </div>
            </div>
          </article>
        `;
      }

      function renderList() {
        const filtered = getFilteredAndSorted();
        updateFilterChrome(filtered.length);

        if (allQs.length === 0) {
          listEl.innerHTML = '';
          return;
        }

        if (filtered.length === 0) {
          listEl.innerHTML = '';
          listEl.style.display = 'none';
          noResEl.classList.remove('hidden');
          return;
        }

        noResEl.classList.add('hidden');
        listEl.style.display = 'flex';
        listEl.innerHTML = filtered.map((q, idx) => renderCardHtml(q, idx)).join('');
      }

      // Lookup map for copy
      const qByUid = {};
      allQs.forEach(q => { qByUid[q._uid] = q; });

      // ── Events ──
      searchInp?.addEventListener('input', () => {
        state.search = searchInp.value;
        renderList();
      });

      searchClear?.addEventListener('click', () => {
        state.search = '';
        searchInp.value = '';
        renderList();
        searchInp.focus();
      });

      compSel?.addEventListener('change', () => {
        state.company = compSel.value;
        renderList();
      });

      sortSel?.addEventListener('change', () => {
        state.sort = sortSel.value;
        renderList();
      });

      topicBar?.addEventListener('click', (e) => {
        const chip = e.target.closest('.qt-topic-chip');
        if (chip) {
          const chosen = chip.dataset.topic;
          state.topic = (chosen === state.topic && chosen !== 'ALL') ? 'ALL' : chosen;
          topicBar.querySelectorAll('.qt-topic-chip').forEach(c => {
            c.classList.toggle('active', c.dataset.topic === state.topic);
          });
          renderList();
          return;
        }

        if (e.target.closest('#q-reset-filters')) {
          state.search = '';
          state.company = 'ALL';
          state.topic = 'ALL';
          searchInp.value = '';
          compSel.value = 'ALL';
          topicBar.querySelectorAll('.qt-topic-chip').forEach(c => {
            c.classList.toggle('active', c.dataset.topic === 'ALL');
          });
          renderList();
        }
      });

      expandAllBtn?.addEventListener('click', () => {
        allExpanded = !allExpanded;
        if (!allExpanded) expandedIds.clear();
        if (expandAllLabel) {
          expandAllLabel.textContent = allExpanded ? 'Collapse All' : 'Expand All';
        }
        renderList();
      });

      listEl.addEventListener('click', async (e) => {
        // 1. Expand/Collapse long question
        const expandBtn = e.target.closest('[data-expand-uid]');
        if (expandBtn) {
          const uid = expandBtn.dataset.expandUid;
          if (allExpanded) {
            allExpanded = false;
            allQs.forEach(item => {
              if (isLongQuestion(item.question) && item._uid !== uid) {
                expandedIds.add(item._uid);
              }
            });
            if (expandAllLabel) expandAllLabel.textContent = 'Expand All';
          } else if (expandedIds.has(uid)) {
            expandedIds.delete(uid);
          } else {
            expandedIds.add(uid);
          }
          renderList();
          return;
        }

        // 2. Navigate to Interview Round Detail
        const gotoBtn = e.target.closest('[data-goto-detail]');
        if (gotoBtn) {
          const interviewId = gotoBtn.dataset.gotoDetail;
          if (interviewId) Router.push(`detail/${interviewId}`);
          return;
        }

        // 3. Copy question text
        const copyBtn = e.target.closest('[data-copy-uid]');
        if (copyBtn) {
          const item = qByUid[copyBtn.dataset.copyUid];
          if (!item) return;
          try {
            await navigator.clipboard.writeText(item.question);
          } catch {
            const ta = document.createElement('textarea');
            ta.value = item.question;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          }
          copyBtn.classList.add('copied');
          copyBtn.innerHTML = `${Icons.check(12)}<span>Copied</span>`;
          Toast.show('Question copied!', 'success');
          setTimeout(() => {
            if (copyBtn.isConnected) {
              copyBtn.classList.remove('copied');
              copyBtn.innerHTML = `${Icons.clipboard(12)}<span>Copy</span>`;
            }
          }, 1500);
        }
      });

      el.querySelector('#btn-export-pdf')?.addEventListener('click', () => {
        window.print();
      });

      // Initial render
      renderList();

    } catch (e) {
      console.error(e);
      el.innerHTML = `<div style="padding:40px;text-align:center;color:var(--c-red);">Failed to load questions.</div>`;
    }
  }

  return { render };
})();
