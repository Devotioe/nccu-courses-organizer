(() => {
  const STORAGE_KEY = 'nccu_courses_organizer_v1';
  const DATA = window.NCCU_DATA;

  const PROGRAM_GROUPS = {
    mis: ['必修', '群A', '選修'],
    ge: ['中文', '外文', '人文', '社會', '自然', '資訊', '書院'],
    ai: ['必', '群A', '群B', '群C', '群D'],
    psy: ['必修', '群修', '額外'],
    neuro: ['必', '群A', '群B', '選'],
    pe: ['體育']
  };

  function getProgramGroups(progId) {
    const p = getProgram(progId);
    if (p && Array.isArray(p.customGroups) && p.customGroups.length) return p.customGroups;
    return PROGRAM_GROUPS[progId] || ['必修', '群修', '選修'];
  }

  function hexToSoftBg(hex) {
    const h = String(hex || '#64748b').replace('#', '');
    if (h.length !== 6) return '#f1f5f9';
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, 0.13)`;
  }

  let state = loadState();
  let ui = {
    view: 'multi',
    programFilter: 'all', // 'all' | programId | 'dual' | 'other'
    multiSearch: '',
    hoveredProgramId: null,
    singleSemester: state.settings.currentSemester || '115-1',
    checklistProgram: 'all',
    checklistSearch: '',
    unscheduledOpen: false,
    draggedCourseId: null,
    undoSnapshot: null,
    catalogSemester: '115-2',
    catalogCollege: '',
    catalogLevel: '學',
    catalogProgram: '',
    catalogDept: '',
    catalogSearch: '',
    catalogSearchScope: 'all',
    catalogLangs: [],
    catalogDays: [],
    catalogSlots: [],
    catalogUndergradOnly: true,
    catalogCoreOnly: false,
    catalogHideConflict: false,
    catalogAdvOpen: false,
    catalogLimit: 60,
    rulesAiSearch: '',
    rulesAiGroup: '',
    rulesAiStatus: '',
    takenSem: '',
    takenSearch: '',
    takenMultiOnly: false,
    takenWaivedOnly: false,
    allReqMode: 'major', // 'major' (50 depts) | 'minor' (43 minors)
    allReqCollege: '',
    allReqDept: '資訊管理學系'
  };

  let toastTimer = null;

  /* ---------------- Persistence ---------------- */
  function createDefaultState() {
    return {
      programs: deepClone(DATA.PROGRAMS),
      semesters: deepClone(DATA.DEFAULT_SEMESTERS),
      settings: deepClone(DATA.DEFAULT_SETTINGS),
      courses: deepClone(DATA.DEFAULT_COURSES)
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.courses) || !Array.isArray(parsed.semesters)) {
        return createDefaultState();
      }
      return {
        programs: Array.isArray(parsed.programs) && parsed.programs.length ? parsed.programs : deepClone(DATA.PROGRAMS),
        semesters: parsed.semesters,
        settings: { ...deepClone(DATA.DEFAULT_SETTINGS), ...(parsed.settings || {}) },
        courses: parsed.courses,
        inccuMeta: parsed.inccuMeta || null
      };
    } catch {
      return createDefaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getProgram(id) {
    return state.programs.find(p => p.id === id);
  }

  function getCourseAccent(course) {
    const progs = (course.programs || []).map(getProgram).filter(Boolean);
    if (progs.length === 0) return '#94a3b8';
    if (progs.length === 1) return progs[0].accent;
    const stops = progs.map((p, i) => {
      const start = Math.round((i / progs.length) * 100);
      const end = Math.round(((i + 1) / progs.length) * 100);
      return `${p.accent} ${start}%, ${p.accent} ${end}%`;
    });
    return `linear-gradient(180deg, ${stops.join(', ')})`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function uid(prefix = 'c') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function showToast(message, canUndo = false) {
    const el = document.getElementById('toast');
    if (toastTimer) clearTimeout(toastTimer);
    el.innerHTML = `<span>${escapeHtml(message)}</span>${canUndo ? '<button type="button" id="toast-undo-btn">復原</button>' : ''}`;
    el.classList.remove('hidden');
    if (canUndo) {
      const btn = document.getElementById('toast-undo-btn');
      btn?.addEventListener('click', () => {
        if (ui.undoSnapshot) {
          state = ui.undoSnapshot;
          ui.undoSnapshot = null;
          saveState();
          renderAll();
          showToast('已復原上次變更');
        }
      });
    }
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, canUndo ? 4500 : 2400);
  }

  /* ---------------- Credit Calculations ---------------- */
  function isDoneStatus(status) {
    return status === 'completed' || status === 'waived';
  }

  function countsInTotal(course) {
    if (course.status === 'waived') return false;
    if (state.settings.includePeInTotal) return true;
    return !(course.programs || []).includes('pe');
  }

  function getProgramValue(course, prog) {
    if (!(course.programs || []).includes(prog.id)) return 0;
    return prog.targetType === 'courses' ? 1 : Number(course.credits || 0);
  }

  function computeTotals() {
    const gradTarget = Number(state.settings.graduationTarget || 128);
    let totalCompleted = 0;
    let totalPlanned = 0;
    const perProgram = {};

    for (const p of state.programs) {
      perProgram[p.id] = { completed: 0, planned: 0, total: 0, target: Number(p.targetCredits || 0) };
    }

    for (const c of state.courses) {
      if (c.semester === 'unscheduled' && c.status !== 'waived') continue;
      const cr = Number(c.credits || 0);
      if (countsInTotal(c)) {
        if (c.status === 'completed') totalCompleted += cr;
        else totalPlanned += cr;
      }
      for (const p of state.programs) {
        const val = getProgramValue(c, p);
        if (val > 0) {
          if (isDoneStatus(c.status)) perProgram[p.id].completed += val;
          else perProgram[p.id].planned += val;
          perProgram[p.id].total += val;
        }
      }
    }

    return {
      gradTarget,
      totalCompleted,
      totalPlanned,
      totalAll: totalCompleted + totalPlanned,
      perProgram
    };
  }

  function courseMatchesFilter(course) {
    const f = ui.programFilter;
    const progs = course.programs || [];
    if (f === 'all') return true;
    if (f === 'dual') return progs.length >= 2;
    if (f === 'other') return progs.length === 0;
    return progs.includes(f);
  }

  function courseMatchesSearch(course, q) {
    if (!q) return true;
    const lower = q.toLowerCase();
    return (
      (course.name || '').toLowerCase().includes(lower) ||
      (course.note || '').toLowerCase().includes(lower) ||
      Object.values(course.groups || {}).some(g => (g || '').toLowerCase().includes(lower))
    );
  }

  /* ---------------- Top Summary Strip ---------------- */
  function renderSummaryStrip() {
    const container = document.getElementById('summary-strip');
    const totals = computeTotals();
    const gradPctCompleted = Math.min(100, (totals.totalCompleted / Math.max(1, totals.gradTarget)) * 100);
    const gradPctPlanned = Math.min(100 - gradPctCompleted, (totals.totalPlanned / Math.max(1, totals.gradTarget)) * 100);
    const gradDiff = totals.totalAll - totals.gradTarget;

    let html = `
      <div class="summary-card grad-card ${ui.programFilter === 'all' ? 'active' : ''}" data-filter="all" style="--card-accent:#38bdf8">
        <div class="summary-card-top">
          <span class="summary-label">畢業總學分</span>
          <span class="summary-status ${gradDiff >= 0 ? 'ok' : 'short'}">${gradDiff >= 0 ? `+${gradDiff}` : gradDiff}</span>
        </div>
        <div class="summary-value">${totals.totalAll} <small>/ ${totals.gradTarget}</small></div>
        <div class="summary-bar">
          <div class="summary-bar-fill" style="width:${gradPctCompleted}%; background:#38bdf8"></div>
          <div class="summary-bar-fill planned" style="width:${gradPctPlanned}%; background:#38bdf8"></div>
        </div>
        <div class="summary-sub">已修 ${totals.totalCompleted}・預計 ${totals.totalPlanned}${state.settings.includePeInTotal ? '（含體育）' : '（不含體育）'}</div>
      </div>
    `;

    for (const p of state.programs) {
      const info = totals.perProgram[p.id];
      const unit = p.targetType === 'courses' ? '門' : '學分';
      const diff = info.total - info.target;
      const pctC = Math.min(100, (info.completed / Math.max(1, info.target)) * 100);
      const pctP = Math.min(100 - pctC, (info.planned / Math.max(1, info.target)) * 100);

      html += `
        <div class="summary-card ${ui.programFilter === p.id ? 'active' : ''}" data-filter="${p.id}" style="--card-accent:${p.accent}">
          <div class="summary-card-top">
            <span class="summary-label"><span class="dot" style="background:${p.accent}"></span>${escapeHtml(p.shortName)}</span>
            <span class="summary-status ${diff >= 0 ? 'ok' : 'short'}">${diff >= 0 ? (diff === 0 ? '達標' : `+${diff}`) : diff}</span>
          </div>
          <div class="summary-value">${info.total} <small>/ ${info.target} ${unit}</small></div>
          <div class="summary-bar">
            <div class="summary-bar-fill" style="width:${pctC}%; background:${p.accent}"></div>
            <div class="summary-bar-fill planned" style="width:${pctP}%; background:${p.accent}"></div>
          </div>
          <div class="summary-sub">已修 ${info.completed}・預計 ${info.planned}</div>
        </div>
      `;
    }

    if (state.inccuMeta && state.inccuMeta.averageScore) {
      html += `
        <div class="summary-card inccu-card" data-filter="all" title="資料來源：政大校務系統「課業學習」JSON">
          <div class="summary-card-top">
            <span class="summary-label">歷年平均</span>
            <span class="summary-status ok" style="background:rgba(255,255,255,0.22);color:#fff">${escapeHtml(state.inccuMeta.rankingDepartment || '')}</span>
          </div>
          <div class="summary-value">${escapeHtml(state.inccuMeta.averageScore)}</div>
          <div class="summary-sub">系排 ${escapeHtml(state.inccuMeta.departmentRankPercentage || '—')}・已獲 ${escapeHtml(state.inccuMeta.totalCredits || '')}</div>
        </div>
      `;
    }

    container.innerHTML = html;
    container.querySelectorAll('.summary-card').forEach(card => {
      card.addEventListener('click', () => {
        const f = card.dataset.filter;
        ui.programFilter = ui.programFilter === f && f !== 'all' ? 'all' : f;
        renderSummaryStrip();
        renderMultiView();
      });
    });
  }

  /* ---------------- View 1: Cross-Semester Planner ---------------- */
  function renderMultiFilterBar() {
    const bar = document.getElementById('multi-filter-bar');
    const items = [
      { id: 'all', label: '全部課程' },
      ...state.programs.map(p => ({ id: p.id, label: p.shortName, color: p.accent })),
      { id: 'dual', label: '一課多抵' },
      { id: 'other', label: '其他／自由' }
    ];

    bar.innerHTML = items.map(it => `
      <button type="button" class="filter-pill ${ui.programFilter === it.id ? 'active' : ''}" data-filter="${it.id}">
        ${it.color ? `<span class="dot" style="background:${it.color}"></span>` : ''}
        ${escapeHtml(it.label)}
      </button>
    `).join('');

    bar.querySelectorAll('.filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.programFilter = btn.dataset.filter;
        renderSummaryStrip();
        renderMultiView();
      });
    });
  }

  function renderCourseCard(course) {
    const progs = course.programs || [];
    const accent = getCourseAccent(course);
    const activeFilter = ui.hoveredProgramId || (ui.programFilter !== 'all' ? ui.programFilter : null);
    let dimmed = false;
    let highlighted = false;

    if (ui.hoveredProgramId) {
      if (progs.includes(ui.hoveredProgramId)) highlighted = true;
      else dimmed = true;
    } else if (ui.programFilter !== 'all') {
      if (!courseMatchesFilter(course)) dimmed = true;
    }

    if (ui.multiSearch && !courseMatchesSearch(course, ui.multiSearch)) {
      dimmed = true;
    }

    const tags = progs.map(pid => {
      const p = getProgram(pid);
      if (!p) return '';
      const grp = course.groups?.[pid] ? `·${course.groups[pid]}` : '';
      return `<span class="prog-tag" style="background:${p.softBg}; color:${p.color}">${escapeHtml(p.shortName + grp)}</span>`;
    }).join('');

    const dualBadge = progs.length >= 2 ? `<span class="dual-badge">多抵</span>` : '';
    const scoreBadge = course.score && !String(course.score).includes('未到')
      ? `<span class="score-chip" title="成績">${escapeHtml(String(course.score).replace(/\.00$/, ''))}</span>`
      : '';
    const statusCheck = course.status === 'completed' ? `<span class="status-check" title="已修畢">✓</span>` : '';
    const tooltipParts = [];
    if (course.courseCode) tooltipParts.push(`代碼：${course.courseCode}`);
    if (course.score) tooltipParts.push(`成績：${course.score}`);
    if (course.note) tooltipParts.push(course.note);
    const tooltip = tooltipParts.join('\n') || '點擊編輯課程，或拖曳移動至其他學期';

    const teacherMatch = (course.note || '').match(/教師[:：]\s*([^｜|\n]+)/);
    const teacherName = (course.teacher || (teacherMatch ? teacherMatch[1] : '')).trim();
    const teacherHtml = teacherName ? `<div class="course-teacher">${escapeHtml(teacherName)}</div>` : '';

    return `
      <article class="course-card ${course.status === 'completed' ? 'completed' : ''} ${dimmed ? 'dimmed' : ''} ${highlighted ? 'highlighted' : ''}"
        draggable="true"
        data-course-id="${course.id}"
        style="--course-accent:${accent}"
        title="${escapeHtml(tooltip)}">
        <div class="course-card-top">
          <span class="course-name">${escapeHtml(course.name)}</span>
          <span class="course-credit">${course.credits}</span>
        </div>
        ${teacherHtml}
        <div class="course-meta">
          ${dualBadge}
          ${tags || '<span class="prog-tag" style="background:#f1f5f9;color:#64748b">其他</span>'}
          ${scoreBadge}
          ${statusCheck}
        </div>
      </article>
    `;
  }

  function renderMultiView() {
    renderMultiFilterBar();

    // Unscheduled pool
    const unscheduled = state.courses.filter(c => c.semester === 'unscheduled');
    document.getElementById('unscheduled-count').textContent = String(unscheduled.length);
    const unscheduledEl = document.getElementById('unscheduled-list');
    unscheduledEl.innerHTML = unscheduled.length
      ? unscheduled.map(renderCourseCard).join('')
      : `<span class="hint" style="margin:auto">目前沒有未排學期的課程</span>`;

    // Planner grid + bottom tracking matrix
    const board = document.getElementById('planner-board');
    const semCount = state.semesters.length;
    board.style.gridTemplateColumns = `var(--col-label-w) repeat(${semCount}, minmax(var(--col-sem-w), 1fr))`;

    let html = '';

    // 1) Header Row
    html += `<div class="cell-label header-corner"><span>學期排課</span><span>拖曳跨學期調整</span></div>`;
    for (const sem of state.semesters) {
      const semCourses = state.courses.filter(c => c.semester === sem.id);
      const isSemDone = semCourses.length > 0 && semCourses.every(c => isDoneStatus(c.status));
      html += `
        <div class="sem-header ${isSemDone ? 'is-completed' : ''}">
          <div class="sem-header-left">
            <span class="sem-title">${escapeHtml(sem.label)} ${isSemDone ? `<span class="sem-badge completed">✓ 已修</span>` : ''}${sem.isExchange ? `<span class="sem-badge">${escapeHtml(sem.note || '交換')}</span>` : ''}</span>
            <span class="sem-year">${escapeHtml(sem.year)}</span>
          </div>
          <div class="sem-header-actions">
            <button type="button" class="sem-copy-btn" data-copy-sem="${sem.id}" title="複製 ${escapeHtml(sem.year)} 課程（代碼｜課名｜時間）" aria-label="複製 ${escapeHtml(sem.year)} 課程">⧉</button>
            <button type="button" class="sem-add-btn" data-add-sem="${sem.id}" title="在 ${escapeHtml(sem.year)} 新增課程">+</button>
          </div>
        </div>
      `;
    }

    // 2) Course Drop Columns Row
    html += `<div class="cell-label" style="align-items:flex-start; padding-top:12px; color:var(--text-muted); font-size:11px; border-bottom:2px solid var(--border-strong);">
      <div>課程卡片<br><span style="font-weight:500; color:var(--text-soft)">雙條紋＝多抵<br>✓＝已修畢</span></div>
    </div>`;

    for (const sem of state.semesters) {
      const semCourses = state.courses.filter(c => c.semester === sem.id);
      const isEx = !!sem.isExchange && semCourses.length === 0;
      html += `
        <div class="sem-col-body drop-zone ${sem.isExchange ? 'is-exchange' : ''}" data-semester="${sem.id}">
          ${semCourses.map(renderCourseCard).join('')}
          ${isEx ? `<div class="exchange-placeholder">${escapeHtml(sem.note || '交換')}<small>仍可拖曳課程進來</small></div>` : ''}
        </div>
      `;
    }

    // Precompute per-semester stats
    const semStats = state.semesters.map(sem => {
      const list = state.courses.filter(c => c.semester === sem.id);
      const total = list.reduce((sum, c) => sum + (countsInTotal(c) ? Number(c.credits || 0) : 0), 0);
      const progSum = {};
      for (const p of state.programs) {
        progSum[p.id] = list.reduce((sum, c) => sum + getProgramValue(c, p), 0);
      }
      return { sem, total, progSum };
    });

    // 3) Semester Total Row
    html += `<div class="cell-label total-label">當學期合計</div>`;
    for (const st of semStats) {
      const isOverload = st.total > 25;
      html += `<div class="matrix-cell total-cell center ${isOverload ? 'overload' : ''}" title="${isOverload ? '超過常見 25 學分上限' : ''}">${st.total}</div>`;
    }

    // 4) Divider: 當學期各學程修習
    html += `<div class="matrix-section-divider">當學期修習學分（滑鼠移到學程列可反白上方對應課程）</div>`;

    const creditPrograms = state.programs.filter(p => p.id !== 'pe');
    for (const p of creditPrograms) {
      const isHovered = ui.hoveredProgramId === p.id;
      html += `
        <div class="cell-label matrix-row-label ${isHovered ? 'hovered' : ''}" data-hover-prog="${p.id}">
          <span style="display:flex;align-items:center;gap:5px"><span class="dot" style="background:${p.accent}"></span>${escapeHtml(p.shortName)}</span>
        </div>
      `;
      for (const st of semStats) {
        const val = st.progSum[p.id];
        html += `
          <div class="matrix-cell center matrix-row-hoverable ${isHovered ? 'row-highlight' : ''}" data-hover-prog="${p.id}">
            <span class="matrix-val ${val === 0 ? 'zero' : ''}">${val}</span>
          </div>
        `;
      }
    }

    // 5) Divider: 累計追蹤與尚缺學分
    html += `<div class="matrix-section-divider">累計學分與尚缺（比照原表追蹤每學期進度）</div>`;

    let cumTotal = 0;
    html += `<div class="cell-label cum-total-label">學分合計</div>`;
    for (const st of semStats) {
      cumTotal += st.total;
      const diff = cumTotal - Number(state.settings.graduationTarget || 128);
      html += `
        <div class="matrix-cell cum-total-cell">
          <span class="matrix-diff ${diff >= 0 ? 'met' : 'short'}">${diff >= 0 ? (diff === 0 ? '0' : `+${diff}`) : diff}</span>
          <span>${cumTotal}</span>
        </div>
      `;
    }

    for (const p of creditPrograms) {
      const isHovered = ui.hoveredProgramId === p.id;
      const target = Number(p.targetCredits || 0);
      let cum = 0;
      html += `
        <div class="cell-label matrix-row-label ${isHovered ? 'hovered' : ''}" data-hover-prog="${p.id}">
          <span style="display:flex;align-items:center;gap:5px"><span class="dot" style="background:${p.accent}"></span>${escapeHtml(p.shortName)}累計</span>
          <span style="font-size:10px;color:var(--text-soft)">/${target}</span>
        </div>
      `;
      for (const st of semStats) {
        cum += st.progSum[p.id];
        const diff = cum - target;
        html += `
          <div class="matrix-cell matrix-row-hoverable ${isHovered ? 'row-highlight' : ''}" data-hover-prog="${p.id}">
            <span class="matrix-diff ${diff >= 0 ? 'met' : 'short'}">${diff >= 0 ? (diff === 0 ? '0' : `+${diff}`) : diff}</span>
            <span class="matrix-val">${cum}</span>
          </div>
        `;
      }
    }

    // PE Row
    const peProg = getProgram('pe');
    if (peProg) {
      const isHovered = ui.hoveredProgramId === 'pe';
      let cumPe = 0;
      const targetPe = Number(peProg.targetCredits || 4);
      html += `
        <div class="cell-label matrix-row-label ${isHovered ? 'hovered' : ''}" data-hover-prog="pe">
          <span style="display:flex;align-items:center;gap:5px"><span class="dot" style="background:${peProg.accent}"></span>體育累計</span>
          <span style="font-size:10px;color:var(--text-soft)">/${targetPe}門</span>
        </div>
      `;
      for (const st of semStats) {
        cumPe += st.progSum.pe;
        const diff = cumPe - targetPe;
        html += `
          <div class="matrix-cell matrix-row-hoverable ${isHovered ? 'row-highlight' : ''}" data-hover-prog="pe">
            <span class="matrix-diff ${diff >= 0 ? 'met' : 'short'}">${diff >= 0 ? '達標' : diff}</span>
            <span class="matrix-val">${cumPe}</span>
          </div>
        `;
      }
    }

    board.innerHTML = html;

    // Bind events
    board.querySelectorAll('[data-copy-sem]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        copySemesterCourses(btn.dataset.copySem);
      });
    });

    board.querySelectorAll('[data-add-sem]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openCourseModal(null, btn.dataset.addSem);
      });
    });

    bindCourseCardAndDropEvents(document.getElementById('view-multi'));

    // Hover program row to highlight matching cards
    board.querySelectorAll('[data-hover-prog]').forEach(el => {
      el.addEventListener('mouseenter', () => {
        const pid = el.dataset.hoverProg;
        if (ui.hoveredProgramId !== pid) {
          ui.hoveredProgramId = pid;
          applyHoverHighlight();
        }
      });
      el.addEventListener('mouseleave', () => {
        ui.hoveredProgramId = null;
        applyHoverHighlight();
      });
      el.addEventListener('click', () => {
        const pid = el.dataset.hoverProg;
        ui.programFilter = ui.programFilter === pid ? 'all' : pid;
        ui.hoveredProgramId = null;
        renderSummaryStrip();
        renderMultiView();
      });
    });
  }

  function applyHoverHighlight() {
    const pid = ui.hoveredProgramId;
    const view = document.getElementById('view-multi');
    view.querySelectorAll('.course-card').forEach(card => {
      const c = state.courses.find(x => x.id === card.dataset.courseId);
      if (!c) return;
      if (!pid) {
        card.classList.remove('highlighted');
        const dimmed = (ui.programFilter !== 'all' && !courseMatchesFilter(c)) ||
          (ui.multiSearch && !courseMatchesSearch(c, ui.multiSearch));
        card.classList.toggle('dimmed', !!dimmed);
      } else {
        const match = (c.programs || []).includes(pid);
        card.classList.toggle('highlighted', match);
        card.classList.toggle('dimmed', !match);
      }
    });
    view.querySelectorAll('[data-hover-prog]').forEach(el => {
      const active = el.dataset.hoverProg === pid;
      if (el.classList.contains('cell-label')) el.classList.toggle('hovered', active);
      else el.classList.toggle('row-highlight', active);
    });
  }

  function getCoursePrimaryProgRank(course) {
    const progs = course.programs || [];
    if (!progs.length) return state.programs.length + 10;
    const idx = state.programs.findIndex(p => p.id === progs[0]);
    return idx >= 0 ? idx : state.programs.length + 5;
  }

  function sortCoursesByProgramInSemesters() {
    const progOrder = Object.fromEntries(state.programs.map((p, i) => [p.id, i]));
    const rankOf = (c) => {
      const progs = c.programs || [];
      if (!progs.length) return state.programs.length + 10;
      const r = progOrder[progs[0]];
      return r !== undefined ? r : state.programs.length + 5;
    };
    const grouped = [];
    const semIds = [...state.semesters.map(s => s.id), 'unscheduled'];
    for (const sid of semIds) {
      const list = state.courses.filter(c => c.semester === sid);
      list.sort((a, b) => rankOf(a) - rankOf(b));
      grouped.push(...list);
    }
    const others = state.courses.filter(c => !semIds.includes(c.semester));
    state.courses = [...grouped, ...others];
  }

  function insertCourseAtTarget(cid, targetSem, targetCardId = null, placeAfter = false) {
    const idx = state.courses.findIndex(c => c.id === cid);
    if (idx === -1) return false;
    const [course] = state.courses.splice(idx, 1);
    const prevSem = course.semester;
    course.semester = targetSem;

    if (targetCardId && targetCardId !== cid) {
      const tIdx = state.courses.findIndex(c => c.id === targetCardId);
      if (tIdx !== -1) {
        state.courses.splice(placeAfter ? tIdx + 1 : tIdx, 0, course);
        return { prevSem, moved: true };
      }
    }

    // No specific target card: try to place right after the last course of the same primary program in targetSem
    const primaryProg = (course.programs || [])[0] || null;
    if (primaryProg) {
      let lastSameIdx = -1;
      for (let i = 0; i < state.courses.length; i++) {
        const c = state.courses[i];
        if (c.semester === targetSem && ((c.programs || [])[0] || null) === primaryProg) {
          lastSameIdx = i;
        }
      }
      if (lastSameIdx !== -1) {
        state.courses.splice(lastSameIdx + 1, 0, course);
        return { prevSem, moved: true };
      }
    }

    state.courses.push(course);
    return { prevSem, moved: true };
  }

  function bindCourseCardAndDropEvents(scope) {
    const clearDropIndicators = () => {
      scope.querySelectorAll('.drop-before, .drop-after, .drag-over').forEach(el => {
        el.classList.remove('drop-before', 'drop-after', 'drag-over');
      });
    };

    scope.querySelectorAll('.course-card').forEach(card => {
      card.addEventListener('click', () => {
        openCourseModal(card.dataset.courseId);
      });
      card.addEventListener('dragstart', (e) => {
        ui.draggedCourseId = card.dataset.courseId;
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.dataset.courseId);
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        ui.draggedCourseId = null;
        clearDropIndicators();
      });
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        const cid = ui.draggedCourseId;
        if (!cid || cid === card.dataset.courseId) return;
        e.dataTransfer.dropEffect = 'move';
        const rect = card.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        card.classList.toggle('drop-after', after);
        card.classList.toggle('drop-before', !after);
      });
      card.addEventListener('dragleave', () => {
        card.classList.remove('drop-before', 'drop-after');
      });
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const cid = e.dataTransfer.getData('text/plain') || ui.draggedCourseId;
        const targetCardId = card.dataset.courseId;
        const zone = card.closest('.drop-zone');
        const targetSem = zone?.dataset.semester;
        const after = card.classList.contains('drop-after');
        clearDropIndicators();
        if (!cid || !targetSem || cid === targetCardId) return;

        const course = state.courses.find(c => c.id === cid);
        if (!course) return;
        const oldSemId = course.semester;
        ui.undoSnapshot = deepClone(state);
        insertCourseAtTarget(cid, targetSem, targetCardId, after);
        saveState();
        renderAll();
        if (oldSemId === targetSem) {
          showToast(`已調整「${course.name}」順序`, true);
        } else {
          const oldSem = state.semesters.find(s => s.id === oldSemId);
          const newSem = state.semesters.find(s => s.id === targetSem);
          showToast(`已將「${course.name}」從 ${oldSem ? oldSem.label : '未排'} 移至 ${newSem ? newSem.label : '未排課程'}`, true);
        }
      });
    });

    scope.querySelectorAll('.drop-zone').forEach(zone => {
      zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        zone.classList.add('drag-over');
      });
      zone.addEventListener('dragleave', (e) => {
        if (!zone.contains(e.relatedTarget)) {
          zone.classList.remove('drag-over');
        }
      });
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        clearDropIndicators();
        const cid = e.dataTransfer.getData('text/plain') || ui.draggedCourseId;
        const targetSem = zone.dataset.semester;
        if (!cid || !targetSem) return;
        const course = state.courses.find(c => c.id === cid);
        if (!course || course.semester === targetSem) return;

        ui.undoSnapshot = deepClone(state);
        const oldSem = state.semesters.find(s => s.id === course.semester);
        const newSem = state.semesters.find(s => s.id === targetSem);
        insertCourseAtTarget(cid, targetSem, null, false);
        saveState();
        renderAll();
        showToast(
          `已將「${course.name}」從 ${oldSem ? oldSem.label : '未排'} 移至 ${newSem ? newSem.label : '未排課程'}`,
          true
        );
      });
    });
  }

  /* ---------------- Copy Semester Courses to Clipboard ---------------- */
  function formatCourseTimeText(course) {
    const slots = course.timeSlots || [];
    if (!slots.length) return '未定時段';
    const dayMap = Object.fromEntries(DATA.DAYS.map(d => [d.id, d.label]));
    const pIds = DATA.PERIODS.map(p => p.id);
    return slots.map(s => {
      const dLabel = dayMap[Number(s.day)] || s.day;
      const startIdx = pIds.indexOf(String(s.start));
      const endIdx = pIds.indexOf(String(s.end || s.start));
      if (startIdx === -1 || endIdx === -1) return `${dLabel}${s.start}`;
      const from = Math.min(startIdx, endIdx);
      const to = Math.max(startIdx, endIdx);
      return `${dLabel}${pIds.slice(from, to + 1).join('')}`;
    }).join(' ');
  }

  async function copySemesterCourses(semId) {
    const sem = state.semesters.find(s => s.id === semId);
    const list = state.courses.filter(c => c.semester === semId);
    if (!list.length) {
      showToast(`${sem ? sem.year : semId} 目前沒有課程可複製`);
      return;
    }
    const header = `【${sem ? `${sem.year} ${sem.label}` : semId}】共 ${list.length} 門`;
    const lines = list.map(c => {
      const code = c.courseCode || '—';
      const time = formatCourseTimeText(c);
      return `${code} | ${c.name} | ${time}`;
    });
    const text = [header, ...lines].join('\n');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('fallback');
      }
      showToast(`已複製 ${sem ? `${sem.year} ${sem.label}` : semId} 的 ${list.length} 門課程`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(`已複製 ${sem ? `${sem.year} ${sem.label}` : semId} 的 ${list.length} 門課程`);
    }
  }

  /* ---------------- View 2: Single Semester & Timetable ---------------- */
  function expandCourseSlots(course) {
    const slots = course.timeSlots || [];
    const result = [];
    const pIds = DATA.PERIODS.map(p => p.id);
    for (const s of slots) {
      const startIdx = pIds.indexOf(String(s.start));
      const endIdx = pIds.indexOf(String(s.end || s.start));
      if (startIdx === -1 || endIdx === -1) continue;
      const from = Math.min(startIdx, endIdx);
      const to = Math.max(startIdx, endIdx);
      for (let i = from; i <= to; i++) {
        result.push({ day: Number(s.day), period: pIds[i] });
      }
    }
    return result;
  }

  function renderSingleView() {
    // Semester Picker
    const picker = document.getElementById('single-semester-picker');
    picker.innerHTML = state.semesters.map(s => {
      const semCourses = state.courses.filter(c => c.semester === s.id);
      const isSemDone = semCourses.length > 0 && semCourses.every(c => isDoneStatus(c.status));
      return `
        <button type="button" class="sem-pill ${isSemDone ? 'is-completed' : ''} ${ui.singleSemester === s.id ? 'active' : ''}" data-sem="${s.id}">
          ${isSemDone ? '✓ ' : ''}${escapeHtml(s.label)} (${escapeHtml(s.year)})
        </button>
      `;
    }).join('');

    picker.querySelectorAll('.sem-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.singleSemester = btn.dataset.sem;
        state.settings.currentSemester = ui.singleSemester;
        saveState();
        renderSingleView();
      });
    });

    const courses = state.courses.filter(c => c.semester === ui.singleSemester);
    const totalCr = courses.reduce((sum, c) => sum + (countsInTotal(c) ? Number(c.credits || 0) : 0), 0);
    const rawCr = courses.reduce((sum, c) => sum + Number(c.credits || 0), 0);

    // Map slots & detect conflicts
    const cellMap = {};
    const conflictCourseIds = new Set();
    let conflictCount = 0;

    for (const c of courses) {
      for (const s of expandCourseSlots(c)) {
        const key = `${s.day}-${s.period}`;
        if (!cellMap[key]) cellMap[key] = [];
        cellMap[key].push(c);
      }
    }

    for (const key of Object.keys(cellMap)) {
      if (cellMap[key].length > 1) {
        conflictCount++;
        cellMap[key].forEach(c => conflictCourseIds.add(c.id));
      }
    }

    const badge = document.getElementById('single-conflict-badge');
    if (conflictCount > 0) {
      badge.textContent = `⚠ 偵測到 ${conflictCount} 個衝堂節次`;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    // Sidebar stats
    const statsEl = document.getElementById('single-stats');
    statsEl.innerHTML = `
      <div class="stat-box"><div class="k">學期總學分</div><div class="v">${totalCr}${rawCr !== totalCr ? ` <small style="font-size:11px;color:var(--text-muted)">(含體育${rawCr})</small>` : ''}</div></div>
      <div class="stat-box"><div class="k">課程數</div><div class="v">${courses.length} <small style="font-size:11px;color:var(--text-muted)">門</small></div></div>
    `;

    // Sidebar course list
    const listEl = document.getElementById('single-course-list');
    listEl.innerHTML = courses.length
      ? courses.map(c => {
          const isConf = conflictCourseIds.has(c.id);
          const dayMap = Object.fromEntries(DATA.DAYS.map(d => [d.id, d.label]));
          const chips = (c.timeSlots || []).length
            ? c.timeSlots.map(s => `<span class="slot-chip">週${dayMap[s.day] || s.day} ${s.start}${s.end && s.end !== s.start ? `–${s.end}` : ''}</span>`).join('')
            : `<span class="slot-chip empty">未設定時段（點擊加入）</span>`;
          const progs = (c.programs || []).map(pid => {
            const p = getProgram(pid);
            return p ? `<span class="prog-tag" style="background:${p.softBg};color:${p.color}">${escapeHtml(p.shortName)}</span>` : '';
          }).join('');
          return `
            <div class="single-course-item ${isConf ? 'conflict' : ''}" data-edit-course="${c.id}" style="--course-accent:${getCourseAccent(c).includes('gradient') ? (getProgram(c.programs[0])?.accent || '#94a3b8') : getCourseAccent(c)}">
              <div class="course-card-top">
                <span class="course-name">${escapeHtml(c.name)}</span>
                <span class="course-credit">${c.credits}</span>
              </div>
              <div class="course-meta">${progs || '<span class="prog-tag" style="background:#f1f5f9;color:#64748b">其他</span>'}</div>
              <div class="slot-chips">${chips}</div>
            </div>
          `;
        }).join('')
      : `<div class="hint" style="text-align:center; padding:18px 0;">此學期目前沒有課程</div>`;

    listEl.querySelectorAll('[data-edit-course]').forEach(el => {
      el.addEventListener('click', () => openCourseModal(el.dataset.editCourse));
    });

    // Timetable grid (with merged vertical blocks for contiguous courses!)
    const grid = document.getElementById('timetable-grid');
    let html = `<div class="tt-head" style="grid-column:1;grid-row:1">節次</div>`;
    DATA.DAYS.forEach((d, dIdx) => {
      html += `<div class="tt-head" style="grid-column:${dIdx + 2};grid-row:1">星期${d.label}</div>`;
    });

    // Period labels & empty clickable cells
    DATA.PERIODS.forEach((p, pIdx) => {
      const row = pIdx + 2;
      html += `<div class="tt-period" style="grid-column:1;grid-row:${row}">${p.label}<small>${p.time}</small></div>`;
      DATA.DAYS.forEach((d, dIdx) => {
        const col = dIdx + 2;
        const key = `${d.id}-${p.id}`;
        const list = cellMap[key] || [];
        const isConf = list.length > 1;
        html += `<div class="tt-cell ${isConf ? 'conflict' : ''}" data-day="${d.id}" data-period="${p.id}" style="grid-column:${col};grid-row:${row}">
          ${isConf ? list.map(c => `<div class="tt-block conflict" data-edit-course="${c.id}">${escapeHtml(c.name)}</div>`).join('') : ''}
        </div>`;
      });
    });

    // Merged non-conflicting contiguous course blocks
    DATA.DAYS.forEach((d, dIdx) => {
      const col = dIdx + 2;
      let i = 0;
      while (i < DATA.PERIODS.length) {
        const p = DATA.PERIODS[i];
        const list = cellMap[`${d.id}-${p.id}`] || [];
        if (list.length !== 1) {
          i++;
          continue;
        }
        const course = list[0];
        let j = i;
        while (j + 1 < DATA.PERIODS.length) {
          const nextList = cellMap[`${d.id}-${DATA.PERIODS[j + 1].id}`] || [];
          if (nextList.length === 1 && nextList[0].id === course.id) j++;
          else break;
        }
        const startRow = i + 2;
        const endRow = j + 3;
        const firstProg = getProgram((course.programs || [])[0]);
        const bg = firstProg ? firstProg.accent : '#64748b';
        const periodSpan = i === j ? `${p.label}` : `${p.label}–${DATA.PERIODS[j].label}`;
        html += `
          <div class="tt-block-merged" data-edit-course="${course.id}"
            style="grid-column:${col};grid-row:${startRow} / ${endRow};background:${bg}"
            title="${escapeHtml(course.name)}（${periodSpan}）">
            <div class="tt-b-name">${escapeHtml(course.name)}</div>
            <div class="tt-b-meta">${periodSpan}・${course.credits} 學分${course.courseCode ? `・${escapeHtml(course.courseCode)}` : ''}</div>
          </div>
        `;
        i = j + 1;
      }
    });

    grid.innerHTML = html;

    grid.querySelectorAll('[data-edit-course]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openCourseModal(el.dataset.editCourse);
      });
    });

    grid.querySelectorAll('.tt-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        const day = Number(cell.dataset.day);
        const period = cell.dataset.period;
        openCourseModal(null, ui.singleSemester, { day, start: period, end: period });
      });
    });
  }

  /* ---------------- View 3: Requirements Checklist ---------------- */
  function renderChecklistView() {
    const tabBar = document.getElementById('checklist-program-tabs');
    const tabs = [
      { id: 'all', label: '全部學程' },
      ...state.programs.filter(p => p.id !== 'pe').map(p => ({ id: p.id, label: p.shortName, color: p.accent })),
      ...(window.NCCU_ALL_REQUIRED_115 || window.NCCU_ALL_MINORS_115 ? [{ id: 'school_all', label: '全校主修／輔系查詢' }] : [])
    ];

    tabBar.innerHTML = tabs.map(t => `
      <button type="button" class="filter-pill ${ui.checklistProgram === t.id ? 'active' : ''}" data-prog="${t.id}">
        ${t.color ? `<span class="dot" style="background:${t.color}"></span>` : ''}
        ${escapeHtml(t.label)}
      </button>
    `).join('');

    tabBar.querySelectorAll('.filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.checklistProgram = btn.dataset.prog;
        renderChecklistView();
      });
    });

    const container = document.getElementById('checklist-content');
    const q = ui.checklistSearch.toLowerCase();

    // School-wide 50-department 115 required courses browser
    if (ui.checklistProgram === 'school_all' && window.NCCU_ALL_REQUIRED_115) {
      renderSchoolAllRequired(container, q);
      return;
    }

    const visiblePrograms = state.programs.filter(p => p.id !== 'pe' && (ui.checklistProgram === 'all' || ui.checklistProgram === p.id));

    let html = '';
    for (const p of visiblePrograms) {
      const assigned = state.courses.filter(c => (c.programs || []).includes(p.id));
      const completedCourses = assigned.filter(c => isDoneStatus(c.status));
      const completedCredits = completedCourses.reduce((s, c) => s + Number(c.credits || 0), 0);
      const diff = completedCredits - Number(p.targetCredits || 0);

      // Compute rule badges strictly based on 已修 (completed) courses
      const ruleHtml = (p.rules || []).map(r => {
        let current = 0;
        if (r.group) {
          const matching = completedCourses.filter(c => (c.groups?.[p.id] || '') === r.group);
          current = r.type === 'courses'
            ? matching.length
            : matching.reduce((s, c) => s + Number(c.credits || 0), 0);
        } else {
          current = r.type === 'courses'
            ? completedCourses.length
            : completedCourses.reduce((s, c) => s + Number(c.credits || 0), 0);
        }
        const met = current >= r.target;
        const unit = r.type === 'courses' ? '門' : '學分';
        return `<span class="rule-badge ${met ? 'met' : ''}">${escapeHtml(r.label)}：${current}${r.target ? ` / ${r.target}` : ''} ${unit} ${met && r.target ? '✓' : ''}</span>`;
      }).join('');

      // Strictly mirror the official REQUIREMENT_CATALOG list (or customCatalog for added departments)
      const catalogItems = Array.isArray(p.customCatalog) && p.customCatalog.length
        ? p.customCatalog
        : DATA.REQUIREMENT_CATALOG.filter(cat => cat.program === p.id);
      const rows = catalogItems.map(cat => {
        const cleanCat = stripCourseNoise(cat.name);
        // Find ALL matching completed/waived courses so multi-semester courses (e.g. 普通心理學 6 學分) sum credits accurately
        let matchedList = [];
        if (p.id === 'ge') {
          matchedList = completedCourses.filter(c => (c.groups?.ge || '') === cat.group);
        } else {
          matchedList = completedCourses.filter(c => {
            const cn = stripCourseNoise(c.name);
            const wtPerProg = stripCourseNoise(c.waiveTargets?.[p.id] || '');
            const wtLegacy = stripCourseNoise(c.waiveTarget || '');
            return cn === cleanCat ||
              (wtPerProg && wtPerProg === cleanCat) ||
              (wtLegacy && wtLegacy === cleanCat) ||
              (cleanCat.length >= 3 && stripCourseSuffix(c.name) === stripCourseSuffix(cat.name));
          });
        }

        const earnedCredits = matchedList.reduce((sum, c) => sum + Number(c.credits || 0), 0);
        const reqMatch = String(cat.credits ?? '').match(/\d+/);
        const reqMinCredits = reqMatch ? Number(reqMatch[0]) : 0;

        let completionState = 'none'; // 'done' | 'partial' | 'none'
        if (matchedList.length > 0) {
          completionState = reqMinCredits > 0 && earnedCredits < reqMinCredits ? 'partial' : 'done';
        }

        const semLabels = [...new Set(matchedList.map(m => {
          const sem = state.semesters.find(s => s.id === m.semester);
          return sem ? `${sem.year} ${sem.label}` : (m.status === 'waived' ? '抵免' : '');
        }).filter(Boolean))];

        return {
          name: cat.name,
          group: cat.group,
          credits: cat.credits,
          completionState,
          earnedCredits,
          reqMinCredits,
          semesterLabel: semLabels.length ? semLabels.join('、') : (cat.recommended || '—'),
          note: cat.note || ''
        };
      });

      const filteredRows = q ? rows.filter(r => r.name.toLowerCase().includes(q) || r.group.toLowerCase().includes(q)) : rows;

      // Build integrated official rules block for this program
      const rulesData = window.NCCU_OFFICIAL_RULES;
      const doc = rulesData?.programs?.find(d => d.id === p.id);
      const waiverDoc = p.id === 'ge' ? rulesData?.programs?.find(d => d.id === 'ge_waiver') : null;
      const inlineRulesHtml = doc ? `
        <div class="inline-rules-box">
          <div class="inline-rules-head">
            <span><strong>官方修課規定</strong>｜${escapeHtml(doc.effective)}</span>
            <span>${escapeHtml(doc.contact)}</span>
          </div>
          <div class="rule-doc-total">${escapeHtml(doc.totalCredits)}</div>
          <ul class="rule-doc-list">
            ${(doc.groupRules || []).map(r => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
          ${(doc.notes || []).length ? `
            <ul class="rule-doc-list warn">
              ${doc.notes.map(n => `<li>${escapeHtml(n)}</li>`).join('')}
            </ul>
          ` : ''}
          ${waiverDoc ? `
            <div class="inline-waiver-box">
              <div class="inline-rules-head">
                <span><strong>${escapeHtml(waiverDoc.title)}</strong>｜${escapeHtml(waiverDoc.effective)}</span>
                <span>${escapeHtml(waiverDoc.contact)}</span>
              </div>
              <div class="rule-doc-total">${escapeHtml(waiverDoc.totalCredits)}</div>
              <ul class="rule-doc-list">
                ${(waiverDoc.groupRules || []).map(r => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
              <ul class="rule-doc-list warn">
                ${(waiverDoc.notes || []).map(n => `<li>${escapeHtml(n)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      ` : '';

      // Integrated AI course recognition table (inside AI program panel)
      const aiRecHtml = p.id === 'ai' && rulesData?.aiRecognition ? `
        <div class="inline-ai-rec-section">
          <div class="program-panel-head">
            <div>
              <h3>人智應學程 修課暨科目認定表（2026/08/18 官方更新）</h3>
              <p>隨時查詢哪些課可直接認列、需申請替代，以及哪些類似課「明確不認列」以免踩雷。</p>
            </div>
            <div class="catalog-filters">
              <label class="search-wrap">
                <input type="search" id="rules-ai-search" value="${escapeHtml(ui.rulesAiSearch)}" placeholder="搜尋課名、代碼、開課單位..." style="width:220px">
              </label>
              <select id="rules-ai-group" class="filter-select" aria-label="篩選AI課群">
                <option value="" ${ui.rulesAiGroup === '' ? 'selected' : ''}>所有課群</option>
                <option value="必" ${ui.rulesAiGroup === '必' ? 'selected' : ''}>必修</option>
                <option value="群A" ${ui.rulesAiGroup === '群A' ? 'selected' : ''}>群A</option>
                <option value="群B" ${ui.rulesAiGroup === '群B' ? 'selected' : ''}>群B</option>
                <option value="群C" ${ui.rulesAiGroup === '群C' ? 'selected' : ''}>群C</option>
                <option value="群D" ${ui.rulesAiGroup === '群D' ? 'selected' : ''}>群D</option>
              </select>
              <select id="rules-ai-status" class="filter-select" aria-label="篩選認列狀態">
                <option value="" ${ui.rulesAiStatus === '' ? 'selected' : ''}>所有狀態</option>
                <option value="yes" ${ui.rulesAiStatus === 'yes' ? 'selected' : ''}>✅ 直接認列</option>
                <option value="alt" ${ui.rulesAiStatus === 'alt' ? 'selected' : ''}>⚠ 需申請替代</option>
                <option value="no" ${ui.rulesAiStatus === 'no' ? 'selected' : ''}>❌ 不認列</option>
              </select>
            </div>
          </div>
          <div style="overflow-x:auto">
            <table class="catalog-table">
              <thead>
                <tr>
                  <th>課群</th>
                  <th>對應目標科目</th>
                  <th>認列狀態</th>
                  <th>科目代碼</th>
                  <th>實際課程 / 開課單位</th>
                  <th>備註</th>
                </tr>
              </thead>
              <tbody id="rules-ai-tbody"></tbody>
            </table>
          </div>
        </div>
      ` : '';

      html += `
        <div class="program-panel">
          <div class="program-panel-head">
            <div>
              <h3><span class="dot" style="background:${p.accent};width:11px;height:11px"></span>${escapeHtml(p.name)}</h3>
              <p>${escapeHtml(p.description || '')}</p>
            </div>
            <div>
              <span class="summary-status ${diff >= 0 ? 'ok' : 'short'}" style="font-size:13px;padding:4px 10px">
                已修 ${completedCredits} / ${p.targetCredits} 學分（${diff >= 0 ? (diff === 0 ? '達標' : `+${diff}`) : `缺 ${Math.abs(diff)}`}）
              </span>
            </div>
          </div>
          <div class="rule-badges">${ruleHtml}</div>
          ${inlineRulesHtml}
          <table class="checklist-table">
            <thead>
              <tr>
                <th>科目名稱</th>
                <th>組別</th>
                <th>學分</th>
                <th>狀態</th>
                <th>修習學期／建議</th>
              </tr>
            </thead>
            <tbody>
              ${filteredRows.map(r => `
                <tr>
                  <td><strong>${escapeHtml(r.name)}</strong>${r.note ? `<div style="font-size:11px;color:var(--text-muted)">${escapeHtml(r.note)}</div>` : ''}</td>
                  <td><span class="prog-tag" style="background:${p.softBg};color:${p.color}">${escapeHtml(r.group)}</span></td>
                  <td>${r.credits}</td>
                  <td>
                    ${r.completionState === 'done'
                      ? '<span class="status-pill completed">已修</span>'
                      : r.completionState === 'partial'
                        ? `<span class="status-pill partial">尚未修習完畢（${r.earnedCredits}/${r.reqMinCredits}）</span>`
                        : '<span class="status-pill none">未修</span>'}
                  </td>
                  <td>${escapeHtml(r.semesterLabel)}</td>
                </tr>
              `).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">沒有符合的科目</td></tr>'}
            </tbody>
          </table>
          ${aiRecHtml}
        </div>
      `;
    }

    container.innerHTML = html;

    // Bind & populate embedded AI recognition table if visible
    const aiTbody = document.getElementById('rules-ai-tbody');
    if (aiTbody) {
      renderAiRecognitionRows();
      document.getElementById('rules-ai-search')?.addEventListener('input', (e) => {
        ui.rulesAiSearch = e.target.value.trim();
        renderAiRecognitionRows();
      });
      document.getElementById('rules-ai-group')?.addEventListener('change', (e) => {
        ui.rulesAiGroup = e.target.value;
        renderAiRecognitionRows();
      });
      document.getElementById('rules-ai-status')?.addEventListener('change', (e) => {
        ui.rulesAiStatus = e.target.value;
        renderAiRecognitionRows();
      });
    }
  }

  /* ---------------- School-wide Major (50) & Minor (43) Browser ---------------- */
  function renderSchoolAllRequired(container, q) {
    const isMinor = ui.allReqMode === 'minor' && !!window.NCCU_ALL_MINORS_115;
    const db = isMinor ? window.NCCU_ALL_MINORS_115 : window.NCCU_ALL_REQUIRED_115;
    const depts = db?.departments || [];
    const colleges = [...new Set(depts.map(d => d.college))];

    if (ui.allReqCollege && !colleges.includes(ui.allReqCollege)) {
      ui.allReqCollege = '';
    }
    const collegeDepts = ui.allReqCollege
      ? depts.filter(d => d.college === ui.allReqCollege)
      : depts;

    let selected = collegeDepts.find(d => (d.title || d.department) === ui.allReqDept || d.department === ui.allReqDept);
    if (!selected && collegeDepts.length) {
      selected = collegeDepts[0];
      ui.allReqDept = selected.title || selected.department;
    }

    const courses = (selected?.courses || []).filter(c => {
      if (!q) return true;
      const hay = `${c.name || ''} ${c.type || ''} ${c.requiredCode || ''} ${c.equivalentCourses || ''} ${c.note || ''}`.toLowerCase();
      return hay.includes(q);
    });

    const notesList = [
      ...(selected?.specialNotes || []),
      ...(selected?.rules || [])
    ];

    container.innerHTML = `
      <div class="program-panel">
        <div class="program-panel-head">
          <div>
            <h3>全校${isMinor ? '輔系' : '必修'}科目表查詢（${escapeHtml(db.academicYear)} 學年度・共 ${depts.length} ${isMinor ? '個輔系' : '系'}）</h3>
            <p>資料擷取日期：${escapeHtml(db.fetchedAt || '—')}</p>
          </div>
          <div class="catalog-filters">
            <select id="all-req-mode" class="filter-select" aria-label="切換主修或輔系" style="font-weight:700">
              <option value="major" ${!isMinor ? 'selected' : ''}>主修／雙主修（${(window.NCCU_ALL_REQUIRED_115?.departments || []).length} 系）</option>
              ${window.NCCU_ALL_MINORS_115 ? `<option value="minor" ${isMinor ? 'selected' : ''}>輔系科目表（${window.NCCU_ALL_MINORS_115.departments.length} 系）</option>` : ''}
            </select>
            <select id="all-req-college" class="filter-select" aria-label="選擇學院">
              <option value="">全部學院（${colleges.length}）</option>
              ${colleges.map(col => `<option value="${escapeHtml(col)}" ${ui.allReqCollege === col ? 'selected' : ''}>${escapeHtml(col)}</option>`).join('')}
            </select>
            <select id="all-req-dept" class="filter-select" aria-label="選擇學系" style="font-weight:700">
              ${collegeDepts.map(d => {
                const key = d.title || d.department;
                const label = d.track ? `${d.department}（${d.track}）` : d.department;
                return `<option value="${escapeHtml(key)}" ${selected && (selected.title || selected.department) === key ? 'selected' : ''}>${escapeHtml(d.college)}｜${escapeHtml(label)}（${(d.courses || []).length} 門）</option>`;
              }).join('')}
            </select>
          </div>
        </div>
        ${selected ? `
          <div class="inline-rules-box">
            <div class="inline-rules-head">
              <span><strong>${escapeHtml(selected.college)}・${escapeHtml(selected.department)}${selected.track ? `（${escapeHtml(selected.track)}）` : `（${escapeHtml(selected.degree || (isMinor ? '輔系' : '學士班'))}）`}</strong>｜${escapeHtml(selected.applicableYear || '')}</span>
              <span>${selected.officePhone ? `系辦電話：${escapeHtml(selected.officePhone)}` : ''}</span>
            </div>
            <div class="rule-doc-total">
              ${isMinor
                ? `應修總學分：${escapeHtml(selected.totalCreditsText || selected.totalCredits || '—')}`
                : `規定必修 ${escapeHtml(selected.requiredCredits ?? '—')} 學分・最低畢業總學分 ${escapeHtml(selected.minGraduationCredits ?? '—')} 學分`}
            </div>
            ${(selected.groupRules || []).length ? `<ul class="rule-doc-list">${selected.groupRules.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>` : ''}
            ${notesList.length ? `<ul class="rule-doc-list warn">${notesList.map(n => `<li>${escapeHtml(n)}</li>`).join('')}</ul>` : ''}
          </div>
          <div style="overflow-x:auto">
            <table class="checklist-table">
              <thead>
                ${isMinor
                  ? `<tr><th>科目名稱</th><th>修別</th><th>學分</th><th>抵免／可替代科目</th><th>先修科目</th><th>備註</th></tr>`
                  : `<tr><th>科目名稱</th><th>修別</th><th>學分</th><th>建議學期</th><th>本系認定／代碼</th><th>雙主修認定</th><th>備註</th></tr>`}
              </thead>
              <tbody>
                ${isMinor
                  ? (courses.map(c => `
                      <tr>
                        <td><strong>${escapeHtml(c.name)}</strong></td>
                        <td><span class="prog-tag" style="background:#f1f5f9;color:#334155">${escapeHtml(c.type || '—')}</span></td>
                        <td>${escapeHtml(c.credits ?? '—')}</td>
                        <td style="font-size:12px">${escapeHtml(c.equivalentCourses || '—')}</td>
                        <td style="font-size:12px">${escapeHtml(c.prerequisites || '—')}</td>
                        <td style="font-size:11.5px;color:#475569">${escapeHtml(c.note || '—')}</td>
                      </tr>
                    `).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px">沒有符合的科目</td></tr>')
                  : (courses.map(c => `
                      <tr>
                        <td><strong>${escapeHtml(c.name)}</strong></td>
                        <td><span class="prog-tag" style="background:#f1f5f9;color:#334155">${escapeHtml(c.type || '—')}</span></td>
                        <td>${escapeHtml(c.credits ?? '—')}</td>
                        <td style="font-size:12px">${escapeHtml((c.recommended || []).join('、') || '—')}</td>
                        <td style="font-size:12px">${escapeHtml(c.recognition || '—')}${c.requiredCode ? `<div><code>${escapeHtml(c.requiredCode)}</code></div>` : ''}</td>
                        <td style="font-size:12px">${escapeHtml(c.doubleMajorRecognition || '—')}${c.doubleMajorCode ? `<div><code>${escapeHtml(c.doubleMajorCode)}</code></div>` : ''}</td>
                        <td style="font-size:11.5px;color:#475569">${escapeHtml(c.note || '—')}</td>
                      </tr>
                    `).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:20px">沒有符合的科目</td></tr>')}
              </tbody>
            </table>
          </div>
        ` : ''}
      </div>
    `;

    document.getElementById('all-req-mode')?.addEventListener('change', (e) => {
      ui.allReqMode = e.target.value;
      ui.allReqCollege = '';
      ui.allReqDept = '';
      renderChecklistView();
    });
    document.getElementById('all-req-college')?.addEventListener('change', (e) => {
      ui.allReqCollege = e.target.value;
      renderChecklistView();
    });
    document.getElementById('all-req-dept')?.addEventListener('change', (e) => {
      ui.allReqDept = e.target.value;
      renderChecklistView();
    });
  }

  /* ---------------- NCCU Multi-semester Catalog Helpers ---------------- */
  const DAY_CHAR_TO_NUM = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7 };
  const PERIOD_ORDER = DATA.PERIODS.map(p => p.id);

  function getAvailableCatalogSemesters() {
    const cat = window.NCCU_COURSE_CATALOG || {};
    return Object.keys(cat).filter(k => Array.isArray(cat[k]) && cat[k].length > 0).sort().reverse();
  }

  function getCatalogCourses(semId) {
    const cat = window.NCCU_COURSE_CATALOG || {};
    const target = semId || ui.catalogSemester || getAvailableCatalogSemesters()[0];
    return Array.isArray(cat[target]) ? cat[target] : [];
  }

  function resolveCatalogSemester(preferredSem) {
    const avail = getAvailableCatalogSemesters();
    if (!avail.length) return '115-2';
    if (preferredSem && avail.includes(preferredSem)) return preferredSem;
    if (ui.catalogSemester && avail.includes(ui.catalogSemester)) return ui.catalogSemester;
    return avail[0];
  }

  function parseNccuTimeRaw(raw) {
    if (!raw) return [];
    const s = String(raw).replace(/\s+/g, '');
    const regex = /([一二三四五六日])([1-9CDEFGH]+)/g;
    const slots = [];
    let m;
    while ((m = regex.exec(s)) !== null) {
      const day = DAY_CHAR_TO_NUM[m[1]];
      if (!day || day > 5) continue; // timetable displays Mon–Fri
      const chars = m[2].split('').filter(ch => PERIOD_ORDER.includes(ch));
      if (!chars.length) continue;
      // Group contiguous period characters into ranges
      let start = chars[0];
      let prevIdx = PERIOD_ORDER.indexOf(chars[0]);
      for (let i = 1; i < chars.length; i++) {
        const idx = PERIOD_ORDER.indexOf(chars[i]);
        if (idx !== prevIdx + 1) {
          slots.push({ day, start, end: PERIOD_ORDER[prevIdx] });
          start = chars[i];
        }
        prevIdx = idx;
      }
      slots.push({ day, start, end: PERIOD_ORDER[prevIdx] });
    }
    return slots;
  }

  function formatCatalogNote(item) {
    const parts = [];
    if (item.code) parts.push(`代號:${item.code}`);
    if (item.teacher) parts.push(`教師:${item.teacher}`);
    if (item.room) parts.push(`教室:${item.room}`);
    if (item.lang && item.lang !== '中文') parts.push(item.lang);
    if (item.note) parts.push(item.note);
    return parts.join('｜');
  }

  function matchProgramsFromUserCatalogs(courseName, item = null) {
    const programs = [];
    const groups = {};
    const waiveTargets = {};
    const name = String(courseName || item?.name || '').trim();
    const dept = String(item?.dept || '');
    const cleanName = stripCourseNoise(name);
    const stemName = stripCourseSuffix(name);

    // 1) Check every active program the user owns in state.programs against its official requirement catalog
    for (const p of state.programs) {
      if (p.id === 'ge' || p.id === 'pe') continue;
      const cat = getOfficialCatalogForProgram(p);
      if (!cat.length) continue;
      // Exact normalized match first, then clean suffix match (e.g. 普通心理學下 -> 普通心理學)
      let hit = cat.find(c => stripCourseNoise(c.name) === cleanName);
      if (!hit && stemName.length >= 2) {
        hit = cat.find(c => {
          const cs = stripCourseSuffix(c.name);
          return cs.length >= 2 && cs === stemName;
        });
      }
      if (hit) {
        programs.push(p.id);
        groups[p.id] = hit.group || getProgramGroups(p.id)[0];
        waiveTargets[p.id] = hit.name;
      }
    }

    // 2) General Education (通識) & PE (體育)
    if (
      item?.isCoreGe ||
      dept.includes('通識') ||
      name.includes('通識') ||
      name.includes('大學日文') ||
      name.includes('大學外文') ||
      name.includes('大學英文') ||
      name.includes('大學國文')
    ) {
      if (!programs.includes('ge')) {
        programs.push('ge');
        if (name.includes('中文') || name.includes('國文')) groups.ge = '中文';
        else if (name.includes('日文') || name.includes('英文') || name.includes('外文')) groups.ge = '外文';
        else if (name.includes('人文')) groups.ge = '人文';
        else if (name.includes('社會')) groups.ge = '社會';
        else if (name.includes('自然')) groups.ge = '自然';
        else if (name.includes('資訊')) groups.ge = '資訊';
        else groups.ge = '人文';
      }
    }
    if (dept.includes('體育') || name.includes('體育')) {
      if (!programs.includes('pe')) {
        programs.push('pe');
        groups.pe = '體育';
      }
    }

    return { programs, groups, waiveTargets };
  }

  function guessProgramsFromCatalog(item) {
    return matchProgramsFromUserCatalogs(item?.name || '', item);
  }

  function applyProgramMatchesToModal(matched, overwrite = false) {
    if (!matched || !matched.programs.length) return 0;
    if (overwrite) {
      document.querySelectorAll('#course-programs-editor input[name="prog"]').forEach(cb => { cb.checked = false; });
    }
    let count = 0;
    for (const pid of matched.programs) {
      const cb = document.querySelector(`#course-programs-editor input[name="prog"][value="${pid}"]`);
      if (cb) {
        cb.checked = true;
        count++;
      }
      const sel = document.querySelector(`#course-programs-editor select[name="grp-${pid}"]`);
      if (sel && matched.groups[pid]) {
        const hasOpt = Array.from(sel.options).some(o => o.value === matched.groups[pid]);
        if (hasOpt) sel.value = matched.groups[pid];
      }
    }
    return count;
  }

  function buildOccupiedSlotSet(semId) {
    const occupied = new Set();
    const list = state.courses.filter(c => c.semester === semId);
    for (const c of list) {
      for (const s of expandCourseSlots(c)) {
        occupied.add(`${s.day}-${s.period}`);
      }
    }
    return occupied;
  }

  function catalogItemConflicts(item, occupiedSet) {
    const slots = parseNccuTimeRaw(item.timeRaw);
    for (const sl of slots) {
      const startIdx = PERIOD_ORDER.indexOf(sl.start);
      const endIdx = PERIOD_ORDER.indexOf(sl.end || sl.start);
      if (startIdx === -1 || endIdx === -1) continue;
      for (let i = Math.min(startIdx, endIdx); i <= Math.max(startIdx, endIdx); i++) {
        if (occupiedSet.has(`${sl.day}-${PERIOD_ORDER[i]}`)) return true;
      }
    }
    return false;
  }

  function applyCatalogItemToModal(item) {
    document.getElementById('course-code').value = item.code || '';
    document.getElementById('course-name').value = item.name;
    document.getElementById('course-credits').value = item.credits;
    document.getElementById('course-note').value = formatCatalogNote(item);

    const slotsContainer = document.getElementById('course-timeslots-editor');
    slotsContainer.innerHTML = '';
    const parsedSlots = parseNccuTimeRaw(item.timeRaw);
    parsedSlots.forEach(s => appendTimeSlotRow(s));

    // Auto-check matching programs from user's active requirement catalogs when none are checked yet
    const anyChecked = document.querySelectorAll('#course-programs-editor input[name="prog"]:checked').length > 0;
    if (!anyChecked) {
      applyProgramMatchesToModal(guessProgramsFromCatalog(item), false);
    }

    document.getElementById('course-catalog-lookup').value = '';
    document.getElementById('course-catalog-results').classList.add('hidden');
    document.getElementById('auto-fill-picker').classList.add('hidden');
    showToast(`已帶入「${item.name}」（${item.teacher || '未填教師'} / ${item.timeRaw || '未排時間'}）`);
  }

  function stripCourseNoise(name) {
    return String(name || '')
      .replace(/體育\[[^\]]*\][—\-]*/g, '')
      .replace(/[（()）\[\]「」：:・\-\s—]/g, '')
      .toLowerCase();
  }

  function stripCourseSuffix(name) {
    return stripCourseNoise(name).replace(/[上下一二三四甲乙丙]$/g, '').replace(/學$/, '');
  }

  function findMatchingCatalogCourses(rawName, preferredSem) {
    const query = stripCourseNoise(rawName);
    const queryStem = stripCourseSuffix(rawName);
    if (!query) return { semId: resolveCatalogSemester(preferredSem), matches: [] };

    const avail = getAvailableCatalogSemesters();
    const order = preferredSem && avail.includes(preferredSem)
      ? [preferredSem]
      : avail;

    const searchInSem = (semId) => {
      const list = getCatalogCourses(semId);
      // Tier 1: exact normalized match
      const exact = list.filter(item => stripCourseNoise(item.name) === query);
      if (exact.length) return exact;

      // Tier 2: stem/contains match (e.g. 初級會計學（二） <-> 初級會計二, 生活中的律動 <-> 生活律動)
      const stem = list.filter(item => {
        const nm = stripCourseNoise(item.name);
        const nmStem = stripCourseSuffix(item.name);
        if (nm.includes(query) || query.includes(nm)) return true;
        if (queryStem.length >= 2 && (nmStem === queryStem || nmStem.includes(queryStem) || queryStem.includes(nmStem))) {
          return true;
        }
        return false;
      });
      if (stem.length) return stem;

      // Tier 3: all 2-char bigrams overlap (at least 60% of query chars matched)
      if (query.length >= 3) {
        const qBigrams = new Set();
        for (let i = 0; i < query.length - 1; i++) qBigrams.add(query.slice(i, i + 2));
        const scored = list.map(item => {
          const nm = stripCourseNoise(item.name);
          let hit = 0;
          qBigrams.forEach(bg => { if (nm.includes(bg)) hit++; });
          return { item, score: hit / qBigrams.size };
        }).filter(x => x.score >= 0.5).sort((a, b) => b.score - a.score);
        if (scored.length) return scored.map(x => x.item);
      }

      return [];
    };

    for (const semId of order) {
      const matches = searchInSem(semId);
      if (matches.length) return { semId, matches };
    }

    // Fallback: search other available catalogs if preferred semester had no hits
    if (preferredSem && avail.includes(preferredSem)) {
      for (const semId of avail.filter(s => s !== preferredSem)) {
        const matches = searchInSem(semId);
        if (matches.length) return { semId, matches, isFallback: true };
      }
    }

    return { semId: resolveCatalogSemester(preferredSem), matches: [] };
  }

  function findCatalogByCode(rawCode, preferredSem) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) return null;
    const avail = getAvailableCatalogSemesters();
    const order = preferredSem && avail.includes(preferredSem)
      ? [preferredSem, ...avail.filter(s => s !== preferredSem)]
      : avail;
    for (const semId of order) {
      const hit = getCatalogCourses(semId).find(c => String(c.code || '').toUpperCase() === code);
      if (hit) return hit;
    }
    return null;
  }

  function addCoursesByCodes(rawInput, targetSemester) {
    const codes = String(rawInput || '')
      .split(/[\s,，;；]+/)
      .map(s => s.trim())
      .filter(Boolean);
    if (!codes.length) {
      showToast('請輸入課程代碼（例：306015001）');
      return;
    }

    ui.undoSnapshot = deepClone(state);
    let added = 0;
    let updated = 0;
    const missing = [];

    for (const rawCode of codes) {
      const item = findCatalogByCode(rawCode, targetSemester);
      if (!item) {
        missing.push(rawCode);
        continue;
      }
      const normItemName = normalizeCourseName(item.name);
      const existing = state.courses.find(c =>
        c.semester === targetSemester &&
        (
          (c.courseCode && c.courseCode.toUpperCase() === item.code.toUpperCase()) ||
          normalizeCourseName(c.name) === normItemName
        )
      );
      if (existing) {
        existing.courseCode = item.code;
        existing.credits = item.credits;
        existing.timeSlots = parseNccuTimeRaw(item.timeRaw);
        if (!existing.note || !existing.note.includes(item.code)) {
          existing.note = formatCatalogNote(item);
        }
        updated++;
      } else {
        const guessed = guessProgramsFromCatalog(item);
        state.courses.push({
          id: uid('c'),
          courseCode: item.code,
          name: item.name,
          credits: item.credits,
          semester: targetSemester,
          programs: guessed.programs,
          groups: guessed.groups,
          status: 'planned',
          score: '',
          timeSlots: parseNccuTimeRaw(item.timeRaw),
          note: formatCatalogNote(item)
        });
        added++;
      }
    }

    if (added || updated) {
      saveState();
      renderAll();
    }

    const parts = [];
    if (added) parts.push(`新增 ${added} 門`);
    if (updated) parts.push(`更新 ${updated} 門`);
    if (missing.length) parts.push(`查無代碼：${missing.join(', ')}`);
    showToast(parts.join('，') || '沒有變更', added > 0 || updated > 0);
  }

  /* ---------------- NCCU iNCCU「課業學習」JSON Importer ---------------- */
  function normalizeCourseName(name) {
    return String(name || '')
      .replace(/體育\[[^\]]*\][—\-]*/g, '')
      .replace(/[（()）\s\-—:：一二三四]/g, '')
      .toLowerCase();
  }

  function extractInccuLearning(parsed) {
    if (Array.isArray(parsed) && parsed[0] && parsed[0]['課業學習']) {
      return parsed[0]['課業學習'];
    }
    if (parsed && parsed['課業學習']) return parsed['課業學習'];
    if (parsed && Array.isArray(parsed.gradeRecordList)) return parsed;
    return null;
  }

  function formatYearSem(aySem, fallbackYear, fallbackSem) {
    const s = String(aySem || '').trim();
    if (/^\d{3}[12]$/.test(s)) return `${s.slice(0, 3)}-${s.slice(3)}`;
    if (fallbackYear && fallbackSem) return `${fallbackYear}-${fallbackSem}`;
    return 'unscheduled';
  }

  function guessSemesterLabel(semId) {
    const existing = state.semesters.find(s => s.id === semId);
    if (existing) return existing.label;
    return semId;
  }

  function guessProgramsFromInccuRecord(rec) {
    const programs = [];
    const groups = {};
    const remark = String(rec.remark || '');
    const name = String(rec.courseName || '');
    const cleanName = stripCourseNoise(name);
    const stemName = stripCourseSuffix(name);

    // 1) General Education & PE
    if (remark.includes('自然通')) { programs.push('ge'); groups.ge = '自然'; }
    else if (remark.includes('社會通')) { programs.push('ge'); groups.ge = '社會'; }
    else if (remark.includes('人文通')) { programs.push('ge'); groups.ge = '人文'; }
    else if (remark.includes('資訊通')) { programs.push('ge'); groups.ge = '資訊'; }
    else if (remark.includes('中文通')) { programs.push('ge'); groups.ge = '中文'; }
    else if (remark.includes('外文通') || name.includes('大學外文')) { programs.push('ge'); groups.ge = '外文'; }

    if (name.includes('體育')) {
      programs.push('pe');
      groups.pe = '體育';
    }

    // 2) Dynamically match against all active programs in state.programs (major / double / minor / credit programs)
    for (const p of state.programs) {
      if (p.id === 'ge' || p.id === 'pe') continue;
      const cat = getOfficialCatalogForProgram(p);
      const hit = cat.find(item => {
        const cn = stripCourseNoise(item.name);
        return cn === cleanName || (cn.length >= 3 && stemName.length >= 3 && stripCourseSuffix(item.name) === stemName);
      });
      if (hit && !programs.includes(p.id)) {
        programs.push(p.id);
        groups[p.id] = hit.group || getProgramGroups(p.id)[0];
      }
    }

    return { programs, groups };
  }

  function autoSetupProgramsFromAboutMe(aboutMe) {
    if (!aboutMe) return 0;
    const palette = ['#0284c7', '#65a30d', '#dc2626', '#d97706', '#7c3aed', '#0d9488', '#db2777'];
    let colorIdx = state.programs.filter(p => p.id !== 'ge' && p.id !== 'pe').length;
    let created = 0;

    const cleanDeptLabel = (raw) => String(raw || '').replace(/[（(][^）)]*[）)]/g, '').trim();
    const alreadyHas = (rawName, roleHint) => {
      const key = normalizeDeptKey(cleanDeptLabel(rawName));
      if (!key) return true;
      return state.programs.some(p => {
        const pk = normalizeDeptKey(cleanDeptLabel(p.name));
        const sk = normalizeDeptKey(p.shortName);
        if (pk.includes(key) || key.includes(pk) || (sk && key.includes(sk))) {
          return !roleHint || p.name.includes(roleHint) || p.id === 'mis' || p.id === 'psy' || p.id === 'neuro' || p.id === 'ai';
        }
        return false;
      });
    };

    const insertProgram = (prog) => {
      const peIdx = state.programs.findIndex(p => p.id === 'pe');
      if (peIdx >= 0) state.programs.splice(peIdx, 0, prog);
      else state.programs.push(prog);
      created++;
    };

    const addFromDeptDb = (rawName, roleLabel, isMinor) => {
      const cleaned = cleanDeptLabel(rawName);
      if (!cleaned || alreadyHas(cleaned, roleLabel)) return;
      const key = normalizeDeptKey(cleaned);
      const dbList = isMinor
        ? (window.NCCU_ALL_MINORS_115?.departments || [])
        : (window.NCCU_ALL_REQUIRED_115?.departments || []);
      const deptData = dbList.find(d => normalizeDeptKey(d.department) === key) ||
        dbList.find(d => normalizeDeptKey(d.department).includes(key) || key.includes(normalizeDeptKey(d.department)));

      const accent = palette[colorIdx++ % palette.length];
      const shortName = cleaned.replace(/學系|學士學位學程|學分學程|學程|系/g, '').slice(0, 4) || cleaned.slice(0, 3);
      const targetCredits = deptData
        ? Number((isMinor ? deptData.totalCredits : deptData.requiredCredits) || (isMinor ? 28 : 50))
        : (isMinor ? 28 : 50);

      const customCatalog = deptData
        ? (deptData.courses || []).map(c => ({
            name: c.name,
            credits: c.credits,
            group: c.type || '必修',
            recommended: isMinor ? '隨系附修' : ((c.recommended || []).join('、') || '彈性'),
            note: [
              c.recognition,
              c.requiredCode ? `代碼 ${c.requiredCode}` : '',
              c.equivalentCourses ? `可替代：${c.equivalentCourses}` : '',
              c.prerequisites ? `先修：${c.prerequisites}` : '',
              c.note
            ].filter(Boolean).join('・')
          }))
        : null;

      const customGroups = customCatalog
        ? [...new Set(customCatalog.map(c => c.group).filter(Boolean))]
        : ['必修', '群修', '選修'];

      insertProgram({
        id: uid('prog'),
        name: `${deptData ? deptData.department : cleaned}（${roleLabel}）`,
        shortName,
        color: accent,
        accent,
        softBg: hexToSoftBg(accent),
        targetCredits,
        targetType: 'credits',
        description: deptData
          ? `${deptData.college}・${deptData.applicableYear || ''}${deptData.officePhone ? `・電話 ${deptData.officePhone}` : ''}`
          : `${roleLabel}・目標 ${targetCredits} 學分`,
        rules: [{ label: '總學分', type: 'credits', target: targetCredits }],
        customGroups,
        customCatalog,
        deptKeyword: key
      });
    };

    // 1) Major -> set in Profile (replaces existing major instead of duplicating)
    if (aboutMe.registerMajor) {
      setProfileMajor(aboutMe.registerMajor);
      created++;
    }
    if (aboutMe.chineseName && !state.settings.profileName) {
      state.settings.profileName = aboutMe.chineseName;
    }
    // 2) Double Major
    const dm = aboutMe.registerDoubleMajor || aboutMe.doubleMajor;
    if (dm) addFromDeptDb(dm, '雙主修', false);
    // 3) Minors
    const minorCandidates = [aboutMe.registerMinor, aboutMe.minor1, aboutMe.minor2].filter(Boolean);
    const seenMinors = new Set();
    for (const m of minorCandidates) {
      const k = normalizeDeptKey(cleanDeptLabel(m));
      if (!k || seenMinors.has(k)) continue;
      seenMinors.add(k);
      addFromDeptDb(m, '輔系', true);
    }
    // 4) Other Credit Programs (e.g. 大腦科學學分學程)
    const otherList = Array.isArray(aboutMe.registerOtherProgramList) ? aboutMe.registerOtherProgramList : [];
    for (const item of otherList) {
      const progName = cleanDeptLabel(item?.program || '');
      if (!progName || alreadyHas(progName, '')) continue;
      const isNeuro = progName.includes('大腦科學') || progName.includes('神經科學');
      const isAi = progName.includes('人工智慧應用');
      const accent = isNeuro ? '#ef4444' : isAi ? '#f59e0b' : palette[colorIdx++ % palette.length];
      const builtInId = isNeuro ? 'neuro' : isAi ? 'ai' : uid('cp');
      const targetCredits = isNeuro ? 17 : isAi ? 42 : 18;
      insertProgram({
        id: builtInId,
        name: progName,
        shortName: isNeuro ? '腦科' : isAi ? '人智應' : progName.replace(/學分學程|學程/g, '').slice(0, 4),
        color: accent,
        accent,
        softBg: hexToSoftBg(accent),
        targetCredits,
        targetType: 'credits',
        description: `學分學程・結業門檻 ${targetCredits} 學分`,
        rules: [{ label: '總學分', type: 'credits', target: targetCredits }],
        customGroups: isNeuro ? ['必', '群A', '群B', '選'] : isAi ? ['必', '群A', '群B', '群C', '群D'] : ['必修', '群修', '選修'],
        customCatalog: null,
        deptKeyword: ''
      });
    }

    return created;
  }

  function importInccuLearningJson(learning) {
    ui.undoSnapshot = deepClone(state);
    let updated = 0;
    let added = 0;

    // Auto-setup major / double major / minor / credit programs from aboutMe
    const autoCreatedProgs = autoSetupProgramsFromAboutMe(learning.aboutMe);

    // Save meta summary (GPA, rank, credits)
    if (learning.totalAverageScore) {
      const t = learning.totalAverageScore;
      state.inccuMeta = {
        averageScore: t.averageScore || '',
        rankingDepartment: t.rankingDepartment || '',
        rankingClass: t.rankingClass || '',
        departmentRankPercentage: t.departmentRankPercentage || '',
        totalCredits: t.totalCredits || ''
      };
    }

    // Update graduation target if present
    const gradCredit = Number(learning.coursePlan?.graduationCredit);
    if (gradCredit > 0) {
      state.settings.graduationTarget = gradCredit;
    }

    const groups = Array.isArray(learning.gradeRecordList) ? learning.gradeRecordList : [];
    for (const yrGroup of groups) {
      const recs = Array.isArray(yrGroup.GradeRecords) ? yrGroup.GradeRecords : [];
      for (const rec of recs) {
        const semId = formatYearSem(rec.academicYearSemester, rec.academicYear, rec.semester);
        if (semId !== 'unscheduled' && !state.semesters.some(s => s.id === semId)) {
          state.semesters.push({ id: semId, label: guessSemesterLabel(semId), year: semId, note: '' });
          state.semesters.sort((a, b) => a.id.localeCompare(b.id));
        }

        const code = String(rec.courseCode || '').trim();
        const name = String(rec.courseName || '').trim();
        const credits = Number(rec.credit || 0);
        const score = String(rec.score || '').trim();
        const isPendingScore = !score || score.includes('未到') || score.includes('無成績');
        const status = 'completed';

        const normRecName = normalizeCourseName(name);
        // Match existing course in the same semester: 1) by courseCode, 2) by normalized name
        let existing = code ? state.courses.find(c => c.courseCode && c.courseCode.toUpperCase() === code.toUpperCase()) : null;
        if (!existing) {
          existing = state.courses.find(c => {
            if (c.semester !== semId) return false;
            const cn = normalizeCourseName(c.name);
            return cn && normRecName && (cn === normRecName || cn.includes(normRecName) || normRecName.includes(cn));
          });
        }

        if (existing) {
          existing.courseCode = code || existing.courseCode || '';
          existing.credits = credits || existing.credits;
          existing.score = isPendingScore ? '成績未到' : score;
          existing.status = status;
          updated++;
        } else {
          const guessed = guessProgramsFromInccuRecord(rec);
          const catalogHit = findCatalogByCode(code, semId);
          state.courses.push({
            id: uid('c'),
            courseCode: code,
            name: name.replace(/^體育\[[^\]]*\]—/, ''),
            credits,
            semester: semId,
            programs: guessed.programs,
            groups: guessed.groups,
            status,
            score: isPendingScore ? '成績未到' : score,
            timeSlots: catalogHit ? parseNccuTimeRaw(catalogHit.timeRaw) : [],
            note: rec.remark ? `校務匯入｜${rec.remark}` : '校務匯入'
          });
          added++;
        }
      }
    }

    saveState();
    renderAll();
    const progNote = autoCreatedProgs > 0 ? `自動帶入 ${autoCreatedProgs} 個主修／雙輔／學程，` : '';
    const gpaNote = state.inccuMeta?.averageScore ? `（平均 ${state.inccuMeta.averageScore}，系排 ${state.inccuMeta.rankingDepartment}）` : '';
    showToast(`已匯入全人資料：${progNote}更新 ${updated} 門、新增 ${added} 門${gpaNote}`, true);
  }

  /* ---------------- Match Catalog Course Against Program Requirements ---------------- */
  const REQUIREMENT_NAME_INDEX = (() => {
    // Build a lookup of normalized course names -> [{ program, group }] from both DEFAULT_COURSES & REQUIREMENT_CATALOG
    const map = [];
    const seen = new Set();
    const addEntry = (name, program, group) => {
      const clean = stripCourseNoise(name);
      if (!clean || clean.includes('待定') || clean.includes('選修') || clean.includes('群修') || clean.includes('必修') || clean === '體育') return;
      const key = `${program}|${group}|${clean}`;
      if (seen.has(key)) return;
      seen.add(key);
      map.push({ clean, stem: stripCourseSuffix(name), program, group: group || '' });
    };
    for (const cat of DATA.REQUIREMENT_CATALOG || []) {
      addEntry(cat.name, cat.program, cat.group);
    }
    for (const c of DATA.DEFAULT_COURSES || []) {
      for (const pid of (c.programs || [])) {
        addEntry(c.name, pid, c.groups?.[pid] || '');
      }
    }
    return map;
  })();

  function getCatalogProgramMatches(item) {
    const hits = [];
    const seenProg = new Set();
    const pushHit = (program, group) => {
      if (seenProg.has(program)) return;
      seenProg.add(program);
      hits.push({ program, group: group || '' });
    };

    const dept = item.dept || '';
    const nm = stripCourseNoise(item.name);

    // Exact normalized name match against 必修科目表 (no loose fuzzy matching)
    for (const entry of REQUIREMENT_NAME_INDEX) {
      if (nm === entry.clean) {
        pushHit(entry.program, entry.group);
      }
    }

    // Also match any user-added custom program's official catalog
    for (const p of state.programs) {
      if (Array.isArray(p.customCatalog)) {
        const hit = p.customCatalog.find(c => stripCourseNoise(c.name) === nm);
        if (hit) pushHit(p.id, hit.group || '必修');
      }
      if (p.deptKeyword && dept.includes(p.deptKeyword)) {
        pushHit(p.id, item.type === '必' ? '必修' : '系開');
      }
    }

    // Department / attribute match
    if (item.isCoreGe || dept.includes('通識')) {
      pushHit('ge', item.isCoreGe ? '核通' : '通識');
    }
    if (dept.includes('體育') || (item.name || '').includes('體育')) {
      pushHit('pe', '體育');
    }
    if (dept.includes('資管')) {
      pushHit('mis', item.type === '必' ? '必修' : '系開');
    }
    if (dept.includes('心理')) {
      pushHit('psy', item.type === '必' ? '必修' : '系開');
    }
    if (dept.includes('神經')) {
      pushHit('neuro', '學程');
    }

    return hits;
  }

  const NCCU_UNIT_PREFIXES = [
    ['AI學程', 'AI學程'], ['人智', 'AI學程'], ['人工智慧應用', 'AI學程'],
    ['創國', '創新國際學院'], ['傳院', '傳播學院'], ['通識', '通識教育中心'],
    ['體育', '體育室'], ['外文中心', '外文中心'], ['師資培', '師資培育中心'],
    ['神科', '神經科學研究所'], ['電物', '電子物理學士學位學程'],
    ['資院', '資訊學院'], ['商院', '商學院'], ['社科院', '社會科學學院'],
    ['地土', '地政學系'], ['地政', '地政學系'],
    ['東南', '東南亞語言與文化學士學位學程'],
    ['阿文', '阿拉伯語文學系'], ['英文', '英國語文學系'], ['日文', '日本語文學系'],
    ['韓文', '韓國語文學系'], ['俄文', '斯拉夫語文學系'], ['斯語', '斯拉夫語文學系'],
    ['土文', '土耳其語文學系'], ['歐文', '歐洲語文學系'], ['歐語', '歐洲語文學系'],
    ['風管', '風險管理與保險學系'], ['財管', '財務管理學系'], ['企管', '企業管理學系'],
    ['國貿', '國際經營與貿易學系'], ['會計', '會計學系'], ['金融', '金融學系'],
    ['統計', '統計學系'], ['資管', '資訊管理學系'], ['資工', '資訊工程學系'], ['資科', '資訊工程學系'],
    ['資訊系', '資訊工程學系'], ['資訊一', '資訊工程學系'], ['資訊二', '資訊工程學系'], ['資訊三', '資訊工程學系'], ['資訊四', '資訊工程學系'],
    ['應數', '應用數學系'], ['心理', '心理學系'], ['法律', '法律學系'],
    ['財政', '財政學系'], ['政治', '政治學系'], ['公行', '公共行政學系'],
    ['外交', '外交學系'], ['民族', '民族學系'], ['社會', '社會學系'],
    ['經濟', '經濟學系'], ['中文', '中國文學系'], ['歷史', '歷史學系'],
    ['哲學', '哲學系'], ['教育', '教育學系'], ['新聞', '新聞學系'],
    ['廣告', '廣告學系'], ['廣電', '廣播電視學系']
  ];

  function normalizeCatalogUnit(rawDept) {
    const d = String(rawDept || '').trim();
    if (!d) return '';
    for (const [prefix, unit] of NCCU_UNIT_PREFIXES) {
      if (d.includes(prefix)) return unit;
    }

    // Take only the FIRST segment before any year/class marker (prevents "阿文阿文阿文")
    const first = d.split(/[\s/／,，、]/)[0].split(/[一二三四五六甲乙丙丁]/)[0].trim();
    const majors = window.NCCU_ALL_REQUIRED_115?.departments || [];
    for (const m of majors) {
      const k = normalizeDeptKey(m.department);
      if (k && first && (first === k || first === `${k}系` || first === m.department)) {
        return m.department.includes('人工智慧應用') ? 'AI學程' : m.department;
      }
    }
    return first || d;
  }

  function classifyCatalogItemCollege(item) {
    const dept = String(item.dept || '').trim();
    const name = String(item.name || '');
    if (dept.includes('體育') || dept.includes('軍訓') || dept.includes('國防') || name.includes('體育')) {
      return '體育／全民國防';
    }
    if (item.isCoreGe || dept.includes('通識') || dept.includes('外文中心') || dept.includes('中文') && dept.includes('通') || dept.includes('書院') || dept.includes('學士班') && !dept.includes('學程')) {
      if (item.isCoreGe || dept.includes('通識') || dept.includes('外文中心') || dept.includes('書院')) {
        return '整開／通識／校級選修';
      }
    }
    // Match against our 12-college 50-dept index
    const majors = window.NCCU_ALL_REQUIRED_115?.departments || [];
    const shortDept = dept.replace(/[一二三四甲乙丙丁碩博專班組]+$/g, '').replace(/系$/, '');
    for (const d of majors) {
      const k = normalizeDeptKey(d.department);
      if (k && (dept.includes(k) || (shortDept.length >= 2 && k.includes(shortDept)))) {
        return d.college;
      }
    }
    if (dept.includes('商院') || dept.includes('企管') || dept.includes('國貿') || dept.includes('會計') || dept.includes('金融') || dept.includes('財管') || dept.includes('風管') || dept.includes('統計') || dept.includes('資管')) return '商學院';
    if (dept.includes('AI') || dept.includes('資科') || dept.includes('資訊') || dept.includes('資院') || dept.includes('數位')) return '資訊學院';
    if (dept.includes('心理') || dept.includes('應數') || dept.includes('神科') || dept.includes('電物')) return '理學院';
    if (dept.includes('法律') || dept.includes('法學院')) return '法學院';
    if (dept.includes('傳院') || dept.includes('新聞') || dept.includes('廣告') || dept.includes('廣電')) return '傳播學院';
    if (dept.includes('創國')) return '創新國際學院';
    return '整開／通識／校級選修';
  }

  /* ---------------- View 4: Multi-semester Course Catalog Search ---------------- */
  function renderCatalogView() {
    const avail = getAvailableCatalogSemesters();
    if (!avail.includes(ui.catalogSemester) && avail.length) {
      ui.catalogSemester = avail[0];
    }
    const semSelect = document.getElementById('catalog-semester-select');
    if (semSelect) {
      const optsHtml = avail.map(sid => {
        const label = sid.endsWith('-1') ? `${sid} 上學期` : sid.endsWith('-2') ? `${sid} 下學期` : sid;
        return `<option value="${sid}" ${sid === ui.catalogSemester ? 'selected' : ''}>${label}（${getCatalogCourses(sid).length} 門）</option>`;
      }).join('');
      if (semSelect.innerHTML !== optsHtml) semSelect.innerHTML = optsHtml;
    }

    const activeSem = ui.catalogSemester;
    const all = getCatalogCourses(activeSem);

    // 1) Populate College / Category dropdown
    const collegeSel = document.getElementById('catalog-college-filter');
    const collegeOrder = [
      '整開／通識／校級選修', '體育／全民國防',
      '文學院', '社會科學學院', '商學院', '傳播學院', '外國語文學院',
      '法學院', '理學院', '國際事務學院', '教育學院', '創新國際學院', '資訊學院', 'X實驗學院'
    ];
    if (collegeSel) {
      const colHtml = `<option value="">全部學院／分類</option>` +
        collegeOrder.map(c => `<option value="${escapeHtml(c)}" ${ui.catalogCollege === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
      if (collegeSel.innerHTML !== colHtml) collegeSel.innerHTML = colHtml;
    }

    // 2) Dynamically populate program filter from state.programs
    const progFilterSel = document.getElementById('catalog-program-filter');
    if (progFilterSel) {
      const progOptsHtml = `<option value="">我的學程／要求</option><option value="any_req" ${ui.catalogProgram === 'any_req' ? 'selected' : ''}>★ 所有學程要求課</option>` +
        state.programs.map(p => `<option value="${escapeHtml(p.id)}" ${ui.catalogProgram === p.id ? 'selected' : ''}>${escapeHtml(p.shortName)}（${escapeHtml(p.name)}）</option>`).join('');
      if (progFilterSel.innerHTML !== progOptsHtml) progFilterSel.innerHTML = progOptsHtml;
    }

    // 3) Populate department filter cascaded by College + Level (1 clean entry per department)
    const deptSelect = document.getElementById('catalog-dept-filter');
    if (deptSelect) {
      const counts = new Map();
      for (const item of all) {
        if (ui.catalogLevel && !item.levels.includes(ui.catalogLevel)) continue;
        if (ui.catalogCollege && classifyCatalogItemCollege(item) !== ui.catalogCollege) continue;
        const unit = normalizeCatalogUnit(item.dept);
        if (!unit) continue;
        counts.set(unit, (counts.get(unit) || 0) + 1);
      }
      const sortedDepts = Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'zh-Hant'));
      if (ui.catalogDept && !counts.has(ui.catalogDept)) {
        ui.catalogDept = '';
      }
      const deptHtml = `<option value="">全部開課單位 (${sortedDepts.length})</option>` + sortedDepts.map(
        ([d, n]) => `<option value="${escapeHtml(d)}" ${ui.catalogDept === d ? 'selected' : ''}>${escapeHtml(d)} (${n})</option>`
      ).join('');
      if (deptSelect.innerHTML !== deptHtml) deptSelect.innerHTML = deptHtml;
    }

    const q = ui.catalogSearch.toLowerCase();
    const occupied = buildOccupiedSlotSet(activeSem);
    const semCourses = state.courses.filter(c => c.semester === activeSem);

    let filtered = all.filter(item => {
      if (ui.catalogLevel && !item.levels.includes(ui.catalogLevel)) return false;
      if (ui.catalogCollege && classifyCatalogItemCollege(item) !== ui.catalogCollege) return false;
      if (ui.catalogCoreOnly && !item.isCoreGe) return false;
      if (ui.catalogLangs.length) {
        const lang = item.lang || '';
        const isZh = lang.includes('中');
        const isEn = lang.includes('英');
        const ok = ui.catalogLangs.some(l => (l === 'zh' && isZh) || (l === 'en' && isEn) || (l === 'other' && !isZh && !isEn));
        if (!ok) return false;
      }
      if (ui.catalogDays.length && !ui.catalogDays.some(d => (item.timeRaw || '').includes(d))) return false;
      if (ui.catalogSlots.length) {
        const raw = item.timeRaw || '';
        const matchSlot = ui.catalogSlots.some(sl => {
          if (sl === 'morning') return /[1234]/.test(raw);
          if (sl === 'noon') return /[CD]/.test(raw);
          if (sl === 'afternoon') return /[5678]/.test(raw);
          if (sl === 'evening') return /[EFGH]/.test(raw);
          return false;
        });
        if (!matchSlot) return false;
      }
      if (ui.catalogDept && normalizeCatalogUnit(item.dept) !== ui.catalogDept) return false;
      if (ui.catalogProgram) {
        const matches = getCatalogProgramMatches(item);
        if (ui.catalogProgram === 'any_req') {
          if (!matches.length) return false;
        } else {
          if (!matches.some(m => m.program === ui.catalogProgram)) return false;
        }
      }
      if (q) {
        const hay = ui.catalogSearchScope === 'name'
          ? `${item.name} ${item.enName}`.toLowerCase()
          : `${item.code} ${item.name} ${item.enName} ${item.teacher} ${item.dept} ${item.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (ui.catalogHideConflict && catalogItemConflicts(item, occupied)) return false;
      return true;
    });

    document.getElementById('catalog-count-label').textContent = `符合 ${filtered.length} / 共 ${all.length} 門（${activeSem}）`;

    const visible = filtered.slice(0, ui.catalogLimit);
    const tbody = document.getElementById('catalog-tbody');
    tbody.innerHTML = visible.map(item => {
      const isConflict = catalogItemConflicts(item, occupied);
      const exactMatch = semCourses.find(c =>
        (c.courseCode && c.courseCode === item.code) || (c.note && c.note.includes(item.code))
      );
      const nameMatch = !exactMatch && semCourses.find(c =>
        c.name.replace(/[（()）\s]/g, '').includes(item.name.replace(/[（()）\s]/g, '')) ||
        item.name.replace(/[（()）\s]/g, '').includes(c.name.replace(/[（()）\s]/g, ''))
      );
      const progTags = getCatalogProgramMatches(item).map(m => {
        const p = getProgram(m.program);
        if (!p) return '';
        return `<span class="prog-tag" style="background:${p.softBg};color:${p.color};margin-left:4px">${escapeHtml(p.shortName)}${m.group ? `·${escapeHtml(m.group)}` : ''}</span>`;
      }).join('');

      let actionHtml = '';
      if (exactMatch) {
        actionHtml = `<span class="cat-badge added" style="margin:0 4px 0 0">已排入</span><button type="button" class="btn-link" data-edit-existing="${exactMatch.id}">編輯</button>`;
      } else {
        actionHtml = `${isConflict ? '<span class="cat-badge conflict" style="margin:0 4px 0 0">衝堂</span>' : ''}<button type="button" class="btn-link" data-add-cat-code="${escapeHtml(item.code)}">+ 加入</button>`;
        if (nameMatch) {
          actionHtml += `<div style="margin-top:2px"><button type="button" class="btn-link" style="color:#0369a1" data-fill-existing="${nameMatch.id}" data-fill-code="${escapeHtml(item.code)}">帶入「${escapeHtml(nameMatch.name)}」</button></div>`;
        }
      }

      return `
        <tr class="${!exactMatch && isConflict ? 'is-conflict' : ''}">
          <td><code>${escapeHtml(item.code)}</code></td>
          <td>
            <strong>${escapeHtml(item.name)}</strong>
            ${item.isCoreGe ? '<span class="cat-badge core">核通</span>' : ''}
            ${item.lang.includes('英') ? '<span class="cat-badge eng">英</span>' : ''}
            ${progTags}
          </td>
          <td>${escapeHtml(item.teacher || '—')}</td>
          <td>${item.credits}</td>
          <td>
            <strong>${escapeHtml(item.timeRaw || '未定')}</strong>
            <div style="font-size:11px;color:var(--text-muted)">${escapeHtml(item.room || '')}</div>
          </td>
          <td style="font-size:11.5px;color:var(--text-muted)">${escapeHtml(item.dept)}<br>${escapeHtml(item.type)}${item.levels ? ` · ${escapeHtml(item.levels)}` : ''}</td>
          <td style="font-size:11px;color:var(--text-muted);max-width:200px">${item.note ? `${escapeHtml(item.note.slice(0, 70))}${item.note.length > 70 ? '…' : ''}` : '—'}</td>
          <td style="white-space:nowrap">${actionHtml}</td>
        </tr>
      `;
    }).join('') || `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:24px">找不到符合條件的 ${escapeHtml(activeSem)} 課程</td></tr>`;

    const moreWrap = document.getElementById('catalog-more-wrap');
    moreWrap.classList.toggle('hidden', filtered.length <= ui.catalogLimit);

    tbody.querySelectorAll('[data-edit-existing]').forEach(btn => {
      btn.addEventListener('click', () => openCourseModal(btn.dataset.editExisting));
    });

    tbody.querySelectorAll('[data-add-cat-code]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = all.find(x => x.code === btn.dataset.addCatCode);
        if (!item) return;
        const guessed = guessProgramsFromCatalog(item);
        const newCourse = {
          id: uid('c'),
          courseCode: item.code,
          name: item.name,
          credits: item.credits,
          semester: activeSem,
          programs: guessed.programs,
          groups: guessed.groups,
          status: 'planned',
          score: '',
          timeSlots: parseNccuTimeRaw(item.timeRaw),
          note: formatCatalogNote(item)
        };
        state.courses.push(newCourse);
        saveState();
        renderAll();
        showToast(`已加入「${item.name}」至 ${activeSem}`);
        openCourseModal(newCourse.id);
      });
    });

    tbody.querySelectorAll('[data-fill-existing]').forEach(btn => {
      btn.addEventListener('click', () => {
        const existing = state.courses.find(c => c.id === btn.dataset.fillExisting);
        const item = all.find(x => x.code === btn.dataset.fillCode);
        if (!existing || !item) return;
        ui.undoSnapshot = deepClone(state);
        existing.courseCode = item.code;
        existing.credits = item.credits;
        existing.timeSlots = parseNccuTimeRaw(item.timeRaw);
        existing.note = formatCatalogNote(item);
        saveState();
        renderAll();
        showToast(`已將「${item.name} (${item.teacher})」時段與資訊帶入「${existing.name}」`, true);
      });
    });
  }

  /* ---------------- Course Modal ---------------- */
  function getOfficialCatalogForProgram(p) {
    if (!p) return [];
    if (Array.isArray(p.customCatalog) && p.customCatalog.length) return p.customCatalog;
    return (DATA.REQUIREMENT_CATALOG || []).filter(cat => cat.program === p.id);
  }

  function buildWaiveTargetOptionsHtml(currentVal = '', preferredProgIds = []) {
    const cur = String(currentVal || '').trim();
    const progs = state.programs.filter(p => p.id !== 'ge' && p.id !== 'pe');
    // Put programs assigned to this course first for faster picking
    const ordered = [
      ...progs.filter(p => preferredProgIds.includes(p.id)),
      ...progs.filter(p => !preferredProgIds.includes(p.id))
    ];

    let foundCur = !cur;
    let groupsHtml = '';
    for (const p of ordered) {
      const items = getOfficialCatalogForProgram(p);
      if (!items.length) continue;
      const seen = new Set();
      const opts = [];
      for (const item of items) {
        if (!item.name || seen.has(item.name)) continue;
        seen.add(item.name);
        if (item.name === cur) foundCur = true;
        opts.push(`<option value="${escapeHtml(item.name)}" ${item.name === cur ? 'selected' : ''}>${escapeHtml(item.name)}${item.group ? `（${escapeHtml(item.group)}）` : ''}</option>`);
      }
      if (opts.length) {
        groupsHtml += `<optgroup label="${escapeHtml(p.shortName)}｜${escapeHtml(p.name)}">${opts.join('')}</optgroup>`;
      }
    }

    const customOpt = !foundCur && cur
      ? `<option value="${escapeHtml(cur)}" selected>${escapeHtml(cur)}（自訂）</option>`
      : '';

    return `<option value="">（無／自動比對課名）</option>${customOpt}${groupsHtml}`;
  }

  function openCourseModal(courseId = null, defaultSemester = null, defaultSlot = null, defaultStatus = 'planned') {
    const modal = document.getElementById('course-modal');
    const isEdit = !!courseId;
    const course = isEdit ? state.courses.find(c => c.id === courseId) : null;

    document.getElementById('course-modal-title').textContent = isEdit ? '編輯課程' : (defaultStatus === 'waived' ? '新增抵免課程' : '新增課程');
    document.getElementById('course-id').value = course ? course.id : '';
    document.getElementById('course-code').value = course ? (course.courseCode || '') : '';
    document.getElementById('course-score').value = course ? (course.score || '') : '';
    document.getElementById('course-name').value = course ? course.name : '';
    document.getElementById('course-credits').value = course ? course.credits : 3;
    document.getElementById('course-status').value = course ? course.status : defaultStatus;
    const waiveSel = document.getElementById('course-waive-target');
    if (waiveSel) {
      waiveSel.innerHTML = buildWaiveTargetOptionsHtml(course ? (course.waiveTarget || '') : '', course ? (course.programs || []) : []);
    }
    document.getElementById('course-note').value = course ? (course.note || '') : '';
    document.getElementById('course-catalog-lookup').value = '';
    document.getElementById('course-catalog-results').classList.add('hidden');
    document.getElementById('auto-fill-picker').classList.add('hidden');
    document.getElementById('btn-delete-course').classList.toggle('hidden', !isEdit);

    // Semester options
    const semSelect = document.getElementById('course-semester');
    semSelect.innerHTML = [
      ...state.semesters.map(s => `<option value="${s.id}">${escapeHtml(s.label)}（${escapeHtml(s.year)}）</option>`),
      `<option value="unscheduled">未排學期（暫存）</option>`
    ].join('');
    semSelect.value = course ? course.semester : (defaultSemester || ui.singleSemester || state.semesters[0].id);

    // Programs checkboxes + group selector
    const progContainer = document.getElementById('course-programs-editor');
    progContainer.innerHTML = state.programs.map(p => {
      const checked = course ? (course.programs || []).includes(p.id) : (ui.programFilter === p.id);
      const grpOptions = getProgramGroups(p.id);
      const currentGrp = course?.groups?.[p.id] || grpOptions[0];
      return `
        <div class="program-check-row">
          <label>
            <input type="checkbox" name="prog" value="${p.id}" ${checked ? 'checked' : ''}>
            <span class="dot" style="background:${p.accent}"></span>
            ${escapeHtml(p.shortName)}
          </label>
          <select name="grp-${p.id}">
            ${grpOptions.map(g => `<option value="${escapeHtml(g)}" ${currentGrp === g ? 'selected' : ''}>${escapeHtml(g)}</option>`).join('')}
          </select>
        </div>
      `;
    }).join('');

    // Time slots
    const slotsContainer = document.getElementById('course-timeslots-editor');
    slotsContainer.innerHTML = '';
    const initialSlots = course?.timeSlots?.length
      ? course.timeSlots
      : (defaultSlot ? [defaultSlot] : []);
    initialSlots.forEach(s => appendTimeSlotRow(s));

    modal.classList.remove('hidden');
    document.getElementById('course-name').focus();
  }

  function appendTimeSlotRow(slot = { day: 1, start: '2', end: '4' }) {
    const container = document.getElementById('course-timeslots-editor');
    const row = document.createElement('div');
    row.className = 'timeslot-row';
    row.innerHTML = `
      <select class="ts-day">
        ${DATA.DAYS.map(d => `<option value="${d.id}" ${Number(slot.day) === d.id ? 'selected' : ''}>星期${d.label}</option>`).join('')}
      </select>
      <select class="ts-start">
        ${DATA.PERIODS.map(p => `<option value="${p.id}" ${String(slot.start) === p.id ? 'selected' : ''}>第 ${p.label} 節 (${p.time})</option>`).join('')}
      </select>
      <span>至</span>
      <select class="ts-end">
        ${DATA.PERIODS.map(p => `<option value="${p.id}" ${String(slot.end || slot.start) === p.id ? 'selected' : ''}>第 ${p.label} 節 (${p.time})</option>`).join('')}
      </select>
      <button type="button" class="timeslot-remove">移除</button>
    `;
    row.querySelector('.timeslot-remove').addEventListener('click', () => row.remove());
    container.appendChild(row);
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  /* ---------------- Settings Modal ---------------- */
  function renderSettingsProgramList() {
    const targetsEl = document.getElementById('settings-program-targets');
    if (!targetsEl) return;
    targetsEl.innerHTML = state.programs.map(p => {
      const locked = p.id === 'ge' || p.id === 'pe' || p.isMajor || p.name.includes('（主修）');
      return `
        <div class="settings-prog-row" data-prog-row="${p.id}">
          <input type="color" class="color-input" data-prog-color="${p.id}" value="${escapeHtml(p.accent || '#2563eb')}" title="顏色">
          <input type="text" data-prog-short="${p.id}" value="${escapeHtml(p.shortName)}" placeholder="簡稱" style="width:76px" required>
          <input type="text" data-prog-name="${p.id}" value="${escapeHtml(p.name)}" placeholder="全稱" style="flex:1;min-width:120px" required>
          <input type="number" min="0" max="200" data-prog-target="${p.id}" value="${p.targetCredits}" style="width:66px;text-align:right" title="${p.targetType === 'courses' ? '門數' : '學分'}">
          <span style="font-size:11px;color:var(--text-muted);width:26px">${p.targetType === 'courses' ? '門' : '學分'}</span>
          ${locked
            ? `<span style="width:36px;text-align:center;font-size:11px;color:var(--text-soft)">預設</span>`
            : `<button type="button" class="timeslot-remove" data-remove-prog="${p.id}" title="移除此學程">移除</button>`}
        </div>
      `;
    }).join('');

    targetsEl.querySelectorAll('[data-remove-prog]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.removeProg;
        const target = getProgram(pid);
        if (!target) return;
        if (!confirm(`確定要移除「${target.name}」嗎？既有課程仍會保留，只會取消此學程標籤。`)) return;
        ui.undoSnapshot = deepClone(state);
        state.programs = state.programs.filter(p => p.id !== pid);
        for (const c of state.courses) {
          if (Array.isArray(c.programs)) c.programs = c.programs.filter(x => x !== pid);
          if (c.groups) delete c.groups[pid];
        }
        if (ui.programFilter === pid) ui.programFilter = 'all';
        if (ui.checklistProgram === pid) ui.checklistProgram = 'all';
        if (ui.catalogProgram === pid) ui.catalogProgram = '';
        saveState();
        renderSettingsProgramList();
        renderAll();
        showToast(`已移除「${target.shortName}」`, true);
      });
    });
  }

  function normalizeDeptKey(name) {
    return String(name || '').replace(/學系|系/g, '').trim();
  }

  function buildUnifiedDeptIndex() {
    const map = new Map();
    const majors = window.NCCU_ALL_REQUIRED_115?.departments || [];
    const minors = window.NCCU_ALL_MINORS_115?.departments || [];

    for (const d of majors) {
      const key = normalizeDeptKey(d.department);
      if (!map.has(key)) map.set(key, { key, college: d.college, display: d.department, major: null, minors: [] });
      map.get(key).major = d;
    }
    for (const m of minors) {
      const key = normalizeDeptKey(m.department);
      if (!map.has(key)) map.set(key, { key, college: m.college, display: m.department, major: null, minors: [] });
      map.get(key).minors.push(m);
    }
    return Array.from(map.values());
  }

  function populateNewProgDeptDropdown() {
    const deptSel = document.getElementById('new-prog-from-dept');
    const roleSel = document.getElementById('new-prog-role');
    if (!deptSel) return;

    const unified = buildUnifiedDeptIndex();
    deptSel.innerHTML = `<option value="">請先選擇科系（共 ${unified.length} 系）...</option>` +
      unified.map(u => {
        const tags = [];
        if (u.major) tags.push('主/雙');
        if (u.minors.length) tags.push('輔');
        return `<option value="${escapeHtml(u.key)}">${escapeHtml(u.college)}｜${escapeHtml(u.display)}（${tags.join('・')}）</option>`;
      }).join('');

    if (roleSel) {
      roleSel.innerHTML = `<option value="">請先選科系</option>`;
      roleSel.disabled = true;
    }
  }

  function populateNewProgRoleOptions() {
    const deptKey = document.getElementById('new-prog-from-dept')?.value;
    const roleSel = document.getElementById('new-prog-role');
    if (!roleSel) return;
    if (!deptKey) {
      roleSel.innerHTML = `<option value="">請先選科系</option>`;
      roleSel.disabled = true;
      return;
    }
    const entry = buildUnifiedDeptIndex().find(u => u.key === deptKey);
    if (!entry) return;

    const opts = [];
    if (entry.major) {
      opts.push(`<option value="double">雙主修（必修 ${entry.major.requiredCredits ?? '—'} 學分）</option>`);
    }
    entry.minors.forEach((m, idx) => {
      const trackLabel = m.track ? `・${m.track}` : '';
      opts.push(`<option value="minor:${idx}">輔系${escapeHtml(trackLabel)}（應修 ${m.totalCredits ?? '—'} 學分）</option>`);
    });

    roleSel.innerHTML = opts.join('');
    roleSel.disabled = opts.length === 0;
  }

  function setProfileMajor(deptName) {
    const cleaned = String(deptName || '').replace(/[（(][^）)]*[）)]/g, '').trim();
    if (!cleaned) return;
    const key = normalizeDeptKey(cleaned);
    const majors = window.NCCU_ALL_REQUIRED_115?.departments || [];
    const deptData = majors.find(d => normalizeDeptKey(d.department) === key) ||
      majors.find(d => normalizeDeptKey(d.department).includes(key) || key.includes(normalizeDeptKey(d.department)));

    const officialName = deptData ? deptData.department : cleaned;
    const shortName = officialName.replace(/學系|學士學位學程|學程|系/g, '').slice(0, 4) || officialName.slice(0, 3);
    const targetCredits = deptData?.requiredCredits ? Number(deptData.requiredCredits) : 57;
    const customCatalog = deptData
      ? (deptData.courses || []).map(c => ({
          name: c.name,
          credits: c.credits,
          group: c.type || '必修',
          recommended: (c.recommended || []).join('、') || '彈性',
          note: [c.recognition, c.requiredCode ? `代碼 ${c.requiredCode}` : '', c.note].filter(Boolean).join('・')
        }))
      : null;
    const customGroups = customCatalog
      ? [...new Set(customCatalog.map(c => c.group).filter(Boolean))]
      : ['必修', '群修', '選修'];

    state.settings.majorDept = officialName;
    if (deptData?.minGraduationCredits) {
      state.settings.graduationTarget = Number(deptData.minGraduationCredits);
    }

    // Update existing major program in-place if present, otherwise insert at index 0
    const existingMajor = state.programs.find(p => p.isMajor || p.id === 'mis' || p.name.includes('（主修）'));
    if (existingMajor) {
      existingMajor.isMajor = true;
      existingMajor.name = `${officialName}（主修）`;
      existingMajor.shortName = shortName;
      existingMajor.targetCredits = targetCredits;
      existingMajor.description = deptData
        ? `${deptData.college}・${deptData.applicableYear || ''}${deptData.officePhone ? `・電話 ${deptData.officePhone}` : ''}`
        : `主修・目標 ${targetCredits} 學分`;
      existingMajor.customGroups = customGroups;
      existingMajor.customCatalog = customCatalog;
      existingMajor.deptKeyword = key;
    } else {
      state.programs.unshift({
        id: uid('major'),
        isMajor: true,
        name: `${officialName}（主修）`,
        shortName,
        color: '#0284c7',
        accent: '#00B0F0',
        softBg: '#e0f2fe',
        targetCredits,
        targetType: 'credits',
        description: deptData
          ? `${deptData.college}・${deptData.applicableYear || ''}${deptData.officePhone ? `・電話 ${deptData.officePhone}` : ''}`
          : `主修・目標 ${targetCredits} 學分`,
        rules: [{ label: '總學分', type: 'credits', target: targetCredits }],
        customGroups,
        customCatalog,
        deptKeyword: key
      });
    }
  }

  function openSettingsModal() {
    document.getElementById('setting-grad-target').value = state.settings.graduationTarget;
    document.getElementById('setting-include-pe').checked = !!state.settings.includePeInTotal;

    // Populate Profile Major selector
    const profileMajorSel = document.getElementById('profile-major-select');
    if (profileMajorSel) {
      const majors = window.NCCU_ALL_REQUIRED_115?.departments || [];
      const curMajor = state.settings.majorDept ||
        (state.programs.find(p => p.isMajor || p.id === 'mis' || p.name.includes('（主修）'))?.name.replace(/（主修）/g, '') || '');
      profileMajorSel.innerHTML = `<option value="">請選擇我的主修科系...</option>` +
        majors.map(d => `<option value="${escapeHtml(d.department)}" ${normalizeDeptKey(d.department) === normalizeDeptKey(curMajor) ? 'selected' : ''}>${escapeHtml(d.college)}｜${escapeHtml(d.department)}（必修 ${d.requiredCredits ?? '—'} 學分）</option>`).join('');
    }
    const profileNameInp = document.getElementById('profile-name-input');
    if (profileNameInp) profileNameInp.value = state.settings.profileName || '';

    renderSettingsProgramList();
    populateNewProgDeptDropdown();
    document.getElementById('new-prog-name').value = '';
    document.getElementById('new-prog-short').value = '';
    document.getElementById('new-prog-target').value = '30';
    if (document.getElementById('new-cp-name')) document.getElementById('new-cp-name').value = '';
    if (document.getElementById('new-cp-short')) document.getElementById('new-cp-short').value = '';
    if (document.getElementById('new-cp-target')) document.getElementById('new-cp-target').value = '18';

    const exEl = document.getElementById('settings-semester-exchange');
    exEl.innerHTML = state.semesters.map(s => `
      <label class="exchange-check-pill">
        <input type="checkbox" data-ex-sem="${s.id}" ${s.isExchange ? 'checked' : ''}>
        ${escapeHtml(s.label)} (${escapeHtml(s.year)})
      </label>
    `).join('');

    document.getElementById('settings-modal').classList.remove('hidden');
  }

  /* ---------------- Embedded AI Recognition Table Helper ---------------- */
  function renderAiRecognitionRows() {
    const rulesData = window.NCCU_OFFICIAL_RULES;
    const tbody = document.getElementById('rules-ai-tbody');
    if (!rulesData || !tbody) return;

    const q = ui.rulesAiSearch.toLowerCase();
    const list = (rulesData.aiRecognition || []).filter(row => {
      if (ui.rulesAiGroup && row.group !== ui.rulesAiGroup) return false;
      if (ui.rulesAiStatus && row.status !== ui.rulesAiStatus) return false;
      if (q) {
        const hay = `${row.group} ${row.target} ${row.code} ${row.course} ${row.dept} ${row.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    tbody.innerHTML = list.map(r => {
      const badge = r.status === 'yes'
        ? '<span class="rec-badge yes">✅ 直接認列</span>'
        : r.status === 'alt'
          ? '<span class="rec-badge alt">⚠ 需申請替代</span>'
          : '<span class="rec-badge no">❌ 不認列</span>';
      return `
        <tr class="${r.status === 'no' ? 'is-conflict' : ''}">
          <td><strong>${escapeHtml(r.group)}</strong></td>
          <td>${escapeHtml(r.target)}</td>
          <td>${badge}</td>
          <td><code>${escapeHtml(r.code)}</code></td>
          <td><strong>${escapeHtml(r.course)}</strong><div style="font-size:11px;color:var(--text-muted)">${escapeHtml(r.dept)}</div></td>
          <td style="font-size:11.5px;color:#475569">${escapeHtml(r.note || '—')}</td>
        </tr>
      `;
    }).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px">找不到符合條件的科目認定紀錄</td></tr>`;
  }

  /* ---------------- NCCU 4.3 GPA Scale Helper ---------------- */
  const LETTER_TO_GP = {
    'A+': 4.3, 'A': 4.0, 'A-': 3.7,
    'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7,
    'D': 1.0, 'E': 0.0, 'X': 0.0, 'F': 0.0
  };

  function parseScoreToGpa(rawScore) {
    const s = String(rawScore || '').trim().toUpperCase();
    if (!s || s.includes('未到') || s.includes('無成績') || s === 'P' || s === 'PASS' || s === '抵免') {
      return null;
    }
    if (Object.prototype.hasOwnProperty.call(LETTER_TO_GP, s)) {
      return { gp: LETTER_TO_GP[s], letter: s, numeric: null };
    }
    const num = Number(s);
    if (!Number.isFinite(num) || num < 0 || num > 100) return null;
    let letter = 'X', gp = 0.0;
    if (num >= 90) { letter = 'A+'; gp = 4.3; }
    else if (num >= 85) { letter = 'A'; gp = 4.0; }
    else if (num >= 80) { letter = 'A-'; gp = 3.7; }
    else if (num >= 77) { letter = 'B+'; gp = 3.3; }
    else if (num >= 73) { letter = 'B'; gp = 3.0; }
    else if (num >= 70) { letter = 'B-'; gp = 2.7; }
    else if (num >= 67) { letter = 'C+'; gp = 2.3; }
    else if (num >= 63) { letter = 'C'; gp = 2.0; }
    else if (num >= 60) { letter = 'C-'; gp = 1.7; }
    else if (num >= 50) { letter = 'D'; gp = 1.0; }
    else if (num >= 1) { letter = 'E'; gp = 0.0; }
    return { gp, letter, numeric: num };
  }

  function renderGpaDashboard() {
    const el = document.getElementById('gpa-dashboard');
    if (!el) return;

    const gpaTarget = Number(state.settings.gpaTarget ?? 4.0);
    let weightedGp = 0;
    let gpCredits = 0;
    let weightedNum = 0;
    let numCredits = 0;
    const perSem = new Map();

    for (const c of state.courses) {
      if (c.status !== 'completed') continue;
      const cr = Number(c.credits || 0);
      if (cr <= 0) continue;
      const parsed = parseScoreToGpa(c.score);
      if (!parsed) continue;
      weightedGp += parsed.gp * cr;
      gpCredits += cr;
      if (parsed.numeric !== null) {
        weightedNum += parsed.numeric * cr;
        numCredits += cr;
      }
      const sid = c.semester || '其他';
      if (!perSem.has(sid)) perSem.set(sid, { gpSum: 0, crSum: 0, numSum: 0, numCr: 0 });
      const bucket = perSem.get(sid);
      bucket.gpSum += parsed.gp * cr;
      bucket.crSum += cr;
      if (parsed.numeric !== null) {
        bucket.numSum += parsed.numeric * cr;
        bucket.numCr += cr;
      }
    }

    const currentGpa = gpCredits > 0 ? weightedGp / gpCredits : null;
    const currentAvg = numCredits > 0 ? weightedNum / numCredits : null;
    const diff = currentGpa !== null ? currentGpa - gpaTarget : null;
    const pct = currentGpa !== null ? Math.min(100, (currentGpa / Math.max(0.1, gpaTarget)) * 100) : 0;

    // What GPA is needed over next 18 credits to reach target?
    let nextAdvice = '輸入或匯入課程成績後自動計算';
    if (currentGpa !== null) {
      if (diff >= 0) {
        nextAdvice = `已達標（高於目標 +${diff.toFixed(2)}），維持即可！`;
      } else {
        const nextCr = 18;
        const needed = (gpaTarget * (gpCredits + nextCr) - weightedGp) / nextCr;
        nextAdvice = needed <= 4.3
          ? `下學期若修 ${nextCr} 學分，需平均 ${needed.toFixed(2)} 達標`
          : `下學期 ${nextCr} 學分滿分仍難一次追上，需多學期累積`;
      }
    }

    const semChips = Array.from(perSem.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([sid, b]) => {
        const g = (b.gpSum / b.crSum).toFixed(2);
        const avg = b.numCr > 0 ? ` (${(b.numSum / b.numCr).toFixed(1)})` : '';
        return `<span class="gpa-sem-chip">${escapeHtml(sid)}：${g}${avg}</span>`;
      }).join('');

    el.innerHTML = `
      <div class="gpa-card primary">
        <div class="gpa-label"><span>累計 GPA（政大 4.3 制）</span><span>${gpCredits} 學分採計</span></div>
        <div class="gpa-big">${currentGpa !== null ? currentGpa.toFixed(2) : '—'} <small>/ 4.30</small></div>
        <div class="gpa-sub">${currentAvg !== null ? `百分制加權平均：${currentAvg.toFixed(2)} 分` : '尚未輸入成績'}</div>
      </div>

      <div class="gpa-card">
        <div class="gpa-label">
          <span>GPA 目標設定</span>
          ${diff !== null ? `<span class="summary-status ${diff >= 0 ? 'ok' : 'short'}">${diff >= 0 ? '達標' : diff.toFixed(2)}</span>` : ''}
        </div>
        <div class="gpa-target-row">
          <input type="number" id="gpa-target-input" class="gpa-target-input" min="0" max="4.3" step="0.05" value="${gpaTarget.toFixed(2)}">
          <span class="gpa-sub">/ 4.30</span>
        </div>
        <div class="summary-bar" style="margin-top:6px">
          <div class="summary-bar-fill" style="width:${pct}%;background:${diff !== null && diff >= 0 ? '#16a34a' : '#2563eb'}"></div>
        </div>
        <div class="gpa-sub">${escapeHtml(nextAdvice)}</div>
      </div>

      <div class="gpa-card" style="grid-column: span 2">
        <div class="gpa-label"><span>各學期 GPA 紀錄</span><span>百分制 90+=4.3・85+=4.0・80+=3.7</span></div>
        <div class="gpa-sem-chips">
          ${semChips || '<span class="gpa-sub">匯入全人資料或於下方表格直接輸入成績（如 93 或 A+）即可自動計算各學期 GPA。</span>'}
        </div>
      </div>
    `;

    document.getElementById('gpa-target-input')?.addEventListener('change', (e) => {
      const val = Math.min(4.3, Math.max(0, Number(e.target.value || 4.0)));
      state.settings.gpaTarget = Number(val.toFixed(2));
      saveState();
      renderGpaDashboard();
      showToast(`已設定 GPA 目標為 ${state.settings.gpaTarget.toFixed(2)}`);
    });
  }

  /* ---------------- View 5: Taken Courses, Grades, GPA & Credit Mapping ---------------- */
  function renderTakenView() {
    renderGpaDashboard();
    const semSelect = document.getElementById('taken-sem-filter');
    if (semSelect) {
      const opts = `<option value="">所有已修學期</option>` +
        state.semesters.map(s => `<option value="${s.id}" ${ui.takenSem === s.id ? 'selected' : ''}>${escapeHtml(s.label)}（${escapeHtml(s.year)}）</option>`).join('') +
        `<option value="unscheduled" ${ui.takenSem === 'unscheduled' ? 'selected' : ''}>未排／抵免</option>`;
      if (semSelect.innerHTML !== opts) semSelect.innerHTML = opts;
    }

    const q = ui.takenSearch.toLowerCase();
    const list = state.courses
      .filter(c => isDoneStatus(c.status))
      .filter(c => {
        if (ui.takenSem && c.semester !== ui.takenSem) return false;
        if (ui.takenMultiOnly && (c.programs || []).length < 2) return false;
        if (ui.takenWaivedOnly && c.status !== 'waived' && !c.waiveTarget) return false;
        if (q) {
          const hay = `${c.name} ${c.courseCode || ''} ${c.waiveTarget || ''} ${c.note || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.semester || '').localeCompare(b.semester || ''));

    const countEl = document.getElementById('taken-count-label');
    if (countEl) {
      const totalCr = list.reduce((s, c) => s + Number(c.credits || 0), 0);
      countEl.textContent = `共 ${list.length} 門（${totalCr} 學分）`;
    }

    const tbody = document.getElementById('taken-tbody');
    if (!tbody) return;

    tbody.innerHTML = list.map(c => {
      const sem = state.semesters.find(s => s.id === c.semester);
      const semLabel = sem ? `${sem.year} ${sem.label}` : '抵免／未排';
      const progs = c.programs || [];

      const pillsHtml = state.programs.map(p => {
        const active = progs.includes(p.id);
        const catItems = (p.id !== 'ge' && p.id !== 'pe') ? getOfficialCatalogForProgram(p) : [];
        let dropdownHtml = '';
        if (active) {
          if (catItems.length) {
            const curTarget = c.waiveTargets?.[p.id] || (c.waiveTarget && catItems.some(it => it.name === c.waiveTarget) ? c.waiveTarget : '');
            const curGrp = c.groups?.[p.id] || getProgramGroups(p.id)[0];
            const seen = new Set();
            const courseOpts = catItems.filter(it => {
              if (!it.name || seen.has(it.name)) return false;
              seen.add(it.name);
              return true;
            }).map(it => `<option value="course:${escapeHtml(it.name)}" ${curTarget === it.name ? 'selected' : ''}>${escapeHtml(it.name)}${it.group ? `（${escapeHtml(it.group)}）` : ''}</option>`).join('');
            const grpOpts = getProgramGroups(p.id).map(g => `<option value="grp:${escapeHtml(g)}" ${!curTarget && curGrp === g ? 'selected' : ''}>[${escapeHtml(g)}] 自動比對</option>`).join('');
            dropdownHtml = `
              <select class="map-grp-select" data-change-target="${p.id}" data-cid="${c.id}" aria-label="${escapeHtml(p.shortName)}對應科目">
                ${grpOpts}${courseOpts}
              </select>
            `;
          } else {
            const grpOpts = getProgramGroups(p.id);
            const curGrp = c.groups?.[p.id] || grpOpts[0];
            dropdownHtml = `
              <select class="map-grp-select" data-change-grp="${p.id}" data-cid="${c.id}" aria-label="${escapeHtml(p.shortName)}組別">
                ${grpOpts.map(g => `<option value="${escapeHtml(g)}" ${curGrp === g ? 'selected' : ''}>${escapeHtml(g)}</option>`).join('')}
              </select>
            `;
          }
        }
        return `
          <span class="map-pill-wrap ${active ? 'active' : ''}" style="--pill-color:${p.color};--pill-bg:${p.softBg}">
            <button type="button" class="map-pill-btn" data-toggle-prog="${p.id}" data-cid="${c.id}" title="${active ? '點擊取消抵此學程' : '點擊將此課計入該學程'}">
              <span class="dot" style="background:${active ? p.accent : '#cbd5e1'}"></span>${escapeHtml(p.shortName)}
            </button>
            ${dropdownHtml}
          </span>
        `;
      }).join('');

      const statusBadge = c.status === 'waived'
        ? '<span class="status-pill waived">已抵免</span>'
        : '<span class="status-pill completed">已修</span>';
      const parsedGp = parseScoreToGpa(c.score);
      const cleanScore = c.score && !String(c.score).includes('未到') ? String(c.score).replace(/\.00$/, '') : '';

      return `
        <tr>
          <td style="white-space:nowrap;font-size:12px;color:var(--text-muted)">${escapeHtml(semLabel)}</td>
          <td>
            <strong>${escapeHtml(c.name)}</strong>
            ${c.courseCode ? `<div class="code-chip">${escapeHtml(c.courseCode)}</div>` : ''}
          </td>
          <td><strong>${c.credits}</strong></td>
          <td style="white-space:nowrap">
            <div style="margin-bottom:4px">${statusBadge}</div>
            ${c.status !== 'waived' ? `
              <div class="score-inline-wrap">
                <input type="text" class="score-inline-input" data-score-cid="${c.id}" value="${escapeHtml(cleanScore)}" placeholder="分數/等第">
                ${parsedGp ? `<span class="gp-tag" title="GPA ${parsedGp.gp}">${parsedGp.letter} ${parsedGp.gp.toFixed(1)}</span>` : ''}
              </div>
            ` : ''}
          </td>
          <td><div class="mapping-pills">${pillsHtml}</div></td>
          <td><button type="button" class="btn-link" data-edit-taken="${c.id}">編輯</button></td>
        </tr>
      `;
    }).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px">沒有符合條件的已修／抵免課程</td></tr>`;

    tbody.querySelectorAll('[data-toggle-prog]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = state.courses.find(x => x.id === btn.dataset.cid);
        const pid = btn.dataset.toggleProg;
        if (!c) return;
        if (!Array.isArray(c.programs)) c.programs = [];
        if (!c.groups) c.groups = {};
        const idx = c.programs.indexOf(pid);
        if (idx >= 0) {
          c.programs.splice(idx, 1);
          delete c.groups[pid];
          if (c.waiveTargets) delete c.waiveTargets[pid];
        } else {
          c.programs.push(pid);
          c.groups[pid] = getProgramGroups(pid)[0];
        }
        saveState();
        renderAll();
      });
    });

    tbody.querySelectorAll('[data-change-target]').forEach(sel => {
      sel.addEventListener('change', () => {
        const c = state.courses.find(x => x.id === sel.dataset.cid);
        const pid = sel.dataset.changeTarget;
        if (!c) return;
        if (!c.groups) c.groups = {};
        if (!c.waiveTargets) c.waiveTargets = {};
        const val = sel.value;
        if (val.startsWith('course:')) {
          const targetName = val.slice(7);
          c.waiveTargets[pid] = targetName;
          const p = getProgram(pid);
          const hit = getOfficialCatalogForProgram(p).find(it => it.name === targetName);
          if (hit && hit.group) c.groups[pid] = hit.group;
        } else if (val.startsWith('grp:')) {
          c.groups[pid] = val.slice(4);
          delete c.waiveTargets[pid];
        }
        saveState();
        renderAll();
      });
    });

    tbody.querySelectorAll('[data-change-grp]').forEach(sel => {
      sel.addEventListener('change', () => {
        const c = state.courses.find(x => x.id === sel.dataset.cid);
        if (!c) return;
        if (!c.groups) c.groups = {};
        c.groups[sel.dataset.changeGrp] = sel.value;
        saveState();
        renderAll();
      });
    });

    tbody.querySelectorAll('[data-score-cid]').forEach(inp => {
      inp.addEventListener('change', () => {
        const c = state.courses.find(x => x.id === inp.dataset.scoreCid);
        if (!c) return;
        c.score = inp.value.trim();
        saveState();
        renderTakenView();
        renderMultiView();
      });
    });

    tbody.querySelectorAll('[data-waive-cid]').forEach(inp => {
      inp.addEventListener('change', () => {
        const c = state.courses.find(x => x.id === inp.dataset.waiveCid);
        if (!c) return;
        c.waiveTarget = inp.value.trim();
        saveState();
        renderChecklistView();
        showToast(c.waiveTarget ? `已連結抵免目標：${c.waiveTarget}` : '已清除抵免目標');
      });
    });

    tbody.querySelectorAll('[data-edit-taken]').forEach(btn => {
      btn.addEventListener('click', () => openCourseModal(btn.dataset.editTaken));
    });
  }

  /* ---------------- Render All & Init ---------------- */
  function renderHeaderSubtitle() {
    const el = document.getElementById('header-subtitle');
    if (el) el.textContent = state.programs.map(p => p.shortName).join('・');
  }

  function renderAll() {
    renderHeaderSubtitle();
    renderSummaryStrip();
    renderMultiView();
    renderSingleView();
    renderTakenView();
    renderChecklistView();
    renderCatalogView();
  }

  function initEvents() {
    // View tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        ui.view = tab.dataset.view;
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
        document.getElementById(`view-${ui.view}`).classList.add('active');
        if (ui.view === 'single') renderSingleView();
        if (ui.view === 'taken') renderTakenView();
        if (ui.view === 'checklist') renderChecklistView();
        if (ui.view === 'catalog') renderCatalogView();
      });
    });

    // Taken view filters & add waived button
    document.getElementById('taken-sem-filter')?.addEventListener('change', (e) => {
      ui.takenSem = e.target.value;
      renderTakenView();
    });
    document.getElementById('taken-search')?.addEventListener('input', (e) => {
      ui.takenSearch = e.target.value.trim();
      renderTakenView();
    });
    document.getElementById('taken-multi-only')?.addEventListener('change', (e) => {
      ui.takenMultiOnly = e.target.checked;
      renderTakenView();
    });
    document.getElementById('taken-waived-only')?.addEventListener('change', (e) => {
      ui.takenWaivedOnly = e.target.checked;
      renderTakenView();
    });
    document.getElementById('btn-add-waived')?.addEventListener('click', () => {
      openCourseModal(null, 'unscheduled', null, 'waived');
    });

    // Header buttons
    document.getElementById('btn-add-course').addEventListener('click', () => openCourseModal());
    document.getElementById('btn-add-course-single').addEventListener('click', () => openCourseModal(null, ui.singleSemester));
    document.getElementById('btn-copy-single-sem')?.addEventListener('click', () => copySemesterCourses(ui.singleSemester));
    document.getElementById('btn-settings').addEventListener('click', openSettingsModal);

    // Quick course code add in Single-semester view
    const singleCodeInput = document.getElementById('single-code-input');
    const triggerSingleCodeAdd = () => {
      addCoursesByCodes(singleCodeInput.value, ui.singleSemester);
      singleCodeInput.value = '';
    };
    document.getElementById('btn-single-code-add').addEventListener('click', triggerSingleCodeAdd);
    singleCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        triggerSingleCodeAdd();
      }
    });

    // Course code lookup button inside modal
    const modalCodeInput = document.getElementById('course-code');
    const lookupModalCode = () => {
      const code = modalCodeInput.value.trim();
      const targetSem = document.getElementById('course-semester').value;
      const item = findCatalogByCode(code, targetSem);
      if (item) {
        applyCatalogItemToModal(item);
      } else {
        showToast(`在現有開課清單找不到代碼「${code}」`);
      }
    };
    document.getElementById('btn-lookup-by-code').addEventListener('click', lookupModalCode);
    modalCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        lookupModalCode();
      }
    });

    // Smart "自動帶入" button next to course code:
    // - 1 match -> auto-fill immediately
    // - multiple/similar matches -> show picker asking which one
    document.getElementById('btn-auto-fill-code').addEventListener('click', () => {
      const code = modalCodeInput.value.trim();
      const targetSem = document.getElementById('course-semester').value;
      const picker = document.getElementById('auto-fill-picker');

      // If user already typed a valid code, fill it directly
      if (code) {
        const directHit = findCatalogByCode(code, targetSem);
        if (directHit) {
          applyCatalogItemToModal(directHit);
          return;
        }
      }

      const courseName = document.getElementById('course-name').value.trim();
      if (!courseName) {
        showToast('請先輸入課程名稱或課程代碼');
        document.getElementById('course-name').focus();
        return;
      }

      const { semId, matches, isFallback } = findMatchingCatalogCourses(courseName, targetSem);
      if (matches.length === 0) {
        picker.classList.add('hidden');
        showToast(`找不到與「${courseName}」相關的課程，可改用上方搜尋框`);
        return;
      }

      if (matches.length === 1) {
        applyCatalogItemToModal(matches[0]);
        showToast(`已自動帶入唯一符合課程：${matches[0].name}（${matches[0].code}）`);
        return;
      }

      // Multiple matches: show picker asking which one
      const occupied = buildOccupiedSlotSet(targetSem);
      const shown = matches.slice(0, 20);
      picker.innerHTML = `
        <div class="auto-fill-picker-head">
          <span>在 ${escapeHtml(semId)}${isFallback ? '（其他學期參考）' : ''} 找到 ${matches.length} 門相關課程，請選擇：</span>
          <button type="button" class="btn-link" id="btn-close-auto-fill">關閉</button>
        </div>
        <div class="auto-fill-picker-list">
          ${shown.map(item => {
            const isConf = catalogItemConflicts(item, occupied);
            return `
              <div class="auto-fill-option" data-auto-pick-code="${escapeHtml(item.code)}">
                <div class="ao-top">
                  <span>
                    ${escapeHtml(item.name)}
                    <small style="color:var(--text-muted);font-weight:500">${escapeHtml(item.dept)}</small>
                    ${item.isCoreGe ? '<span class="cat-badge core">核通</span>' : ''}
                    ${item.lang.includes('英') ? '<span class="cat-badge eng">英</span>' : ''}
                    ${isConf ? '<span class="cat-badge conflict">衝堂</span>' : ''}
                  </span>
                  <span>${item.credits} 學分</span>
                </div>
                <div class="ao-meta">${escapeHtml(item.code)} · ${escapeHtml(item.teacher || '未填教師')} · ${escapeHtml(item.timeRaw || '未排時間')} · ${escapeHtml(item.room || '')}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      picker.classList.remove('hidden');

      picker.querySelector('#btn-close-auto-fill')?.addEventListener('click', () => {
        picker.classList.add('hidden');
      });
      picker.querySelectorAll('[data-auto-pick-code]').forEach(el => {
        el.addEventListener('click', () => {
          const picked = shown.find(x => x.code === el.dataset.autoPickCode);
          if (picked) applyCatalogItemToModal(picked);
        });
      });
    });

    // Search inputs
    document.getElementById('multi-search').addEventListener('input', (e) => {
      ui.multiSearch = e.target.value.trim();
      renderMultiView();
    });
    document.getElementById('checklist-search').addEventListener('input', (e) => {
      ui.checklistSearch = e.target.value.trim();
      renderChecklistView();
    });

    // Catalog view filters
    const resetAndRenderCatalog = () => {
      ui.catalogLimit = 60;
      renderCatalogView();
    };
    document.getElementById('catalog-semester-select').addEventListener('change', (e) => {
      ui.catalogSemester = e.target.value;
      resetAndRenderCatalog();
    });
    document.getElementById('catalog-college-filter')?.addEventListener('change', (e) => {
      ui.catalogCollege = e.target.value;
      ui.catalogDept = '';
      resetAndRenderCatalog();
    });
    document.getElementById('catalog-level-filter')?.addEventListener('change', (e) => {
      ui.catalogLevel = e.target.value;
      ui.catalogDept = '';
      resetAndRenderCatalog();
    });
    document.getElementById('catalog-program-filter').addEventListener('change', (e) => {
      ui.catalogProgram = e.target.value;
      resetAndRenderCatalog();
    });
    document.getElementById('catalog-dept-filter').addEventListener('change', (e) => {
      ui.catalogDept = e.target.value;
      resetAndRenderCatalog();
    });
    document.getElementById('catalog-search-scope')?.addEventListener('change', (e) => {
      ui.catalogSearchScope = e.target.value;
      resetAndRenderCatalog();
    });
    document.getElementById('catalog-search').addEventListener('input', (e) => {
      ui.catalogSearch = e.target.value.trim();
      resetAndRenderCatalog();
    });
    document.getElementById('btn-catalog-advanced')?.addEventListener('click', (e) => {
      ui.catalogAdvOpen = !ui.catalogAdvOpen;
      document.getElementById('catalog-advanced-panel')?.classList.toggle('hidden', !ui.catalogAdvOpen);
      e.target.textContent = ui.catalogAdvOpen ? '簡易查詢 ▴' : '進階查詢 ▾';
    });
    document.querySelectorAll('input[name="cat-lang"]').forEach(cb => {
      cb.addEventListener('change', () => {
        ui.catalogLangs = [...document.querySelectorAll('input[name="cat-lang"]:checked')].map(x => x.value);
        resetAndRenderCatalog();
      });
    });
    document.querySelectorAll('input[name="cat-day"]').forEach(cb => {
      cb.addEventListener('change', () => {
        ui.catalogDays = [...document.querySelectorAll('input[name="cat-day"]:checked')].map(x => x.value);
        resetAndRenderCatalog();
      });
    });
    document.querySelectorAll('input[name="cat-slot"]').forEach(cb => {
      cb.addEventListener('change', () => {
        ui.catalogSlots = [...document.querySelectorAll('input[name="cat-slot"]:checked')].map(x => x.value);
        resetAndRenderCatalog();
      });
    });
    document.getElementById('catalog-core-only').addEventListener('change', (e) => {
      ui.catalogCoreOnly = e.target.checked;
      resetAndRenderCatalog();
    });
    document.getElementById('catalog-hide-conflict').addEventListener('change', (e) => {
      ui.catalogHideConflict = e.target.checked;
      resetAndRenderCatalog();
    });
    document.getElementById('btn-catalog-clear')?.addEventListener('click', () => {
      ui.catalogSearch = '';
      ui.catalogCollege = '';
      ui.catalogLevel = '學';
      ui.catalogProgram = '';
      ui.catalogDept = '';
      ui.catalogLangs = [];
      ui.catalogDays = [];
      ui.catalogSlots = [];
      ui.catalogCoreOnly = false;
      ui.catalogHideConflict = false;
      document.getElementById('catalog-search').value = '';
      if (document.getElementById('catalog-college-filter')) document.getElementById('catalog-college-filter').value = '';
      if (document.getElementById('catalog-level-filter')) document.getElementById('catalog-level-filter').value = '學';
      document.getElementById('catalog-program-filter').value = '';
      document.getElementById('catalog-dept-filter').value = '';
      document.getElementById('catalog-core-only').checked = false;
      document.getElementById('catalog-hide-conflict').checked = false;
      document.querySelectorAll('input[name="cat-lang"], input[name="cat-day"], input[name="cat-slot"]').forEach(cb => { cb.checked = false; });
      resetAndRenderCatalog();
    });
    document.getElementById('btn-catalog-more').addEventListener('click', () => {
      ui.catalogLimit += 80;
      renderCatalogView();
    });

    // Modal autocomplete lookup from active/preferred semester catalog
    const lookupInput = document.getElementById('course-catalog-lookup');
    const lookupResults = document.getElementById('course-catalog-results');
    const updateModalLookupLabel = () => {
      const semSel = document.getElementById('course-semester').value;
      const catSem = resolveCatalogSemester(semSel);
      const lbl = document.getElementById('course-catalog-lookup-label');
      if (lbl) lbl.textContent = `從 ${catSem} 開課清單自動帶入（可搜課名、老師、系所或代號）`;
    };
    document.getElementById('course-semester').addEventListener('change', updateModalLookupLabel);
    lookupInput.addEventListener('focus', updateModalLookupLabel);
    lookupInput.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) {
        lookupResults.classList.add('hidden');
        return;
      }
      const semSel = document.getElementById('course-semester').value;
      const catSem = resolveCatalogSemester(semSel);
      const matches = getCatalogCourses(catSem)
        .filter(item => `${item.code} ${item.name} ${item.enName} ${item.teacher} ${item.dept}`.toLowerCase().includes(q))
        .slice(0, 15);
      if (!matches.length) {
        lookupResults.innerHTML = `<div class="catalog-dropdown-item"><span class="cd-meta">找不到符合「${escapeHtml(q)}」的 ${catSem} 課程</span></div>`;
      } else {
        lookupResults.innerHTML = matches.map(item => `
          <div class="catalog-dropdown-item" data-pick-code="${escapeHtml(item.code)}">
            <div class="cd-top">
              <span>${escapeHtml(item.name)} <small style="color:var(--text-muted);font-weight:500">${escapeHtml(item.dept)}</small></span>
              <span>${item.credits} 學分</span>
            </div>
            <div class="cd-meta">${escapeHtml(item.code)} · ${escapeHtml(item.teacher || '未填教師')} · ${escapeHtml(item.timeRaw || '未排時間')} · ${escapeHtml(item.room || '')}${item.isCoreGe ? ' · 核通' : ''}</div>
          </div>
        `).join('');
        lookupResults.querySelectorAll('[data-pick-code]').forEach(el => {
          el.addEventListener('click', () => {
            const picked = matches.find(x => x.code === el.dataset.pickCode);
            if (picked) applyCatalogItemToModal(picked);
          });
        });
      }
      lookupResults.classList.remove('hidden');
    });

    // Sort by program button
    document.getElementById('btn-sort-by-program')?.addEventListener('click', () => {
      ui.undoSnapshot = deepClone(state);
      sortCoursesByProgramInSemesters();
      saveState();
      renderAll();
      showToast('已依學程順序整理各學期課程', true);
    });

    // Toggle unscheduled drawer
    document.getElementById('btn-toggle-unscheduled').addEventListener('click', () => {
      ui.unscheduledOpen = !ui.unscheduledOpen;
      document.getElementById('unscheduled-drawer').classList.toggle('collapsed', !ui.unscheduledOpen);
    });

    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.add('hidden');
      });
    });

    // Auto-match programs button & blur auto-match for new courses inside Course Modal
    const runModalProgramAutoMatch = (overwrite = false, silentIfEmpty = false) => {
      const name = document.getElementById('course-name')?.value.trim();
      if (!name) {
        if (!silentIfEmpty) showToast('請先輸入課程名稱');
        return;
      }
      const matched = matchProgramsFromUserCatalogs(name, null);
      if (!matched.programs.length) {
        if (!silentIfEmpty) showToast(`在你的主修／雙輔／學程必修表中找不到「${name}」`);
        return;
      }
      const n = applyProgramMatchesToModal(matched, overwrite);
      if (n > 0) {
        const names = matched.programs.map(pid => getProgram(pid)?.shortName).filter(Boolean).join('、');
        showToast(`已自動比對歸屬學程：${names}`);
      }
    };
    document.getElementById('btn-auto-match-progs')?.addEventListener('click', () => {
      runModalProgramAutoMatch(true, false);
    });
    document.getElementById('course-name')?.addEventListener('blur', () => {
      const anyChecked = document.querySelectorAll('#course-programs-editor input[name="prog"]:checked').length > 0;
      if (!anyChecked) runModalProgramAutoMatch(false, true);
    });

    // Add timeslot row
    document.getElementById('btn-add-timeslot').addEventListener('click', () => appendTimeSlotRow());

    // Course form submit
    document.getElementById('course-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('course-id').value;
      const courseCode = document.getElementById('course-code').value.trim();
      const score = document.getElementById('course-score').value.trim();
      const name = document.getElementById('course-name').value.trim();
      const credits = Number(document.getElementById('course-credits').value || 0);
      const semester = document.getElementById('course-semester').value;
      const status = document.getElementById('course-status').value;
      const waiveTarget = document.getElementById('course-waive-target').value.trim();
      const note = document.getElementById('course-note').value.trim();

      const programs = [];
      const groups = {};
      document.querySelectorAll('#course-programs-editor input[name="prog"]:checked').forEach(cb => {
        programs.push(cb.value);
        const sel = document.querySelector(`#course-programs-editor select[name="grp-${cb.value}"]`);
        if (sel) groups[cb.value] = sel.value;
      });

      const timeSlots = [];
      document.querySelectorAll('#course-timeslots-editor .timeslot-row').forEach(row => {
        timeSlots.push({
          day: Number(row.querySelector('.ts-day').value),
          start: row.querySelector('.ts-start').value,
          end: row.querySelector('.ts-end').value
        });
      });

      if (id) {
        const existing = state.courses.find(c => c.id === id);
        if (existing) {
          Object.assign(existing, { courseCode, score, name, credits, semester, status, waiveTarget, note, programs, groups, timeSlots });
        }
        showToast(`已更新「${name}」`);
      } else {
        state.courses.push({
          id: uid('c'),
          courseCode, score, name, credits, semester, status, waiveTarget, note, programs, groups, timeSlots
        });
        showToast(`已新增「${name}」`);
      }

      saveState();
      closeModal('course-modal');
      renderAll();
    });

    // Delete course
    document.getElementById('btn-delete-course').addEventListener('click', () => {
      const id = document.getElementById('course-id').value;
      const target = state.courses.find(c => c.id === id);
      if (!target) return;
      ui.undoSnapshot = deepClone(state);
      state.courses = state.courses.filter(c => c.id !== id);
      saveState();
      closeModal('course-modal');
      renderAll();
      showToast(`已刪除「${target.name}」`, true);
    });

    // Section 1: Pick department first -> dynamically show available Major/Double/Minor roles
    const newProgDeptSel = document.getElementById('new-prog-from-dept');
    const newProgRoleSel = document.getElementById('new-prog-role');
    const getSelectedDeptAndRole = () => {
      const deptKey = newProgDeptSel?.value;
      const roleVal = newProgRoleSel?.value;
      if (!deptKey || !roleVal) return null;
      const entry = buildUnifiedDeptIndex().find(u => u.key === deptKey);
      if (!entry) return null;
      if (roleVal.startsWith('minor:')) {
        const idx = Number(roleVal.split(':')[1] || 0);
        return { isMinor: true, roleLabel: '輔系', data: entry.minors[idx] || null };
      }
      return { isMinor: false, roleLabel: roleVal === 'major' ? '主修' : '雙主修', data: entry.major || null };
    };
    const fillNewProgFromDept = () => {
      const hit = getSelectedDeptAndRole();
      if (!hit || !hit.data) return;
      const d = hit.data;
      const short = d.department.replace(/學系|學士學位學程|學程|系/g, '').slice(0, 4) || d.department.slice(0, 3);
      document.getElementById('new-prog-name').value = d.track
        ? `${d.department}・${d.track}（${hit.roleLabel}）`
        : `${d.department}（${hit.roleLabel}）`;
      document.getElementById('new-prog-short').value = short;
      const credits = hit.isMinor ? d.totalCredits : d.requiredCredits;
      if (credits) document.getElementById('new-prog-target').value = credits;
    };
    newProgDeptSel?.addEventListener('change', () => {
      populateNewProgRoleOptions();
      fillNewProgFromDept();
    });
    newProgRoleSel?.addEventListener('change', fillNewProgFromDept);

    document.getElementById('btn-add-program')?.addEventListener('click', () => {
      const name = document.getElementById('new-prog-name').value.trim();
      const shortName = document.getElementById('new-prog-short').value.trim() || name.slice(0, 3);
      const targetCredits = Number(document.getElementById('new-prog-target').value || 30);
      const accent = document.getElementById('new-prog-color').value || '#7c3aed';
      if (!name) {
        showToast('請先選擇科系或輸入名稱');
        return;
      }

      const hit = getSelectedDeptAndRole();
      const deptData = hit?.data || null;

      const customCatalog = deptData
        ? (deptData.courses || []).map(c => ({
            name: c.name,
            credits: c.credits,
            group: c.type || '必修',
            recommended: hit.isMinor ? '隨系附修' : ((c.recommended || []).join('、') || '彈性'),
            note: [
              c.recognition,
              c.requiredCode ? `代碼 ${c.requiredCode}` : '',
              c.equivalentCourses ? `可替代：${c.equivalentCourses}` : '',
              c.prerequisites ? `先修：${c.prerequisites}` : '',
              c.note
            ].filter(Boolean).join('・')
          }))
        : null;

      const customGroups = customCatalog
        ? [...new Set(customCatalog.map(c => c.group).filter(Boolean))]
        : ['必修', '群修', '選修'];

      const newProg = {
        id: uid('prog'),
        name,
        shortName,
        color: accent,
        accent,
        softBg: hexToSoftBg(accent),
        targetCredits,
        targetType: 'credits',
        description: deptData
          ? `${deptData.college}・${deptData.applicableYear || ''}${deptData.officePhone ? `・電話 ${deptData.officePhone}` : ''}`
          : `自訂目標 ${targetCredits} 學分`,
        rules: [{ label: '總學分', type: 'credits', target: targetCredits }],
        customGroups,
        customCatalog,
        deptKeyword: deptData ? deptData.department.replace(/學系|學士學位學程|系/g, '') : ''
      };

      const peIdx = state.programs.findIndex(p => p.id === 'pe');
      if (peIdx >= 0) state.programs.splice(peIdx, 0, newProg);
      else state.programs.push(newProg);

      saveState();
      renderSettingsProgramList();
      renderAll();

      document.getElementById('new-prog-name').value = '';
      document.getElementById('new-prog-short').value = '';
      if (newProgDeptSel) newProgDeptSel.value = '';
      populateNewProgRoleOptions();
      showToast(`已新增「${name}」${customCatalog ? `（含 ${customCatalog.length} 門官方科目）` : ''}`);
    });

    // Section 2: Dedicated Credit Program (學分學程) quick add
    document.getElementById('btn-add-cp')?.addEventListener('click', () => {
      const name = document.getElementById('new-cp-name').value.trim();
      const shortName = document.getElementById('new-cp-short').value.trim() || name.slice(0, 3);
      const targetCredits = Number(document.getElementById('new-cp-target').value || 18);
      const accent = document.getElementById('new-cp-color').value || '#0ea5e9';
      if (!name) {
        showToast('請輸入學分學程名稱');
        document.getElementById('new-cp-name').focus();
        return;
      }

      const newProg = {
        id: uid('cp'),
        name,
        shortName,
        color: accent,
        accent,
        softBg: hexToSoftBg(accent),
        targetCredits,
        targetType: 'credits',
        description: `學分學程・結業門檻 ${targetCredits} 學分`,
        rules: [{ label: '總學分', type: 'credits', target: targetCredits }],
        customGroups: ['必修', '群修', '選修'],
        customCatalog: null,
        deptKeyword: ''
      };

      const peIdx = state.programs.findIndex(p => p.id === 'pe');
      if (peIdx >= 0) state.programs.splice(peIdx, 0, newProg);
      else state.programs.push(newProg);

      saveState();
      renderSettingsProgramList();
      renderAll();

      document.getElementById('new-cp-name').value = '';
      document.getElementById('new-cp-short').value = '';
      showToast(`已新增學分學程「${name}」`);
    });

    // Profile major live switch
    document.getElementById('profile-major-select')?.addEventListener('change', (e) => {
      if (!e.target.value) return;
      setProfileMajor(e.target.value);
      document.getElementById('setting-grad-target').value = state.settings.graduationTarget;
      saveState();
      renderSettingsProgramList();
      renderAll();
      showToast(`已設定主修為「${e.target.value}」`);
    });

    // Settings form submit
    document.getElementById('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings.profileName = document.getElementById('profile-name-input')?.value.trim() || '';
      state.settings.graduationTarget = Number(document.getElementById('setting-grad-target').value || 128);
      state.settings.includePeInTotal = document.getElementById('setting-include-pe').checked;
      document.querySelectorAll('[data-prog-row]').forEach(row => {
        const pid = row.dataset.progRow;
        const p = getProgram(pid);
        if (!p) return;
        const accent = row.querySelector(`[data-prog-color="${pid}"]`)?.value;
        const shortName = row.querySelector(`[data-prog-short="${pid}"]`)?.value.trim();
        const name = row.querySelector(`[data-prog-name="${pid}"]`)?.value.trim();
        const target = Number(row.querySelector(`[data-prog-target="${pid}"]`)?.value || 0);
        if (accent) {
          p.accent = accent;
          p.color = accent;
          p.softBg = hexToSoftBg(accent);
        }
        if (shortName) p.shortName = shortName;
        if (name) p.name = name;
        p.targetCredits = target;
      });
      document.querySelectorAll('[data-ex-sem]').forEach(cb => {
        const s = state.semesters.find(x => x.id === cb.dataset.exSem);
        if (s) s.isExchange = cb.checked;
      });
      saveState();
      closeModal('settings-modal');
      renderAll();
      showToast('設定已儲存');
    });

    // Export JSON
    document.getElementById('btn-export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nccu-courses-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('已匯出 JSON 備份');
    });

    // Import JSON
    document.getElementById('btn-import').addEventListener('click', () => {
      document.getElementById('import-file-input').click();
    });
    document.getElementById('import-file-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const inccuLearning = extractInccuLearning(parsed);
          if (inccuLearning) {
            importInccuLearningJson(inccuLearning);
          } else if (Array.isArray(parsed.courses) && Array.isArray(parsed.semesters)) {
            ui.undoSnapshot = deepClone(state);
            state = {
              programs: parsed.programs || deepClone(DATA.PROGRAMS),
              semesters: parsed.semesters,
              settings: { ...deepClone(DATA.DEFAULT_SETTINGS), ...(parsed.settings || {}) },
              courses: parsed.courses,
              inccuMeta: parsed.inccuMeta || null
            };
            saveState();
            renderAll();
            showToast('備份 JSON 匯入成功', true);
          } else {
            throw new Error('格式不符');
          }
        } catch {
          showToast('匯入失敗：JSON 格式錯誤');
        }
        e.target.value = '';
      };
      reader.readAsText(file);
    });

    // Reset
    document.getElementById('btn-reset').addEventListener('click', () => {
      if (!confirm('確定要清空所有課程並重置回初始空白狀態嗎？（可立即按復原）')) return;
      ui.undoSnapshot = deepClone(state);
      state = createDefaultState();
      saveState();
      renderAll();
      showToast('已重置回初始空白狀態', true);
    });
  }

  /* ---------------- Theme (Light / Dark) ---------------- */
  const THEME_KEY = 'nccu_courses_theme';

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.title = theme === 'dark' ? '切換為亮色模式' : '切換為暗色模式';
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));

    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }

  initTheme();
  initEvents();
  renderAll();
})();
