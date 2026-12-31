/* ==========================================================================
   GTD 工作台 · 交互原型 v0.2
   纯前端原型：无构建、无依赖，数据保存在浏览器 localStorage。
   模型：项目（Project）→ 任务（Task）；独立任务挂在空项目 inbox 下。
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 基础工具
   * ------------------------------------------------------------------ */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayStr() { return fmtDate(new Date()); }
  function addDaysStr(dateStr, n) {
    var d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + n);
    return fmtDate(d);
  }
  function weekdayCN(dateStr) { return '日一二三四五六'[new Date(dateStr + 'T00:00:00').getDay()]; }
  function fmtCN(dateStr) {
    var d = new Date(dateStr + 'T00:00:00');
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + weekdayCN(dateStr);
  }
  function fmtShort(dateStr) {
    if (!dateStr) return '—';
    var d = new Date(dateStr + 'T00:00:00');
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function nowStamp() {
    var d = new Date();
    return todayStr() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function minutesText(m) {
    m = Number(m) || 0;
    if (!m) return '';
    var h = Math.floor(m / 60), mm = m % 60;
    if (!h) return mm + 'm';
    return h + 'h' + (mm ? mm + 'm' : '');
  }
  function firstLine(text) {
    var lines = String(text || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/^(进展|下一步|检查项|卡点)\s*[：:]\s*/, '').replace(/^[·•\-\s]+/, '');
      if (line) return line;
    }
    return '';
  }
  function uid(prefix) { return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  /* ------------------------------------------------------------------ *
   * 图标
   * ------------------------------------------------------------------ */
  var ICONS = {
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 9.5h17"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
    folder: '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2.5h6A2.5 2.5 0 0 1 20.5 10v7.5A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-10Z"/>',
    inbox: '<path d="M4 13.5 6.5 5h11L20 13.5v5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-5Z"/><path d="M4 13.5h4.5l1.5 2h4l1.5-2H20"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-.9.6-1.5 1.1-1.5 2.2"/><path d="M12 17h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    'chevron-left': '<path d="m15 5-7 7 7 7"/>',
    'chevron-right': '<path d="m9 5 7 7-7 7"/>',
    'calendar-plus': '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 9.5h17M12 12.5v5M9.5 15h5"/>',
    bolt: '<path d="M13 2 4.5 13.5H11l-1 8.5L19.5 10H13V2Z"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
    rotate: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5V10H9"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    filter: '<path d="M3.5 5h17l-6.5 8v5.5l-4 2V13L3.5 5Z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 6.5 3 3"/>',
    'folder-plus': '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2.5h6A2.5 2.5 0 0 1 20.5 10v7.5A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-10Z"/><path d="M12 11.5v6M9 14.5h6"/>',
    'corner-down-left': '<path d="M20 5v7a3 3 0 0 1-3 3H5"/><path d="m9 11-4 4 4 4"/>',
    play: '<path d="M8 5.5v13l10-6.5L8 5.5Z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
    alert: '<path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 10v4M12 17h.01"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.5 3.5-5.5 7-5.5s6.2 2 7 5.5"/>',
    'user-check': '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.7-3.5 3.3-5.5 6.5-5.5 1.2 0 2.3.25 3.2.7"/><path d="m15 18 2 2 4-4"/>',
    'user-x': '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.7-3.5 3.3-5.5 6.5-5.5"/><path d="m16 16 4 4M20 16l-4 4"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>'
  };
  function icon(name, cls) {
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || '') + '</svg>';
  }

  /* ------------------------------------------------------------------ *
   * 常量
   * ------------------------------------------------------------------ */
  var STATUS = {
    todo: { label: '未开始' },
    doing: { label: '进行中' },
    blocked: { label: '阻塞' },
    followup: { label: '跟进' },
    done: { label: '已完成' },
    closed: { label: '关闭' }
  };
  var STATUS_ORDER = ['todo', 'doing', 'blocked', 'followup', 'done', 'closed'];
  var ACTIVE = ['todo', 'doing', 'blocked', 'followup'];
  var PRIORITY_LABEL = { 1: '高', 2: '中', 3: '低' };
  var QUAD_INFO = {
    q1: { label: '重要 · 紧急', short: '重要紧急', action: '马上做' },
    q2: { label: '重要 · 不紧急', short: '重要不紧急', action: '计划做' },
    q3: { label: '紧急 · 不重要', short: '紧急不重要', action: '尽快处理' },
    q4: { label: '不重要 · 不紧急', short: '不重要不紧急', action: '减少 / 删除' }
  };
  var RESP_INFO = {
    mine: { label: '我负责', short: '我负责', cls: 'mine', desc: '责任在我，持续推进' },
    assist: { label: '协助他人', short: '协助', cls: 'assist', desc: '责任在他人，我只提供支持' },
    assist_blocked: { label: '协助 · 卡点在我', short: '卡点在我', cls: 'stuck', desc: '责任在他人但卡点在我，提醒自己尽量避免' }
  };
  var SOURCE_INFO = {
    pool_planned: { label: '工作池 · 计划内', short: '计划内', cls: 'planned' },
    pool_unplanned: { label: '工作池 · 计划外', short: '计划外', cls: 'unplanned' },
    adhoc: { label: '当天插入', short: '插入', cls: 'adhoc' }
  };
  var RECURRING_PROJECT_ID = 'recurring';
  // 版本号来自后端 /api/health（单一来源：src/gtd_app/_version.py）。
  var APP_INFO = { version: '' };
  function applyAppVersion(info) {
    var version = info && info.version ? String(info.version) : '';
    if (!version) return;
    APP_INFO.version = version;
    var side = document.getElementById('app-version');
    if (side) side.textContent = 'v' + version;
    document.title = 'GTD 工作台 v' + version;
  }
  var RECURRENCE_INFO = {
    none: { label: '不重复', short: '' },
    daily: { label: '每天', short: '每天' },
    weekdays: { label: '每个工作日', short: '工作日' },
    weekly: { label: '每周', short: '每周' },
    monthly: { label: '每月', short: '每月' }
  };
  // 收集 / 录入时的默认属性：不重要不紧急、优先级低。
  var DEFAULT_ENTRY_ATTRS = { importance: 'normal', urgency: 'normal', priority: 3 };
  // 任务详情「进展 & 下一步」支持粘贴图片：限制数量与单张体积，避免状态快照过大。
  var TASK_IMAGE_LIMIT = 9;
  var TASK_IMAGE_MAX_EDGE = 1600;
  var TASK_IMAGE_KEEP_BYTES = 400 * 1024;
  var TASK_IMAGE_MAX_FILE_BYTES = 20 * 1024 * 1024;
  var TASK_IMAGE_MAX_DATA_LENGTH = 6000000;
  var RESP_ORDER = ['mine', 'assist', 'assist_blocked'];
  var QUAD_ORDER = ['q1', 'q2', 'q3', 'q4'];
  var TODAY_STATUS_ORDER = { blocked: 0, doing: 1, todo: 2, followup: 3, done: 4, closed: 5 };
  var TODAY_SORT_DEFAULT_DIR = {
    priority: 'asc', ddl: 'asc', status: 'asc', title: 'asc',
    project: 'asc', resp: 'asc', quad: 'asc', time: 'desc'
  };
  var TODAY_SORT_LABEL = {
    priority: '优先级优先', ddl: 'DDL 最早', status: '状态优先', title: '工作项',
    project: '项目', resp: '责任', quad: '四象限', time: '当日耗时'
  };
  var TODAY_FILTER_KEYS = ['project', 'resp', 'quad', 'prio', 'status', 'time'];
  var PROJECT_FILTER_KEYS = ['resp', 'quad', 'prio', 'status', 'ddl'];
  var PROJECT_SORT_DEFAULT_DIR = {
    priority: 'asc', title: 'asc', resp: 'asc', quad: 'asc', status: 'asc', ddl: 'asc'
  };

  function recurrenceOptions(selected) {
    return Object.keys(RECURRENCE_INFO).map(function (key) {
      return '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' + RECURRENCE_INFO[key].label + '</option>';
    }).join('');
  }

  function recurrenceBadge(task) {
    if (!task.recurrence || task.recurrence === 'none') return '';
    var info = RECURRENCE_INFO[task.recurrence];
    if (!info) return '';
    return '<span class="badge badge-rec" title="周期任务">' + info.short + '</span>';
  }

  function nextRecurrenceDate(anchor, rule, afterDate) {
    var base = new Date((anchor || todayStr()) + 'T00:00:00');
    if (isNaN(base.getTime())) base = new Date(todayStr() + 'T00:00:00');
    var after = new Date((afterDate || todayStr()) + 'T00:00:00');
    var d = new Date(base.getTime());
    var guard = 0;
    if (rule === 'daily') {
      do { d.setDate(d.getDate() + 1); } while (d <= after && guard++ < 400);
      return fmtDate(d);
    }
    if (rule === 'weekdays') {
      do {
        do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0 || d.getDay() === 6);
      } while (d <= after && guard++ < 400);
      return fmtDate(d);
    }
    if (rule === 'weekly') {
      do { d.setDate(d.getDate() + 7); } while (d <= after && guard++ < 400);
      return fmtDate(d);
    }
    if (rule === 'monthly') {
      var day = base.getDate();
      var steps = 1;
      do {
        d = new Date(base.getFullYear(), base.getMonth() + steps, 1);
        var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        d.setDate(Math.min(day, last));
        steps += 1;
      } while (d <= after && guard++ < 400);
      return fmtDate(d);
    }
    return null;
  }

  function isActive(t) { return ACTIVE.indexOf(t.status) !== -1; }
  function isDone(t) { return t.status === 'done' || t.status === 'closed'; }
  function quadrantOf(t) {
    if (t.importance === 'important') return t.urgency === 'urgent' ? 'q1' : 'q2';
    return t.urgency === 'urgent' ? 'q3' : 'q4';
  }
  function setQuadrant(t, q) {
    t.importance = (q === 'q1' || q === 'q2') ? 'important' : 'normal';
    t.urgency = (q === 'q1' || q === 'q3') ? 'urgent' : 'normal';
  }
  function projectIsActive(p) { return ACTIVE.indexOf(p.status) !== -1; }

  function dateDiffDays(from, to) {
    var a = new Date(from + 'T00:00:00');
    var b = new Date(to + 'T00:00:00');
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function dueInfo(task) {
    if (!task || !task.plannedEnd || isDone(task)) return null;
    var diff = dateDiffDays(todayStr(), task.plannedEnd);
    if (diff < 0) return { state: 'overdue', diff: diff, label: '逾期 ' + (-diff) + ' 天', cls: 'overdue' };
    if (diff === 0) return { state: 'today', diff: 0, label: '今天截止', cls: 'today' };
    if (diff <= 3) return { state: 'soon', diff: diff, label: diff + ' 天后截止', cls: 'soon' };
    return { state: 'later', diff: diff, label: '截止 ' + fmtShort(task.plannedEnd), cls: 'later' };
  }

  function ddlBadge(task) {
    var due = dueInfo(task);
    if (!due) return '';
    return '<span class="ddl-badge ddl-' + due.cls + '">' + due.label + '</span>';
  }

  function taskDueBadge(task) {
    if (!task) return '';
    if (!task.plannedEnd) return '<span class="badge badge-soft">未设截止</span>';
    if (isDone(task)) return '<span class="badge badge-soft">截止 ' + fmtShort(task.plannedEnd) + '</span>';
    var due = dueInfo(task);
    if (!due) return '<span class="badge badge-soft">截止 ' + fmtShort(task.plannedEnd) + '</span>';
    return '<span class="ddl-badge ddl-' + due.cls + '">' + due.label + '</span>';
  }

  function projectDueBadge(project) {
    if (!project || project.inbox || project.id === RECURRING_PROJECT_ID) return '';
    if (!project.plannedEnd) return '<span class="badge badge-soft">未设截止</span>';
    var diff = dateDiffDays(todayStr(), project.plannedEnd);
    var cls = diff < 0 ? 'overdue' : diff === 0 ? 'today' : diff <= 3 ? 'soon' : 'later';
    return '<span class="ddl-badge ddl-' + cls + '">截止 ' + fmtShort(project.plannedEnd) + '</span>';
  }

  /* ------------------------------------------------------------------ *
   * 双击就地编辑
   * ------------------------------------------------------------------ */
  var deferredTaskOpen = null;
  var deferredProjectSelect = null;

  function clearDeferredOpen() {
    if (deferredTaskOpen) { clearTimeout(deferredTaskOpen); deferredTaskOpen = null; }
    if (deferredProjectSelect) { clearTimeout(deferredProjectSelect); deferredProjectSelect = null; }
  }

  function scheduleTaskOpen(id) {
    if (deferredTaskOpen) clearTimeout(deferredTaskOpen);
    deferredTaskOpen = setTimeout(function () {
      deferredTaskOpen = null;
      openTaskDrawer(id);
    }, 230);
  }

  function scheduleProjectSelect(id) {
    if (deferredProjectSelect) clearTimeout(deferredProjectSelect);
    deferredProjectSelect = setTimeout(function () {
      deferredProjectSelect = null;
      ui.projectId = id;
      clearSelection();
      render();
    }, 230);
  }

  function startInlineEdit(container, value, onSave, extraClass) {
    if (!container || container.querySelector('.inline-input')) return;
    var original = value;
    container.innerHTML = '';
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'inline-input' + (extraClass ? ' ' + extraClass : '');
    input.value = original;
    container.appendChild(input);
    input.focus();
    input.select();
    var finished = false;
    function finish(save) {
      if (finished) return;
      finished = true;
      var next = input.value.trim();
      if (save && next && next !== original) {
        onSave(next);
      } else {
        render();
      }
    }
    input.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); finish(true); }
      else if (ev.key === 'Escape') { ev.preventDefault(); finished = true; render(); }
    });
    ['click', 'dblclick', 'mousedown'].forEach(function (name) {
      input.addEventListener(name, function (ev) { ev.stopPropagation(); });
    });
    input.addEventListener('blur', function () { finish(true); });
  }

  function onInlineDblClick(e) {
    var taskTitle = e.target.closest('[data-task-title]');
    var projectTitle = e.target.closest('[data-project-title]');
    var projectShort = e.target.closest('[data-project-short]');
    var inboxTitle = e.target.closest('[data-inbox-title]');
    var recurringTitle = e.target.closest('[data-recurring-title]');
    if (!taskTitle && !projectTitle && !projectShort && !inboxTitle && !recurringTitle) return;
    if (e.target.closest('.inline-input')) return;
    e.preventDefault();
    e.stopPropagation();
    clearDeferredOpen();

    if (recurringTitle) {
      var recurringId = recurringTitle.getAttribute('data-recurring-title');
      var tpl = (Store.data.recurringTemplates || []).filter(function (t) { return t.id === recurringId; })[0];
      if (!tpl) return;
      startInlineEdit(recurringTitle, tpl.title, function (value) {
        tpl.title = value;
        Store.save();
        render();
      });
      return;
    }
    if (taskTitle) {
      var taskId = taskTitle.getAttribute('data-task-title');
      var task = Store.task(taskId);
      if (!task) return;
      startInlineEdit(taskTitle, task.title, function (value) {
        freezeTaskOrder();
        task.title = value;
        Store.save();
        render();
      });
      return;
    }
    if (projectTitle) {
      var pid = projectTitle.getAttribute('data-project-title');
      var project = Store.project(pid);
      if (!project) return;
      startInlineEdit(projectTitle, project.title, function (value) {
        var oldTitle = project.title;
        project.title = value;
        if (!project.short || project.short === oldTitle.slice(0, 12)) project.short = value.slice(0, 12);
        Store.save();
        render();
      }, 'inline-title');
      return;
    }
    if (projectShort) {
      var shortId = projectShort.getAttribute('data-project-short');
      var proj = Store.project(shortId);
      if (!proj) return;
      startInlineEdit(projectShort, proj.short || proj.title, function (value) {
        proj.short = value;
        Store.save();
        render();
      });
      return;
    }
    if (inboxTitle) {
      var itemId = inboxTitle.getAttribute('data-inbox-title');
      var item = findInboxItem(itemId);
      if (!item) return;
      startInlineEdit(inboxTitle, item.title, function (value) {
        item.title = value;
        Store.save();
        render();
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * 数据存储（本地 FastAPI + SQLite）
   * ------------------------------------------------------------------ */
  function setSync(state) {
    var el = document.getElementById('sync-status');
    if (!el) return;
    el.dataset.state = state;
    el.textContent = state === 'saving' ? '保存中…' : state === 'error' ? '保存失败，重试中…' : '已保存';
  }

  function showLoadError(err) {
    console.error(err);
    document.body.innerHTML = '<div class="boot-error"><div class="boot-card">' +
      '<h2>无法连接数据服务</h2>' +
      '<p>请确认服务已启动并检查网络；桌面版可查看数据目录下的 error.log。</p>' +
      '<button onclick="location.reload()">重试</button></div></div>';
  }

  function showLogin() {
    document.body.innerHTML = '<div class="boot-error"><div class="boot-card login-card">' +
      '<h2>GTD 工作台</h2>' +
      '<p>此服务器启用了访问保护，请输入部署时设置的访问口令。</p>' +
      '<form id="login-form" autocomplete="off">' +
        '<input class="input" id="login-token" type="password" placeholder="访问口令" autocomplete="current-password" required>' +
        '<button type="submit" class="btn btn-primary">进入</button>' +
      '</form>' +
      '<p class="login-error" id="login-error"></p>' +
    '</div></div>';
    var form = document.getElementById('login-form');
    var input = document.getElementById('login-token');
    var error = document.getElementById('login-error');
    if (input) input.focus();
    if (!form) return;
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var value = input ? input.value.trim() : '';
      if (!value) return;
      if (error) error.textContent = '';
      window.GTD_API.setToken(value);
      try {
        await window.GTD_API.getStateSnapshot();
        location.reload();
      } catch (err) {
        if (err && err.status === 401) {
          window.GTD_API.setToken('');
          if (error) error.textContent = '口令不正确，请重试。';
        } else if (error) {
          error.textContent = '连接失败：' + (err && err.message ? err.message : err);
        }
      }
    });
  }

  var Store = {
    data: null,
    revision: '',
    _saving: false,
    _dirty: false,
    _failed: false,
    _retry: null,
    _warned: false,

    load: async function () {
      if (!window.GTD_API) throw new Error('GTD_API missing');
      var snapshot = await window.GTD_API.getStateSnapshot();
      this.data = snapshot.state;
      this.revision = snapshot.revision || '';
      this.ensureSettings();
    },

    ensureSettings: function () {
      var changed = false;
      if (!Array.isArray(this.data.inboxItems)) { this.data.inboxItems = []; changed = true; }
      if (!Array.isArray(this.data.recurringTemplates)) { this.data.recurringTemplates = []; changed = true; }
      if (!Array.isArray(this.data.trash)) { this.data.trash = []; changed = true; }
      if (!this.data.settings) this.data.settings = {};
      if (!this.data.settings.quick) {
        this.data.settings.quick = { projectId: 'inbox', importance: DEFAULT_ENTRY_ATTRS.importance, urgency: DEFAULT_ENTRY_ATTRS.urgency, priority: DEFAULT_ENTRY_ATTRS.priority, monkey: 'mine', recurrence: 'none' };
        changed = true;
      }
      if (!this.data.settings.quick.recurrence) { this.data.settings.quick.recurrence = 'none'; changed = true; }
      if (!this.project(this.data.settings.quick.projectId)) this.data.settings.quick.projectId = 'inbox';
      this.data.tasks.forEach(function (t) {
        if (!t.recurrence) t.recurrence = 'none';
        if (!Array.isArray(t.images)) t.images = [];
      });
      if (!this.project(RECURRING_PROJECT_ID)) {
        var inboxIndex = -1;
        this.data.projects.forEach(function (p, i) { if (p.inbox) inboxIndex = i; });
        this.data.projects.splice(inboxIndex + 1, 0, {
          id: RECURRING_PROJECT_ID,
          title: '周期性任务',
          short: '周期任务',
          notes: '周期性任务模板默认每天生成一条任务，可设置提前生成条数；生成的任务是普通任务，可以排进今日计划并记录耗时。',
          status: 'doing',
          createdAt: todayStr(),
          plannedStart: '',
          plannedEnd: '',
          inbox: false
        });
        changed = true;
      }
      if (changed) this.save();
    },

    save: function () {
      this._dirty = true;
      this._flushSave();
    },

    _flushSave: function () {
      var self = this;
      if (self._saving || !window.GTD_API) return;
      self._saving = true;
      self._dirty = false;
      var snapshot = self.data;
      setSync('saving');
      window.GTD_API.saveState(snapshot).then(function (result) {
        self._failed = false;
        self._warned = false;
        if (result && result.revision) self.revision = result.revision;
        setSync('saved');
      }).catch(function (err) {
        console.error('save failed', err);
        self._failed = true;
        self._dirty = true;
        setSync('error');
        if (!self._warned) {
          self._warned = true;
          toast('保存失败，正在重试…');
        }
        clearTimeout(self._retry);
        self._retry = setTimeout(function () {
          self._failed = false;
          self._flushSave();
        }, 1500);
      }).finally(function () {
        self._saving = false;
        if (self._dirty && !self._failed) self._flushSave();
      });
    },

    reset: async function (mode) {
      this.data = await window.GTD_API.reset(mode || 'empty');
      this.ensureSettings();
      await this.syncRevision();
    },

    syncRevision: async function () {
      try {
        var result = await window.GTD_API.getRevision();
        this.revision = result && result.revision ? result.revision : '';
      } catch (err) { /* 取版本失败时忽略，下一次轮询会重试 */ }
    },
    project: function (id) {
      return this.data.projects.filter(function (p) { return p.id === id; })[0] || null;
    },
    task: function (id) {
      return this.data.tasks.filter(function (t) { return t.id === id; })[0] || null;
    },
    tasksOfProject: function (projectId) {
      return this.data.tasks.filter(function (t) { return t.projectId === projectId; });
    },
    day: function (date, create) {
      var d = this.data.days[date];
      if (!d && create) {
        d = { items: [] };
        this.data.days[date] = d;
      }
      return d || null;
    },
    tasksOfDay: function (date) {
      var day = this.data.days[date];
      if (!day) return [];
      var self = this;
      return day.items.map(function (item) {
        var task = self.task(item.taskId);
        return { item: item, task: task, project: task ? self.project(task.projectId) : null };
      }).filter(function (x) { return !!x.task; });
    },
    projectStats: function (projectId) {
      var tasks = this.tasksOfProject(projectId);
      var done = 0, active = 0, minutes = 0, assist = 0, stuck = 0;
      tasks.forEach(function (t) {
        if (t.status === 'done') done += 1;
        if (ACTIVE.indexOf(t.status) !== -1) active += 1;
        minutes += Number(t.totalMinutes) || 0;
        if (t.monkey !== 'mine') assist += 1;
        if (t.monkey === 'assist_blocked') stuck += 1;
      });
      return {
        total: tasks.length, done: done, active: active, minutes: minutes,
        assist: assist, stuck: stuck,
        pct: tasks.length ? Math.round(done / tasks.length * 100) : 0
      };
    }
  };

  /* ------------------------------------------------------------------ *
   * 界面状态
   * ------------------------------------------------------------------ */
  var filterOptionCache = {};

  var ui = {
    date: todayStr(),
    projectId: 'inbox',
    selected: {},          // 项目任务批量选择
    hideAssist: false,     // 四象限隐藏协助任务
    todaySort: 'priority', // 今日排序：priority | status | ddl | title | project | resp | quad | time
    todayDir: 'asc',       // 今日排序方向：asc | desc
    todayOrderDate: null,  // 属性编辑后冻结当前日期列表顺序，避免行立即跳动
    todayOrderIds: null,
    todayFilters: { project: [], resp: [], quad: [], prio: [], status: [], time: [] },
    projectSort: 'priority', // 项目任务排序：priority | status | ddl | title | resp | quad
    projectDir: 'asc',
    projectOrderProjectId: null,
    projectOrderIds: null,
    projectFilters: { resp: [], quad: [], prio: [], status: [], ddl: [] },
    hintClosed: false
  };
  function clearSelection() { ui.selected = {}; }
  function selectedIds() { return Object.keys(ui.selected); }
  function selectedCount() { return selectedIds().length; }

  /* ------------------------------------------------------------------ *
   * 快速录入默认属性
   * ------------------------------------------------------------------ */
  function quick() { return Store.data.settings.quick; }
  function quickQuad() {
    var q = quick();
    return quadrantOf({ importance: q.importance, urgency: q.urgency });
  }
  function cycleQuick(field) {
    var q = quick();
    if (field === 'quad') {
      var order = ['q1', 'q2', 'q3', 'q4'];
      var next = order[(order.indexOf(quickQuad()) + 1) % order.length];
      setQuadrant(q, next);
    } else if (field === 'prio') {
      q.priority = q.priority === 1 ? 2 : q.priority === 2 ? 3 : 1;
    } else if (field === 'resp') {
      q.monkey = q.monkey === 'mine' ? 'assist' : q.monkey === 'assist' ? 'assist_blocked' : 'mine';
    } else if (field === 'recurrence') {
      var recOrder = ['none', 'daily', 'weekdays', 'weekly', 'monthly'];
      q.recurrence = recOrder[(recOrder.indexOf(q.recurrence || 'none') + 1) % recOrder.length];
    }
    Store.save();
  }

  /* ------------------------------------------------------------------ *
   * 小组件
   * ------------------------------------------------------------------ */
  function quadTag(t) {
    var q = quadrantOf(t);
    return '<span class="quad q-' + q + '">' + QUAD_INFO[q].label + '</span>';
  }
  function prioTag(t) {
    return '<span class="prio p-' + t.priority + '"><i></i>' + PRIORITY_LABEL[t.priority] + '</span>';
  }
  function respTag(monkey) {
    var r = RESP_INFO[monkey] || RESP_INFO.mine;
    return '<span class="resp-badge resp-' + r.cls + '" data-tip="' + esc(r.desc) + '">' + r.label + '</span>';
  }
  function statusChip(status) {
    return '<span class="status-chip st-' + status + '">' + STATUS[status].label + '</span>';
  }
  function sourceBadge(source) {
    var info = SOURCE_INFO[source] || SOURCE_INFO.pool_planned;
    return '<span class="badge badge-src src-' + info.cls + '">' + info.label + '</span>';
  }
  function statusSelect(t) {
    var opts = STATUS_ORDER.map(function (s) {
      return '<option value="' + s + '"' + (s === t.status ? ' selected' : '') + '>' + STATUS[s].label + '</option>';
    }).join('');
    return '<select class="status-select st-' + t.status + '" data-action="set-status" data-id="' + t.id + '" aria-label="状态">' + opts + '</select>';
  }
  function quadSelect(t) {
    var q = quadrantOf(t);
    var opts = ['q1', 'q2', 'q3', 'q4'].map(function (x) {
      return '<option value="' + x + '"' + (x === q ? ' selected' : '') + '>' + QUAD_INFO[x].label + '</option>';
    }).join('');
    return '<select class="cell-select quad-select q-' + q + '" data-action="set-quad" data-id="' + t.id + '" aria-label="四象限">' + opts + '</select>';
  }
  function prioSelect(t) {
    var opts = [1, 2, 3].map(function (p) {
      return '<option value="' + p + '"' + (p === t.priority ? ' selected' : '') + '>' + PRIORITY_LABEL[p] + '</option>';
    }).join('');
    return '<select class="cell-select prio-select p-' + t.priority + '" data-action="set-prio" data-id="' + t.id + '" aria-label="优先级">' + opts + '</select>';
  }
  function respSelect(t) {
    var opts = Object.keys(RESP_INFO).map(function (k) {
      return '<option value="' + k + '"' + (k === t.monkey ? ' selected' : '') + '>' + RESP_INFO[k].label + '</option>';
    }).join('');
    return '<select class="cell-select resp-select resp-' + (RESP_INFO[t.monkey] || RESP_INFO.mine).cls + '" data-action="set-resp" data-id="' + t.id + '" aria-label="责任">' + opts + '</select>';
  }
  function projectLink(project) {
    if (!project) return '';
    return '<button type="button" class="proj-link" data-action="goto-project" data-id="' + project.id + '" data-tip="' + esc(project.title) + '">' +
      (project.inbox ? icon('inbox') : icon('folder')) + '<span>' + esc(project.short) + '</span></button>';
  }
  function projectOptions(selectedId) {
    var order = [];
    var inbox = Store.project('inbox');
    if (inbox) order.push(inbox);
    Store.data.projects.filter(function (p) { return !p.inbox; }).forEach(function (p) { order.push(p); });
    return order.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === selectedId ? ' selected' : '') + '>' + esc(p.short || p.title) + '</option>';
    }).join('');
  }
  function quickChip(field, label, cls) {
    return '<button type="button" class="chip-btn ' + cls + '" data-action="cycle-quick" data-field="' + field + '" data-tip="点击切换，下一条新任务沿用">' + label + '</button>';
  }
  function quickBar(ctx) {
    var q = quick();
    var project = Store.project(q.projectId) || Store.project('inbox');
    var projectControl = ctx.scope === 'project'
      ? '<span class="qa-project" data-tip="' + esc(ctx.project.title) + '">' + icon('folder') + esc(ctx.project.short) + '</span>'
      : '<select class="select-compact" data-quick-project aria-label="归属项目">' + projectOptions(q.projectId) + '</select>';
    var inputId = ctx.scope === 'today' ? 'today-quick-input' : 'project-quick-input';
    var placeholder = ctx.scope === 'today'
      ? '快速添加当天事项，回车连续创建…'
      : '快速添加行动项，回车连续创建…';
    return '<div class="quick-add card">' +
      '<div class="qa-head">' + icon('bolt') + '<b>快速录入</b>' +
        '<span class="qa-hint">属性沿用上一条 · 回车创建 · 表格里可直接微调</span>' +
      '</div>' +
      '<div class="qa-row">' +
        '<input class="qa-input" id="' + inputId + '" data-quick-scope="' + ctx.scope + '"' +
          (ctx.scope === 'project' ? ' data-quick-projectid="' + ctx.project.id + '"' : '') +
          ' placeholder="' + esc(placeholder) + '" autocomplete="off">' +
        projectControl +
        quickChip('quad', QUAD_INFO[quickQuad()].label, 'q-' + quickQuad()) +
        quickChip('prio', '优先级 ' + PRIORITY_LABEL[q.priority], 'p-' + q.priority) +
        quickChip('resp', '责任 ' + RESP_INFO[q.monkey].short, 'resp-' + RESP_INFO[q.monkey].cls) +
        quickChip('recurrence', '重复 ' + ((q.recurrence && q.recurrence !== 'none') ? RECURRENCE_INFO[q.recurrence].label : '不重复'), 'rec-' + (q.recurrence || 'none')) +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="paste-import">' + icon('clipboard') + ' 批量粘贴</button>' +
      '</div>' +
    '</div>';
  }
  function dayChip(date, label) {
    var entries = Store.tasksOfDay(date).filter(function (e) { return !e.item.removed; });
    var total = entries.length;
    var done = entries.filter(function (e) { return e.task.status === 'done'; }).length;
    return '<button type="button" class="day-chip' + (ui.date === date ? ' active' : '') + '" data-action="go-date" data-date="' + date + '">' +
      '<span>' + label + '</span><b>' + (total ? done + '/' + total : '—') + '</b></button>';
  }
  function dayChips() {
    var t = todayStr();
    return '<div class="day-strip">' + dayChip(t, '今天') + dayChip(addDaysStr(t, -1), '昨天') + dayChip(addDaysStr(t, -2), '前天') +
      '<button type="button" class="day-chip ghost" data-action="open-history">更多日期…</button>' +
      '<span class="spacer"></span>' +
      '<select id="today-sort" class="select-compact" aria-label="今日排序">' +
        Object.keys(TODAY_SORT_LABEL).map(function (key) {
          return '<option value="' + key + '"' + (ui.todaySort === key ? ' selected' : '') + '>' + TODAY_SORT_LABEL[key] + '</option>';
        }).join('') +
      '</select></div>';
  }
  function empty(text, iconName) {
    return '<div class="empty">' + icon(iconName || 'layers') + '<p>' + esc(text) + '</p></div>';
  }

  /* ------------------------------------------------------------------ *
   * 弹层 / toast 基础设施
   * ------------------------------------------------------------------ */
  var modalRoot = document.getElementById('modal-root');
  var drawerRoot = document.getElementById('drawer-root');
  var toastRoot = document.getElementById('toast-root');
  var drawerAutosaveTimer = null;
  var drawerAutosaveFlush = null;
  var drawerAutosaveDirty = false;

  function setDrawerAutosaveState(text) {
    var el = $('#drawer-autosave-state');
    if (el) el.textContent = text;
  }

  function markDrawerAutosave(flush) {
    drawerAutosaveFlush = flush;
    drawerAutosaveDirty = true;
    setDrawerAutosaveState('正在保存…');
    clearTimeout(drawerAutosaveTimer);
    drawerAutosaveTimer = setTimeout(flushDrawerAutosave, 400);
  }

  function flushDrawerAutosave() {
    if (drawerAutosaveTimer) {
      clearTimeout(drawerAutosaveTimer);
      drawerAutosaveTimer = null;
    }
    if (!drawerAutosaveFlush || !drawerAutosaveDirty) return true;
    var flush = drawerAutosaveFlush;
    drawerAutosaveDirty = false;
    var ok = flush();
    if (ok === false) drawerAutosaveDirty = true;
    return ok !== false;
  }

  function resetDrawerAutosave() {
    if (drawerAutosaveTimer) {
      clearTimeout(drawerAutosaveTimer);
      drawerAutosaveTimer = null;
    }
    drawerAutosaveFlush = null;
    drawerAutosaveDirty = false;
  }

  function bindDrawerAutosave(form, saveFn) {
    function queue() {
      markDrawerAutosave(function () { return saveFn({ silent: true }); });
    }
    form.addEventListener('input', queue);
    form.addEventListener('change', queue);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      markDrawerAutosave(function () { return saveFn({ silent: true }); });
      flushDrawerAutosave();
    });
  }

  var modalAutosaveTimer = null;
  var modalAutosaveFlush = null;
  var modalAutosaveDirty = false;
  var modalCloseHook = null;

  function setModalAutosaveState(text) {
    var el = $('#modal-autosave-state');
    if (el) el.textContent = text;
  }

  function markModalAutosave(flush) {
    modalAutosaveFlush = flush;
    modalAutosaveDirty = true;
    setModalAutosaveState('正在保存…');
    clearTimeout(modalAutosaveTimer);
    modalAutosaveTimer = setTimeout(flushModalAutosave, 400);
  }

  function flushModalAutosave() {
    if (modalAutosaveTimer) {
      clearTimeout(modalAutosaveTimer);
      modalAutosaveTimer = null;
    }
    if (!modalAutosaveFlush || !modalAutosaveDirty) return true;
    var flush = modalAutosaveFlush;
    modalAutosaveDirty = false;
    var ok = flush();
    if (ok === false) modalAutosaveDirty = true;
    return ok !== false;
  }

  function resetModalAutosave() {
    if (modalAutosaveTimer) {
      clearTimeout(modalAutosaveTimer);
      modalAutosaveTimer = null;
    }
    modalAutosaveFlush = null;
    modalAutosaveDirty = false;
  }

  function bindModalAutosave(form, saveFn) {
    function queue() {
      markModalAutosave(function () { return saveFn({ silent: true }); });
    }
    form.addEventListener('input', queue);
    form.addEventListener('change', queue);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      markModalAutosave(function () { return saveFn({ silent: true }); });
      flushModalAutosave();
    });
  }

  function syncOverlayScrollLock() {
    var open = !!(document.querySelector('#drawer-root .drawer') || document.querySelector('#modal-root .modal'));
    document.documentElement.classList.toggle('overlay-open', open);
    document.body.classList.toggle('overlay-open', open);
  }
  function openModal(html, opts) {
    opts = opts || {};
    closeModal();
    modalRoot.innerHTML = '<div class="modal-overlay" id="modal-overlay"><div class="modal' +
      (opts.size === 'lg' ? ' modal-lg' : '') + '">' + html + '</div></div>';
    modalCloseHook = opts.onClose || null;
    syncOverlayScrollLock();
    var overlay = $('#modal-overlay');
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModal();
    });
    if (opts.onMount) opts.onMount(modalRoot);
  }
  function closeModal() {
    var saved = flushModalAutosave();
    var hook = modalCloseHook;
    modalCloseHook = null;
    resetModalAutosave();
    modalRoot.innerHTML = '';
    syncOverlayScrollLock();
    if (hook && saved) hook();
  }
  function closeDrawer() {
    flushDrawerAutosave();
    resetDrawerAutosave();
    drawerRoot.innerHTML = '';
    ui.drawerTask = null;
    ui.drawerProject = null;
    syncOverlayScrollLock();
  }
  function closeFilterMenu() {
    $$('.filter-menu[data-popover]').forEach(function (el) { el.remove(); });
    $$('[data-action="open-filter-menu"][aria-expanded="true"]').forEach(function (btn) {
      btn.setAttribute('aria-expanded', 'false');
    });
  }
  function closePopover() {
    $$('[data-popover]').forEach(function (el) { el.remove(); });
    $$('[data-action="open-filter-menu"][aria-expanded="true"]').forEach(function (btn) {
      btn.setAttribute('aria-expanded', 'false');
    });
  }

  function positionFilterMenu(menu, trigger) {
    if (!menu || !trigger) return;
    menu.style.left = '0px';
    menu.style.top = '0px';
    var rect = trigger.getBoundingClientRect();
    var box = menu.getBoundingClientRect();
    var left = Math.max(8, Math.min(rect.left, window.innerWidth - box.width - 8));
    var top = rect.bottom + 4;
    if (top + box.height > window.innerHeight - 8) top = Math.max(8, rect.top - box.height - 4);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  function syncOpenFilterMenu() {
    var menu = $('.filter-menu[data-popover]');
    if (!menu) return;
    var kind = menu.getAttribute('data-filter-kind');
    var key = menu.getAttribute('data-filter-key');
    var trigger = $('[data-action="open-filter-menu"][data-filter-kind="' + kind + '"][data-filter-key="' + key + '"]');
    if (!trigger) { menu.remove(); return; }
    trigger.setAttribute('aria-expanded', 'true');
    positionFilterMenu(menu, trigger);
  }

  function openFilterMenu(kind, key, trigger) {
    closePopover();
    var options = filterOptionCache[filterOptionCacheKey(kind, key)] || [];
    var filters = kind === 'today' ? ui.todayFilters : ui.projectFilters;
    var selected = filterSelected(filters, key);
    var label = trigger.getAttribute('data-filter-label') || '';
    var menu = document.createElement('div');
    menu.className = 'filter-menu';
    menu.setAttribute('data-popover', 'filter');
    menu.setAttribute('data-filter-kind', kind);
    menu.setAttribute('data-filter-key', key);
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', '筛选' + label);
    menu.innerHTML =
      '<div class="filter-menu-head"><b>' + esc(label) + '</b>' +
        '<button type="button" class="filter-menu-clear" data-action="clear-filter-key" data-filter-kind="' + esc(kind) + '" data-filter-key="' + esc(key) + '">清空</button>' +
      '</div>' +
      '<div class="filter-menu-list">' +
        (options.length ? options.map(function (opt) {
          var value = String(opt.value);
          return '<label class="filter-option"><input type="checkbox" data-filter-option data-filter-kind="' + esc(kind) +
            '" data-filter-key="' + esc(key) + '" value="' + esc(value) + '"' + (selected.indexOf(value) !== -1 ? ' checked' : '') + '>' +
            '<span class="filter-option-label">' + esc(opt.label) + '</span></label>';
        }).join('') : '<div class="filter-menu-empty">暂无可选项</div>') +
      '</div>' +
      '<div class="filter-menu-foot"><span>可多选，同列任一命中即显示</span></div>';
    document.body.appendChild(menu);
    trigger.setAttribute('aria-expanded', 'true');
    positionFilterMenu(menu, trigger);
    var first = menu.querySelector('input[type="checkbox"]');
    if (first) {
      try { first.focus({ preventScroll: true }); } catch (err) { /* 旧浏览器忽略 */ }
    }
  }

  function toast(msg) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = icon('check') + '<span>' + esc(msg) + '</span>';
    toastRoot.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 200);
    }, 2200);
  }

  /* ------------------------------------------------------------------ *
   * 渲染入口
   * ------------------------------------------------------------------ */
  function currentRoute() {
    var h = location.hash.replace(/^#\/?/, '');
    if (h === 'pool') return 'projects';
    return ['today', 'inbox', 'projects', 'matrix', 'review', 'trash', 'about'].indexOf(h) !== -1 ? h : 'today';
  }

  function updateSidebar() {
    var route = currentRoute();
    $$('.nav-item').forEach(function (a) {
      a.classList.toggle('active', a.dataset.nav === route);
    });
    var tcount = Store.tasksOfDay(ui.date).filter(function (e) { return !e.item.removed; }).length;
    var pcount = Store.data.projects.filter(function (p) { return !p.inbox && p.id !== RECURRING_PROJECT_ID && projectIsActive(p); }).length;
    var icount = (Store.data.inboxItems || []).length;
    var trashCount = (Store.data.trash || []).length;
    var c0 = $('#count-inbox'), c1 = $('#count-today'), c2 = $('#count-pool'), c3 = $('#count-trash');
    if (c0) c0.textContent = icount ? String(icount) : '';
    if (c1) c1.textContent = tcount ? String(tcount) : '';
    if (c2) c2.textContent = pcount ? String(pcount) : '';
    if (c3) c3.textContent = trashCount ? String(trashCount) : '';
    var fabCount = $('#fab-count');
    if (fabCount) {
      fabCount.textContent = icount ? String(icount) : '';
      fabCount.style.display = icount ? 'inline-flex' : 'none';
    }
    var inboxHint = $('#side-inbox-hint');
    if (inboxHint) inboxHint.textContent = icount ? '收集箱 ' + icount + ' 条待澄清' : '收集箱已清空';
  }

  function render(opts) {
    opts = opts || {};
    hideTip();
    var route = currentRoute();
    var view = $('#view');
    if (route === 'inbox') view.innerHTML = viewInbox();
    else if (route === 'projects') view.innerHTML = viewProjects();
    else if (route === 'matrix') view.innerHTML = viewMatrix();
    else if (route === 'review') view.innerHTML = viewReview();
    else if (route === 'trash') view.innerHTML = viewTrash();
    else if (route === 'about') view.innerHTML = viewAbout();
    else view.innerHTML = viewToday();
    updateSidebar();
    syncOpenFilterMenu();
    if (opts.focus) {
      var el = $(opts.focus);
      if (el && el.focus) {
        el.focus();
        try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* 非文本输入 */ }
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * 页面：今日工作台
   * ------------------------------------------------------------------ */
  function todaySortValue(entry, key) {
    var t = entry.task;
    if (key === 'title') return t.title || '';
    if (key === 'project') return entry.project ? (entry.project.short || entry.project.title || '') : '';
    if (key === 'resp') return RESP_ORDER.indexOf(t.monkey);
    if (key === 'quad') return QUAD_ORDER.indexOf(quadrantOf(t));
    if (key === 'status') return TODAY_STATUS_ORDER[t.status] == null ? 99 : TODAY_STATUS_ORDER[t.status];
    if (key === 'time') return Number(entry.item.minutes) || 0;
    if (key === 'ddl') return t.plannedEnd || '9999-12-31';
    return Number(t.priority) || 3;
  }

  function compareSortValues(av, bv, dir) {
    var cmp;
    if (typeof av === 'string' || typeof bv === 'string') {
      cmp = String(av == null ? '' : av).localeCompare(String(bv == null ? '' : bv), 'zh-CN');
    } else {
      cmp = av - bv;
    }
    return dir === 'desc' ? -cmp : cmp;
  }

  function sortTodayEntries(entries) {
    var key = TODAY_SORT_DEFAULT_DIR[ui.todaySort] ? ui.todaySort : 'priority';
    var dir = ui.todayDir === 'desc' ? 'desc' : 'asc';
    return entries.slice().sort(function (a, b) {
      var ad = isDone(a.task), bd = isDone(b.task);
      if (ad !== bd) return ad ? 1 : -1;
      if (key === 'ddl' && !!a.task.plannedEnd !== !!b.task.plannedEnd) {
        return a.task.plannedEnd ? -1 : 1;
      }
      var d = compareSortValues(todaySortValue(a, key), todaySortValue(b, key), dir);
      if (d) return d;
      if (key !== 'priority') {
        d = (Number(a.task.priority) || 3) - (Number(b.task.priority) || 3);
        if (d) return d;
      }
      if (key !== 'status') {
        d = todaySortValue(a, 'status') - todaySortValue(b, 'status');
        if (d) return d;
      }
      if (key !== 'ddl') {
        var ap = a.task.plannedEnd || '9999-12-31';
        var bp = b.task.plannedEnd || '9999-12-31';
        if (ap !== bp) return ap.localeCompare(bp);
      }
      d = String(a.task.title || '').localeCompare(String(b.task.title || ''), 'zh-CN');
      if (d) return d;
      return String(a.task.id).localeCompare(String(b.task.id));
    });
  }

  function clearTodayOrder() {
    ui.todayOrderDate = null;
    ui.todayOrderIds = null;
  }

  function freezeTodayOrder() {
    if (currentRoute() !== 'today') return;
    if (ui.todayOrderDate === ui.date && ui.todayOrderIds) return;
    var all = Store.tasksOfDay(ui.date).filter(function (entry) { return !entry.item.removed; });
    if (!all.length) return;
    ui.todayOrderDate = ui.date;
    ui.todayOrderIds = sortTodayEntries(all).map(function (entry) { return entry.task.id; });
  }

  function applyTodayOrder(entries, orderIds) {
    var positions = {};
    entries.forEach(function (entry, index) { positions[entry.task.id] = index; });
    var rank = {};
    (orderIds || []).forEach(function (id, index) { rank[id] = index; });
    return entries.slice().sort(function (a, b) {
      var ar = rank[a.task.id];
      var br = rank[b.task.id];
      if (ar != null && br != null) return ar - br;
      if (ar != null) return -1;
      if (br != null) return 1;
      return positions[a.task.id] - positions[b.task.id];
    });
  }

  function filterSelected(filters, key) {
    var value = filters ? filters[key] : null;
    if (Array.isArray(value)) return value;
    return value ? [String(value)] : [];
  }

  function filterIncludes(filters, key, value) {
    var list = filterSelected(filters, key);
    if (!list.length) return true;
    return list.indexOf(String(value == null ? '' : value)) !== -1;
  }

  function filterOptionCacheKey(kind, key) { return kind + ':' + key; }

  function filterValueLabel(options, value) {
    for (var i = 0; i < options.length; i += 1) {
      if (String(options[i].value) === String(value)) return options[i].label;
    }
    return String(value);
  }

  function filterControl(kind, key, label, options, filters, allLabel) {
    options = options || [];
    filterOptionCache[filterOptionCacheKey(kind, key)] = options;
    var selected = filterSelected(filters, key);
    var labels = selected.map(function (value) { return filterValueLabel(options, value); });
    var summary = !selected.length ? (allLabel || '全部') : labels.length === 1 ? labels[0] : '已选 ' + labels.length + ' 项';
    var detail = !selected.length ? (allLabel || '全部') : labels.join('、');
    return '<button type="button" class="filter-btn' + (selected.length ? ' is-active' : '') + '"' +
      ' data-action="open-filter-menu" data-filter-kind="' + esc(kind) + '" data-filter-key="' + esc(key) + '"' +
      ' data-filter-label="' + esc(label) + '" aria-haspopup="true" aria-expanded="false"' +
      ' aria-label="筛选' + esc(label) + '（可多选）" title="' + esc(detail) + '">' +
      '<span class="filter-btn-text">' + esc(summary) + '</span>' +
      '<span class="filter-btn-caret" aria-hidden="true"></span>' +
    '</button>';
  }

  function clearTodayFilters() {
    ui.todayFilters = { project: [], resp: [], quad: [], prio: [], status: [], time: [] };
  }

  function todayFiltersActive() {
    var filters = ui.todayFilters || {};
    for (var i = 0; i < TODAY_FILTER_KEYS.length; i += 1) {
      if (filterSelected(filters, TODAY_FILTER_KEYS[i]).length) return true;
    }
    return false;
  }

  function todayEntryMatches(entry) {
    var t = entry.task;
    var f = ui.todayFilters || {};
    if (!filterIncludes(f, 'project', entry.project ? entry.project.id : '')) return false;
    if (!filterIncludes(f, 'resp', t.monkey)) return false;
    if (!filterIncludes(f, 'quad', quadrantOf(t))) return false;
    if (!filterIncludes(f, 'prio', String(t.priority))) return false;
    if (!filterIncludes(f, 'status', t.status)) return false;
    var times = filterSelected(f, 'time');
    if (times.length) {
      var mins = Number(entry.item.minutes) || 0;
      var timeMatched = times.some(function (value) {
        if (value === 'has') return mins > 0;
        if (value === 'none') return mins <= 0;
        if (value === 'gte30') return mins >= 30;
        if (value === 'gte60') return mins >= 60;
        return false;
      });
      if (!timeMatched) return false;
    }
    return true;
  }

  function todayFilterSelect(key, label, options) {
    return filterControl('today', key, label, options, ui.todayFilters);
  }

  function setTodaySort(key) {
    if (!TODAY_SORT_DEFAULT_DIR[key]) return;
    clearTodayOrder();
    if (ui.todaySort === key) {
      ui.todayDir = ui.todayDir === 'desc' ? 'asc' : 'desc';
    } else {
      ui.todaySort = key;
      ui.todayDir = TODAY_SORT_DEFAULT_DIR[key];
    }
  }

  function todayTh(key, label, style, filterHtml) {
    var active = ui.todaySort === key;
    var dir = ui.todayDir === 'desc' ? 'desc' : 'asc';
    var arrow = active ? (dir === 'desc' ? '↓' : '↑') : '↕';
    var tip = active
      ? '当前' + (dir === 'desc' ? '降序' : '升序') + '，点击切换'
      : '点击按「' + label + '」排序';
    return '<th' + (style ? ' style="' + style + '"' : '') +
      (active ? ' aria-sort="' + (dir === 'desc' ? 'descending' : 'ascending') + '"' : '') + '>' +
      '<button type="button" class="th-sort-btn' + (active ? ' is-sorted' : '') + '" data-action="sort-today" data-sort="' + key + '" data-tip="' + tip + '">' +
        label + '<span class="sort-ind" aria-hidden="true">' + arrow + '</span>' +
      '</button>' +
      (filterHtml ? '<div class="th-filter">' + filterHtml + '</div>' : '') +
    '</th>';
  }

  function clearProjectFilters() {
    ui.projectFilters = { resp: [], quad: [], prio: [], status: [], ddl: [] };
  }

  function projectFiltersActive() {
    var filters = ui.projectFilters || {};
    for (var i = 0; i < PROJECT_FILTER_KEYS.length; i += 1) {
      if (filterSelected(filters, PROJECT_FILTER_KEYS[i]).length) return true;
    }
    return false;
  }

  function projectTaskMatchesFilter(task) {
    var f = ui.projectFilters || {};
    if (!filterIncludes(f, 'resp', task.monkey)) return false;
    if (!filterIncludes(f, 'quad', quadrantOf(task))) return false;
    if (!filterIncludes(f, 'prio', String(task.priority))) return false;
    if (!filterIncludes(f, 'status', task.status)) return false;
    var ddls = filterSelected(f, 'ddl');
    if (ddls.length) {
      var due = dueInfo(task);
      if (!due) return false;
      var ddlMatched = ddls.some(function (value) {
        if (value === 'overdue') return due.state === 'overdue';
        if (value === 'today') return due.state === 'today';
        if (value === 'soon') return due.state === 'today' || due.state === 'soon';
        return false;
      });
      if (!ddlMatched) return false;
    }
    return true;
  }

  function projectFilterSelect(key, label, options, allLabel) {
    return filterControl('project', key, label, options, ui.projectFilters, allLabel);
  }

  function clearProjectOrder() {
    ui.projectOrderProjectId = null;
    ui.projectOrderIds = null;
  }

  function freezeProjectOrder() {
    if (currentRoute() !== 'projects') return;
    var projectId = ui.projectId;
    if (!projectId || projectId === RECURRING_PROJECT_ID) return;
    if (ui.projectOrderProjectId === projectId && ui.projectOrderIds) return;
    var all = Store.tasksOfProject(projectId);
    if (!all.length) return;
    ui.projectOrderProjectId = projectId;
    ui.projectOrderIds = sortProjectTasks(all).map(function (task) { return task.id; });
  }

  function applyProjectOrder(tasks, orderIds) {
    var positions = {};
    tasks.forEach(function (task, index) { positions[task.id] = index; });
    var rank = {};
    (orderIds || []).forEach(function (id, index) { rank[id] = index; });
    return tasks.slice().sort(function (a, b) {
      var ar = rank[a.id];
      var br = rank[b.id];
      if (ar != null && br != null) return ar - br;
      if (ar != null) return -1;
      if (br != null) return 1;
      return positions[a.id] - positions[b.id];
    });
  }

  function setProjectSort(key) {
    if (!PROJECT_SORT_DEFAULT_DIR[key]) return;
    clearProjectOrder();
    if (ui.projectSort === key) {
      ui.projectDir = ui.projectDir === 'desc' ? 'asc' : 'desc';
    } else {
      ui.projectSort = key;
      ui.projectDir = PROJECT_SORT_DEFAULT_DIR[key];
    }
  }

  function freezeTaskOrder() {
    if (currentRoute() === 'today') freezeTodayOrder();
    else if (currentRoute() === 'projects') freezeProjectOrder();
  }

  function projectSortValue(task, key) {
    if (key === 'title') return task.title || '';
    if (key === 'resp') return RESP_ORDER.indexOf(task.monkey);
    if (key === 'quad') return QUAD_ORDER.indexOf(quadrantOf(task));
    if (key === 'status') return TODAY_STATUS_ORDER[task.status] == null ? 99 : TODAY_STATUS_ORDER[task.status];
    if (key === 'ddl') return task.plannedEnd || '9999-12-31';
    return Number(task.priority) || 3;
  }

  function sortProjectTasks(tasks) {
    var key = PROJECT_SORT_DEFAULT_DIR[ui.projectSort] ? ui.projectSort : 'priority';
    var dir = ui.projectDir === 'desc' ? 'desc' : 'asc';
    return tasks.slice().sort(function (a, b) {
      var ad = isDone(a), bd = isDone(b);
      if (ad !== bd) return ad ? 1 : -1;
      if (key === 'ddl' && !!a.plannedEnd !== !!b.plannedEnd) return a.plannedEnd ? -1 : 1;
      var d = compareSortValues(projectSortValue(a, key), projectSortValue(b, key), dir);
      if (d) return d;
      if (key !== 'priority') {
        d = (Number(a.priority) || 3) - (Number(b.priority) || 3);
        if (d) return d;
      }
      if (key !== 'status') {
        d = compareSortValues(projectSortValue(a, 'status'), projectSortValue(b, 'status'), 'asc');
        if (d) return d;
      }
      if (key !== 'ddl') {
        var ap = a.plannedEnd || '9999-12-31';
        var bp = b.plannedEnd || '9999-12-31';
        if (ap !== bp) return ap.localeCompare(bp);
      }
      d = String(a.title || '').localeCompare(String(b.title || ''), 'zh-CN');
      if (d) return d;
      return String(a.id).localeCompare(String(b.id));
    });
  }

  function projectTh(key, label, style, filterHtml) {
    var active = ui.projectSort === key;
    var dir = ui.projectDir === 'desc' ? 'desc' : 'asc';
    var arrow = active ? (dir === 'desc' ? '↓' : '↑') : '↕';
    var tip = active
      ? '当前' + (dir === 'desc' ? '降序' : '升序') + '，点击切换'
      : '点击按「' + label + '」排序';
    return '<th' + (style ? ' style="' + style + '"' : '') +
      (active ? ' aria-sort="' + (dir === 'desc' ? 'descending' : 'ascending') + '"' : '') + '>' +
      '<button type="button" class="th-sort-btn' + (active ? ' is-sorted' : '') + '" data-action="sort-project" data-sort="' + key + '" data-tip="' + tip + '">' +
        label + '<span class="sort-ind" aria-hidden="true">' + arrow + '</span>' +
      '</button>' +
      (filterHtml ? '<div class="th-filter">' + filterHtml + '</div>' : '') +
    '</th>';
  }

  function ddlOverview(limit) {
    var tasks = Store.data.tasks.filter(function (t) { return !isDone(t) && t.plannedEnd; });
    tasks.sort(function (a, b) { return a.plannedEnd.localeCompare(b.plannedEnd); });
    var counts = { overdue: 0, today: 0, soon: 0 };
    tasks.forEach(function (t) {
      var due = dueInfo(t);
      if (!due) return;
      if (due.state === 'overdue') counts.overdue += 1;
      else if (due.state === 'today') counts.today += 1;
      else if (due.state === 'soon') counts.soon += 1;
    });
    return { tasks: tasks.slice(0, limit || 5), counts: counts, total: tasks.length };
  }

  function ddlReminder() {
    var overview = ddlOverview(5);
    if (!overview.total) return '';
    var counts = overview.counts;
    return '<div class="card ddl-reminder">' +
      '<div class="ddl-head">' + icon('alert') + '<b>DDL 提醒</b>' +
        '<span class="ddl-counts">' +
          (counts.overdue ? '<em class="overdue">逾期 ' + counts.overdue + '</em>' : '') +
          (counts.today ? '<em class="today">今天截止 ' + counts.today + '</em>' : '') +
          (counts.soon ? '<em>3 天内 ' + counts.soon + '</em>' : '') +
          (!counts.overdue && !counts.today && !counts.soon ? '<em>暂无临近截止</em>' : '') +
        '</span>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="open-ddl-list">查看全部 ' + overview.total + '</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="sort-ddl">按 DDL 排序</button>' +
      '</div>' +
      '<div class="ddl-items">' +
        overview.tasks.map(function (t) {
          return '<div class="ddl-item">' +
            '<button type="button" class="ddl-item-main" data-action="open-task" data-id="' + t.id + '">' +
              '<span class="ddl-item-title">' + esc(t.title) + '</span>' + ddlBadge(t) +
            '</button>' +
            (inToday(t.id)
              ? '<span class="ddl-in">已在今日</span>'
              : '<button type="button" class="ddl-add" data-action="add-to-day" data-id="' + t.id + '" data-tip="加入今日">' +
                  icon('plus') + '<span>今日</span>' +
                '</button>') +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function openDdlList() {
    var all = Store.data.tasks.filter(function (t) { return !isDone(t) && t.plannedEnd; });
    all.sort(function (a, b) { return a.plannedEnd.localeCompare(b.plannedEnd); });
    var rows = all.map(function (t) {
      var project = Store.project(t.projectId);
      return '<div class="list-row" data-ctx-task="' + t.id + '">' +
        '<span class="l-title ddl-open" data-action="open-task" data-id="' + t.id + '">' + esc(t.title) + '</span>' +
        '<span class="l-side">' + esc(project ? project.short : '') + '</span>' +
        ddlBadge(t) + statusChip(t.status) +
        (inToday(t.id)
          ? '<span class="badge badge-soft">已在今日</span>'
          : '<button type="button" class="btn btn-sm" data-action="add-to-day" data-id="' + t.id + '" data-tip="加入今日">' + icon('plus') + ' 加入今日</button>') +
      '</div>';
    }).join('');
    openModal(
      '<div class="modal-head"><div style="flex:1"><h2>DDL 一览</h2>' +
        '<p>所有设置了截止日期的未完成任务，按截止日期从近到远排序。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="list-plain">' +
        (rows || '<div class="m-empty">没有设置截止日期的未完成任务</div>') +
      '</div></div>' +
      '<div class="modal-foot"><span class="muted">共 ' + all.length + ' 项</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">关闭</button></div>'
    );
  }

  function historyAddBar(entries, isToday) {
    if (isToday || ui.date >= todayStr()) return '';
    var unfinished = entries.filter(function (e) { return !isDone(e.task); });
    if (!unfinished.length) return '';
    var addable = unfinished.filter(function (e) { return !inToday(e.task.id); });
    if (!addable.length) return '';
    var detail = addable.length === unfinished.length
      ? '可以把它们加入今日工作台继续处理。'
      : '其中 ' + addable.length + ' 项可以加入今日工作台。';
    return '<div class="plan-bar">' +
      '<span class="pb-ico">' + icon('calendar-plus') + '</span>' +
      '<div class="pb-body"><b>这一天还有 ' + unfinished.length + ' 项未完成</b><span>' + detail + '</span></div>' +
      '<button type="button" class="btn btn-sm" data-action="add-history-unfinished" data-date="' + esc(ui.date) + '">' +
        icon('calendar-plus') + ' ' + (addable.length > 1 ? '全部加入今日' : '加入今日') +
      '</button>' +
    '</div>';
  }

  function viewToday() {
    var date = ui.date;
    var isToday = date === todayStr();
    var allEntries = Store.tasksOfDay(date);
    var entries = allEntries.filter(function (e) { return !e.item.removed; });
    var removedEntries = allEntries.filter(function (e) { return !!e.item.removed; });
    var total = entries.length;
    var done = entries.filter(function (e) { return e.task.status === 'done'; }).length;
    var doing = entries.filter(function (e) { return e.task.status === 'doing'; }).length;
    var blocked = entries.filter(function (e) { return e.task.status === 'blocked'; }).length;
    var followup = entries.filter(function (e) { return e.task.status === 'followup'; }).length;
    var assist = entries.filter(function (e) { return e.task.monkey !== 'mine'; }).length;
    var minutes = entries.reduce(function (s, e) { return s + (Number(e.item.minutes) || 0); }, 0);
    var adhoc = entries.filter(function (e) { return e.item.source === 'adhoc'; }).length;
    var planned = entries.filter(function (e) { return e.item.source === 'pool_planned'; }).length;
    var unplanned = entries.filter(function (e) { return e.item.source === 'pool_unplanned'; }).length;
    var rate = total ? Math.round(done / total * 100) : 0;
    if (!ui.todayFilters) clearTodayFilters();
    var hasFilters = todayFiltersActive();
    var visibleEntries = hasFilters ? entries.filter(todayEntryMatches) : entries;
    if (ui.todayOrderDate && ui.todayOrderDate !== date) clearTodayOrder();
    var sorted = sortTodayEntries(visibleEntries);
    if (ui.todayOrderDate === date && ui.todayOrderIds) {
      sorted = applyTodayOrder(sorted, ui.todayOrderIds);
    }
    var projectMap = {};
    entries.forEach(function (entry) {
      if (entry.project) projectMap[entry.project.id] = entry.project;
    });
    filterSelected(ui.todayFilters, 'project').forEach(function (pid) {
      if (!projectMap[pid]) {
        var selectedProject = Store.project(pid);
        if (selectedProject) projectMap[selectedProject.id] = selectedProject;
      }
    });
    var projectFilterOptions = Object.keys(projectMap).map(function (pid) {
      var project = projectMap[pid];
      return { value: pid, label: project.short || project.title };
    }).sort(function (a, b) { return String(a.label).localeCompare(String(b.label), 'zh-CN'); });
    var filterHtml = {
      project: todayFilterSelect('project', '项目', projectFilterOptions),
      resp: todayFilterSelect('resp', '责任', RESP_ORDER.map(function (key) {
        return { value: key, label: RESP_INFO[key].short };
      })),
      quad: todayFilterSelect('quad', '四象限', QUAD_ORDER.map(function (key) {
        return { value: key, label: QUAD_INFO[key].short };
      })),
      prio: todayFilterSelect('prio', '优先级', [1, 2, 3].map(function (p) {
        return { value: String(p), label: PRIORITY_LABEL[p] };
      })),
      status: todayFilterSelect('status', '状态', STATUS_ORDER.map(function (key) {
        return { value: key, label: STATUS[key].label };
      })),
      time: todayFilterSelect('time', '当日耗时', [
        { value: 'has', label: '有记录' },
        { value: 'none', label: '未记录' },
        { value: 'gte30', label: '≥30m' },
        { value: 'gte60', label: '≥60m' }
      ])
    };
    var clearFilterHtml = hasFilters
      ? '<button type="button" class="filter-clear" data-action="clear-today-filters">清除筛选</button>'
      : '';

    var hint = (!ui.hintClosed && isToday) ? (
      '<div class="hint">' + icon('info') +
      '<div><b>小提示：</b>按 <b>N</b> 收集到「工作收集箱」；也可以从项目直接拖任务到左侧「今日工作台」。表格里的图标按钮悬停可看功能。</div>' +
      '<button type="button" class="btn btn-icon btn-ghost hint-close" data-action="dismiss-hint" data-tip="知道了">' + icon('x') + '</button></div>'
    ) : '';

    var rows = sorted.map(todayRow).join('');
    var body = rows || '<tr><td colspan="8">' + empty(
      hasFilters ? '没有符合筛选条件的任务' : '这一天还没有安排事项，去项目里挑几项，或在上面快速录入',
      hasFilters ? 'filter' : 'calendar'
    ) + '</td></tr>';

    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>' + (isToday ? '今日工作台' : fmtCN(date)) + '</h1>' +
          '<p>' + fmtCN(date) + ' · 计划 ' + total + ' 项' + (isToday ? ' · 从项目挑选 + 当天插入' : ' · 当日计划与记录') + '</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<div class="date-nav">' +
            '<button type="button" class="btn btn-icon" data-action="shift-day" data-delta="-1" data-tip="前一天">' + icon('chevron-left') + '</button>' +
            '<button type="button" class="btn btn-sm" data-action="go-today"' + (isToday ? ' disabled' : '') + '>回到今天</button>' +
            '<button type="button" class="btn btn-icon" data-action="shift-day" data-delta="1" data-tip="后一天">' + icon('chevron-right') + '</button>' +
          '</div>' +
          '<button type="button" class="btn" data-action="end-day">' + icon('moon') + ' 日终复盘</button>' +
          '<button type="button" class="btn" data-action="new-task">' + icon('bolt') + ' 快速录入</button>' +
          '<button type="button" class="btn btn-primary" data-action="pick-pool">' + icon('calendar-plus') + ' 从项目添加</button>' +
        '</div>' +
      '</div>' +
      dayChips() +
      planBar() +
      historyAddBar(entries, isToday) +
      '<div class="stats">' +
        '<div class="stat"><div class="stat-label">' + icon('list') + (isToday ? '今日计划' : '当日计划') + '</div>' +
          '<div class="stat-value">' + total + '<small>项</small></div>' +
          '<div class="stat-sub">计划内 ' + planned + ' · 计划外 ' + unplanned + ' · 插入 ' + adhoc + '</div></div>' +
        '<div class="stat stat-accent-green"><div class="stat-label">' + icon('check-circle') + '已完成</div>' +
          '<div class="stat-value">' + done + '<small>项</small></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + rate + '%"></div></div>' +
          '<div class="stat-sub">完成率 ' + rate + '%</div></div>' +
        '<div class="stat stat-accent-red"><div class="stat-label">' + icon('clock') + '进行中 / 阻塞</div>' +
          '<div class="stat-value">' + doing + ' / ' + blocked + '<small>项</small></div>' +
          '<div class="stat-sub">跟进 ' + followup + ' · 协助 ' + assist + '</div></div>' +
        '<div class="stat stat-accent-blue"><div class="stat-label">' + icon('chart') + (isToday ? '今日耗时' : '当日耗时') + '</div>' +
          '<div class="stat-value">' + (minutesText(minutes) || '0') + '</div>' +
          '<div class="stat-sub">按任务记录，自动累计</div></div>' +
      '</div>' +
      hint +
      ddlReminder() +
      quickBar({ scope: 'today' }) +
      '<div class="card table-card" style="margin-top:14px" data-drop="today">' +
        '<div class="table-scroll"><table class="grid">' +
          '<thead><tr>' +
            todayTh('title', '工作项', null, clearFilterHtml) + todayTh('project', '项目', 'width:106px', filterHtml.project) +
            todayTh('resp', '责任', 'width:108px', filterHtml.resp) + todayTh('quad', '四象限', 'width:116px', filterHtml.quad) +
            todayTh('priority', '优先级', 'width:76px', filterHtml.prio) + todayTh('status', '状态', 'width:112px', filterHtml.status) +
            todayTh('time', '当日耗时', 'width:92px', filterHtml.time) + '<th style="width:108px"></th>' +
          '</tr></thead>' +
          '<tbody>' + body + '</tbody>' +
        '</table></div>' +
        (total ? '<div class="table-foot"><span>' +
          (hasFilters
            ? '筛选后 ' + sorted.length + ' 项 / 共 ' + total + ' 项'
            : '共 ' + total + ' 项 · 已完成 ' + done + ' 项 · 协助 ' + assist + ' 项') +
          '</span><span>当日耗时 ' + (minutesText(minutes) || '0 分钟') + '</span></div>' : '') +
      '</div>' +
      returnedNote(removedEntries);
  }

  function planBar() {
    if (ui.date !== todayStr()) return '';
    var day = Store.day(ui.date, false) || { items: [] };
    var closed = !!day.planningClosedAt;
    return '<div class="plan-bar ' + (closed ? 'closed' : 'open') + '">' +
      '<span class="pb-ico">' + icon(closed ? 'play' : 'sun') + '</span>' +
      '<div class="pb-body"><b>' + (closed ? '今日执行中' : '晨间计划中') + '</b><span>' +
        (closed ? '从项目加入今天的任务会记为「工作池 · 计划外」' : '现在从项目加入今天的任务记为「工作池 · 计划内」；安排完点右侧开始工作') +
      '</span></div>' +
      '<button type="button" class="btn btn-sm" data-action="toggle-planning">' + (closed ? '恢复计划模式' : '完成计划，开始工作') + '</button>' +
    '</div>';
  }

  function returnedNote(list) {
    if (!list.length) return '';
    return '<div class="returned-note">' + icon('corner-down-left') +
      '<b>已离开当日计划 ' + list.length + ' 项</b>' +
      list.map(function (e) {
        var label = e.item.disposition === 'carried' ? '已顺延' : e.item.disposition === 'removed' ? '已移出' : '已回归工作池';
        return '<span class="rn-item">' + esc(e.task.title) +
          '<em>' + label + '</em></span>';
      }).join('') +
    '</div>';
  }

  function todayRow(entry) {
    var t = entry.task;
    var done = isDone(t);
    var historyTask = !done && ui.date < todayStr();
    var alreadyToday = historyTask && inToday(t.id);
    var removeTip = done ? '移出今日工作台' : '移出今日工作台（未完成，回归工作池）';
    var actions = (done
      ? '<button type="button" class="btn btn-icon" data-action="reopen-task" data-id="' + t.id + '" data-tip="重新打开">' + icon('rotate') + '</button>'
      : '<button type="button" class="btn btn-icon" data-action="complete-task" data-id="' + t.id + '" data-tip="标记完成">' + icon('check') + '</button>') +
      '<button type="button" class="btn btn-icon" data-action="open-task" data-id="' + t.id + '" data-tip="打开详情">' + icon('arrow-right') + '</button>' +
      (historyTask && !alreadyToday
        ? '<button type="button" class="btn btn-icon" data-action="add-history-to-today" data-id="' + t.id + '" data-tip="加入今日工作台">' + icon('calendar-plus') + '</button>'
        : '') +
      '<button type="button" class="btn btn-icon" data-action="remove-from-day" data-id="' + t.id + '" data-date="' + ui.date + '" data-tip="' + removeTip + '">' + icon('x') + '</button>';
    return '<tr class="' + (done ? 'row-done' : '') + '" data-ctx-task="' + t.id + '">' +
      '<td class="cell-task"><div class="task-main" draggable="true" data-drag-task="' + t.id + '" data-action="open-task" data-id="' + t.id + '">' +
        '<div class="task-title" data-task-title="' + t.id + '">' + esc(t.title) + '</div>' +
        '<div class="task-meta">' + sourceBadge(entry.item.source) + recurrenceBadge(t) + taskDueBadge(t) +
          (entry.item.carried ? '<span class="badge badge-soft">顺延</span>' : '') +
          (alreadyToday ? '<span class="badge badge-pool">已在今日</span>' : '') +
          (t.notes ? '<span class="task-note">' + esc(firstLine(t.notes)) + '</span>' : '') +
        '</div></div></td>' +
      '<td>' + projectLink(entry.project) + '</td>' +
      '<td>' + respSelect(t) + '</td>' +
      '<td>' + quadSelect(t) + '</td>' +
      '<td>' + prioSelect(t) + '</td>' +
      '<td>' + statusSelect(t) + '</td>' +
      '<td>' + timeBtn(t, entry.item) + '</td>' +
      '<td class="cell-actions">' + actions + '</td>' +
    '</tr>';
  }

  function timeBtn(task, item) {
    var txt = minutesText(item.minutes);
    return '<button type="button" class="time-btn' + (item.minutes ? '' : ' is-zero') + '" data-action="log-time" ' +
      'data-id="' + task.id + '" data-date="' + ui.date + '" data-tip="记录耗时">' +
      icon('clock') + '<span>' + (txt || '记录') + '</span></button>';
  }

  /* ------------------------------------------------------------------ *
   * 页面：项目 / 工作池
   * ------------------------------------------------------------------ */
  function projectTasks(projectId) {
    var tasks = Store.tasksOfProject(projectId).filter(projectTaskMatchesFilter);
    return sortProjectTasks(tasks);
  }

  function viewProjects() {
    var projects = Store.data.projects.slice();
    var q = (ui.projectQuery || '').trim().toLowerCase();
    if (q) {
      projects = projects.filter(function (p) {
        if ((p.title + ' ' + p.short + ' ' + p.notes).toLowerCase().indexOf(q) !== -1) return true;
        return Store.tasksOfProject(p.id).some(function (t) {
          return (t.title + ' ' + t.notes).toLowerCase().indexOf(q) !== -1;
        });
      });
    }
    projects.sort(function (a, b) {
      if (a.inbox) return -1;
      if (b.inbox) return 1;
      if (a.id === RECURRING_PROJECT_ID) return -1;
      if (b.id === RECURRING_PROJECT_ID) return 1;
      return 0;
    });

    var project = Store.project(ui.projectId) || Store.project('inbox');
    var listHtml = projects.map(projectItem).join('') || '<div class="pi-empty">没有匹配的项目</div>';
    if (ui.projectOrderProjectId && ui.projectOrderProjectId !== project.id) clearProjectOrder();
    if (project.id === RECURRING_PROJECT_ID) {
      return viewRecurringProject(project, listHtml);
    }

    var stats = Store.projectStats(project.id);
    var allTasks = Store.tasksOfProject(project.id);
    var tasks = projectTasks(project.id);
    if (ui.projectOrderProjectId === project.id && ui.projectOrderIds) {
      tasks = applyProjectOrder(tasks, ui.projectOrderIds);
    }
    var hasProjectFilters = projectFiltersActive();
    var projectFilterHtml = {
      resp: projectFilterSelect('resp', '责任', RESP_ORDER.map(function (key) {
        return { value: key, label: RESP_INFO[key].short };
      })),
      quad: projectFilterSelect('quad', '四象限', QUAD_ORDER.map(function (key) {
        return { value: key, label: QUAD_INFO[key].short };
      })),
      prio: projectFilterSelect('prio', '优先级', [1, 2, 3].map(function (p) {
        return { value: String(p), label: PRIORITY_LABEL[p] };
      })),
      status: projectFilterSelect('status', '状态', STATUS_ORDER.map(function (key) {
        return { value: key, label: STATUS[key].label };
      })),
      ddl: projectFilterSelect('ddl', 'DDL', [
        { value: 'overdue', label: '逾期' },
        { value: 'today', label: '今天截止' },
        { value: 'soon', label: '3 天内' }
      ], '全部 DDL')
    };
    var clearProjectFilterHtml = hasProjectFilters
      ? '<button type="button" class="filter-clear" data-action="clear-project-filters">清除筛选</button>'
      : '';
    var allSelected = tasks.length > 0 && tasks.every(function (t) { return ui.selected[t.id]; });
    var rows = tasks.map(projectTaskRow).join('');
    var body = rows;
    if (!body) {
      if (allTasks.length) {
        body = '<tr><td colspan="7"><div class="empty">' + icon('filter') +
          '<p>没有符合筛选条件的行动项</p>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="clear-project-filters">清除筛选</button></div></td></tr>';
      } else {
        body = '<tr><td colspan="7"><div class="empty">' + icon('folder') +
          '<p>这个项目还没有行动项，可以直接新建，或在下面快速录入</p>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="new-project-task" data-project="' + project.id + '">新建行动项</button></div></td></tr>';
      }
    }

    var statusControl = project.inbox ? '<span class="badge badge-soft">空项目</span>' :
      '<select class="select-compact project-status" data-action="set-project-status" data-id="' + project.id + '">' +
        STATUS_ORDER.map(function (s) {
          return '<option value="' + s + '"' + (s === project.status ? ' selected' : '') + '>' + STATUS[s].label + '</option>';
        }).join('') + '</select>';

    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>项目 · 工作池</h1>' +
          '<p>工作池是项目清单；每个项目拆成行动项（任务）。简单任务放进「独立任务」空项目，管理方式完全一致。</p></div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn" data-action="paste-import">' + icon('clipboard') + ' 批量粘贴</button>' +
          '<button type="button" class="btn" data-action="new-task">' + icon('bolt') + ' 快速录入</button>' +
          '<button type="button" class="btn btn-primary" data-action="new-project">' + icon('folder-plus') + ' 新建项目</button>' +
        '</div>' +
      '</div>' +
      '<div class="workspace">' +
        '<aside class="card project-list">' +
          '<div class="pl-head"><div class="search">' + icon('search') +
            '<input id="project-search" type="search" placeholder="搜索项目 / 任务…" value="' + esc(ui.projectQuery || '') + '"></div></div>' +
          '<div class="pl-items">' + listHtml + '</div>' +
        '</aside>' +
        '<section class="card project-panel">' +
          '<div class="pp-head">' +
            '<div class="pp-title"' + (project.inbox ? '' : ' data-ctx-project="' + project.id + '"') + '><div class="pp-eyebrow">' + (project.inbox ? '空项目' : '项目') + ' · ' + esc(project.createdAt) + ' 创建</div>' +
              '<h2 data-project-title="' + project.id + '">' + esc(project.title) + '</h2>' +
              '<div class="pp-meta">' +
                (project.plannedStart ? '<span>计划 ' + fmtShort(project.plannedStart) + ' 开始</span>' : '') +
                projectDueBadge(project) +
                '<span>任务 ' + stats.total + ' · 已完成 ' + stats.done + ' · 累计耗时 ' + (minutesText(stats.minutes) || '0') + '</span>' +
                (stats.assist ? '<span class="pp-assist">协助 ' + stats.assist + ' 项</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="pp-actions">' + statusControl +
              '<button type="button" class="btn btn-sm btn-primary" data-action="new-project-task" data-project="' + project.id + '" data-tip="在本项目下新建行动项">' + icon('plus') + ' 行动项</button>' +
              '<button type="button" class="btn btn-sm" data-action="open-project" data-id="' + project.id + '" data-tip="编辑项目进展与日期">' + icon('edit') + ' 编辑</button>' +
            '</div>' +
          '</div>' +
          '<div class="project-notes" data-action="open-project" data-id="' + project.id + '" data-tip="编辑项目进展">' +
            (project.notes ? esc(project.notes) : '<span class="muted">暂无进展记录，点击补充</span>') +
          '</div>' +
          '<div class="pp-toolbar">' +
            '<button type="button" class="btn btn-sm" data-action="pick-pool" data-project="' + project.id + '">' + icon('calendar-plus') + ' 从本项目加入今日</button>' +
            '<span class="muted">拖拽任务到今日 / 其他项目；勾选可批量操作</span>' +
            '<span class="spacer"></span>' +
            '<select id="project-sort" class="select-compact" aria-label="项目任务排序">' +
              [
                { value: 'priority', label: '优先级' },
                { value: 'status', label: '状态' },
                { value: 'ddl', label: 'DDL 最早' },
                { value: 'title', label: '行动项' },
                { value: 'resp', label: '责任' },
                { value: 'quad', label: '四象限' }
              ].map(function (opt) {
                return '<option value="' + opt.value + '"' + (ui.projectSort === opt.value ? ' selected' : '') + '>' + opt.label + '</option>';
              }).join('') +
            '</select>' +
            '<span class="toolbar-filter">' + projectFilterHtml.ddl + '</span>' +
            '<span class="muted">' + (hasProjectFilters
              ? '筛选后 ' + tasks.length + ' / 共 ' + allTasks.length + ' 条行动项'
              : '共 ' + allTasks.length + ' 条行动项') + '</span>' +
          '</div>' +
          bulkBar() +
          quickBar({ scope: 'project', project: project }) +
          '<div class="table-scroll" style="margin-top:10px"><table class="grid">' +
            '<thead><tr>' +
              '<th style="width:38px"><input type="checkbox" id="select-all-tasks"' + (allSelected ? ' checked' : '') + ' aria-label="全选" data-tip="全选 / 取消全选"></th>' +
              projectTh('title', '行动项', null, clearProjectFilterHtml) +
              projectTh('resp', '责任', 'width:96px', projectFilterHtml.resp) +
              projectTh('quad', '四象限', 'width:108px', projectFilterHtml.quad) +
              projectTh('priority', '优先级', 'width:70px', projectFilterHtml.prio) +
              projectTh('status', '状态', 'width:102px', projectFilterHtml.status) +
              '<th style="width:68px"></th>' +
            '</tr></thead>' +
            '<tbody>' + body + '</tbody>' +
          '</table></div>' +
        '</section>' +
      '</div>';
  }

  function viewRecurringProject(project, listHtml) {
    var templates = Store.data.recurringTemplates || [];
    var activeCount = templates.filter(function (t) { return t.active; }).length;
    var tasks = Store.tasksOfProject(RECURRING_PROJECT_ID).filter(function (t) { return t.recurringId; });
    tasks.sort(function (a, b) {
      var aa = isDone(a) ? 1 : 0, bb = isDone(b) ? 1 : 0;
      if (aa !== bb) return aa - bb;
      var ad = a.generatedDate || '9999-12-31';
      var bd = b.generatedDate || '9999-12-31';
      if (ad !== bd) return ad.localeCompare(bd);
      return a.priority - b.priority;
    });
    var tplRows = templates.map(recurringTemplateRow).join('');
    var taskRows = tasks.map(recurringTaskRow).join('');
    var templateEmpty = '<div class="tpl-empty">' + icon('repeat') + '<p>还没有周期模板。创建一个，系统会每天自动生成一条任务。</p>' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="new-recurring-template">新建周期模板</button></div>';
    var taskEmpty = '<tr><td colspan="5"><div class="empty">' + icon('repeat') +
      '<p>还没有生成任务</p>' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="refresh-recurring">立即生成</button></div></td></tr>';

    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>项目 · 工作池</h1>' +
          '<p>周期性任务与「独立任务」同级：模板负责配置，任务按天自动生成。</p></div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn" data-action="new-task">' + icon('bolt') + ' 快速录入</button>' +
          '<button type="button" class="btn btn-primary" data-action="new-recurring-template">' + icon('plus') + ' 新建周期模板</button>' +
        '</div>' +
      '</div>' +
      '<div class="workspace">' +
        '<aside class="card project-list">' +
          '<div class="pl-head"><div class="search">' + icon('search') +
            '<input id="project-search" type="search" placeholder="搜索项目 / 任务…" value="' + esc(ui.projectQuery || '') + '"></div></div>' +
          '<div class="pl-items">' + listHtml + '</div>' +
        '</aside>' +
        '<section class="card project-panel recurring-panel">' +
          '<div class="pp-head">' +
            '<div class="pp-title"><div class="pp-eyebrow">特殊工作池 · 自动生成</div>' +
              '<h2>周期性任务</h2>' +
              '<div class="pp-meta"><span>模板 ' + templates.length + ' 个 · 启用 ' + activeCount + '</span>' +
                '<span>待办 ' + tasks.filter(function (t) { return !isDone(t); }).length + ' 项</span>' +
              '</div>' +
            '</div>' +
            '<div class="pp-actions">' +
              '<button type="button" class="btn btn-sm" data-action="refresh-recurring" data-tip="按配置补齐今天起的生成任务">' + icon('rotate') + ' 刷新生成</button>' +
              '<button type="button" class="btn btn-sm btn-primary" data-action="new-recurring-template">' + icon('plus') + ' 周期模板</button>' +
            '</div>' +
          '</div>' +
          '<div class="project-notes">模板默认每天生成一条任务，任务名为「模板名称 · 日期」；可配置提前生成 1–31 条。生成的是普通任务，可加入今日、记录状态和耗时。</div>' +
          '<div class="tpl-head"><h3>周期模板</h3><span>每天 · 自动生成</span></div>' +
          '<div class="tpl-list">' + (tplRows || templateEmpty) + '</div>' +
          '<div class="tpl-head" style="margin-top:18px"><h3>已生成任务</h3><span>共 ' + tasks.length + ' 条</span></div>' +
          '<div class="table-scroll"><table class="grid recurring-tasks">' +
            '<thead><tr><th>任务</th><th style="width:112px">生成日期</th><th style="width:96px">责任</th>' +
              '<th style="width:108px">状态</th><th style="width:104px"></th></tr></thead>' +
            '<tbody>' + (taskRows || taskEmpty) + '</tbody>' +
          '</table></div>' +
        '</section>' +
      '</div>';
  }

  function recurringTemplateRow(tpl) {
    var generated = recurringTemplateGeneratedCount(tpl.id);
    return '<div class="tpl-row">' +
      '<div class="tpl-main">' +
        '<div class="tpl-title" data-recurring-title="' + tpl.id + '">' + esc(tpl.title) + '</div>' +
        '<div class="tpl-meta"><span>每天</span><span>提前 ' + tpl.advanceCount + ' 条</span><span>已生成 ' + generated + ' 条</span>' +
          (tpl.notes ? '<span class="task-note">' + esc(firstLine(tpl.notes)) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<span class="badge ' + (tpl.active ? 'badge-rec' : 'badge-soft') + '">' + (tpl.active ? '启用' : '停用') + '</span>' +
      '<div class="tpl-actions">' +
        '<button type="button" class="btn btn-icon" data-action="edit-recurring-template" data-id="' + tpl.id + '" data-tip="编辑模板">' + icon('edit') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="toggle-recurring-template" data-id="' + tpl.id + '" data-tip="' + (tpl.active ? '暂停生成' : '启用生成') + '">' + (tpl.active ? icon('pause') : icon('play')) + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="delete-recurring-template" data-id="' + tpl.id + '" data-tip="删除模板（已生成任务保留）">' + icon('x') + '</button>' +
      '</div>' +
    '</div>';
  }

  function recurringTaskRow(t) {
    var done = isDone(t);
    var actions = (done
      ? '<button type="button" class="btn btn-icon" data-action="reopen-task" data-id="' + t.id + '" data-tip="重新打开">' + icon('rotate') + '</button>'
      : '<button type="button" class="btn btn-icon" data-action="add-to-day" data-id="' + t.id + '" data-tip="加入今日计划">' + icon('calendar-plus') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="complete-task" data-id="' + t.id + '" data-tip="标记完成">' + icon('check') + '</button>') +
      '<button type="button" class="btn btn-icon" data-action="open-task" data-id="' + t.id + '" data-tip="打开详情">' + icon('arrow-right') + '</button>';
    return '<tr class="' + (done ? 'row-done' : '') + '" data-ctx-task="' + t.id + '">' +
      '<td class="cell-task"><div class="task-main" data-action="open-task" data-id="' + t.id + '">' +
        '<div class="task-title" data-task-title="' + t.id + '">' + esc(t.title) + '</div>' +
        '<div class="task-meta">' + taskDueBadge(t) + (t.notes ? '<span class="task-note">' + esc(firstLine(t.notes)) + '</span>' : '') + '</div>' +
      '</div></td>' +
      '<td class="cell-date">' + esc(t.generatedDate || '—') + '</td>' +
      '<td>' + respSelect(t) + '</td>' +
      '<td>' + statusSelect(t) + '</td>' +
      '<td class="cell-actions">' + actions + '</td>' +
    '</tr>';
  }

  function openRecurringTemplateForm(id) {
    var editing = id ? (Store.data.recurringTemplates || []).filter(function (t) { return t.id === id; })[0] : null;
    var q = quickQuad();
    var tpl = editing || {
      title: '', notes: '', importance: quick().importance, urgency: quick().urgency,
      priority: quick().priority, monkey: quick().monkey, advanceCount: 1, active: true
    };
    var html = '<form id="recurring-template-form" autocomplete="off">' +
      '<div class="modal-head"><div style="flex:1"><h2>' + (editing ? '编辑周期模板' : '新建周期模板') + '</h2>' +
        '<p>每天自动生成任务，任务名为「名称 · 日期」，可提前生成多条；修改不会改写已生成的任务。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="field"><label class="lbl" for="rt-title">模板名称</label>' +
          '<input class="input" id="rt-title" name="title" value="' + esc(tpl.title) + '" placeholder="例如：每日巡检记录" required></div>' +
        '<div class="field"><label class="lbl" for="rt-notes">说明 / 下一步</label>' +
          '<textarea class="textarea" id="rt-notes" name="notes" style="min-height:90px">' + esc(tpl.notes) + '</textarea></div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl" for="rt-quad">四象限</label>' +
            '<select class="select" id="rt-quad" name="quad">' +
              ['q1', 'q2', 'q3', 'q4'].map(function (x) {
                var tq = quadrantOf(tpl);
                return '<option value="' + x + '"' + (x === tq ? ' selected' : '') + '>' + QUAD_INFO[x].label + '</option>';
              }).join('') +
            '</select></div>' +
          '<div class="field"><label class="lbl">优先级</label><div class="seg seg-wide">' +
            [1, 2, 3].map(function (p) {
              return '<label><input type="radio" name="priority" value="' + p + '"' + (p === tpl.priority ? ' checked' : '') + '><span>' + PRIORITY_LABEL[p] + '</span></label>';
            }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl">责任</label><div class="seg seg-wide">' +
            Object.keys(RESP_INFO).map(function (k) {
              return '<label><input type="radio" name="monkey" value="' + k + '"' + (k === tpl.monkey ? ' checked' : '') + '><span>' + RESP_INFO[k].label + '</span></label>';
            }).join('') +
          '</div></div>' +
          '<div class="field"><label class="lbl" for="rt-advance">提前生成条数</label>' +
            '<input class="input" id="rt-advance" type="number" name="advanceCount" min="1" max="31" value="' + tpl.advanceCount + '">' +
            '<p class="hintline">默认 1 条（今天）；填 2 会同时生成今天和明天。</p></div>' +
        '</div>' +
        '<label class="check-line"><input type="checkbox" name="active"' + (tpl.active ? ' checked' : '') + '> 启用自动生成</label>' +
      '</div>' +
      '<div class="modal-foot">' +
        (editing
          ? '<span class="muted" id="modal-autosave-state">修改后自动保存</span><span class="spacer"></span>' +
            '<button type="button" class="btn" data-action="close-modal">关闭</button>'
          : '<span class="muted">修改模板不会改写已生成的任务</span><span class="spacer"></span>' +
            '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
            '<button type="submit" class="btn btn-primary">创建并生成</button>') +
      '</div>' +
    '</form>';

    openModal(html, {
      onClose: editing ? function () {
        if (ensureRecurringTasks()) render();
      } : null,
      onMount: function (root) {
        var form = $('#recurring-template-form', root);
        if (editing) {
          bindModalAutosave(form, function (opts) { return saveRecurringTemplateForm(editing, form, opts); });
        } else {
          form.addEventListener('submit', function (e) {
            e.preventDefault();
            var target = { id: uid('rt'), createdAt: todayStr() };
            if (!applyRecurringTemplateForm(target, form)) {
              toast('模板名称不能为空');
              return;
            }
            Store.data.recurringTemplates.push(target);
            var added = ensureRecurringTasks();
            Store.save();
            closeModal();
            render();
            toast('模板已创建，生成 ' + added + ' 条任务');
          });
        }
        setTimeout(function () { $('#rt-title', root).focus(); }, 30);
      }
    });
  }

  function applyRecurringTemplateForm(target, form) {
    var fd = new FormData(form);
    var title = String(fd.get('title') || '').trim();
    if (!title) return false;
    var quad = fd.get('quad') || 'q2';
    target.title = title;
    target.notes = String(fd.get('notes') || '').trim();
    target.importance = (quad === 'q1' || quad === 'q2') ? 'important' : 'normal';
    target.urgency = (quad === 'q1' || quad === 'q3') ? 'urgent' : 'normal';
    target.priority = Number(fd.get('priority')) || 3;
    target.monkey = fd.get('monkey') || 'mine';
    target.advanceCount = Math.max(1, Math.min(31, Number(fd.get('advanceCount')) || 1));
    target.active = !!fd.get('active');
    return true;
  }

  function saveRecurringTemplateForm(tpl, form, opts) {
    opts = opts || {};
    if (!applyRecurringTemplateForm(tpl, form)) {
      setModalAutosaveState('名称不能为空');
      if (!opts.silent) toast('模板名称不能为空');
      return false;
    }
    Store.save();
    setModalAutosaveState(opts.silent ? '已自动保存' : '已保存');
    if (!opts.silent) toast('模板已保存');
    render();
    return true;
  }

  function toggleRecurringTemplate(id) {
    var tpl = (Store.data.recurringTemplates || []).filter(function (t) { return t.id === id; })[0];
    if (!tpl) return;
    tpl.active = !tpl.active;
    if (tpl.active) ensureRecurringTasks();
    Store.save();
    render();
    toast(tpl.active ? '已启用周期生成' : '已暂停周期生成');
  }

  function deleteRecurringTemplate(id) {
    var tpl = (Store.data.recurringTemplates || []).filter(function (t) { return t.id === id; })[0];
    if (!tpl) return;
    confirmDialog('删除周期模板？', '已生成的任务会保留，只是不再自动生成新的任务。', '删除模板', function () {
      Store.data.recurringTemplates = Store.data.recurringTemplates.filter(function (t) { return t.id !== id; });
      Store.save();
      render();
      toast('模板已删除，已生成任务保留');
    });
  }

  function refreshRecurringTasks() {
    var added = ensureRecurringTasks();
    Store.save();
    render();
    toast(added ? ('已生成 ' + added + ' 条任务') : '已是最新');
  }

  function projectItem(p) {
    if (p.id === RECURRING_PROJECT_ID) {
      var templates = Store.data.recurringTemplates || [];
      var activeTemplates = templates.filter(function (t) { return t.active; }).length;
      var pending = Store.tasksOfProject(p.id).filter(function (t) { return !isDone(t); }).length;
      return '<button type="button" class="project-item recurring' + (p.id === ui.projectId ? ' active' : '') + '" data-action="select-project" data-id="' + p.id + '">' +
        '<div class="pi-top"><span class="pi-title">' + icon('repeat') + '周期性任务</span><span class="badge badge-soft">周期</span></div>' +
        '<div class="pi-sub">周期模板与自动生成任务</div>' +
        '<div class="pi-meta"><span>' + activeTemplates + ' 个模板</span><span>待办 ' + pending + ' 项</span></div>' +
      '</button>';
    }
    var st = Store.projectStats(p.id);
    return '<button type="button" class="project-item' + (p.id === ui.projectId ? ' active' : '') + (p.inbox ? ' inbox' : '') + '"' +
      (p.inbox ? '' : ' data-ctx-project="' + p.id + '"') +
      ' draggable="true" data-drag-project="' + p.id + '" data-drop="project" data-project-id="' + p.id + '" data-action="select-project" data-id="' + p.id + '">' +
      '<div class="pi-top"><span class="pi-title" data-project-short="' + p.id + '">' + esc(p.short || p.title) + '</span>' +
        (p.inbox ? '<span class="badge badge-soft">空项目</span>' : '<span class="pi-dot st-' + p.status + '" data-tip="项目状态：' + STATUS[p.status].label + '"></span>') +
      '</div>' +
      '<div class="pi-sub">' + esc(p.title) + '</div>' +
      '<div class="pi-meta"><span>' + st.done + '/' + st.total + ' 项</span><span>' + (minutesText(st.minutes) || '0') + '</span>' +
        projectDueBadge(p) +
        (st.assist ? '<span class="pi-assist">协助 ' + st.assist + '</span>' : '') + '</div>' +
      '<div class="pi-progress"><div style="width:' + st.pct + '%"></div></div>' +
    '</button>';
  }

  function projectTaskRow(t) {
    var done = isDone(t);
    var selected = !!ui.selected[t.id];
    var actions;
    if (done) {
      actions = '<button type="button" class="btn btn-icon" data-action="reopen-task" data-id="' + t.id + '" data-tip="重新打开">' + icon('rotate') + '</button>';
    } else {
      actions = '<button type="button" class="btn btn-icon" data-action="add-to-day" data-id="' + t.id + '" data-tip="加入今日计划">' + icon('calendar-plus') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="complete-task" data-id="' + t.id + '" data-tip="标记完成">' + icon('check') + '</button>';
    }
    return '<tr class="' + (done ? 'row-done' : '') + (selected ? ' is-selected' : '') + '" data-ctx-task="' + t.id + '">' +
      '<td class="cell-check"><input type="checkbox" class="row-check" data-check-id="' + t.id + '"' + (selected ? ' checked' : '') + ' aria-label="选择任务"></td>' +
      '<td class="cell-task"><div class="task-main" draggable="true" data-drag-task="' + t.id + '" data-action="open-task" data-id="' + t.id + '">' +
        '<div class="task-title" data-task-title="' + t.id + '">' + esc(t.title) + '</div>' +
        '<div class="task-meta">' + recurrenceBadge(t) + taskDueBadge(t) +
          (t.notes ? '<span class="task-note">' + esc(firstLine(t.notes)) + '</span>' : '') +
          (t.totalMinutes ? '<span>累计 ' + minutesText(t.totalMinutes) + '</span>' : '') +
          (inToday(t.id) ? '<span class="badge badge-pool">今日</span>' : '') +
        '</div></div></td>' +
      '<td>' + respSelect(t) + '</td>' +
      '<td>' + quadSelect(t) + '</td>' +
      '<td>' + prioSelect(t) + '</td>' +
      '<td>' + statusSelect(t) + '</td>' +
      '<td class="cell-actions">' + actions + '</td>' +
    '</tr>';
  }

  function bulkBar() {
    var n = selectedCount();
    if (!n) return '';
    return '<div class="bulk-bar">' +
      '已选 <b>' + n + '</b> 项' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="bulk-add-day">' + icon('calendar-plus') + ' 加入今日</button>' +
      '<select class="select-compact" data-bulk="quad" aria-label="批量设置四象限"><option value="">设置四象限…</option>' +
        ['q1', 'q2', 'q3', 'q4'].map(function (q) { return '<option value="' + q + '">' + QUAD_INFO[q].label + '</option>'; }).join('') +
      '</select>' +
      '<select class="select-compact" data-bulk="prio" aria-label="批量设置优先级"><option value="">设置优先级…</option>' +
        '<option value="1">高</option><option value="2">中</option><option value="3">低</option></select>' +
      '<select class="select-compact" data-bulk="status" aria-label="批量设置状态"><option value="">设置状态…</option>' +
        STATUS_ORDER.map(function (s) { return '<option value="' + s + '">' + STATUS[s].label + '</option>'; }).join('') +
      '</select>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="clear-selection">清除选择</button>' +
    '</div>';
  }

  function inToday(taskId) {
    return Store.tasksOfDay(todayStr()).some(function (e) {
      return e.task.id === taskId && !e.item.removed;
    });
  }

  /* ------------------------------------------------------------------ *
   * 页面：工作收集箱
   * ------------------------------------------------------------------ */
  function viewInbox() {
    var items = (Store.data.inboxItems || []).slice().sort(function (a, b) {
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    var rows = items.map(inboxRow).join('');
    var body = rows || '<tr><td colspan="3"><div class="empty">' + icon('inbox') +
      '<p>收集箱空了。新的输入可以按 <b>N</b> 或右下角「收集」随时丢进来</p>' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="new-inbox">收集一条</button></div></td></tr>';

    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>工作收集箱</h1>' +
          '<p>所有临时输入先放这里，不必马上决定归属；固定时间统一澄清成任务或项目。</p></div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-primary" data-action="new-inbox">' + icon('plus') + ' 收集一条</button>' +
        '</div>' +
      '</div>' +
      '<div class="card inbox-guide">' +
        '<div class="ig-head">' + icon('filter') + '<b>澄清原则（GTD）</b>' +
          '<span class="muted">收集箱不是待办清单。每天固定一个时间澄清，避免它变成第二个工作池。</span></div>' +
        '<div class="ig-steps">' +
          '<div><b>1</b><span>这是什么？</span></div>' +
          '<div><b>2</b><span>需要行动吗？</span></div>' +
          '<div><b>3</b><span>2 分钟能做完？直接做</span></div>' +
          '<div><b>4</b><span>否则转为任务 / 项目</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="card table-card">' +
        '<div class="table-scroll"><table class="grid">' +
          '<thead><tr><th>收集内容</th><th style="width:132px">收集时间</th><th style="width:150px"></th></tr></thead>' +
          '<tbody>' + body + '</tbody>' +
        '</table></div>' +
        (items.length ? '<div class="table-foot"><span>共 ' + items.length + ' 条待澄清</span><span>建议每天固定一个时间集中澄清</span></div>' : '') +
      '</div>';
  }

  function inboxRow(item) {
    return '<tr>' +
      '<td class="cell-task"><div class="task-main" style="cursor:default">' +
        '<div class="task-title" data-inbox-title="' + item.id + '">' + esc(item.title) + '</div>' +
        '<div class="task-meta">' + (item.notes ? '<span class="task-note">' + esc(firstLine(item.notes)) + '</span>' : '<span class="muted">无备注</span>') + '</div>' +
      '</div></td>' +
      '<td class="cell-date">' + esc(item.createdAt) + '</td>' +
      '<td class="cell-actions">' +
        '<button type="button" class="btn btn-icon" data-action="inbox-clarify" data-id="' + item.id + '" data-tip="澄清为任务">' + icon('arrow-right') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="inbox-project" data-id="' + item.id + '" data-tip="转为项目">' + icon('folder-plus') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="inbox-edit" data-id="' + item.id + '" data-tip="编辑">' + icon('edit') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="inbox-delete" data-id="' + item.id + '" data-tip="删除收集项">' + icon('x') + '</button>' +
      '</td>' +
    '</tr>';
  }

  /* ------------------------------------------------------------------ *
   * 页面：四象限
   * ------------------------------------------------------------------ */
  function viewMatrix() {
    var todayIds = Store.tasksOfDay(todayStr())
      .filter(function (e) { return !e.item.removed; })
      .map(function (e) { return e.task.id; });
    var tasks = Store.data.tasks.filter(isActive);
    if (ui.hideAssist) tasks = tasks.filter(function (t) { return t.monkey === 'mine'; });
    var groups = { q1: [], q2: [], q3: [], q4: [] };
    tasks.forEach(function (t) { groups[quadrantOf(t)].push(t); });
    Object.keys(groups).forEach(function (q) {
      groups[q].sort(function (a, b) { return a.priority - b.priority; });
    });
    var leftCol = matrixCard('q1', groups.q1, todayIds) + matrixCard('q3', groups.q3, todayIds);
    var rightCol = matrixCard('q2', groups.q2, todayIds) + matrixCard('q4', groups.q4, todayIds);
    var assistCount = Store.data.tasks.filter(function (t) { return isActive(t) && t.monkey !== 'mine'; }).length;

    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>四象限</h1>' +
          '<p>用「重要 / 紧急」把在办任务分到四个象限；拖拽卡片到其他象限会直接修改重要/紧急属性。责任不在我的任务有 ' + assistCount + ' 项，可切换只看自己负责的。</p></div>' +
        '<div class="page-actions">' +
          '<label class="switch-line"><input type="checkbox" id="hide-assist"' + (ui.hideAssist ? ' checked' : '') + '> 只看我负责</label>' +
          '<button type="button" class="btn" data-action="new-task">' + icon('bolt') + ' 快速录入</button>' +
        '</div>' +
      '</div>' +
      '<div class="matrix"><div class="matrix-col">' + leftCol + '</div><div class="matrix-col">' + rightCol + '</div></div>';
  }

  function matrixCard(q, list, todayIds) {
    var info = QUAD_INFO[q];
    var shown = list;
    var more = 0;
    return '<section class="quad-card ' + q + '" data-drop-quad="' + q + '">' +
      '<div class="quad-head"><h3>' + info.label + '</h3><span class="quad-count">' + list.length + '</span></div>' +
      '<p class="quad-sub">' + info.action + ' · 按优先级排序</p>' +
      '<div class="m-list">' +
        (shown.length ? shown.map(function (t) {
          var project = Store.project(t.projectId);
          return '<div class="m-row" draggable="true" data-ctx-task="' + t.id + '" data-drag-task="' + t.id + '" data-action="open-task" data-id="' + t.id + '" data-tip="拖拽到其他象限可修改重要/紧急">' +
            '<div class="m-body"><div class="m-title">' + esc(t.title) + '</div>' +
              '<div class="m-meta">' + projectLink(project) + respTag(t.monkey) +
                '<span>优先级 · ' + PRIORITY_LABEL[t.priority] + '</span>' + taskDueBadge(t) +
                (todayIds.indexOf(t.id) !== -1 ? '<span class="badge badge-pool">今日</span>' : '') +
              '</div></div>' +
            '<span class="m-grip" aria-hidden="true">⠿</span>' +
          '</div>';
        }).join('') : '<div class="m-empty">暂无在办条目</div>') +
        (more > 0 ? '<button type="button" class="m-more" data-action="open-quadrant" data-quad="' + q + '">查看其余 ' + more + ' 项 →</button>' : '') +
      '</div>' +
    '</section>';
  }

  /* ------------------------------------------------------------------ *
   * 页面：复盘
   * ------------------------------------------------------------------ */
  function viewReview() {
    var today = todayStr();
    var days7 = [];
    for (var i = 6; i >= 0; i--) days7.push(addDaysStr(today, -i));
    var tasks = Store.data.tasks;
    var completedByDay = days7.map(function (d) {
      return tasks.filter(function (t) {
        return t.status === 'done' && String(t.actualEnd || '').slice(0, 10) === d;
      }).length;
    });
    var minutesByDay = days7.map(function (d) {
      return Store.tasksOfDay(d).reduce(function (s, e) { return s + (Number(e.item.minutes) || 0); }, 0);
    });
    var totalDone = completedByDay.reduce(function (a, b) { return a + b; }, 0);
    var totalMin = minutesByDay.reduce(function (a, b) { return a + b; }, 0);
    var maxDone = Math.max.apply(null, completedByDay.concat([1]));
    var entries = Store.tasksOfDay(today).filter(function (e) { return !e.item.removed; });
    var unfinished = entries.filter(function (e) { return !isDone(e.task); });
    var blocked = tasks.filter(function (t) { return t.status === 'blocked'; });
    var followup = tasks.filter(function (t) { return t.status === 'followup'; });
    var activeTasks = tasks.filter(isActive);
    var assistTasks = activeTasks.filter(function (t) { return t.monkey !== 'mine'; })
      .sort(function (a, b) { return (a.monkey === 'assist_blocked' ? 0 : 1) - (b.monkey === 'assist_blocked' ? 0 : 1); });
    var quadCounts = { q1: 0, q2: 0, q3: 0, q4: 0 };
    activeTasks.forEach(function (t) { quadCounts[quadrantOf(t)] += 1; });
    var totalActive = activeTasks.length || 1;

    var srcCounts = { planned: 0, unplanned: 0, adhoc: 0, returned: 0, carried: 0 };
    days7.forEach(function (d) {
      Store.tasksOfDay(d).forEach(function (e) {
        if (e.item.removed && e.item.disposition !== 'removed') {
          srcCounts.returned += 1;
          if (e.item.disposition === 'carried') srcCounts.carried += 1;
        }
        if (e.item.carried) return;
        if (e.item.source === 'pool_planned') srcCounts.planned += 1;
        else if (e.item.source === 'pool_unplanned') srcCounts.unplanned += 1;
        else if (e.item.source === 'adhoc') srcCounts.adhoc += 1;
      });
    });
    var totalSrc = srcCounts.planned + srcCounts.unplanned + srcCounts.adhoc;
    var unplannedPct = totalSrc ? Math.round((srcCounts.unplanned + srcCounts.adhoc) / totalSrc * 100) : 0;

    var statusBars = STATUS_ORDER.map(function (s) {
      var n = tasks.filter(function (t) { return t.status === s; }).length;
      var pct = Math.round(n / tasks.length * 100);
      return '<div class="dist-row"><span class="dist-name">' + STATUS[s].label + '</span>' +
        '<div class="dist-track"><div class="dist-fill ' + s + '" style="width:' + Math.max(pct, n ? 3 : 0) + '%"></div></div>' +
        '<span class="dist-num">' + n + '</span></div>';
    }).join('');

    var quadBars = ['q1', 'q2', 'q3', 'q4'].map(function (q) {
      var n = quadCounts[q];
      var pct = Math.round(n / totalActive * 100);
      return '<div class="dist-row"><span class="dist-name">' + QUAD_INFO[q].short + '</span>' +
        '<div class="dist-track"><div class="dist-fill ' + (q === 'q1' ? 'blocked' : q === 'q2' ? 'doing' : q === 'q3' ? 'followup' : 'todo') + '" style="width:' + Math.max(pct, n ? 3 : 0) + '%"></div></div>' +
        '<span class="dist-num">' + n + '</span></div>';
    }).join('');

    var projectTop = Store.data.projects.map(function (p) {
      return { project: p, stats: Store.projectStats(p.id) };
    }).filter(function (x) { return x.stats.minutes > 0; })
      .sort(function (a, b) { return b.stats.minutes - a.stats.minutes; }).slice(0, 6);
    var maxProjectMin = projectTop.length ? projectTop[0].stats.minutes : 1;

    var chart = days7.map(function (d, idx) {
      var h = Math.round(completedByDay[idx] / maxDone * 100);
      return '<div class="bar-col" title="' + fmtCN(d) + '：完成 ' + completedByDay[idx] + ' 项，投入 ' + (minutesText(minutesByDay[idx]) || '0') + '">' +
        '<span class="bar-value">' + (completedByDay[idx] || '') + '</span>' +
        '<div class="bar' + (d === today ? ' today' : '') + '" style="height:' + Math.max(h, 2) + '%"></div>' +
        '<span class="bar-label">' + (d === today ? '今天' : fmtShort(d)) + '</span>' +
      '</div>';
    }).join('');

    function taskList(list, emptyText, showResp) {
      if (!list.length) return '<div class="m-empty">' + emptyText + '</div>';
      return '<div class="list-plain">' + list.map(function (t) {
        var project = Store.project(t.projectId);
        return '<div class="list-row" data-ctx-task="' + t.id + '" data-action="open-task" data-id="' + t.id + '">' +
          '<span class="l-title">' + esc(t.title) + '</span>' +
          (showResp ? respTag(t.monkey) : '') +
          '<span class="l-side">' + esc(project ? project.short : '') + ' · ' + statusChip(t.status) + '</span></div>';
      }).join('') + '</div>';
    }

    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>复盘</h1><p>近 7 天完成与投入、项目耗时、阻塞与协助任务，一起看清节奏和责任边界。</p></div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn" data-action="end-day">' + icon('moon') + ' 日终复盘</button>' +
          '<button type="button" class="btn btn-primary" data-action="pick-pool">' + icon('calendar-plus') + ' 安排今日</button>' +
        '</div>' +
      '</div>' +

      '<div class="review-hero">' +
        '<div class="card panel"><div class="panel-head"><h3>近 7 天</h3><span>' + fmtShort(days7[0]) + ' — ' + fmtShort(today) + '</span></div>' +
          '<div class="hero-big"><b>' + totalDone + '</b><span>项任务完成</span></div>' +
          '<div class="kv" style="margin-top:12px"><span class="k">投入耗时</span><span class="v">' + (minutesText(totalMin) || '0 分钟') + '</span></div>' +
          '<div class="kv"><span class="k">日均完成</span><span class="v">' + (totalDone / 7).toFixed(1) + ' 项</span></div>' +
          '<div class="kv"><span class="k">日均投入</span><span class="v">' + (minutesText(Math.round(totalMin / 7)) || '0') + '</span></div>' +
        '</div>' +
        '<div class="card panel"><div class="panel-head"><h3>今日收尾</h3><span>' + fmtCN(today) + '</span></div>' +
          '<div class="hero-big"><b>' + unfinished.length + '</b><span>项待收尾 / 共 ' + entries.length + ' 项</span></div>' +
          '<div class="kv" style="margin-top:12px"><span class="k">阻塞</span><span class="v">' + blocked.length + ' 项</span></div>' +
          '<div class="kv"><span class="k">跟进 / 协助</span><span class="v">' + followup.length + ' / ' + assistTasks.length + ' 项</span></div>' +
          '<div class="kv"><span class="k">收集箱</span><span class="v">' + (Store.data.inboxItems || []).length + ' 项待澄清</span></div>' +
          '<button type="button" class="btn btn-sm" data-action="end-day" style="margin-top:6px">' + icon('moon') + ' 处理未完成项</button>' +
        '</div>' +
      '</div>' +

      '<div class="review-grid">' +
        '<div class="card panel"><div class="panel-head"><h3>近 7 天完成情况</h3><span>柱高 = 当日完成任务数</span></div>' +
          '<div class="chart">' + chart + '</div></div>' +
        '<div class="card panel"><div class="panel-head"><h3>任务状态分布</h3><span>共 ' + tasks.length + ' 项</span></div>' + statusBars + '</div>' +
      '</div>' +

      '<div class="card panel" style="margin-top:14px">' +
        '<div class="panel-head"><h3>近 7 天计划质量</h3><span>看计划外与临时插入的占比，复盘计划是否被打断</span></div>' +
        '<div class="source-stats">' +
          '<div class="src-stat"><i class="src-dot planned"></i><b>' + srcCounts.planned + '</b><span>工作池 · 计划内</span></div>' +
          '<div class="src-stat"><i class="src-dot unplanned"></i><b>' + srcCounts.unplanned + '</b><span>工作池 · 计划外</span></div>' +
          '<div class="src-stat"><i class="src-dot adhoc"></i><b>' + srcCounts.adhoc + '</b><span>当天插入</span></div>' +
          '<div class="src-stat highlight"><em>计划外 + 插入占比</em><strong>' + unplannedPct + '%</strong></div>' +
        '</div>' +
        '<p class="panel-note">近 7 天有 ' + srcCounts.returned + ' 项未完成离开当日计划（其中 ' + srcCounts.carried + ' 项顺延到次日）。如果计划外占比偏高，可以考虑减少当天承诺，或把临时插入集中到固定时段处理。</p>' +
      '</div>' +

      '<div class="review-grid" style="margin-top:14px">' +
        '<div class="card panel"><div class="panel-head"><h3>项目耗时 Top</h3><span>项目 = 其任务耗时之和</span></div>' +
          (projectTop.length ? projectTop.map(function (x) {
            var pct = Math.round(x.stats.minutes / maxProjectMin * 100);
            return '<div class="proj-time-row" data-action="goto-project" data-id="' + x.project.id + '">' +
              '<span class="pt-name">' + esc(x.project.short || x.project.title) + '</span>' +
              '<div class="pt-track"><div style="width:' + Math.max(pct, 4) + '%"></div></div>' +
              '<span class="pt-num">' + minutesText(x.stats.minutes) + '</span></div>';
          }).join('') : '<div class="m-empty">还没有记录耗时</div>') +
        '</div>' +
        '<div class="card panel"><div class="panel-head"><h3>在办任务四象限</h3><span>' + activeTasks.length + ' 项在办</span></div>' + quadBars + '</div>' +
      '</div>' +

      '<div class="review-grid cols-3" style="margin-top:14px">' +
        '<div class="card panel"><div class="panel-head"><h3>阻塞事项</h3><span>' + blocked.length + '</span></div>' +
          taskList(blocked, '没有阻塞事项', false) + '</div>' +
        '<div class="card panel"><div class="panel-head"><h3>跟进事项</h3><span>' + followup.length + '</span></div>' +
          taskList(followup, '没有跟进事项', false) + '</div>' +
        '<div class="card panel"><div class="panel-head"><h3>协助任务 · 提醒</h3><span>' + assistTasks.length + '</span></div>' +
          (assistTasks.length ? '<p class="panel-note">责任不在我，注意别把别人的猴子背到自己身上；「卡点在我」的要尽快脱手。</p>' + taskList(assistTasks, '', true) : '<div class="m-empty">没有协助任务</div>') +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 页面：垃圾箱
   * ------------------------------------------------------------------ */
  function trashEntryTitle(entry) {
    if (entry.kind === 'project') return entry.project ? entry.project.title : '未命名项目';
    return entry.tasks && entry.tasks[0] ? entry.tasks[0].title : '未命名任务';
  }

  function trashProjectLabel(task) {
    var project = Store.project(task.projectId);
    if (project) return project.short || project.title;
    var entry = (Store.data.trash || []).filter(function (e) {
      return e.kind === 'project' && e.project && e.project.id === task.projectId;
    })[0];
    return entry ? entry.project.title : '原项目已删除';
  }

  function trashEntryRow(entry) {
    var isProject = entry.kind === 'project';
    var title = trashEntryTitle(entry);
    var meta = '';
    if (isProject) {
      var count = (entry.tasks || []).length;
      meta = '<span class="badge badge-soft">项目</span>' +
        '<span class="muted">' + count + ' 条行动项</span>' +
        (entry.project && entry.project.notes ? '<span class="task-note">' + esc(firstLine(entry.project.notes)) + '</span>' : '');
    } else {
      var task = (entry.tasks || [])[0] || {};
      var rec = recurrenceBadge(task);
      meta = '<span class="badge badge-soft">任务</span>' +
        (rec || '') +
        '<span class="task-note">' + esc(trashProjectLabel(task)) + '</span>' +
        (task.notes ? '<span class="task-note">' + esc(firstLine(task.notes)) + '</span>' : '');
    }
    return '<tr>' +
      '<td class="cell-task"><div class="task-main" style="cursor:default">' +
        '<div class="task-title">' + esc(title) + '</div>' +
        '<div class="task-meta">' + meta + '</div>' +
      '</div></td>' +
      '<td class="cell-date">' + esc(entry.deletedAt || '—') + '</td>' +
      '<td class="cell-actions">' +
        '<button type="button" class="btn btn-sm" data-action="trash-restore" data-id="' + entry.id + '" data-tip="恢复到原位置">' + icon('rotate') + ' 恢复</button>' +
        '<button type="button" class="btn btn-sm btn-danger" data-action="trash-purge" data-id="' + entry.id + '" data-tip="永久删除，无法恢复">' + icon('trash') + ' 永久删除</button>' +
      '</td>' +
    '</tr>';
  }

  function viewTrash() {
    var entries = (Store.data.trash || []).slice().sort(function (a, b) {
      return String(b.deletedAt || '').localeCompare(String(a.deletedAt || ''));
    });
    var rows = entries.map(trashEntryRow).join('');
    var body = rows || '<tr><td colspan="3"><div class="empty">' + icon('trash') +
      '<p>垃圾箱是空的。删除的项目和任务会先来到这里，可随时恢复。</p></div></td></tr>';
    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>垃圾箱</h1>' +
          '<p>已删除的项目和任务会保留在这里；恢复会回到原来的项目 / 日期记录，永久删除后无法找回。</p></div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-danger" data-action="empty-trash"' + (entries.length ? '' : ' disabled') + '>' + icon('trash') + ' 清空垃圾箱</button>' +
        '</div>' +
      '</div>' +
      '<div class="card table-card">' +
        '<div class="table-scroll"><table class="grid">' +
          '<thead><tr><th>已删除内容</th><th style="width:150px">删除时间</th><th style="width:220px"></th></tr></thead>' +
          '<tbody>' + body + '</tbody>' +
        '</table></div>' +
        (entries.length ? '<div class="table-foot"><span>共 ' + entries.length + ' 项</span><span>右键项目或任务也可以直接移到垃圾箱</span></div>' : '') +
      '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 页面：帮助与说明
   * ------------------------------------------------------------------ */
  function viewAbout() {
    var sources = [
      ['工作池 · 计划内', 'planned', '晨间计划阶段，从项目挑进今日的任务', '当天的原始计划'],
      ['工作池 · 计划外', 'unplanned', '开始工作后，才从项目补进今日的任务', '计划被打断、临时加优先级'],
      ['当天插入', 'adhoc', '工作中新建、且需要今天处理的任务', '外部打断 / 临时事项']
    ];
    return '<div class="about">' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>帮助与说明</h1>' +
          '<p>本地优先的 GTD 工作台 · 数据保存在本机 SQLite，修改自动保存。</p></div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn" data-action="reset-demo">' + icon('clipboard') + ' 数据管理</button>' +
          '<button type="button" class="btn btn-primary" data-action="go-today">回到今日</button>' +
        '</div>' +
      '</div>' +

      '<div class="card"><h2 style="margin-top:0">快速开始</h2><ol class="guide-list">' +
        '<li><b>收集：</b>按 <code>N</code>、点侧边栏「收集一条」或右下角悬浮按钮，把临时想到的事丢进工作收集箱，不用马上决定归属；收集时如果已经心中有数，可以直接选「加入今日」或「工作池」，按需展开「补充详细信息」填写状态、计划完成日期和进展（可选，不填也能创建）。</li>' +
        '<li><b>澄清：</b>固定时间处理收集箱——2 分钟能做完就直接做；否则「澄清为任务」（选项目、四象限、优先级、责任，可同时加入今日工作台）或「转为项目」。</li>' +
        '<li><b>默认属性：</b>收集与新建任务默认「不重要 · 不紧急」、优先级「低」；快速录入栏仍沿用上一条属性，回车连续录入。</li>' +
        '<li><b>拆解：</b>在项目页点「+ 行动项」或使用快速录入栏，把项目拆成下一步行动；简单任务放「独立任务」空项目。</li>' +
        '<li><b>计划：</b>早上从项目里挑今天要做的加入今日；点「完成计划，开始工作」进入执行模式。</li>' +
        '<li><b>执行：</b>改状态、记耗时、临时插入；任务可随时点行尾 × 移出今日工作台（未完成项回归工作池），也可日终复盘结转。</li>' +
        '<li><b>图片：</b>任务详情「进展 & 下一步」可直接粘贴截图（最多 9 张），点击缩略图看大图，右上角 × 移除；图片随本地数据保存。</li>' +
        '<li><b>历史日期：</b>切换到过去的日期后，未完成任务可在行尾点「加入今日」，也可以点顶部「全部加入今日」。</li>' +
        '<li><b>自动保存：</b>任务 / 项目详情侧边栏、收集项和周期模板编辑的修改会自动保存，直接关闭即可。</li>' +
        '<li><b>复盘：</b>看近 7 天完成、来源构成、项目耗时、阻塞 / 跟进 / 协助任务。</li>' +
        '<li><b>删除与垃圾箱：</b>在项目卡片、项目标题或任务行上点右键选择删除；删除的内容先进入「垃圾箱」，可恢复、永久删除或清空。删除项目会连同其行动项与当日计划记录一起归档。</li>' +
      '</ol></div>' +

      '<div class="two-col">' +
        '<div class="card light"><h3>来源三态</h3>' +
          '<table class="table-simple"><thead><tr><th>来源</th><th>产生时机</th></tr></thead><tbody>' +
            sources.map(function (row) {
              return '<tr><td><span class="badge badge-src src-' + row[1] + '">' + row[0] + '</span></td><td>' + row[2] + '</td></tr>';
            }).join('') +
          '</tbody></table>' +
          '<p class="muted" style="font-size:11.5px">判定依据是当天的计划模式：晨间计划中 → 计划内；开始工作后 → 计划外。当天插入不受模式影响。</p>' +
        '</div>' +
        '<div class="card light"><h3>责任三态</h3>' +
          '<table class="table-simple"><thead><tr><th>责任</th><th>含义</th></tr></thead><tbody>' +
            '<tr><td><span class="resp-badge resp-mine">我负责</span></td><td>责任在我，持续推进</td></tr>' +
            '<tr><td><span class="resp-badge resp-assist">协助他人</span></td><td>责任在他人，我只提供支持</td></tr>' +
            '<tr><td><span class="resp-badge resp-stuck">协助 · 卡点在我</span></td><td>责任在他人但卡点在我，尽快脱手</td></tr>' +
          '</tbody></table>' +
          '<p class="muted" style="font-size:11.5px">复盘页有「协助任务 · 提醒」，避免把别人的猴子背在身上。</p>' +
        '</div>' +
      '</div>' +

      '<div class="two-col">' +
        '<div class="card light"><h3>快捷键</h3>' +
          '<p><code>N</code> 收集到工作收集箱</p>' +
          '<p><code>Ctrl / ⌘ + F</code> 当前页面内查找：Enter 下一个，Shift+Enter 上一个，Esc 关闭</p>' +
          '<p><code>Esc</code> 关闭弹层 / 抽屉</p>' +
          '<p><code>/</code> 在项目页聚焦搜索</p>' +
          '<p>快速录入框内 <code>Enter</code> 连续创建</p>' +
          '<p><b>双击任务 / 项目名称</b>：就地改名，<code>Enter</code> 保存，<code>Esc</code> 取消</p>' +
        '</div>' +
        '<div class="card light"><h3>拖拽</h3>' +
          '<p>把任务拖到左侧「今日工作台」= 加入今天。</p>' +
          '<p>把任务拖到另一个项目 = 移动归属。</p>' +
          '<p>拖拽项目列表项 = 调整项目顺序（独立任务固定在顶部）。</p>' +
          '<p>四象限里拖拽任务卡片到其他象限 = 修改重要/紧急属性，实时联动。</p>' +
          '<p>所有图标按钮都有中文悬停提示。</p>' +
        '</div>' +
      '</div>' +

      '<div class="card light"><h3>周期任务</h3>' +
        '<p>在任务详情或新建行动项里把「重复」设为 <b>每天 / 每个工作日 / 每周 / 每月</b>，可以加一个「重复截止日期」。</p>' +
        '<p>完成任务后，下一次会自动放进工作池，日期按规则向后推；如果已过期，会自动滚到下一个未来日期，不会生成过去日期。</p>' +
        '<p>快速录入栏的「重复」标签可循环切换，对下一条新任务生效；示例：每日巡检用「每天」，周报用「每周」。</p>' +
      '</div>' +

      '<div class="card light"><h3>周期任务工作池（自动生成）</h3>' +
        '<p>工作池左侧的「周期任务」和「独立任务」同级，用来管理周期模板。</p>' +
        '<p>每个模板默认每天生成一条任务，任务名为「模板名称 · 日期」；可以配置提前生成 1–31 条（填 2 会生成今天和明天）。生成的是普通任务，会出现在卡片下方，也可以加入今日、完成和记录耗时。</p>' +
        '<p>与普通任务的「重复」区别：普通任务重复是完成当次后生成下一次；周期模板是每天自动铺任务，适合固定日程。</p>' +
      '</div>' +

      '<div class="card light"><h3>删除与垃圾箱</h3>' +
        '<p>在项目列表的项目卡片或项目页标题上点右键，选择「删除项目」；在任务行、四象限卡片或复盘清单上点右键，选择「删除任务」。系统项目「独立任务」「周期性任务」不可删除。</p>' +
        '<p>删除的内容先进入侧边栏「垃圾箱」，可查看、恢复、永久删除或清空；恢复会把项目 / 任务放回原位置，并按原日期还原当日计划记录。删除项目会连同行动项与当日计划记录一起归档，恢复时一并还原；清空垃圾箱后无法恢复。</p>' +
      '</div>' +

      '<div class="card light"><h3>DDL 提醒与排序</h3>' +
        '<p>今日页顶部会汇总<b>逾期 / 今天截止 / 3 天内</b>的任务；点任务直接看详情，点「查看全部」打开全局 DDL 一览。每条提醒可直接一键加入今日。</p>' +
        '<p>今日工作台默认按<b>优先级</b>排序（高 → 中 → 低，已完成置底）；点击表头「工作项 / 项目 / 责任 / 四象限 / 优先级 / 状态 / 当日耗时」可切换排序，再点一次切换升序 / 降序。顶部排序下拉可选择「DDL 最早」「状态优先」等。修改任务属性时不会立即重排当前列表，点击表头、切换日期或重新进入页面后恢复排序。表头下方还可按项目 / 责任 / 四象限 / 优先级 / 状态 / 当日耗时筛选，筛选框支持多选（同列任意一项命中即显示，不同列叠加为「且」）；工作项列头顶可点「清除筛选」。</p>' +
        '<p>项目页行动项清单也支持表头排序（行动项 / 责任 / 四象限 / 优先级 / 状态）和表头筛选（责任 / 四象限 / 优先级 / 状态，均支持多选），并保留 DDL 排序与「逾期 / 今天截止 / 3 天内」筛选（可多选）；修改属性时保持当前行顺序。</p>' +
        '<p>任务行和普通项目卡片会默认显示截止时间；没设置时显示「未设截止」。「独立任务」「周期性任务」两张特殊卡片不显示截止。</p>' +
      '</div>' +

      '<div class="card light"><h3>数据与备份</h3>' +
        '<p>数据保存在本机 SQLite：<code>~/Library/Application Support/GTD Workbench/gtd.sqlite</code>，修改自动保存。</p>' +
        '<p>左下角「数据管理」可导出 JSON 备份、导入备份、清空数据或载入演示数据。建议定期导出备份；导出文件名形如 <code>gtd-backup-YYYY-MM-DD.json</code>，默认保存到系统「下载」目录，原生窗口会弹出保存对话框。</p>' +
        '<p>Windows 版可在「数据管理」里开启 / 关闭<b>开机自启动</b>：只写入当前用户的启动文件夹，不需要管理员权限，也不写注册表；移动便携目录后首次运行会自动更新启动路径。</p>' +
        '<p>首版不做 Excel / CSV 导入；可以从「数据管理」载入演示数据体验完整流程。</p>' +
      '</div>' +

      '<div class="card light"><h3>关于</h3>' +
        '<p>GTD 工作台 ' + (APP_INFO.version ? 'v' + esc(APP_INFO.version) + ' · ' : '') + 'FastAPI + SQLite + pywebview。</p>' +
        '<p>交互设计基线保留在仓库 <code>demo/</code>，正式应用在 <code>app/</code>；Windows 便携版和 Android 在 macOS 验收之后再做。</p>' +
      '</div>' +
    '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 数据操作
   * ------------------------------------------------------------------ */
  function setStatus(task, status) {
    var prev = task.status;
    task.status = status;
    if ((status === 'doing' || status === 'done' || status === 'closed') && !task.actualStart) {
      task.actualStart = nowStamp();
    }
    if ((status === 'done' || status === 'closed') && !task.actualEnd) {
      task.actualEnd = nowStamp();
    }
    if (ACTIVE.indexOf(status) !== -1 && (prev === 'done' || prev === 'closed')) {
      task.actualEnd = null;
    }
  }

  function dayItem(taskId, date) {
    var day = Store.day(date, false);
    if (!day) return null;
    return day.items.filter(function (i) { return i.taskId === taskId && !i.removed; })[0] || null;
  }

  function addTaskToDay(taskId, date, source) {
    var task = Store.task(taskId);
    if (!task || task.status === 'closed') return false;
    if (dayItem(taskId, date)) return false;
    var day = Store.day(date, true);
    var src = source;
    if (src !== 'adhoc' && src !== 'pool_planned' && src !== 'pool_unplanned') {
      src = day.planningClosedAt ? 'pool_unplanned' : 'pool_planned';
    }
    day.items.push({
      taskId: taskId, source: src, minutes: 0, addedAt: nowStamp()
    });
    return true;
  }

  // 移出当日计划：保留当日记录（复盘可追溯），但不再出现在当日计划。
  // 未完成项回归工作池（returned / carried），已完成项仅移出（removed）。
  function returnToPool(taskId, date, disposition) {
    var item = dayItem(taskId, date);
    if (!item) return false;
    item.removed = true;
    item.removedAt = nowStamp();
    item.disposition = disposition || 'returned';
    return true;
  }

  function logMinutes(taskId, date, mins) {
    mins = Math.max(1, Math.round(Number(mins) || 0));
    var task = Store.task(taskId);
    var item = dayItem(taskId, date);
    if (!task || !item) return false;
    item.minutes += mins;
    task.totalMinutes = (Number(task.totalMinutes) || 0) + mins;
    if (!task.actualStart) {
      task.actualStart = nowStamp();
      if (task.status === 'todo') task.status = 'doing';
    }
    return true;
  }

  function newTaskRecord(opts) {
    var q = quick();
    var task = {
      id: uid('t'),
      projectId: opts.projectId || q.projectId,
      title: opts.title,
      notes: opts.notes || '',
      images: [],
      importance: opts.importance || q.importance,
      urgency: opts.urgency || q.urgency,
      priority: Number(opts.priority) || q.priority || 3,
      status: opts.status || 'todo',
      monkey: opts.monkey || q.monkey || 'mine',
      recurrence: opts.recurrence || q.recurrence || 'none',
      recurrenceUntil: opts.recurrenceUntil || '',
      seriesId: opts.seriesId || null,
      recurrenceDate: opts.recurrenceDate || null,
      recurringId: opts.recurringId || null,
      generatedDate: opts.generatedDate || null,
      createdAt: opts.createdAt || todayStr(),
      plannedStart: opts.plannedStart || '',
      plannedEnd: opts.plannedEnd || '',
      actualStart: opts.actualStart || null,
      actualEnd: opts.actualEnd || null,
      totalMinutes: Number(opts.totalMinutes) || 0
    };
    if (task.recurrence && task.recurrence !== 'none') {
      task.seriesId = task.seriesId || task.id;
      task.recurrenceDate = task.recurrenceDate || task.plannedEnd || task.createdAt;
    }
    return task;
  }

  function createQuickTask(opts) {
    if (!Store.project(opts.projectId)) opts.projectId = 'inbox';
    var task = newTaskRecord(opts);
    Store.data.tasks.unshift(task);
    if (opts.addToday) addTaskToDay(task.id, todayStr(), 'adhoc');
    Store.save();
    return task;
  }

  function createNextOccurrence(task) {
    if (!task.recurrence || task.recurrence === 'none') return null;
    var anchor = task.recurrenceDate || task.plannedEnd || task.createdAt || todayStr();
    var nextDate = nextRecurrenceDate(anchor, task.recurrence, todayStr());
    if (!nextDate) return null;
    if (task.recurrenceUntil && nextDate > task.recurrenceUntil) return null;
    var seriesId = task.seriesId || task.id;
    var exists = Store.data.tasks.some(function (t) {
      return t.seriesId === seriesId && t.recurrenceDate === nextDate;
    });
    if (exists) return null;
    var copy = {
      id: uid('t'),
      projectId: task.projectId,
      title: task.title,
      notes: task.notes || '',
      images: [],
      importance: task.importance,
      urgency: task.urgency,
      priority: task.priority,
      status: 'todo',
      monkey: task.monkey,
      recurrence: task.recurrence,
      recurrenceUntil: task.recurrenceUntil || '',
      seriesId: seriesId,
      recurrenceDate: nextDate,
      createdAt: todayStr(),
      plannedStart: '',
      plannedEnd: nextDate,
      actualStart: null,
      actualEnd: null,
      totalMinutes: 0
    };
    Store.data.tasks.unshift(copy);
    return copy;
  }

  function completeTask(task) {
    var wasDone = isDone(task);
    if (!task.seriesId && task.recurrence && task.recurrence !== 'none') task.seriesId = task.id;
    if (!task.recurrenceDate && task.recurrence && task.recurrence !== 'none') {
      task.recurrenceDate = task.plannedEnd || task.createdAt || todayStr();
    }
    setStatus(task, 'done');
    if (wasDone) return null;
    return createNextOccurrence(task);
  }

  function completionMessage(next) {
    return next ? '已完成，下一次 ' + fmtShort(next.plannedEnd) + ' 已放入工作池' : '已完成';
  }

  function recurringTemplateGeneratedCount(templateId) {
    return Store.data.tasks.filter(function (t) { return t.recurringId === templateId; }).length;
  }

  function ensureRecurringTasks() {
    var today = todayStr();
    var added = 0;
    (Store.data.recurringTemplates || []).forEach(function (tpl) {
      if (!tpl.active) return;
      var count = Math.max(1, Math.min(31, Number(tpl.advanceCount) || 1));
      for (var i = 0; i < count; i += 1) {
        var date = addDaysStr(today, i);
        var exists = Store.data.tasks.some(function (t) {
          return t.recurringId === tpl.id && t.generatedDate === date;
        });
        if (!exists) {
          exists = (Store.data.trash || []).some(function (entry) {
            return (entry.tasks || []).some(function (t) {
              return t.recurringId === tpl.id && t.generatedDate === date;
            });
          });
        }
        if (exists) continue;
        var task = newTaskRecord({
          projectId: RECURRING_PROJECT_ID,
          title: tpl.title + ' · ' + date,
          notes: tpl.notes || '',
          importance: tpl.importance,
          urgency: tpl.urgency,
          priority: tpl.priority,
          monkey: tpl.monkey,
          status: 'todo',
          createdAt: today,
          plannedEnd: date,
          recurrence: 'none'
        });
        task.recurringId = tpl.id;
        task.generatedDate = date;
        task.seriesId = null;
        task.recurrenceDate = null;
        Store.data.tasks.unshift(task);
        added += 1;
      }
    });
    if (added) Store.save();
    return added;
  }

  function togglePlanning() {
    var day = Store.day(ui.date, true);
    if (day.planningClosedAt) {
      delete day.planningClosedAt;
      toast('已恢复计划模式，新加入的任务记为「计划内」');
    } else {
      day.planningClosedAt = nowStamp();
      toast('已开始工作，之后从项目加入今天的任务记为「计划外」');
    }
    Store.save();
    render();
  }

  /* ------------------------------------------------------------------ *
   * 任务图片：进展 & 下一步
   * ------------------------------------------------------------------ */
  function clipboardImageFiles(e) {
    var data = e.clipboardData || window.clipboardData;
    if (!data) return [];
    var files = [];
    if (data.items) {
      for (var i = 0; i < data.items.length; i += 1) {
        var item = data.items[i];
        if (item.kind === 'file') {
          var file = item.getAsFile();
          if (file && /^image\//i.test(file.type || item.type || '')) files.push(file);
        }
      }
    }
    if (!files.length && data.files) {
      for (var j = 0; j < data.files.length; j += 1) {
        if (/^image\//i.test(data.files[j].type || '')) files.push(data.files[j]);
      }
    }
    return files;
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(reader.error || new Error('read failed')); };
      reader.readAsDataURL(file);
    });
  }

  function loadImageElement(src) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      image.onload = function () { resolve(image); };
      image.onerror = function () { reject(new Error('image decode failed')); };
      image.src = src;
    });
  }

  function newTaskImageRecord(dataUrl, file) {
    return {
      id: uid('img'),
      name: (file && file.name) || '粘贴图片',
      dataUrl: dataUrl,
      createdAt: nowStamp()
    };
  }

  function imageFileToRecord(file) {
    if (!file || String(file.type || '').indexOf('image/') !== 0) {
      return Promise.reject(new Error('not an image'));
    }
    if (file.size > TASK_IMAGE_MAX_FILE_BYTES) {
      return Promise.reject(new Error('image too large'));
    }
    return readFileAsDataUrl(file).then(function (dataUrl) {
      return loadImageElement(dataUrl).then(function (image) {
        var width = image.naturalWidth || image.width;
        var height = image.naturalHeight || image.height;
        if (!width || !height) throw new Error('invalid image');
        var maxEdge = Math.max(width, height);
        var mime = String(file.type || '').toLowerCase();
        var keepOriginal = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'].indexOf(mime) !== -1;
        if (keepOriginal && file.size <= TASK_IMAGE_KEEP_BYTES && maxEdge <= TASK_IMAGE_MAX_EDGE && dataUrl.length <= TASK_IMAGE_MAX_DATA_LENGTH) {
          return newTaskImageRecord(dataUrl, file);
        }
        var scale = Math.min(1, TASK_IMAGE_MAX_EDGE / maxEdge);
        var targetWidth = Math.max(1, Math.round(width * scale));
        var targetHeight = Math.max(1, Math.round(height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        var ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('canvas unavailable');
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
        var out = canvas.toDataURL('image/webp', 0.9);
        if (out.indexOf('data:image/webp') !== 0) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
          out = canvas.toDataURL('image/jpeg', 0.9);
        }
        if (out.length > TASK_IMAGE_MAX_DATA_LENGTH) throw new Error('image too large');
        return newTaskImageRecord(out, file);
      });
    });
  }

  function taskImagesHtml(taskId, images) {
    return (images || []).map(function (image) {
      return '<div class="note-image">' +
        '<img src="' + esc(image.dataUrl) + '" alt="' + esc(image.name || '任务图片') + '" data-action="preview-task-image" data-task="' + esc(taskId) + '" data-image="' + esc(image.id) + '" data-tip="点击查看大图">' +
        '<button type="button" class="note-image-remove" data-action="remove-task-image" data-task="' + esc(taskId) + '" data-image="' + esc(image.id) + '" data-tip="移除图片" aria-label="移除图片">' + icon('x') + '</button>' +
      '</div>';
    }).join('');
  }

  function renderTaskImages(taskId) {
    var host = $('#dt-images');
    if (!host) return;
    var task = Store.task(taskId);
    host.innerHTML = taskImagesHtml(taskId, task && task.images);
  }

  function addTaskImageFiles(taskId, files) {
    var task = Store.task(taskId);
    if (!task || !files || !files.length) return;
    task.images = Array.isArray(task.images) ? task.images : [];
    var room = TASK_IMAGE_LIMIT - task.images.length;
    if (room <= 0) {
      toast('每个任务最多保存 ' + TASK_IMAGE_LIMIT + ' 张图片');
      return;
    }
    var accepted = files.slice(0, room);
    var skippedForLimit = files.length - accepted.length;
    Promise.all(accepted.map(function (file) {
      return imageFileToRecord(file).then(function (record) { return record; }, function () { return null; });
    })).then(function (results) {
      var records = results.filter(Boolean);
      if (!records.length) {
        toast('图片无法识别或过大，未添加');
        return;
      }
      var current = Store.task(taskId);
      if (!current) return;
      current.images = Array.isArray(current.images) ? current.images : [];
      var roomNow = Math.max(0, TASK_IMAGE_LIMIT - current.images.length);
      var added = records.slice(0, roomNow);
      if (!added.length) {
        toast('每个任务最多保存 ' + TASK_IMAGE_LIMIT + ' 张图片');
        return;
      }
      current.images = current.images.concat(added);
      Store.save();
      if (ui.drawerTask === taskId) renderTaskImages(taskId);
      var message = '已添加 ' + added.length + ' 张图片';
      if (skippedForLimit || added.length < records.length) message += '（每个任务最多 ' + TASK_IMAGE_LIMIT + ' 张）';
      else if (records.length < accepted.length) message += '，部分图片未能读取';
      toast(message);
    });
  }

  function removeTaskImage(taskId, imageId) {
    var task = Store.task(taskId);
    if (!task || !Array.isArray(task.images)) return;
    var before = task.images.length;
    task.images = task.images.filter(function (image) { return image.id !== imageId; });
    if (task.images.length === before) return;
    Store.save();
    if (ui.drawerTask === taskId) renderTaskImages(taskId);
    toast('已移除图片');
  }

  function openImagePreview(image) {
    if (!image || !image.dataUrl) return;
    openModal(
      '<div class="modal-head"><div style="flex:1"><h2>图片预览</h2>' +
        '<p>' + esc(image.name || '任务图片') + '</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body image-preview-body"><img src="' + esc(image.dataUrl) + '" alt="' + esc(image.name || '任务图片') + '"></div>',
      { size: 'lg' }
    );
  }

  /* ------------------------------------------------------------------ *
   * 抽屉：任务
   * ------------------------------------------------------------------ */
  function openTaskDrawer(id) {
    flushDrawerAutosave();
    resetDrawerAutosave();
    var t = Store.task(id);
    if (!t) return;
    ui.drawerTask = id;
    var project = Store.project(t.projectId) || Store.project('inbox');
    var activeInDay = !!dayItem(t.id, ui.date);
    var fallback = dayItem(t.id, todayStr());
    var logDate = activeInDay ? ui.date : (fallback ? todayStr() : null);
    var history = Object.keys(Store.data.days).filter(function (d) {
      return Store.data.days[d].items.some(function (i) { return i.taskId === id; });
    }).sort().slice(-8);
    var q = quadrantOf(t);
    var resp = RESP_INFO[t.monkey] || RESP_INFO.mine;

    var quickLog = logDate
      ? '<div class="quick-log">' +
          '<span class="quick-log-label">记录 ' + fmtShort(logDate) + ' 耗时</span>' +
          '<button type="button" class="btn btn-sm" data-action="drawer-log" data-mins="15" data-date="' + logDate + '">+15m</button>' +
          '<button type="button" class="btn btn-sm" data-action="drawer-log" data-mins="30" data-date="' + logDate + '">+30m</button>' +
          '<button type="button" class="btn btn-sm" data-action="drawer-log" data-mins="60" data-date="' + logDate + '">+1h</button>' +
        '</div>'
      : '<p class="hintline">把任务加入某天计划后即可记录耗时。</p>';

    var html =
      '<div class="drawer-overlay" data-action="close-drawer"></div>' +
      '<aside class="drawer" role="dialog" aria-modal="true" aria-label="任务详情">' +
        '<form id="task-form" autocomplete="off">' +
          '<div class="drawer-head">' +
            '<div class="dh-body"><div class="dh-eyebrow">行动项 · ' + esc(project.title) + ' · <span class="autosave-state" id="drawer-autosave-state">修改后自动保存</span></div>' +
              '<h2>' + esc(t.title) + '</h2></div>' +
            '<button type="button" class="btn btn-icon btn-ghost" data-action="close-drawer" aria-label="关闭" data-tip="关闭">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="drawer-body">' +
            '<div class="field"><label class="lbl" for="dt-title">工作项</label>' +
              '<input class="input" id="dt-title" name="title" value="' + esc(t.title) + '" required></div>' +
            '<div class="field"><label class="lbl" for="dt-project">所属项目</label>' +
              '<select class="select" id="dt-project" name="projectId">' + projectOptions(t.projectId) + '</select></div>' +
            '<div class="field"><label class="lbl" for="dt-notes">进展 & 下一步</label>' +
              '<textarea class="textarea" id="dt-notes" name="notes" style="min-height:110px">' + esc(t.notes) + '</textarea>' +
              '<div class="note-images" id="dt-images">' + taskImagesHtml(t.id, t.images) + '</div>' +
              '<p class="hintline">支持直接粘贴截图（Ctrl / ⌘ + V），最多 ' + TASK_IMAGE_LIMIT + ' 张。</p></div>' +
            '<div class="field-row">' +
              '<div class="field"><label class="lbl" for="dt-quad">四象限</label>' +
                '<select class="select" id="dt-quad" name="quad">' +
                  ['q1', 'q2', 'q3', 'q4'].map(function (x) {
                    return '<option value="' + x + '"' + (x === q ? ' selected' : '') + '>' + QUAD_INFO[x].label + '</option>';
                  }).join('') +
                '</select></div>' +
              '<div class="field"><label class="lbl">优先级</label><div class="seg seg-wide">' +
                [1, 2, 3].map(function (p) {
                  return '<label><input type="radio" name="priority" value="' + p + '"' + (p === t.priority ? ' checked' : '') + '><span>' + PRIORITY_LABEL[p] + '</span></label>';
                }).join('') +
              '</div></div>' +
            '</div>' +
            '<div class="field"><label class="lbl">责任（monkey）</label><div class="seg seg-wide">' +
              Object.keys(RESP_INFO).map(function (k) {
                return '<label><input type="radio" name="monkey" value="' + k + '"' + (k === t.monkey ? ' checked' : '') + '><span>' + RESP_INFO[k].label + '</span></label>';
              }).join('') +
            '</div><p class="hintline" id="resp-desc">' + resp.desc + '</p></div>' +
            '<div class="field-row">' +
              '<div class="field"><label class="lbl" for="dt-status">状态</label>' +
                '<select class="select" id="dt-status" name="status">' +
                  STATUS_ORDER.map(function (s) { return '<option value="' + s + '"' + (s === t.status ? ' selected' : '') + '>' + STATUS[s].label + '</option>'; }).join('') +
                '</select></div>' +
              '<div class="field"><label class="lbl">计划完成日期</label>' +
                '<input class="input" type="date" name="plannedEnd" value="' + (t.plannedEnd || '') + '"></div>' +
            '</div>' +
            '<div class="field-row">' +
              '<div class="field"><label class="lbl">计划开始日期</label>' +
                '<input class="input" type="date" name="plannedStart" value="' + (t.plannedStart || '') + '"></div>' +
              '<div class="field"><label class="lbl">创建日期</label>' +
                '<input class="input" type="date" value="' + t.createdAt + '" disabled></div>' +
            '</div>' +
            '<div class="field-row">' +
              '<div class="field"><label class="lbl" for="dt-recurrence">重复</label>' +
                '<select class="select" id="dt-recurrence" name="recurrence">' + recurrenceOptions(t.recurrence || 'none') + '</select></div>' +
              '<div class="field"><label class="lbl">重复截止日期</label>' +
                '<input class="input" type="date" name="recurrenceUntil" value="' + (t.recurrenceUntil || '') + '"></div>' +
            '</div>' +
            '<div class="drawer-meta">' +
              '<div class="kv"><span class="k">重复</span><span class="v">' + ((t.recurrence && t.recurrence !== 'none') ? (RECURRENCE_INFO[t.recurrence].label + (t.recurrenceUntil ? ' · 至 ' + t.recurrenceUntil : '')) : '不重复') + '</span></div>' +
              '<div class="kv"><span class="k">累计耗时</span><span class="v">' + (minutesText(t.totalMinutes) || '0 分钟') + '</span></div>' +
              '<div class="kv"><span class="k">实际开始</span><span class="v">' + (t.actualStart || '—') + '</span></div>' +
              '<div class="kv"><span class="k">实际完成</span><span class="v">' + (t.actualEnd || '—') + '</span></div>' +
              '<div class="kv"><span class="k">出现日期</span><span class="v">' + (history.length ? history.map(fmtShort).join('、') : '—') + '</span></div>' +
            '</div>' +
            quickLog +
          '</div>' +
          '<div class="drawer-foot">' +
            (isDone(t)
              ? '<button type="button" class="btn btn-ghost" data-action="drawer-reopen">重新打开</button>'
              : '<button type="button" class="btn btn-ghost btn-danger" data-action="drawer-close-task">关闭任务</button>') +
            '<button type="button" class="btn btn-ghost" data-action="drawer-convert">转为项目</button>' +
            '<span class="spacer"></span>' +
            (activeInDay
              ? '<button type="button" class="btn" data-action="drawer-remove" data-tip="未完成项会回归工作池">移出今日工作台</button>'
              : '<button type="button" class="btn" data-action="drawer-add-day">加入 ' + fmtShort(ui.date) + '</button>') +
            (!isDone(t) ? '<button type="button" class="btn" data-action="drawer-complete">' + icon('check') + ' 完成</button>' : '') +
            '<button type="button" class="btn" data-action="close-drawer">关闭</button>' +
          '</div>' +
        '</form>' +
      '</aside>';

    drawerRoot.innerHTML = html;
    syncOverlayScrollLock();
    var form = $('#task-form');
    if (form) {
      form.addEventListener('change', function (e) {
        if (e.target.name === 'monkey') {
          var desc = $('#resp-desc');
          var checked = form.querySelector('input[name="monkey"]:checked');
          if (desc && checked) desc.textContent = RESP_INFO[checked.value].desc;
        }
      });
      bindDrawerAutosave(form, function (opts) { return saveTaskForm(form, opts); });
      var notesInput = $('#dt-notes', form);
      if (notesInput) {
        notesInput.addEventListener('paste', function (e) {
          var files = clipboardImageFiles(e);
          if (!files.length) return;
          e.preventDefault();
          addTaskImageFiles(t.id, files);
        });
      }
    }
  }

  function refreshDrawer() { if (ui.drawerTask) openTaskDrawer(ui.drawerTask); }

  function saveTaskForm(form, opts) {
    opts = opts || {};
    var t = Store.task(ui.drawerTask);
    if (!t) return false;
    var fd = new FormData(form);
    var title = String(fd.get('title') || '').trim();
    if (!title) {
      setDrawerAutosaveState('名称不能为空');
      if (!opts.silent) toast('工作项不能为空');
      return false;
    }
    var projectId = fd.get('projectId') || 'inbox';
    if (!Store.project(projectId)) projectId = 'inbox';
    freezeTaskOrder();
    t.title = title;
    t.projectId = projectId;
    t.notes = String(fd.get('notes') || '').trim();
    setQuadrant(t, fd.get('quad') || 'q2');
    t.priority = Number(fd.get('priority')) || 3;
    t.monkey = fd.get('monkey') || 'mine';
    t.plannedStart = fd.get('plannedStart') || '';
    t.plannedEnd = fd.get('plannedEnd') || '';
    t.recurrence = fd.get('recurrence') || 'none';
    t.recurrenceUntil = fd.get('recurrenceUntil') || '';
    if (t.recurrence !== 'none') {
      if (!t.seriesId) t.seriesId = t.id;
      if (t.plannedEnd) t.recurrenceDate = t.plannedEnd;
      else if (!t.recurrenceDate) t.recurrenceDate = t.createdAt || todayStr();
    }
    var status = fd.get('status');
    if (status !== t.status) {
      if (status === 'done') completeTask(t);
      else setStatus(t, status);
    }
    Store.save();
    setDrawerAutosaveState(opts.silent ? '已自动保存' : '已保存');
    var heading = $('#task-form .drawer-head h2');
    if (heading) heading.textContent = t.title;
    if (!opts.silent) toast('已保存');
    render();
    return true;
  }

  /* ------------------------------------------------------------------ *
   * 抽屉：项目
   * ------------------------------------------------------------------ */
  function openProjectDrawer(id) {
    flushDrawerAutosave();
    resetDrawerAutosave();
    var p = Store.project(id);
    if (!p) return;
    ui.drawerProject = id;
    var st = Store.projectStats(p.id);
    var html =
      '<div class="drawer-overlay" data-action="close-drawer"></div>' +
      '<aside class="drawer" role="dialog" aria-modal="true" aria-label="项目详情">' +
        '<form id="project-form" autocomplete="off">' +
          '<div class="drawer-head">' +
            '<div class="dh-body"><div class="dh-eyebrow">' + (p.inbox ? '空项目' : '项目') + ' · 创建于 ' + p.createdAt + ' · <span class="autosave-state" id="drawer-autosave-state">修改后自动保存</span></div>' +
              '<h2>' + esc(p.title) + '</h2></div>' +
            '<button type="button" class="btn btn-icon btn-ghost" data-action="close-drawer" aria-label="关闭" data-tip="关闭">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="drawer-body">' +
            '<div class="field"><label class="lbl" for="dp-title">项目名称</label>' +
              '<input class="input" id="dp-title" name="title" value="' + esc(p.title) + '" required></div>' +
            '<div class="field"><label class="lbl" for="dp-notes">项目进展 & 下一步</label>' +
              '<textarea class="textarea" id="dp-notes" name="notes" style="min-height:130px">' + esc(p.notes) + '</textarea></div>' +
            (p.inbox ? '' :
              '<div class="field"><label class="lbl" for="dp-status">项目状态</label>' +
                '<select class="select" id="dp-status" name="status">' +
                  STATUS_ORDER.map(function (s) { return '<option value="' + s + '"' + (s === p.status ? ' selected' : '') + '>' + STATUS[s].label + '</option>'; }).join('') +
                '</select></div>') +
            '<div class="field-row">' +
              '<div class="field"><label class="lbl">计划开始日期</label>' +
                '<input class="input" type="date" name="plannedStart" value="' + (p.plannedStart || '') + '"></div>' +
              '<div class="field"><label class="lbl">截止日期</label>' +
                '<input class="input" type="date" name="plannedEnd" value="' + (p.plannedEnd || '') + '"></div>' +
            '</div>' +
            '<div class="drawer-meta">' +
              '<div class="kv"><span class="k">任务</span><span class="v">' + st.total + ' 项 · 已完成 ' + st.done + ' 项</span></div>' +
              '<div class="kv"><span class="k">项目耗时</span><span class="v">' + (minutesText(st.minutes) || '0 分钟') + '（任务耗时之和）</span></div>' +
              '<div class="kv"><span class="k">协助</span><span class="v">' + st.assist + ' 项' + (st.stuck ? ' · 卡点在我 ' + st.stuck + ' 项' : '') + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="drawer-foot"><span class="spacer"></span>' +
            '<button type="button" class="btn" data-action="close-drawer">关闭</button>' +
          '</div>' +
        '</form>' +
      '</aside>';
    drawerRoot.innerHTML = html;
    syncOverlayScrollLock();
    var form = $('#project-form');
    if (form) {
      bindDrawerAutosave(form, function (opts) { return saveProjectForm(form, opts); });
    }
  }

  function saveProjectForm(form, opts) {
    opts = opts || {};
    var p = Store.project(ui.drawerProject);
    if (!p) return false;
    var fd = new FormData(form);
    var title = String(fd.get('title') || '').trim();
    if (!title) {
      setDrawerAutosaveState('名称不能为空');
      if (!opts.silent) toast('项目名称不能为空');
      return false;
    }
    p.title = title;
    p.notes = String(fd.get('notes') || '').trim();
    if (!p.inbox) p.status = fd.get('status') || p.status;
    p.plannedStart = fd.get('plannedStart') || '';
    p.plannedEnd = fd.get('plannedEnd') || '';
    Store.save();
    setDrawerAutosaveState(opts.silent ? '已自动保存' : '已保存');
    var heading = $('#project-form .drawer-head h2');
    if (heading) heading.textContent = p.title;
    if (!opts.silent) toast('项目已保存');
    render();
    return true;
  }

  /* ------------------------------------------------------------------ *
   * 确认弹窗
   * ------------------------------------------------------------------ */
  var pendingConfirm = null;
  function confirmDialog(title, desc, confirmLabel, onConfirm, danger) {
    pendingConfirm = onConfirm;
    openModal(
      '<div class="modal-head"><div style="flex:1"><h2>' + esc(title) + '</h2><p>' + esc(desc) + '</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><p class="muted" style="margin:0;font-size:12.5px">' + esc(desc) + '</p></div>' +
      '<div class="modal-foot"><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="button" class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" data-action="confirm-pending">' + esc(confirmLabel) + '</button>' +
      '</div>'
    );
  }

  function findTrashEntry(id) {
    return (Store.data.trash || []).filter(function (entry) { return entry.id === id; })[0] || null;
  }

  function detachDayItemsForTasks(taskIds) {
    var removed = [];
    Object.keys(Store.data.days).forEach(function (date) {
      var day = Store.data.days[date];
      if (!day || !Array.isArray(day.items)) return;
      day.items = day.items.filter(function (item) {
        if (taskIds[item.taskId]) {
          removed.push({ date: date, item: item });
          return false;
        }
        return true;
      });
    });
    return removed;
  }

  function moveTaskToTrash(taskId) {
    var task = Store.task(taskId);
    if (!task) return null;
    if (ui.drawerTask === taskId) closeDrawer();
    Store.data.tasks = Store.data.tasks.filter(function (t) { return t.id !== taskId; });
    var ids = {};
    ids[taskId] = true;
    var entry = {
      id: uid('trash'),
      kind: 'task',
      deletedAt: nowStamp(),
      project: null,
      tasks: [task],
      dayItems: detachDayItemsForTasks(ids)
    };
    Store.data.trash = Store.data.trash || [];
    Store.data.trash.unshift(entry);
    delete ui.selected[taskId];
    return entry;
  }

  function confirmDeleteTask(taskId) {
    var task = Store.task(taskId);
    if (!task) return;
    closePopover();
    confirmDialog('删除这个任务？', '「' + task.title + '」会移到垃圾箱，可在垃圾箱中恢复或永久删除。', '移到垃圾箱', function () {
      if (!moveTaskToTrash(taskId)) return;
      Store.save();
      render();
      toast('任务已移到垃圾箱');
    });
  }

  function moveProjectToTrash(projectId) {
    var project = Store.project(projectId);
    if (!project) return null;
    if (project.inbox || project.id === RECURRING_PROJECT_ID) return null;
    var openTask = ui.drawerTask ? Store.task(ui.drawerTask) : null;
    if (ui.drawerProject === projectId || (openTask && openTask.projectId === projectId)) {
      closeDrawer();
    }
    var tasks = Store.tasksOfProject(projectId).slice();
    var ids = {};
    tasks.forEach(function (t) { ids[t.id] = true; });
    Store.data.projects = Store.data.projects.filter(function (p) { return p.id !== projectId; });
    Store.data.tasks = Store.data.tasks.filter(function (t) { return t.projectId !== projectId; });
    var entry = {
      id: uid('trash'),
      kind: 'project',
      deletedAt: nowStamp(),
      project: project,
      tasks: tasks,
      dayItems: detachDayItemsForTasks(ids)
    };
    Store.data.trash = Store.data.trash || [];
    Store.data.trash.unshift(entry);
    if (ui.projectId === projectId) ui.projectId = 'inbox';
    if (quick().projectId === projectId) quick().projectId = 'inbox';
    Object.keys(ids).forEach(function (id) { delete ui.selected[id]; });
    return entry;
  }

  function confirmDeleteProject(projectId) {
    var project = Store.project(projectId);
    if (!project) return;
    if (project.inbox || project.id === RECURRING_PROJECT_ID) {
      toast('「独立任务」和「周期性任务」是系统项目，不能删除');
      return;
    }
    closePopover();
    var count = Store.tasksOfProject(projectId).length;
    confirmDialog('删除这个项目？',
      '「' + project.title + '」' + (count ? '及其中 ' + count + ' 条行动项' : '') + '会移到垃圾箱，可在垃圾箱中恢复或永久删除。',
      '移到垃圾箱', function () {
        if (!moveProjectToTrash(projectId)) return;
        Store.save();
        render();
        toast('项目已移到垃圾箱');
      });
  }

  function newUniqueId(prefix, used) {
    var id = uid(prefix);
    while (used[id]) id = uid(prefix);
    used[id] = true;
    return id;
  }

  function restoreTrashDayItems(entry, taskIdMap) {
    (entry.dayItems || []).forEach(function (ref) {
      var mappedId = taskIdMap[ref.item.taskId] || ref.item.taskId;
      if (mappedId !== ref.item.taskId) ref.item.taskId = mappedId;
      var day = Store.day(ref.date, true);
      day.items.push(ref.item);
    });
  }

  function restoreTrashEntry(entryId) {
    var entry = findTrashEntry(entryId);
    if (!entry) return;
    var activeTaskIds = {};
    Store.data.tasks.forEach(function (t) { activeTaskIds[t.id] = true; });
    var taskIdMap = {};
    if (entry.kind === 'task') {
      var task = (entry.tasks || [])[0];
      if (!task) return;
      if (!Store.project(task.projectId)) {
        var projectInTrash = (Store.data.trash || []).some(function (e) {
          return e.id !== entryId && e.kind === 'project' && e.project && e.project.id === task.projectId;
        });
        toast(projectInTrash ? '原项目仍在垃圾箱，请先恢复项目' : '原项目已永久删除，无法恢复该任务');
        return;
      }
      if (activeTaskIds[task.id]) {
        var oldTaskId = task.id;
        task.id = newUniqueId('t', activeTaskIds);
        taskIdMap[oldTaskId] = task.id;
      }
      Store.data.tasks.unshift(task);
      restoreTrashDayItems(entry, taskIdMap);
    } else {
      var project = entry.project;
      if (!project) return;
      var activeProjectIds = {};
      Store.data.projects.forEach(function (p) { activeProjectIds[p.id] = true; });
      if (activeProjectIds[project.id]) project.id = newUniqueId('p', activeProjectIds);
      (entry.tasks || []).forEach(function (t) {
        t.projectId = project.id;
        if (activeTaskIds[t.id]) {
          var oldId = t.id;
          t.id = newUniqueId('t', activeTaskIds);
          taskIdMap[oldId] = t.id;
        } else {
          activeTaskIds[t.id] = true;
        }
      });
      Store.data.projects.push(project);
      (entry.tasks || []).forEach(function (t) { Store.data.tasks.push(t); });
      restoreTrashDayItems(entry, taskIdMap);
    }
    Store.data.trash = (Store.data.trash || []).filter(function (e) { return e.id !== entryId; });
    Store.save();
    render();
    toast('已恢复到原位置');
  }

  function purgeTrashEntry(entryId) {
    Store.data.trash = (Store.data.trash || []).filter(function (e) { return e.id !== entryId; });
    Store.save();
    render();
    toast('已永久删除');
  }

  function confirmPurgeTrashEntry(entryId) {
    var entry = findTrashEntry(entryId);
    if (!entry) return;
    confirmDialog('永久删除「' + trashEntryTitle(entry) + '」？', '永久删除后无法恢复，也不会出现在垃圾箱中。', '永久删除', function () {
      purgeTrashEntry(entryId);
    }, true);
  }

  function confirmEmptyTrash() {
    if (!(Store.data.trash || []).length) { toast('垃圾箱已经是空的'); return; }
    confirmDialog('清空垃圾箱？', '垃圾箱里的所有内容都会被永久删除，无法恢复。', '永久删除全部', function () {
      Store.data.trash = [];
      Store.save();
      render();
      toast('垃圾箱已清空');
    }, true);
  }

  function openContextMenu(kind, id, x, y) {
    closePopover();
    var isTask = kind === 'task';
    var menu = document.createElement('div');
    menu.className = 'ctx-menu';
    menu.setAttribute('data-popover', 'ctx');
    menu.innerHTML =
      '<button type="button" data-action="' + (isTask ? 'ctx-open-task' : 'ctx-open-project') + '" data-id="' + esc(id) + '">' +
        icon(isTask ? 'arrow-right' : 'edit') + '<span>' + (isTask ? '打开任务详情' : '编辑项目') + '</span></button>' +
      '<div class="ctx-sep"></div>' +
      '<button type="button" class="danger" data-action="' + (isTask ? 'ctx-delete-task' : 'ctx-delete-project') + '" data-id="' + esc(id) + '">' +
        icon('trash') + '<span>' + (isTask ? '删除任务' : '删除项目') + '</span></button>';
    document.body.appendChild(menu);
    var rect = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8)) + 'px';
  }

  function onDocContextMenu(e) {
    if (e.target.closest('input, textarea, select')) return;
    var taskEl = e.target.closest('[data-ctx-task]');
    var projectEl = taskEl ? null : e.target.closest('[data-ctx-project]');
    if (!taskEl && !projectEl) return;
    e.preventDefault();
    if (taskEl) {
      var taskId = taskEl.getAttribute('data-ctx-task');
      if (Store.task(taskId)) openContextMenu('task', taskId, e.clientX, e.clientY);
    } else {
      var projectId = projectEl.getAttribute('data-ctx-project');
      if (Store.project(projectId)) openContextMenu('project', projectId, e.clientX, e.clientY);
    }
  }

  function convertTaskToProject() {
    var t = Store.task(ui.drawerTask);
    if (!t) return;
    confirmDialog('把这条任务转为项目？',
      '会新建一个同名项目，当前任务作为它的第一条行动项，之后可以继续拆分子任务。',
      '转为项目', function () {
        var p = {
          id: uid('p'), short: (t.title || '新项目').slice(0, 12), title: t.title,
          notes: t.notes || '', status: 'doing', createdAt: todayStr(),
          plannedStart: t.plannedStart || '', plannedEnd: t.plannedEnd || ''
        };
        Store.data.projects.push(p);
        t.projectId = p.id;
        Store.save();
        closeDrawer();
        ui.projectId = p.id;
        clearSelection();
        if (currentRoute() !== 'projects') location.hash = '#/projects';
        else render();
        toast('已转为项目，可以继续拆分行动项');
      });
  }

  /* ------------------------------------------------------------------ *
   * 弹层：快速收集
   * ------------------------------------------------------------------ */
  function openQuickCapture(defaultDest) {
    var route = currentRoute();
    var dest = defaultDest || (route === 'today' ? 'today' : route === 'projects' ? 'pool' : 'inbox');
    var defaultProject = route === 'projects' ? ui.projectId : (quick().projectId || 'inbox');
    if (!Store.project(defaultProject)) defaultProject = 'inbox';
    var created = 0;
    // 收集录入每次都从「不重要不紧急 / 优先级低」开始，属性只在本弹窗内沿用，
    // 不影响快速录入栏记住的上一条属性。
    var captureAttrs = {
      importance: DEFAULT_ENTRY_ATTRS.importance,
      urgency: DEFAULT_ENTRY_ATTRS.urgency,
      priority: DEFAULT_ENTRY_ATTRS.priority,
      monkey: quick().monkey || 'mine',
      recurrence: quick().recurrence || 'none'
    };
    function captureQuad() {
      return quadrantOf({ importance: captureAttrs.importance, urgency: captureAttrs.urgency });
    }
    function cycleCapture(field) {
      if (field === 'quad') {
        var next = QUAD_ORDER[(QUAD_ORDER.indexOf(captureQuad()) + 1) % QUAD_ORDER.length];
        captureAttrs.importance = (next === 'q1' || next === 'q2') ? 'important' : 'normal';
        captureAttrs.urgency = (next === 'q1' || next === 'q3') ? 'urgent' : 'normal';
      } else if (field === 'prio') {
        captureAttrs.priority = captureAttrs.priority === 1 ? 2 : captureAttrs.priority === 2 ? 3 : 1;
      } else if (field === 'resp') {
        captureAttrs.monkey = captureAttrs.monkey === 'mine' ? 'assist' : captureAttrs.monkey === 'assist' ? 'assist_blocked' : 'mine';
      } else if (field === 'recurrence') {
        var recOrder = ['none', 'daily', 'weekdays', 'weekly', 'monthly'];
        captureAttrs.recurrence = recOrder[(recOrder.indexOf(captureAttrs.recurrence || 'none') + 1) % recOrder.length];
      }
    }

    var html = '<form id="quick-capture-form" autocomplete="off">' +
      '<div class="modal-head"><div style="flex:1"><h2>快速收集</h2>' +
        '<p>先丢进来，稍后澄清；也可以直接加入今日或工作池。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="field"><label class="lbl" for="qc-title">内容</label>' +
          '<input class="input" id="qc-title" name="title" placeholder="例如：回复财务关于 Q4 云资源分摊的邮件" required></div>' +
        '<div class="field"><label class="lbl">放到哪里</label><div class="seg seg-wide qc-dest">' +
          '<label><input type="radio" name="dest" value="inbox"' + (dest === 'inbox' ? ' checked' : '') + '><span>收集箱</span></label>' +
          '<label><input type="radio" name="dest" value="today"' + (dest === 'today' ? ' checked' : '') + '><span>加入今日</span></label>' +
          '<label><input type="radio" name="dest" value="pool"' + (dest === 'pool' ? ' checked' : '') + '><span>工作池</span></label>' +
        '</div><p class="hintline" id="qc-dest-hint"></p></div>' +
        '<div class="field" id="qc-project-wrap"><label class="lbl" for="qc-project">归属项目</label>' +
          '<select class="select" id="qc-project" name="projectId">' + projectOptions(defaultProject) + '</select></div>' +
        '<div class="field"><label class="lbl">默认属性 <span class="hintline">默认不重要不紧急 / 优先级低 · 仅对任务生效 · 本次弹窗内沿用</span></label>' +
          '<div class="qc-chips">' +
            '<button type="button" class="chip-btn q-' + captureQuad() + '" data-capture-chip="quad" data-tip="切换四象限，下一条沿用">' + QUAD_INFO[captureQuad()].label + '</button>' +
            '<button type="button" class="chip-btn p-' + captureAttrs.priority + '" data-capture-chip="prio" data-tip="切换优先级">优先级 ' + PRIORITY_LABEL[captureAttrs.priority] + '</button>' +
            '<button type="button" class="chip-btn resp-' + RESP_INFO[captureAttrs.monkey].cls + '" data-capture-chip="resp" data-tip="切换责任标记">责任 ' + RESP_INFO[captureAttrs.monkey].short + '</button>' +
            '<button type="button" class="chip-btn rec-' + (captureAttrs.recurrence || 'none') + '" data-capture-chip="recurrence" data-tip="切换重复规则，仅对任务生效">重复 ' + ((captureAttrs.recurrence && captureAttrs.recurrence !== 'none') ? RECURRENCE_INFO[captureAttrs.recurrence].label : '不重复') + '</button>' +
          '</div></div>' +
        // 详细信息默认折叠：选「收集箱」时只有备注；选「加入今日 / 工作池」说明已有基础判断，
        // 额外提供状态与计划完成日期，均为可选，不要求立即填写。
        '<div class="qc-extra-toggle">' +
          '<button type="button" class="btn btn-sm btn-ghost" data-capture-notes="toggle" id="qc-notes-toggle">+ 补充备注</button>' +
          '<span class="hintline" id="qc-extra-hint"></span></div>' +
        '<div id="qc-notes-wrap" style="display:none;margin-top:10px">' +
          '<div class="field-row" id="qc-task-extra" style="display:none">' +
            '<div class="field"><label class="lbl" for="qc-status">状态</label>' +
              '<select class="select" id="qc-status" name="status">' +
                STATUS_ORDER.filter(function (s) { return s !== 'closed'; }).map(function (s) {
                  return '<option value="' + s + '"' + (s === 'todo' ? ' selected' : '') + '>' + STATUS[s].label + '</option>';
                }).join('') +
              '</select></div>' +
            '<div class="field"><label class="lbl" for="qc-end">计划完成日期</label>' +
              '<input class="input" id="qc-end" type="date" name="plannedEnd"></div>' +
          '</div>' +
          '<div class="field"><label class="lbl" for="qc-notes" id="qc-notes-label" style="display:none">进展 & 下一步</label>' +
            '<textarea class="textarea" id="qc-notes" name="notes" placeholder="补充上下文，澄清时参考" style="min-height:90px"></textarea></div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-foot"><span class="muted" id="qc-count">回车创建，Esc 完成</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">完成</button>' +
        '<button type="submit" class="btn btn-primary" id="qc-submit">收集（回车）</button></div>' +
    '</form>';

    openModal(html, {
      onMount: function (root) {
        var form = $('#quick-capture-form', root);
        var title = $('#qc-title', root);
        var projectSelect = $('#qc-project', root);
        var countEl = $('#qc-count', root);
        var notesWrap = $('#qc-notes-wrap', root);
        var notesToggle = $('#qc-notes-toggle', root);
        var extraHint = $('#qc-extra-hint', root);
        var taskExtra = $('#qc-task-extra', root);
        var notesLabel = $('#qc-notes-label', root);
        var notesInput = $('#qc-notes', root);
        var statusSelect = $('#qc-status', root);
        var endInput = $('#qc-end', root);

        function currentDest() {
          return (form.querySelector('input[name="dest"]:checked') || {}).value || 'inbox';
        }
        function syncDest() {
          var d = currentDest();
          var isTask = d !== 'inbox';
          $('#qc-project-wrap', root).style.display = isTask ? 'block' : 'none';
          $('#qc-dest-hint', root).textContent = d === 'inbox'
            ? '先暂存，稍后在工作收集箱里统一澄清'
            : d === 'today'
              ? '直接创建任务并加入今日，记为「当天插入」'
              : '创建任务放进工作池，之后可以安排到某一天';
          $('#qc-submit', root).textContent = d === 'inbox' ? '收集（回车）' : '创建（回车）';
          // 详细信息入口随目的地变化：入箱只有备注；建任务时可补状态 / 截止日期
          notesToggle.textContent = isTask ? '+ 补充详细信息' : '+ 补充备注';
          extraHint.textContent = isTask ? '可选 · 已经有判断时再填状态、截止日期或进展，只对本条生效' : '';
          taskExtra.style.display = isTask ? '' : 'none';
          notesLabel.style.display = isTask ? '' : 'none';
          notesInput.placeholder = isTask ? '进展、下一步、相关链接或背景…' : '补充上下文，澄清时参考';
          if (!isTask) {
            // 切回收集箱时丢弃只对任务有意义的字段，避免沿用到之后创建的任务
            statusSelect.value = 'todo';
            endInput.value = '';
          }
        }
        function resetTaskExtra() {
          statusSelect.value = 'todo';
          endInput.value = '';
        }

        function paintChips() {
          var chip = form.querySelector('[data-capture-chip="quad"]');
          chip.className = 'chip-btn q-' + captureQuad();
          chip.textContent = QUAD_INFO[captureQuad()].label;
          chip = form.querySelector('[data-capture-chip="prio"]');
          chip.className = 'chip-btn p-' + captureAttrs.priority;
          chip.textContent = '优先级 ' + PRIORITY_LABEL[captureAttrs.priority];
          chip = form.querySelector('[data-capture-chip="resp"]');
          chip.className = 'chip-btn resp-' + RESP_INFO[captureAttrs.monkey].cls;
          chip.textContent = '责任 ' + RESP_INFO[captureAttrs.monkey].short;
          chip = form.querySelector('[data-capture-chip="recurrence"]');
          chip.className = 'chip-btn rec-' + (captureAttrs.recurrence || 'none');
          chip.textContent = '重复 ' + ((captureAttrs.recurrence && captureAttrs.recurrence !== 'none') ? RECURRENCE_INFO[captureAttrs.recurrence].label : '不重复');
        }

        form.addEventListener('change', function (e) {
          if (e.target.name === 'dest') syncDest();
        });
        form.addEventListener('click', function (e) {
          var chip = e.target.closest('[data-capture-chip]');
          if (chip) {
            cycleCapture(chip.getAttribute('data-capture-chip'));
            paintChips();
            return;
          }
          var toggle = e.target.closest('[data-capture-notes="toggle"]');
          if (toggle) {
            var show = notesWrap.style.display === 'none';
            notesWrap.style.display = show ? 'block' : 'none';
            if (show) {
              var first = currentDest() === 'inbox' ? notesInput : statusSelect;
              first.focus();
            }
          }
        });
        projectSelect.addEventListener('change', function () {
          quick().projectId = projectSelect.value;
          Store.save();
        });

        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var val = title.value.trim();
          if (!val) { title.focus(); return; }
          var notesEl = form.querySelector('textarea[name="notes"]');
          var notes = notesEl ? notesEl.value.trim() : '';
          var d = currentDest();
          if (d === 'inbox') {
            Store.data.inboxItems.push({ id: uid('in'), title: val, notes: notes, createdAt: nowStamp() });
            Store.save();
            created += 1;
            countEl.textContent = '已收集 ' + created + ' 条 · 继续录入';
          } else {
            var detailStatus = statusSelect.value;
            var task = createQuickTask({
              title: val, projectId: projectSelect.value, notes: notes, addToday: d === 'today',
              plannedEnd: endInput.value || '',
              importance: captureAttrs.importance, urgency: captureAttrs.urgency,
              priority: captureAttrs.priority, monkey: captureAttrs.monkey,
              recurrence: captureAttrs.recurrence
            });
            if (detailStatus && detailStatus !== 'todo') { setStatus(task, detailStatus); Store.save(); }
            created += 1;
            countEl.textContent = '已创建 ' + created + ' 条 · 继续录入';
            // 状态 / 截止日期只对本条生效，备注同样清空；默认属性 chips 继续沿用
            resetTaskExtra();
          }
          title.value = '';
          if (notesEl) notesEl.value = '';
          title.focus();
          render();
        });

        syncDest();
        setTimeout(function () { title.focus(); }, 30);
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 收集箱：澄清 / 编辑 / 转项目 / 删除
   * ------------------------------------------------------------------ */
  function findInboxItem(id) {
    return (Store.data.inboxItems || []).filter(function (i) { return i.id === id; })[0] || null;
  }
  function removeInboxItem(id) {
    Store.data.inboxItems = (Store.data.inboxItems || []).filter(function (i) { return i.id !== id; });
  }

  function openInboxClarify(id) {
    var item = findInboxItem(id);
    if (!item) return;
    var defaultProject = Store.project(ui.projectId) ? ui.projectId : 'inbox';
    var q = 'q4';

    var html = '<form id="inbox-clarify-form" autocomplete="off">' +
      '<div class="modal-head"><div style="flex:1"><h2>澄清为任务</h2>' +
        '<p>收集于 ' + esc(item.createdAt) + '。确认下一步行动，再决定放到哪里。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="field"><label class="lbl" for="ci-title">工作项</label>' +
          '<input class="input" id="ci-title" name="title" value="' + esc(item.title) + '" required></div>' +
        '<div class="field"><label class="lbl" for="ci-notes">进展 & 下一步</label>' +
          '<textarea class="textarea" id="ci-notes" name="notes" style="min-height:90px">' + esc(item.notes) + '</textarea></div>' +
        '<div class="field">' +
          '<label class="check-line" for="ci-add-today"><input type="checkbox" id="ci-add-today" name="addToday"> 同时加入今日工作台</label>' +
          '<p class="hintline">记为「当天插入」；不勾选则只保存到归属项目。</p>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl" for="ci-project">归属项目</label>' +
            '<select class="select" id="ci-project" name="projectId">' + projectOptions(defaultProject) + '</select></div>' +
          '<div class="field"><label class="lbl" for="ci-quad">四象限</label>' +
            '<select class="select" id="ci-quad" name="quad">' +
              ['q1', 'q2', 'q3', 'q4'].map(function (x) {
                return '<option value="' + x + '"' + (x === q ? ' selected' : '') + '>' + QUAD_INFO[x].label + '</option>';
              }).join('') +
            '</select></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl">优先级</label><div class="seg seg-wide">' +
            [1, 2, 3].map(function (p) {
              return '<label><input type="radio" name="priority" value="' + p + '"' + (p === DEFAULT_ENTRY_ATTRS.priority ? ' checked' : '') + '><span>' + PRIORITY_LABEL[p] + '</span></label>';
            }).join('') +
          '</div></div>' +
          '<div class="field"><label class="lbl">责任</label><div class="seg seg-wide">' +
            Object.keys(RESP_INFO).map(function (k) {
              return '<label><input type="radio" name="monkey" value="' + k + '"' + (k === quick().monkey ? ' checked' : '') + '><span>' + RESP_INFO[k].label + '</span></label>';
            }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl" for="ci-status">状态</label>' +
            '<select class="select" id="ci-status" name="status">' +
              STATUS_ORDER.map(function (st) { return '<option value="' + st + '">' + STATUS[st].label + '</option>'; }).join('') +
            '</select></div>' +
          '<div class="field"><label class="lbl">计划完成日期</label>' +
            '<input class="input" type="date" name="plannedEnd"></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl">重复</label>' +
            '<select class="select" name="recurrence">' + recurrenceOptions('none') + '</select></div>' +
          '<div class="field"><label class="lbl">重复截止日期</label>' +
            '<input class="input" type="date" name="recurrenceUntil"></div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-foot"><span class="muted">澄清后收集项会从收集箱移除</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary">保存为任务</button></div>' +
    '</form>';

    openModal(html, {
      onMount: function (root) {
        var form = $('#inbox-clarify-form', root);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var fd = new FormData(form);
          var title = String(fd.get('title') || '').trim();
          if (!title) { toast('工作项不能为空'); return; }
          var quad = fd.get('quad') || 'q2';
          var task = newTaskRecord({
            projectId: fd.get('projectId'),
            title: title,
            notes: String(fd.get('notes') || '').trim(),
            importance: (quad === 'q1' || quad === 'q2') ? 'important' : 'normal',
            urgency: (quad === 'q1' || quad === 'q3') ? 'urgent' : 'normal',
            priority: Number(fd.get('priority')) || 3,
            monkey: fd.get('monkey') || 'mine',
            status: 'todo',
            plannedEnd: fd.get('plannedEnd') || '',
            recurrence: fd.get('recurrence') || 'none',
            recurrenceUntil: fd.get('recurrenceUntil') || ''
          });
          Store.data.tasks.unshift(task);
          if (fd.get('status') && fd.get('status') !== 'todo') setStatus(task, fd.get('status'));
          var addedToday = false;
          if (fd.get('addToday')) addedToday = addTaskToDay(task.id, todayStr(), 'adhoc');
          removeInboxItem(item.id);
          Store.save();
          closeModal();
          render();
          toast(addedToday ? '已澄清为任务，并加入今日工作台' : '已澄清为任务');
        });
        var statusSelect = $('#ci-status', root);
        var addTodayBox = $('#ci-add-today', root);
        function syncAddToday() {
          var closed = statusSelect.value === 'closed';
          addTodayBox.disabled = closed;
          if (closed) addTodayBox.checked = false;
        }
        statusSelect.addEventListener('change', syncAddToday);
        syncAddToday();
        setTimeout(function () { $('#ci-title', root).focus(); }, 30);
      }
    });
  }

  function openInboxEdit(id) {
    var item = findInboxItem(id);
    if (!item) return;
    openModal(
      '<form id="inbox-edit-form">' +
        '<div class="modal-head"><div style="flex:1"><h2>编辑收集项</h2>' +
          '<p><span id="modal-autosave-state">修改后自动保存</span></p></div>' +
          '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
        '<div class="modal-body">' +
          '<div class="field"><label class="lbl">内容</label><input class="input" name="title" value="' + esc(item.title) + '" required></div>' +
          '<div class="field"><label class="lbl">备注</label><textarea class="textarea" name="notes" style="min-height:100px">' + esc(item.notes) + '</textarea></div>' +
        '</div>' +
        '<div class="modal-foot"><span class="spacer"></span>' +
          '<button type="button" class="btn" data-action="close-modal">关闭</button></div>' +
      '</form>',
      {
        onMount: function (root) {
          var form = $('#inbox-edit-form', root);
          bindModalAutosave(form, function (opts) { return saveInboxEditModal(item, form, opts); });
        }
      }
    );
  }

  function saveInboxEditModal(item, form, opts) {
    opts = opts || {};
    var fd = new FormData(form);
    var title = String(fd.get('title') || '').trim();
    if (!title) {
      setModalAutosaveState('内容不能为空');
      if (!opts.silent) toast('收集内容不能为空');
      return false;
    }
    item.title = title;
    item.notes = String(fd.get('notes') || '').trim();
    Store.save();
    setModalAutosaveState(opts.silent ? '已自动保存' : '已保存');
    if (!opts.silent) toast('已保存');
    render();
    return true;
  }

  function convertInboxToProject(id) {
    var item = findInboxItem(id);
    if (!item) return;
    confirmDialog('把这件收集转为项目？',
      '会创建同名项目，收集项移除；之后可以在项目下拆行动项。',
      '转为项目', function () {
        var p = {
          id: uid('p'), short: item.title.slice(0, 12), title: item.title,
          notes: item.notes || '', status: 'doing', createdAt: todayStr(),
          plannedStart: '', plannedEnd: ''
        };
        Store.data.projects.push(p);
        removeInboxItem(item.id);
        Store.save();
        ui.projectId = p.id;
        clearSelection();
        closeModal();
        if (currentRoute() !== 'projects') location.hash = '#/projects';
        else render();
        toast('已转为项目，可以开始拆行动项');
      });
  }

  function deleteInboxItem(id) {
    var item = findInboxItem(id);
    if (!item) return;
    confirmDialog('删除这条收集？', '删除后不可恢复，建议先澄清为任务或项目。', '删除', function () {
      removeInboxItem(id);
      Store.save();
      render();
      toast('已删除');
    });
  }

  /* ------------------------------------------------------------------ *
   * 项目下新建行动项
   * ------------------------------------------------------------------ */
  function openNewProjectTask(projectId) {
    var project = Store.project(projectId) || Store.project('inbox');
    var q = 'q4';
    var html = '<form id="new-project-task-form" autocomplete="off">' +
      '<div class="modal-head"><div style="flex:1"><h2>新建行动项</h2>' +
        '<p>添加到「' + esc(project.title) + '」。也可以直接用项目页的快速录入栏连续创建。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="field"><label class="lbl" for="np-task-title">工作项</label>' +
          '<input class="input" id="np-task-title" name="title" placeholder="下一步具体做什么？" required></div>' +
        '<div class="field"><label class="lbl" for="np-task-notes">进展 & 下一步</label>' +
          '<textarea class="textarea" id="np-task-notes" name="notes" style="min-height:90px"></textarea></div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl" for="np-task-quad">四象限</label>' +
            '<select class="select" id="np-task-quad" name="quad">' +
              ['q1', 'q2', 'q3', 'q4'].map(function (x) {
                return '<option value="' + x + '"' + (x === q ? ' selected' : '') + '>' + QUAD_INFO[x].label + '</option>';
              }).join('') +
            '</select></div>' +
          '<div class="field"><label class="lbl">优先级</label><div class="seg seg-wide">' +
            [1, 2, 3].map(function (p) {
              return '<label><input type="radio" name="priority" value="' + p + '"' + (p === DEFAULT_ENTRY_ATTRS.priority ? ' checked' : '') + '><span>' + PRIORITY_LABEL[p] + '</span></label>';
            }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl">责任</label><div class="seg seg-wide">' +
            Object.keys(RESP_INFO).map(function (k) {
              return '<label><input type="radio" name="monkey" value="' + k + '"' + (k === quick().monkey ? ' checked' : '') + '><span>' + RESP_INFO[k].label + '</span></label>';
            }).join('') +
          '</div></div>' +
          '<div class="field"><label class="lbl" for="np-task-status">状态</label>' +
            '<select class="select" id="np-task-status" name="status">' +
              STATUS_ORDER.map(function (st) { return '<option value="' + st + '">' + STATUS[st].label + '</option>'; }).join('') +
            '</select></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl">计划开始日期</label><input class="input" type="date" name="plannedStart"></div>' +
          '<div class="field"><label class="lbl">计划完成日期</label><input class="input" type="date" name="plannedEnd"></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl">重复</label>' +
            '<select class="select" name="recurrence">' + recurrenceOptions('none') + '</select></div>' +
          '<div class="field"><label class="lbl">重复截止日期</label>' +
            '<input class="input" type="date" name="recurrenceUntil"></div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-foot"><span class="muted">创建后可在表格里直接微调</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary">创建行动项</button></div>' +
    '</form>';

    openModal(html, {
      onMount: function (root) {
        var form = $('#new-project-task-form', root);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var fd = new FormData(form);
          var title = String(fd.get('title') || '').trim();
          if (!title) { toast('工作项不能为空'); return; }
          var quad = fd.get('quad') || 'q2';
          var task = newTaskRecord({
            projectId: project.id,
            title: title,
            notes: String(fd.get('notes') || '').trim(),
            importance: (quad === 'q1' || quad === 'q2') ? 'important' : 'normal',
            urgency: (quad === 'q1' || quad === 'q3') ? 'urgent' : 'normal',
            priority: Number(fd.get('priority')) || 3,
            monkey: fd.get('monkey') || 'mine',
            status: 'todo',
            plannedStart: fd.get('plannedStart') || '',
            plannedEnd: fd.get('plannedEnd') || '',
            recurrence: fd.get('recurrence') || 'none',
            recurrenceUntil: fd.get('recurrenceUntil') || ''
          });
          Store.data.tasks.unshift(task);
          if (fd.get('status') && fd.get('status') !== 'todo') setStatus(task, fd.get('status'));
          Store.save();
          closeModal();
          render();
          toast('行动项已创建');
        });
        setTimeout(function () { $('#np-task-title', root).focus(); }, 30);
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 弹层：新建项目
   * ------------------------------------------------------------------ */
  function openNewProject() {
    var html = '<form id="new-project-form" autocomplete="off">' +
      '<div class="modal-head"><div style="flex:1"><h2>新建项目</h2>' +
        '<p>需要多步处理的事情建为项目，再拆行动项；简单任务可直接放「独立任务」。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="field"><label class="lbl" for="np-title">项目名称</label>' +
          '<input class="input" id="np-title" name="title" placeholder="例如：过保信创替换｜Argus 深圳 PKS 集群替换" required></div>' +
        '<div class="field"><label class="lbl" for="np-notes">项目进展 & 下一步</label>' +
          '<textarea class="textarea" id="np-notes" name="notes" style="min-height:100px" placeholder="进展：&#10;下一步："></textarea></div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl" for="np-status">项目状态</label>' +
            '<select class="select" id="np-status" name="status">' +
              STATUS_ORDER.map(function (s) { return '<option value="' + s + '"' + (s === 'doing' ? ' selected' : '') + '>' + STATUS[s].label + '</option>'; }).join('') +
            '</select></div>' +
          '<div class="field"><label class="lbl">计划开始日期</label>' +
            '<input class="input" type="date" name="plannedStart" value="' + todayStr() + '"></div>' +
        '</div>' +
        '<div class="field"><label class="lbl">截止日期</label>' +
          '<input class="input" type="date" name="plannedEnd"></div>' +
      '</div>' +
      '<div class="modal-foot"><span class="muted">创建后会出现在左侧项目列表</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary">创建项目</button></div>' +
    '</form>';

    openModal(html, {
      onMount: function (root) {
        var form = $('#new-project-form', root);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var fd = new FormData(form);
          var title = String(fd.get('title') || '').trim();
          if (!title) { toast('请填写项目名称'); return; }
          var p = {
            id: uid('p'), short: title.slice(0, 12), title: title,
            notes: String(fd.get('notes') || '').trim(),
            status: fd.get('status') || 'doing', createdAt: todayStr(),
            plannedStart: fd.get('plannedStart') || '', plannedEnd: fd.get('plannedEnd') || ''
          };
          Store.data.projects.push(p);
          Store.save();
          ui.projectId = p.id;
          clearSelection();
          closeModal();
          render();
          toast('项目已创建，可以开始拆行动项');
        });
        setTimeout(function () { $('#np-title', root).focus(); }, 30);
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 弹层：从项目加入今日
   * ------------------------------------------------------------------ */
  function openPoolPicker(projectFilter) {
    var date = ui.date;
    var existing = Store.tasksOfDay(date).filter(function (e) { return !e.item.removed; })
      .map(function (e) { return e.task.id; });
    var candidates = Store.data.tasks.filter(function (t) {
      return isActive(t) && existing.indexOf(t.id) === -1;
    });
    var day = Store.day(date, false) || { items: [] };
    var plannedMode = !day.planningClosedAt;
    var selected = {};
    var query = '';
    var filter = projectFilter || 'all';

    var projectOpts = '<option value="all">全部项目</option>' + Store.data.projects.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === filter ? ' selected' : '') + '>' + esc(p.short || p.title) + '</option>';
    }).join('');

    var html = '<form id="picker-form">' +
      '<div class="modal-head"><div style="flex:1"><h2>从项目加入 ' + fmtShort(date) + '</h2>' +
        '<p>' + (plannedMode
          ? '当前是晨间计划：加入的任务会记为「工作池 · 计划内」。'
          : '今天已经开始工作：加入的任务会记为「工作池 · 计划外」，复盘时能看出计划被打断的情况。') + '</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="toolbar" style="margin-bottom:0">' +
          '<div class="search">' + icon('search') + '<input id="pick-search" type="search" placeholder="搜索任务 / 项目…"></div>' +
          '<select id="pick-project" class="select-compact">' + projectOpts + '</select>' +
          '<span class="spacer"></span><span class="muted">共 ' + candidates.length + ' 项可加入</span>' +
        '</div>' +
        '<div class="pick-list" id="pick-list"></div>' +
      '</div>' +
      '<div class="modal-foot"><span class="count" id="pick-count">未选择</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary" id="pick-submit" disabled>加入今日</button></div>' +
    '</form>';

    openModal(html, {
      size: 'lg',
      onMount: function (root) {
        var listEl = $('#pick-list', root);

        function draw() {
          var list = candidates.filter(function (t) {
            if (filter !== 'all' && t.projectId !== filter) return false;
            if (query) {
              var p = Store.project(t.projectId);
              var hay = (t.title + ' ' + t.notes + ' ' + (p ? p.title : '')).toLowerCase();
              if (hay.indexOf(query) === -1) return false;
            }
            return true;
          }).sort(function (a, b) {
            var pa = Store.project(a.projectId), pb = Store.project(b.projectId);
            var aa = pa && pa.inbox ? 1 : 0, bb = pb && pb.inbox ? 1 : 0;
            if (aa !== bb) return aa - bb;
            return a.priority - b.priority;
          });

          listEl.innerHTML = list.length ? list.map(function (t) {
            var p = Store.project(t.projectId);
            var checked = !!selected[t.id];
            return '<label class="pick-row' + (checked ? ' checked' : '') + '">' +
              '<input type="checkbox" value="' + t.id + '"' + (checked ? ' checked' : '') + '>' +
              '<div class="pick-main"><div class="pick-title">' + esc(t.title) + '</div>' +
                '<div class="pick-meta"><span class="badge badge-soft">' + esc(p ? (p.short || p.title) : '—') + '</span>' +
                  quadTag(t) + prioTag(t) + respTag(t.monkey) + statusChip(t.status) + taskDueBadge(t) +
                  (t.notes ? '<span>' + esc(firstLine(t.notes)) + '</span>' : '') +
                '</div></div>' +
            '</label>';
          }).join('') : '<div class="pick-empty">没有符合条件的任务</div>';

          var n = Object.keys(selected).length;
          $('#pick-count', root).textContent = n ? '已选择 ' + n + ' 项' : '未选择';
          $('#pick-submit', root).disabled = n === 0;
        }

        $('#pick-search', root).addEventListener('input', function (e) {
          query = e.target.value.trim().toLowerCase();
          draw();
        });
        $('#pick-project', root).addEventListener('change', function (e) {
          filter = e.target.value;
          draw();
        });
        listEl.addEventListener('change', function (e) {
          if (!e.target.matches('input[type="checkbox"]')) return;
          if (e.target.checked) selected[e.target.value] = true;
          else delete selected[e.target.value];
          e.target.closest('.pick-row').classList.toggle('checked', e.target.checked);
          draw();
        });
        $('#picker-form', root).addEventListener('submit', function (e) {
          e.preventDefault();
          var ids = Object.keys(selected);
          if (!ids.length) return;
          var added = 0;
          ids.forEach(function (id) { if (addTaskToDay(id, date)) added += 1; });
          Store.save();
          closeModal();
          toast('已加入 ' + added + ' 项 · 记为「' + (plannedMode ? '工作池 · 计划内' : '工作池 · 计划外') + '」');
          render();
        });
        draw();
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 弹层：批量粘贴
   * ------------------------------------------------------------------ */
  function openPasteImport() {
    var route = currentRoute();
    var defaultProject = route === 'projects' ? ui.projectId : (quick().projectId || 'inbox');
    if (!Store.project(defaultProject)) defaultProject = 'inbox';
    var withToday = route === 'today';
    var attrs = {
      importance: quick().importance,
      urgency: quick().urgency,
      priority: quick().priority,
      monkey: quick().monkey
    };
    function attrsQuad() {
      return quadrantOf({ importance: attrs.importance, urgency: attrs.urgency });
    }

    var html = '<form id="paste-form">' +
      '<div class="modal-head"><div style="flex:1"><h2>批量粘贴</h2>' +
        '<p>从 Excel / 备忘录复制一列任务，一行一条；统一应用下面的属性，创建后可逐条微调。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl" for="paste-project">归属项目</label>' +
            '<select class="select" id="paste-project" name="projectId">' + projectOptions(defaultProject) + '</select></div>' +
          '<div class="field"><label class="lbl">统一属性 <span class="hintline">点击切换</span></label>' +
            '<div class="qc-chips">' +
              '<button type="button" class="chip-btn q-' + attrsQuad() + '" data-paste-chip="quad">' + QUAD_INFO[attrsQuad()].label + '</button>' +
              '<button type="button" class="chip-btn p-' + attrs.priority + '" data-paste-chip="prio">优先级 ' + PRIORITY_LABEL[attrs.priority] + '</button>' +
              '<button type="button" class="chip-btn resp-' + RESP_INFO[attrs.monkey].cls + '" data-paste-chip="resp">责任 ' + RESP_INFO[attrs.monkey].short + '</button>' +
            '</div></div>' +
        '</div>' +
        '<div class="field"><label class="lbl" for="paste-text">任务列表</label>' +
          '<textarea class="textarea" id="paste-text" name="text" style="min-height:180px;font-family:ui-monospace,Menlo,monospace;font-size:12.5px" placeholder="一行一条任务，例如：&#10;整理 PKS 集群告警规则&#10;更新迁移实施记录&#10;回复业务方邮件"></textarea></div>' +
        '<label class="check-line"><input type="checkbox" id="paste-today"' + (withToday ? ' checked' : '') + '> 同时加入今日计划（记为「当天插入」）</label>' +
      '</div>' +
      '<div class="modal-foot"><span class="muted" id="paste-count">0 条</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary" id="paste-submit" disabled>创建任务</button></div>' +
    '</form>';

    openModal(html, {
      size: 'lg',
      onMount: function (root) {
        var form = $('#paste-form', root);
        var textarea = $('#paste-text', root);
        var countEl = $('#paste-count', root);
        var submit = $('#paste-submit', root);

        function lines() {
          return textarea.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        }
        function updateCount() {
          var n = lines().length;
          countEl.textContent = n + ' 条';
          submit.disabled = n === 0;
        }
        function paintChips() {
          var chip = form.querySelector('[data-paste-chip="quad"]');
          chip.className = 'chip-btn q-' + attrsQuad();
          chip.textContent = QUAD_INFO[attrsQuad()].label;
          chip = form.querySelector('[data-paste-chip="prio"]');
          chip.className = 'chip-btn p-' + attrs.priority;
          chip.textContent = '优先级 ' + PRIORITY_LABEL[attrs.priority];
          chip = form.querySelector('[data-paste-chip="resp"]');
          chip.className = 'chip-btn resp-' + RESP_INFO[attrs.monkey].cls;
          chip.textContent = '责任 ' + RESP_INFO[attrs.monkey].short;
        }
        form.addEventListener('click', function (e) {
          var chip = e.target.closest('[data-paste-chip]');
          if (!chip) return;
          var field = chip.getAttribute('data-paste-chip');
          if (field === 'quad') {
            var order = ['q1', 'q2', 'q3', 'q4'];
            var next = order[(order.indexOf(attrsQuad()) + 1) % 4];
            attrs.importance = (next === 'q1' || next === 'q2') ? 'important' : 'normal';
            attrs.urgency = (next === 'q1' || next === 'q3') ? 'urgent' : 'normal';
          } else if (field === 'prio') {
            attrs.priority = attrs.priority === 1 ? 2 : attrs.priority === 2 ? 3 : 1;
          } else {
            attrs.monkey = attrs.monkey === 'mine' ? 'assist' : attrs.monkey === 'assist' ? 'assist_blocked' : 'mine';
          }
          paintChips();
        });
        textarea.addEventListener('input', updateCount);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var list = lines();
          if (!list.length) return;
          var projectId = $('#paste-project', root).value;
          var addToday = $('#paste-today', root).checked;
          var created = 0;
          list.forEach(function (title) {
            var t = newTaskRecord({
              title: title, projectId: projectId,
              importance: attrs.importance, urgency: attrs.urgency,
              priority: attrs.priority, monkey: attrs.monkey,
              recurrence: 'none'
            });
            Store.data.tasks.unshift(t);
            if (addToday) addTaskToDay(t.id, todayStr(), 'adhoc');
            created += 1;
          });
          Store.save();
          closeModal();
          render();
          toast('已创建 ' + created + ' 条任务');
        });
        updateCount();
        setTimeout(function () { textarea.focus(); }, 30);
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 弹层：日终复盘
   * ------------------------------------------------------------------ */
  function openEndDay() {
    var date = ui.date;
    var next = addDaysStr(date, 1);
    var unfinished = Store.tasksOfDay(date).filter(function (e) {
      return !e.item.removed && !isDone(e.task);
    });

    if (!unfinished.length) {
      toast('这一天的计划已经全部完成，不用结转');
      return;
    }

    var rows = unfinished.map(function (e) {
      var t = e.task;
      return '<div class="endday-row">' +
        '<div class="endday-main"><div class="task-title">' + esc(t.title) + '</div>' +
          '<div class="task-meta">' + statusChip(t.status) + quadTag(t) + prioTag(t) + sourceBadge(e.item.source) + '</div>' +
        '</div>' +
        '<select class="select-compact" name="plan_' + t.id + '">' +
          '<option value="carry" selected>顺延到 ' + fmtShort(next) + '</option>' +
          '<option value="keep">留在本日</option>' +
          '<option value="return">未完成，回归工作池</option>' +
        '</select>' +
      '</div>';
    }).join('');

    var html = '<form id="endday-form">' +
      '<div class="modal-head"><div style="flex:1"><h2>日终复盘 · ' + fmtShort(date) + '</h2>' +
        '<p>还有 ' + unfinished.length + ' 项没完成，确认每一项的去向。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="endday-list">' + rows + '</div>' +
        '<p class="muted" style="font-size:11.5px;margin:12px 0 0">「顺延」移动到 ' + fmtShort(next) + ' 的当日计划；「回归工作池」保留在项目中但离开今日计划。两种操作都会在当日记录里留痕，方便复盘。</p>' +
      '</div>' +
      '<div class="modal-foot"><span class="muted">共 ' + unfinished.length + ' 项</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary">确认结转</button></div>' +
    '</form>';

    openModal(html, {
      size: 'lg',
      onMount: function (root) {
        $('#endday-form', root).addEventListener('submit', function (e) {
          e.preventDefault();
          var fd = new FormData(e.target);
          var carried = 0, returned = 0, kept = 0;
          unfinished.forEach(function (entry) {
            var t = entry.task;
            var choice = fd.get('plan_' + t.id);
            if (choice === 'carry') {
              if (addTaskToDay(t.id, next, entry.item.source)) {
                var nextItem = dayItem(t.id, next);
                if (nextItem) nextItem.carried = true;
                carried += 1;
              }
              returnToPool(t.id, date, 'carried');
            } else if (choice === 'return') {
              returnToPool(t.id, date, 'returned');
              returned += 1;
            } else {
              kept += 1;
            }
          });
          Store.save();
          closeModal();
          ui.date = next;
          if (currentRoute() === 'today') render();
          else location.hash = '#/today';
          var parts = [];
          if (carried) parts.push(carried + ' 项顺延');
          if (returned) parts.push(returned + ' 项回归工作池');
          if (kept) parts.push(kept + ' 项保留');
          toast('已结转：' + parts.join('，'));
        });
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 重置
   * ------------------------------------------------------------------ */
  function setupAutostartRow(root) {
    var row = $('#autostart-row', root);
    if (!row) return;
    var desc = $('#autostart-desc', root);
    var btn = $('#autostart-btn', root);
    var state = null;
    function paint(st) {
      if (!st || !st.supported) { row.style.display = 'none'; return; }
      state = st;
      row.style.display = 'flex';
      row.title = st.location || '';
      desc.textContent = st.enabled
        ? '已开启：登录 Windows 后自动启动'
        : '未开启：登录 Windows 后不会自动启动';
      btn.disabled = false;
      btn.textContent = st.enabled ? '关闭' : '开启';
    }
    window.GTD_API.getAutostart().then(paint).catch(function (err) {
      row.style.display = 'flex';
      desc.textContent = '状态读取失败：' + (err && err.message ? err.message : err);
      btn.disabled = true;
      btn.textContent = '不可用';
    });
    btn.addEventListener('click', function () {
      if (!state || btn.disabled) return;
      var next = !state.enabled;
      btn.disabled = true;
      btn.textContent = '处理中…';
      window.GTD_API.setAutostart(next).then(function (st) {
        paint(st);
        toast(next ? '已开启开机自启动' : '已关闭开机自启动');
      }).catch(function (err) {
        desc.textContent = '设置失败：' + (err && err.message ? err.message : err);
        btn.disabled = false;
        btn.textContent = state.enabled ? '关闭' : '开启';
      });
    });
  }

  function confirmReset() {
    openModal(
      '<div class="modal-head"><div style="flex:1"><h2>数据管理</h2>' +
        '<p>数据保存在 SQLite，修改会自动保存。建议定期导出备份。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="data-row" id="autostart-row" style="display:none"><div><b>开机自启动（Windows）</b>' +
          '<span id="autostart-desc">检查中…</span></div>' +
          '<button type="button" class="btn btn-sm" id="autostart-btn" disabled>检查中…</button></div>' +
        '<div class="data-row"><div><b>导出备份</b><span>下载完整 JSON 备份文件；默认保存到系统「下载」目录</span></div>' +
          '<button type="button" class="btn btn-sm" data-action="export-data">导出</button></div>' +
        '<div class="data-row"><div><b>导入备份</b><span>用 JSON 备份覆盖当前数据</span></div>' +
          '<button type="button" class="btn btn-sm" data-action="import-data">选择文件</button></div>' +
        '<div class="data-row"><div><b>清空数据</b><span>删除所有项目、任务和计划，不可恢复</span></div>' +
          '<button type="button" class="btn btn-sm btn-danger" data-action="reset-empty-data">清空</button></div>' +
        '<div class="data-row"><div><b>载入演示数据</b><span>恢复一组示例项目，方便体验功能</span></div>' +
          '<button type="button" class="btn btn-sm" data-action="reset-demo-data">载入</button></div>' +
        '<div class="data-row" id="logout-row" style="' + (window.GTD_API.hasPersistentToken() ? '' : 'display:none') + '">' +
          '<div><b>退出当前浏览器登录</b><span>清除此浏览器保存的访问口令</span></div>' +
          '<button type="button" class="btn btn-sm" data-action="logout-web">退出</button></div>' +
      '</div>' +
      '<div class="modal-foot"><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">关闭</button></div>'
    );
    setupAutostartRow(modalRoot);
  }

  async function performReset(mode) {
    resetDrawerAutosave();
    resetModalAutosave();
    try {
      await Store.reset(mode);
      ensureRecurringTasks();
      ui.date = todayStr();
      ui.projectId = 'inbox';
      clearTodayOrder();
      clearTodayFilters();
      clearProjectFilters();
      clearProjectOrder();
      clearSelection();
      ui.hideAssist = false;
      ui.hintClosed = false;
      closeDrawer();
      closeModal();
      render();
      setSync('saved');
      toast(mode === 'demo' ? '已载入演示数据' : '数据已清空');
    } catch (err) {
      toast('操作失败：' + (err && err.message ? err.message : err));
    }
  }

  function doReset(mode) {
    var isDemo = mode === 'demo';
    confirmDialog(
      isDemo ? '载入演示数据？' : '清空所有数据？',
      isDemo ? '当前数据会被替换为一组示例项目。建议先导出备份。' : '所有项目、任务、收集箱和计划都会被删除，且不可恢复。建议先导出备份。',
      isDemo ? '载入演示数据' : '确认清空',
      function () { performReset(mode); }
    );
  }

  async function exportData() {
    try {
      await window.GTD_API.exportState();
      toast('已开始导出，请在保存窗口 / 下载目录确认位置');
    } catch (err) {
      toast('导出失败');
    }
  }

  function importData() {
    var input = document.getElementById('gtd-import-file');
    if (input) {
      input.value = '';
      input.click();
    }
  }

  /* ------------------------------------------------------------------ *
   * 耗时 popover
   * ------------------------------------------------------------------ */
  function openTimePopover(anchor, taskId, date) {
    closePopover();
    var t = Store.task(taskId);
    var item = dayItem(taskId, date);
    if (!t || !item) { toast('请先把任务加入当日计划'); return; }

    var el = document.createElement('div');
    el.className = 'popover';
    el.setAttribute('data-popover', '1');
    el.innerHTML = '<h4>记录耗时 · ' + fmtShort(date) + '</h4>' +
      '<div class="pop-actions">' +
        '<button type="button" class="btn btn-sm" data-mins="15">+15m</button>' +
        '<button type="button" class="btn btn-sm" data-mins="30">+30m</button>' +
        '<button type="button" class="btn btn-sm" data-mins="60">+1h</button>' +
      '</div>' +
      '<div class="pop-custom"><input class="input" type="number" min="1" max="600" step="5" placeholder="自定义分钟">' +
        '<button type="button" class="btn btn-sm btn-primary" data-custom="1">记录</button></div>' +
      '<div class="pop-note">任务累计 ' + (minutesText(t.totalMinutes) || '0 分钟') + ' · 当日 ' + (minutesText(item.minutes) || '0 分钟') + '</div>';
    document.body.appendChild(el);

    var rect = anchor.getBoundingClientRect();
    var width = 224, height = 168;
    var left = Math.min(Math.max(12, rect.left), window.innerWidth - width - 12);
    var top = rect.bottom + 6;
    if (top + height > window.innerHeight - 12) top = Math.max(12, rect.top - height - 6);
    el.style.left = left + 'px';
    el.style.top = top + 'px';

    function apply(mins) {
      var num = Math.round(Number(mins));
      if (!num || num < 1) return;
      freezeTaskOrder();
      if (!logMinutes(taskId, date, num)) { toast('记录失败'); return; }
      Store.save();
      closePopover();
      toast('已记录 ' + (minutesText(num) || num + 'm'));
      if (ui.drawerTask === taskId) refreshDrawer();
      render();
    }

    el.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-mins]');
      if (btn) { apply(btn.getAttribute('data-mins')); return; }
      if (e.target.closest('[data-custom]')) apply(el.querySelector('input').value);
    });
  }

  function openHistory() {
    var today = todayStr();
    var dates = Object.keys(Store.data.days || {});
    for (var i = 0; i < 21; i++) {
      var d = addDaysStr(today, -i);
      if (dates.indexOf(d) === -1) dates.push(d);
    }
    dates.sort().reverse();
    dates = dates.slice(0, 30);

    var rows = dates.map(function (date) {
      var entries = Store.tasksOfDay(date).filter(function (e) { return !e.item.removed; });
      var done = entries.filter(function (e) { return e.task.status === 'done'; }).length;
      var minutes = entries.reduce(function (sum, e) { return sum + (Number(e.item.minutes) || 0); }, 0);
      var planned = entries.filter(function (e) { return e.item.source === 'pool_planned'; }).length;
      var unplanned = entries.filter(function (e) { return e.item.source === 'pool_unplanned'; }).length;
      var adhoc = entries.filter(function (e) { return e.item.source === 'adhoc'; }).length;
      return '<button type="button" class="history-row' + (date === ui.date ? ' active' : '') + '" data-action="go-date" data-date="' + date + '">' +
        '<span class="hr-date">' + fmtCN(date) + (date === today ? ' · 今天' : '') + '</span>' +
        '<span class="hr-meta">' + (entries.length ? done + '/' + entries.length + ' 完成' : '无计划') +
          (entries.length ? ' · 计划内 ' + planned + ' · 计划外 ' + unplanned + ' · 插入 ' + adhoc : '') +
          (minutes ? ' · ' + minutesText(minutes) : '') +
        '</span>' +
      '</button>';
    }).join('');

    openModal(
      '<div class="modal-head"><div style="flex:1"><h2>选择日期</h2><p>每天的计划与来源都会保留，可随时回看。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="history-list">' + rows + '</div></div>' +
      '<div class="modal-foot"><span class="muted">保留最近 30 天有记录的日期</span><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">关闭</button></div>'
    );
  }

  function handleQuickAdd(input) {
    var scope = input.getAttribute('data-quick-scope');
    var title = input.value.trim();
    if (!title) return;
    var projectId = scope === 'project'
      ? input.getAttribute('data-quick-projectid')
      : (quick().projectId || 'inbox');
    createQuickTask({ title: title, projectId: projectId, addToday: scope === 'today' });
    render({ focus: scope === 'today' ? '#today-quick-input' : '#project-quick-input' });
  }

  function openQuadrantList(q) {
    var info = QUAD_INFO[q];
    var list = Store.data.tasks.filter(isActive).filter(function (t) { return quadrantOf(t) === q; });
    if (ui.hideAssist) list = list.filter(function (t) { return t.monkey === 'mine'; });
    list.sort(function (a, b) { return a.priority - b.priority; });
    var rows = list.map(function (t) {
      var project = Store.project(t.projectId);
      return '<div class="list-row" data-ctx-task="' + t.id + '" data-action="open-task" data-id="' + t.id + '">' +
        '<span class="l-title">' + esc(t.title) + '</span>' +
        respTag(t.monkey) +
        '<span class="l-side">' + esc(project ? project.short : '') + ' · ' + statusChip(t.status) + '</span>' +
      '</div>';
    }).join('');
    openModal(
      '<div class="modal-head"><div style="flex:1"><h2>' + info.label + ' · ' + list.length + ' 项</h2>' +
        '<p>' + info.action + '。点击任意条目打开详情。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" data-tip="关闭">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="list-plain">' + (rows || '<div class="m-empty">暂无条目</div>') + '</div></div>' +
      '<div class="modal-foot"><span class="spacer"></span><button type="button" class="btn btn-ghost" data-action="close-modal">关闭</button></div>'
    );
  }

  /* ------------------------------------------------------------------ *
   * 悬停提示
   * ------------------------------------------------------------------ */
  var tipEl = null;
  var tipTarget = null;

  function showTip(el) {
    var text = el.getAttribute('data-tip');
    if (!text) return;
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.className = 'tooltip';
      document.body.appendChild(tipEl);
    }
    tipTarget = el;
    tipEl.textContent = text;
    tipEl.classList.add('show');
    var rect = el.getBoundingClientRect();
    var width = tipEl.offsetWidth;
    var height = tipEl.offsetHeight;
    var left = Math.min(Math.max(8, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 8);
    var top = rect.top - height - 8;
    if (top < 8) top = rect.bottom + 8;
    tipEl.style.left = left + 'px';
    tipEl.style.top = top + 'px';
  }

  function hideTip() {
    if (tipEl) tipEl.classList.remove('show');
    tipTarget = null;
  }

  function onTipOver(e) {
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (el) {
      if (el !== tipTarget) showTip(el);
    } else if (tipTarget && !tipTarget.contains(e.target)) {
      hideTip();
    }
  }

  function onTipOut(e) {
    if (!tipTarget) return;
    if (e.relatedTarget && tipTarget.contains(e.relatedTarget)) return;
    hideTip();
  }

  function onTipFocus(e) {
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (el) showTip(el);
  }

  /* ------------------------------------------------------------------ *
   * 拖拽
   * ------------------------------------------------------------------ */
  var dragPayload = null;

  function onDragStart(e) {
    var taskEl = e.target.closest && e.target.closest('[data-drag-task]');
    var projectEl = e.target.closest && e.target.closest('[data-drag-project]');
    if (!taskEl && !projectEl) return;
    dragPayload = taskEl
      ? { type: 'task', id: taskEl.getAttribute('data-drag-task') }
      : { type: 'project', id: projectEl.getAttribute('data-drag-project') };
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', JSON.stringify(dragPayload));
    } catch (err) { /* 忽略 */ }
    document.body.classList.add('is-dragging');
  }

  function clearDropHighlight() {
    $$('.drop-active').forEach(function (el) { el.classList.remove('drop-active'); });
  }

  function onDragOver(e) {
    if (!dragPayload) return;
    var todayTarget = e.target.closest && e.target.closest('[data-drop="today"]');
    var projectTarget = e.target.closest && e.target.closest('[data-drop="project"]');
    var quadTarget = e.target.closest && e.target.closest('[data-drop-quad]');
    var target = null;
    if (todayTarget && dragPayload.type === 'task') target = todayTarget;
    else if (projectTarget) target = projectTarget;
    else if (quadTarget && dragPayload.type === 'task') target = quadTarget;
    if (!target) return;
    e.preventDefault();
    try { e.dataTransfer.dropEffect = 'move'; } catch (err) { /* 忽略 */ }
    clearDropHighlight();
    target.classList.add('drop-active');
  }

  function onDragLeave(e) {
    var el = e.target.closest && e.target.closest('.drop-active');
    if (!el) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    el.classList.remove('drop-active');
  }

  function cleanupDrag() {
    dragPayload = null;
    document.body.classList.remove('is-dragging');
    clearDropHighlight();
  }

  function onDrop(e) {
    if (!dragPayload) return;
    var todayTarget = e.target.closest && e.target.closest('[data-drop="today"]');
    var projectTarget = e.target.closest && e.target.closest('[data-drop="project"]');
    var quadTarget = e.target.closest && e.target.closest('[data-drop-quad]');
    if (!todayTarget && !projectTarget && !quadTarget) { cleanupDrag(); return; }
    e.preventDefault();
    var payload = dragPayload;
    if (todayTarget && payload.type === 'task') {
      dropTaskToToday(payload.id);
    } else if (projectTarget) {
      var targetId = projectTarget.getAttribute('data-project-id');
      if (payload.type === 'task') moveTaskToProject(payload.id, targetId);
      else reorderProject(payload.id, targetId);
    } else if (quadTarget && payload.type === 'task') {
      moveTaskToQuadrant(payload.id, quadTarget.getAttribute('data-drop-quad'));
    }
    cleanupDrag();
  }

  function dropTaskToToday(taskId) {
    var task = Store.task(taskId);
    if (!task) return;
    var added = addTaskToDay(taskId, todayStr());
    var item = dayItem(taskId, todayStr());
    Store.save();
    ui.date = todayStr();
    if (currentRoute() !== 'today') location.hash = '#/today';
    else render();
    if (added && item) {
      toast('已加入今日 · 记为「' + SOURCE_INFO[item.source].label + '」');
    } else {
      toast('已经在今日计划中');
    }
  }

  function moveTaskToProject(taskId, targetId) {
    var task = Store.task(taskId);
    var project = Store.project(targetId);
    if (!task || !project) return;
    if (targetId === RECURRING_PROJECT_ID && !task.recurringId) {
      toast('周期性任务由模板生成，不能直接移入');
      return;
    }
    if (task.projectId === targetId) {
      toast('已经在「' + (project.short || project.title) + '」');
      return;
    }
    task.projectId = targetId;
    Store.save();
    render();
    toast('任务已移动到「' + (project.short || project.title) + '」');
  }

  function moveTaskToQuadrant(taskId, q) {
    var task = Store.task(taskId);
    if (!task || !QUAD_INFO[q]) return;
    if (quadrantOf(task) === q) {
      toast('已经在「' + QUAD_INFO[q].label + '」');
      return;
    }
    setQuadrant(task, q);
    Store.save();
    render();
    toast('已移动到「' + QUAD_INFO[q].label + '」');
  }

  function reorderProject(draggedId, targetId) {
    if (draggedId === targetId) return;
    if (draggedId === RECURRING_PROJECT_ID || targetId === RECURRING_PROJECT_ID) {
      toast('周期性任务固定在「独立任务」之后');
      return;
    }
    var draggedProject = Store.project(draggedId);
    if (draggedProject && draggedProject.inbox) { toast('「独立任务」空项目固定在顶部'); return; }
    var list = Store.data.projects;
    var from = -1;
    list.forEach(function (p, i) { if (p.id === draggedId) from = i; });
    if (from < 0) return;
    var moved = list.splice(from, 1)[0];
    var targetIndex = -1;
    list.forEach(function (p, i) { if (p.id === targetId) targetIndex = i; });
    if (targetIndex < 0) targetIndex = list.length;
    list.splice(targetIndex, 0, moved);
    var inboxIndex = -1;
    list.forEach(function (p, i) { if (p.inbox) inboxIndex = i; });
    if (inboxIndex > 0) {
      var inboxProject = list.splice(inboxIndex, 1)[0];
      list.unshift(inboxProject);
    }
    Store.save();
    render();
    toast('项目顺序已调整');
  }

  /* ------------------------------------------------------------------ *
   * 页面内查找（Ctrl / ⌘ + F）
   * ------------------------------------------------------------------ */
  var FIND_BAR_ID = 'gtd-find-bar';
  var FIND_MATCH_HIGHLIGHT = 'gtd-find-matches';
  var FIND_CURRENT_HIGHLIGHT = 'gtd-find-current';
  // 查找只覆盖当前页面真正可见的文本；自己查找条、提示与临时浮层不参与。
  var FIND_EXCLUDE_SELECTOR = '#' + FIND_BAR_ID + ', script, style, noscript, template, select, textarea, option, .toast-root, .tooltip, .ctx-menu, [data-popover]';
  var findState = {
    open: false,
    bar: null,
    input: null,
    count: null,
    prevBtn: null,
    nextBtn: null,
    query: '',
    mode: '',
    ranges: [],
    marks: [],
    total: 0,
    index: -1,
    observer: null,
    refreshTimer: null,
    previousFocus: null,
    composing: false
  };

  function isFindShortcut(e) {
    return (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey &&
      String(e.key || '').toLowerCase() === 'f';
  }

  function findHighlightsAvailable() {
    return !!(window.CSS && CSS.highlights && typeof window.Highlight === 'function');
  }

  function ensureFindBar() {
    if (findState.bar && document.body.contains(findState.bar)) return findState.bar;
    var bar = document.createElement('div');
    bar.id = FIND_BAR_ID;
    bar.className = 'find-bar';
    bar.setAttribute('role', 'search');
    bar.setAttribute('aria-label', '页面内查找');
    bar.hidden = true;
    bar.innerHTML =
      '<span class="find-lead">' + icon('search') + '</span>' +
      '<input type="text" id="gtd-find-input" class="find-input" placeholder="在页面中查找" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="查找关键字">' +
      '<span class="find-count" id="gtd-find-count" aria-live="polite"></span>' +
      '<button type="button" class="find-btn" id="gtd-find-prev" aria-label="上一个匹配" data-tip="上一个（Shift + Enter）">' + icon('chevron-left') + '</button>' +
      '<button type="button" class="find-btn" id="gtd-find-next" aria-label="下一个匹配" data-tip="下一个（Enter）">' + icon('chevron-right') + '</button>' +
      '<button type="button" class="find-btn find-close" id="gtd-find-close" aria-label="关闭查找" data-tip="关闭（Esc）">' + icon('x') + '</button>';
    document.body.appendChild(bar);
    findState.bar = bar;
    findState.input = $('#gtd-find-input', bar);
    findState.count = $('#gtd-find-count', bar);
    findState.prevBtn = $('#gtd-find-prev', bar);
    findState.nextBtn = $('#gtd-find-next', bar);
    var input = findState.input;
    input.addEventListener('input', function (e) {
      if (findState.composing || (e && e.isComposing)) return;
      runFind(input.value, false);
    });
    input.addEventListener('compositionstart', function () { findState.composing = true; });
    input.addEventListener('compositionend', function () {
      findState.composing = false;
      runFind(input.value, false);
    });
    findState.prevBtn.addEventListener('click', function () { stepFind(-1); });
    findState.nextBtn.addEventListener('click', function () { stepFind(1); });
    $('#gtd-find-close', bar).addEventListener('click', closeFindBar);
    // 点击查找条按钮时保持输入框焦点，方便继续按 Enter / Shift+Enter。
    $$('.find-btn', bar).forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    });
    return bar;
  }

  function selectedFindText() {
    var active = document.activeElement;
    if (active && active.tagName && /^(INPUT|TEXTAREA)$/i.test(active.tagName)) return '';
    if (!window.getSelection) return '';
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return '';
    var text = String(sel.toString() || '');
    if (!text || /[\r\n]/.test(text) || text.length > 120) return '';
    var node = sel.getRangeAt(0).startContainer;
    var el = node.nodeType === 1 ? node : node.parentElement;
    if (el && el.closest && el.closest('#' + FIND_BAR_ID)) return '';
    return text.trim();
  }

  function clearFindCssHighlights() {
    if (window.CSS && CSS.highlights) {
      CSS.highlights.delete(FIND_MATCH_HIGHLIGHT);
      CSS.highlights.delete(FIND_CURRENT_HIGHLIGHT);
    }
  }

  function clearFindMarks() {
    var marks = findState.marks || [];
    var parents = [];
    for (var i = 0; i < marks.length; i++) {
      var mark = marks[i];
      if (!mark || !mark.parentNode) continue;
      var parent = mark.parentNode;
      parent.replaceChild(document.createTextNode(mark.textContent || ''), mark);
      if (parents.indexOf(parent) === -1) parents.push(parent);
    }
    for (var j = 0; j < parents.length; j++) parents[j].normalize();
    findState.marks = [];
  }

  function clearFindHighlights() {
    clearFindCssHighlights();
    clearFindMarks();
    findState.mode = '';
    findState.total = 0;
  }

  function observeFindDom() {
    if (!window.MutationObserver) return;
    if (!findState.observer) {
      findState.observer = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          if (findMutationRelevant(mutations[i])) {
            scheduleFindRefresh();
            return;
          }
        }
      });
    }
    findState.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden']
    });
  }

  function pauseFindObserver() {
    if (findState.observer) findState.observer.disconnect();
  }

  function resumeFindObserver() {
    if (findState.observer && findState.open && document.body) {
      findState.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden']
      });
    }
  }

  function findNodeExcluded(node) {
    var el = node && node.nodeType === 1 ? node : (node && node.parentElement) || null;
    return !!(el && el.closest && el.closest(FIND_EXCLUDE_SELECTOR));
  }

  function findMutationRelevant(mutation) {
    var target = mutation.target;
    var targetEl = target && target.nodeType === 1 ? target : (target && target.parentElement) || null;
    if (targetEl && targetEl.closest && targetEl.closest('#' + FIND_BAR_ID + ', .toast-root, .tooltip, .ctx-menu, [data-popover]')) {
      return false;
    }
    if (mutation.type === 'attributes' && (target === document.body || target === document.documentElement)) {
      return false;
    }
    if (mutation.type === 'childList') {
      var nodes = Array.prototype.slice.call(mutation.addedNodes)
        .concat(Array.prototype.slice.call(mutation.removedNodes));
      for (var i = 0; i < nodes.length; i++) {
        if (!findNodeExcluded(nodes[i])) return true;
      }
      return false;
    }
    return true;
  }

  function scheduleFindRefresh() {
    if (!findState.open) return;
    if (findState.refreshTimer) clearTimeout(findState.refreshTimer);
    findState.refreshTimer = setTimeout(function () {
      findState.refreshTimer = null;
      if (!findState.open || !findState.input) return;
      runFind(findState.input.value, true, { scroll: false });
    }, 90);
  }

  function findElementVisible(el, cache) {
    var chain = [];
    var cur = el;
    var cached;
    while (cur) {
      if (cache && cur.nodeType === 1) {
        cached = cache.get(cur);
        if (cached !== undefined) break;
      }
      if (cur.nodeType === 1) chain.push(cur);
      cur = cur.parentElement;
    }
    var visible = cur ? cached : true;
    if (visible) {
      for (var i = 0; i < chain.length; i++) {
        var style = window.getComputedStyle(chain[i]);
        if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' ||
            style.contentVisibility === 'hidden') {
          visible = false;
          break;
        }
      }
    }
    if (cache) {
      for (var j = 0; j < chain.length; j++) cache.set(chain[j], visible);
    }
    return visible;
  }

  function escapeFindRegex(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function collectFindRanges(query) {
    var ranges = [];
    if (!query || !query.trim()) return ranges;
    var pattern;
    try {
      pattern = new RegExp(escapeFindRegex(query), 'giu');
    } catch (err) {
      pattern = new RegExp(escapeFindRegex(query), 'gi');
    }
    var cache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var text = node.nodeValue;
      if (!text || !text.trim()) continue;
      var parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest && parent.closest(FIND_EXCLUDE_SELECTOR)) continue;
      if (!findElementVisible(parent, cache)) continue;
      pattern.lastIndex = 0;
      var match;
      while ((match = pattern.exec(text))) {
        if (!match[0].length) { pattern.lastIndex += 1; continue; }
        var range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        ranges.push(range);
      }
    }
    return ranges;
  }

  function wrapFindRanges(ranges) {
    var groups = [];
    var groupByNode = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    for (var i = 0; i < ranges.length; i++) {
      var range = ranges[i];
      var node = range.startContainer;
      if (!node || node.nodeType !== 3) continue;
      var group = groupByNode ? groupByNode.get(node) : null;
      if (!group) {
        group = { node: node, items: [] };
        if (groupByNode) groupByNode.set(node, group);
        groups.push(group);
      }
      group.items.push({ start: range.startOffset, end: range.endOffset, index: i });
    }
    var marks = new Array(ranges.length);
    for (var g = 0; g < groups.length; g++) {
      var entry = groups[g];
      var textNode = entry.node;
      var parent = textNode.parentNode;
      if (!parent) continue;
      var fullText = textNode.nodeValue || '';
      var items = entry.items.slice().sort(function (a, b) { return a.start - b.start; });
      var fragment = document.createDocumentFragment();
      var cursor = 0;
      for (var k = 0; k < items.length; k++) {
        var item = items[k];
        var start = Math.max(cursor, item.start);
        var end = Math.max(start, item.end);
        if (start > cursor) fragment.appendChild(document.createTextNode(fullText.slice(cursor, start)));
        var mark = document.createElement('mark');
        mark.className = 'find-hit';
        mark.textContent = fullText.slice(start, end);
        fragment.appendChild(mark);
        marks[item.index] = mark;
        cursor = end;
      }
      if (cursor < fullText.length) fragment.appendChild(document.createTextNode(fullText.slice(cursor)));
      parent.replaceChild(fragment, textNode);
    }
    return marks;
  }

  function paintFindHighlights() {
    if (findState.mode === 'css') {
      var all = new Highlight();
      var current = null;
      for (var i = 0; i < findState.ranges.length; i++) {
        if (i === findState.index) current = findState.ranges[i];
        else all.add(findState.ranges[i]);
      }
      if (findState.total) CSS.highlights.set(FIND_MATCH_HIGHLIGHT, all);
      else CSS.highlights.delete(FIND_MATCH_HIGHLIGHT);
      if (current) {
        var one = new Highlight();
        one.add(current);
        CSS.highlights.set(FIND_CURRENT_HIGHLIGHT, one);
      } else {
        CSS.highlights.delete(FIND_CURRENT_HIGHLIGHT);
      }
      return;
    }
    if (findState.mode === 'marks') {
      for (var j = 0; j < findState.marks.length; j++) {
        var mark = findState.marks[j];
        if (!mark) continue;
        if (j === findState.index) mark.classList.add('find-current');
        else mark.classList.remove('find-current');
      }
    }
  }

  function pickInitialFindIndex(ranges) {
    if (!ranges.length) return -1;
    var viewportTop = 0;
    var viewportBottom = window.innerHeight;
    for (var i = 0; i < ranges.length; i++) {
      var rect = ranges[i].getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) continue;
      if (rect.bottom >= viewportTop && rect.top <= viewportBottom) return i;
      if (rect.top > viewportBottom) return i;
    }
    return 0;
  }

  function findScrollableAncestor(el) {
    var cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.nodeType === 1) {
        var style = window.getComputedStyle(cur);
        if ((style.overflowY === 'auto' || style.overflowY === 'scroll' || style.overflowY === 'overlay') &&
            cur.scrollHeight > cur.clientHeight + 1) {
          return cur;
        }
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function scrollFindMatchIntoView() {
    if (findState.index < 0) return;
    var el = null;
    var rect = null;
    if (findState.mode === 'marks') {
      el = findState.marks[findState.index] || null;
      if (el && el.getBoundingClientRect) rect = el.getBoundingClientRect();
    } else if (findState.mode === 'css') {
      var range = findState.ranges[findState.index];
      if (range) {
        el = range.startContainer.parentElement;
        rect = range.getBoundingClientRect();
      }
    }
    if (!el) return;
    if (!rect || (!rect.width && !rect.height)) {
      if (el.scrollIntoView) el.scrollIntoView({ block: 'center', inline: 'nearest' });
      return;
    }
    var scroller = findScrollableAncestor(el);
    if (scroller) {
      var sr = scroller.getBoundingClientRect();
      var pad = 12;
      if (rect.top < sr.top + pad) scroller.scrollTop -= (sr.top + pad - rect.top);
      else if (rect.bottom > sr.bottom - pad) scroller.scrollTop += (rect.bottom - (sr.bottom - pad));
      return;
    }
    var topPad = 72;
    var bottomPad = 24;
    if (rect.top < topPad) window.scrollBy(0, rect.top - topPad);
    else if (rect.bottom > window.innerHeight - bottomPad) {
      window.scrollBy(0, rect.bottom - (window.innerHeight - bottomPad));
    }
  }

  function updateFindUi() {
    if (!findState.input || !findState.count || !findState.bar) return;
    var hasQuery = !!findState.input.value.trim();
    var total = findState.total;
    if (!hasQuery || !total) {
      findState.count.textContent = hasQuery ? '无结果' : '';
      findState.bar.classList.toggle('no-result', hasQuery && !total);
    } else {
      findState.count.textContent = (findState.index + 1) + '/' + total;
      findState.bar.classList.remove('no-result');
    }
    findState.prevBtn.disabled = !total;
    findState.nextBtn.disabled = !total;
  }

  function runFind(query, keepIndex, opts) {
    opts = opts || {};
    query = query == null ? '' : String(query);
    var previousIndex = findState.index;
    var keep = !!(keepIndex && query === findState.query);
    pauseFindObserver();
    clearFindHighlights();
    findState.query = query;
    findState.ranges = [];
    findState.index = -1;
    if (query.trim()) {
      var ranges = collectFindRanges(query);
      findState.ranges = ranges;
      findState.total = ranges.length;
      if (findState.total) {
        findState.index = keep && previousIndex >= 0
          ? Math.min(previousIndex, findState.total - 1)
          : pickInitialFindIndex(ranges);
      }
      if (findHighlightsAvailable()) {
        findState.mode = 'css';
        findState.marks = [];
        paintFindHighlights();
      } else {
        findState.mode = 'marks';
        findState.marks = wrapFindRanges(ranges);
        paintFindHighlights();
      }
    }
    resumeFindObserver();
    updateFindUi();
    if (opts.scroll !== false) scrollFindMatchIntoView();
  }

  function stepFind(delta) {
    if (!findState.open || !findState.total) return;
    var next = findState.index + delta;
    if (next < 0) next = findState.total - 1;
    if (next >= findState.total) next = 0;
    findState.index = next;
    paintFindHighlights();
    updateFindUi();
    scrollFindMatchIntoView();
  }

  function openFindBar() {
    var bar = ensureFindBar();
    var wasOpen = findState.open;
    if (!wasOpen) {
      findState.previousFocus = document.activeElement;
      if (findState.previousFocus === document.body || findState.previousFocus === document.documentElement) {
        findState.previousFocus = null;
      }
      if (findState.previousFocus && findState.previousFocus.closest &&
          findState.previousFocus.closest('#' + FIND_BAR_ID)) {
        findState.previousFocus = null;
      }
      var selected = selectedFindText();
      if (selected) {
        findState.input.value = selected;
        findState.query = selected;
      }
    }
    findState.open = true;
    if (!wasOpen) observeFindDom();
    bar.hidden = false;
    if (!wasOpen || findState.input.value !== findState.query) {
      runFind(findState.input.value, false);
    } else if (!findState.total && findState.input.value) {
      runFind(findState.input.value, true);
    }
    findState.input.focus();
    try { findState.input.select(); } catch (err) { /* 忽略 */ }
  }

  function closeFindBar() {
    if (!findState.open) return;
    findState.open = false;
    if (findState.refreshTimer) {
      clearTimeout(findState.refreshTimer);
      findState.refreshTimer = null;
    }
    pauseFindObserver();
    clearFindHighlights();
    findState.ranges = [];
    findState.index = -1;
    if (findState.bar) {
      findState.bar.hidden = true;
      findState.bar.classList.remove('no-result');
    }
    if (findState.count) findState.count.textContent = '';
    var focusTarget = findState.previousFocus;
    findState.previousFocus = null;
    if (focusTarget && focusTarget !== document.body && document.contains(focusTarget) && focusTarget.focus) {
      try { focusTarget.focus(); } catch (err) { /* 忽略 */ }
    }
  }

  function onFindKeydownCapture(e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (isFindShortcut(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openFindBar();
      return;
    }
    if (!findState.open) return;
    var target = e.target;
    var el = target && target.nodeType === 1 ? target : (target && target.parentElement) || null;
    if (!el || !el.closest || !el.closest('#' + FIND_BAR_ID)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeFindBar();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      stepFind(e.shiftKey ? -1 : 1);
    }
  }

  /* ------------------------------------------------------------------ *
   * 事件
   * ------------------------------------------------------------------ */
  function onDocClick(e) {
    flushDrawerAutosave();
    flushModalAutosave();
    var el = e.target.closest('[data-action]');
    if (!el) {
      if (!e.target.closest('[data-popover]')) closePopover();
      return;
    }
    var action = el.getAttribute('data-action');
    if (action !== 'open-filter-menu' && !e.target.closest('.filter-menu')) closeFilterMenu();
    var id = el.getAttribute('data-id');
    var date = el.getAttribute('data-date');

    switch (action) {
      case 'close-modal': closeModal(); break;
      case 'close-drawer': closeDrawer(); break;
      case 'shift-day': ui.date = addDaysStr(ui.date, Number(el.getAttribute('data-delta')) || 0); render(); break;
      case 'go-today': ui.date = todayStr(); if (currentRoute() !== 'today') location.hash = '#/today'; else render(); break;
      case 'go-date': closeModal(); ui.date = date; if (currentRoute() !== 'today') location.hash = '#/today'; else render(); break;
      case 'open-history': openHistory(); break;
      case 'toggle-planning': togglePlanning(); break;
      case 'end-day': openEndDay(); break;
      case 'new-task':
        openQuickCapture(currentRoute() === 'today' ? 'today' : currentRoute() === 'projects' ? 'pool' : 'inbox');
        break;
      case 'new-inbox': openQuickCapture('inbox'); break;
      case 'new-project': openNewProject(); break;
      case 'new-project-task': openNewProjectTask(el.getAttribute('data-project')); break;
      case 'new-recurring-template': openRecurringTemplateForm(); break;
      case 'edit-recurring-template': openRecurringTemplateForm(id); break;
      case 'toggle-recurring-template': toggleRecurringTemplate(id); break;
      case 'delete-recurring-template': deleteRecurringTemplate(id); break;
      case 'refresh-recurring': refreshRecurringTasks(); break;
      case 'inbox-clarify': openInboxClarify(id); break;
      case 'inbox-project': convertInboxToProject(id); break;
      case 'inbox-edit': openInboxEdit(id); break;
      case 'inbox-delete': deleteInboxItem(id); break;
      case 'ctx-open-task': closePopover(); openTaskDrawer(id); break;
      case 'ctx-open-project': closePopover(); openProjectDrawer(id); break;
      case 'ctx-delete-task': closePopover(); confirmDeleteTask(id); break;
      case 'ctx-delete-project': closePopover(); confirmDeleteProject(id); break;
      case 'trash-restore': restoreTrashEntry(id); break;
      case 'trash-purge': confirmPurgeTrashEntry(id); break;
      case 'empty-trash': confirmEmptyTrash(); break;
      case 'pick-pool': openPoolPicker(el.getAttribute('data-project') || null); break;
      case 'paste-import': openPasteImport(); break;
      case 'open-task':
        if (el.classList.contains('task-main') && e.target.closest('.task-title')) {
          scheduleTaskOpen(id);
          break;
        }
        closeModal();
        openTaskDrawer(id);
        break;
      case 'open-quadrant': openQuadrantList(el.getAttribute('data-quad')); break;
      case 'open-project': openProjectDrawer(id); break;
      case 'select-project':
        if (e.target.closest('.pi-title')) {
          scheduleProjectSelect(id);
          break;
        }
        ui.projectId = id;
        clearSelection();
        render();
        break;
      case 'goto-project':
        ui.projectId = id;
        clearSelection();
        if (currentRoute() !== 'projects') location.hash = '#/projects';
        else render();
        break;
      case 'add-history-to-today': {
        var historyAdded = addTaskToDay(id, todayStr());
        if (historyAdded) {
          Store.save();
          var historyItem = dayItem(id, todayStr());
          toast(historyItem
            ? '已加入今日工作台 · 记为「' + SOURCE_INFO[historyItem.source].label + '」'
            : '已加入今日工作台');
        } else {
          toast('已经在今日工作台中了');
        }
        render();
        break;
      }
      case 'add-history-unfinished': {
        var historyDate = el.getAttribute('data-date') || ui.date;
        var historyEntries = Store.tasksOfDay(historyDate).filter(function (entry) {
          return !entry.item.removed && !isDone(entry.task);
        });
        var historyAddedCount = 0;
        historyEntries.forEach(function (entry) {
          if (!inToday(entry.task.id) && addTaskToDay(entry.task.id, todayStr())) historyAddedCount += 1;
        });
        if (historyAddedCount) {
          Store.save();
          toast('已将 ' + historyAddedCount + ' 项未完成任务加入今日工作台');
        } else {
          toast('未完成项已经在今日工作台中了');
        }
        render();
        break;
      }
      case 'add-to-day': {
        if (addTaskToDay(id, todayStr())) {
          Store.save();
          toast('已加入今日计划');
        } else {
          toast('已经在今日计划中了');
        }
        closeModal();
        render();
        break;
      }
      case 'complete-task': {
        var t = Store.task(id);
        if (t) {
          freezeTaskOrder();
          var next = completeTask(t);
          Store.save();
          toast(completionMessage(next));
          render();
        }
        break;
      }
      case 'reopen-task': {
        var r = Store.task(id);
        if (r) { freezeTaskOrder(); setStatus(r, r.actualStart ? 'doing' : 'todo'); Store.save(); toast('已重新打开'); render(); }
        break;
      }
      case 'return-to-pool': {
        if (returnToPool(id, date || ui.date, 'returned')) {
          Store.save();
          toast('未完成，已回归工作池');
        }
        render();
        break;
      }
      case 'preview-task-image': {
        var previewTaskId = el.getAttribute('data-task');
        var previewImageId = el.getAttribute('data-image');
        var previewTask = Store.task(previewTaskId);
        var previewImage = previewTask && (previewTask.images || []).filter(function (image) {
          return image.id === previewImageId;
        })[0];
        if (previewImage) openImagePreview(previewImage);
        break;
      }
      case 'remove-task-image':
        removeTaskImage(el.getAttribute('data-task'), el.getAttribute('data-image'));
        break;
      case 'remove-from-day': {
        var removeTask = Store.task(id);
        var removeDisposition = removeTask && isDone(removeTask) ? 'removed' : 'returned';
        if (returnToPool(id, date || ui.date, removeDisposition)) {
          Store.save();
          toast(removeDisposition === 'returned' ? '已移出今日工作台（未完成，已回归工作池）' : '已移出今日工作台');
        }
        render();
        break;
      }
      case 'log-time': openTimePopover(el, id, date || ui.date); break;
      case 'cycle-quick': cycleQuick(el.getAttribute('data-field')); render(); break;
      case 'clear-selection': clearSelection(); render(); break;
      case 'bulk-add-day': {
        var ids = selectedIds();
        if (!ids.length) break;
        var added = 0;
        ids.forEach(function (tid) { if (addTaskToDay(tid, todayStr())) added += 1; });
        Store.save();
        clearSelection();
        toast('已加入 ' + added + ' 项到今日计划');
        render();
        break;
      }
      case 'dismiss-hint': ui.hintClosed = true; render(); break;
      case 'sort-today': setTodaySort(el.getAttribute('data-sort')); render(); break;
      case 'sort-ddl': clearTodayOrder(); ui.todaySort = 'ddl'; ui.todayDir = 'asc'; render(); break;
      case 'open-filter-menu': {
        var openMenu = $('.filter-menu[data-popover]');
        var menuKind = el.getAttribute('data-filter-kind');
        var menuKey = el.getAttribute('data-filter-key');
        if (openMenu && openMenu.getAttribute('data-filter-kind') === menuKind && openMenu.getAttribute('data-filter-key') === menuKey) {
          closeFilterMenu();
        } else {
          openFilterMenu(menuKind, menuKey, el);
        }
        break;
      }
      case 'clear-filter-key': {
        var clearKind = el.getAttribute('data-filter-kind');
        var clearKey = el.getAttribute('data-filter-key');
        if (clearKind === 'today') {
          if (!ui.todayFilters) clearTodayFilters();
          ui.todayFilters[clearKey] = [];
        } else {
          if (!ui.projectFilters) clearProjectFilters();
          ui.projectFilters[clearKey] = [];
        }
        var clearMenu = el.closest('.filter-menu');
        if (clearMenu) $$('input[data-filter-option]', clearMenu).forEach(function (input) { input.checked = false; });
        render();
        break;
      }
      case 'clear-today-filters': closeFilterMenu(); clearTodayFilters(); render(); break;
      case 'sort-project': setProjectSort(el.getAttribute('data-sort')); render(); break;
      case 'clear-project-filters': closeFilterMenu(); clearProjectFilters(); render(); break;
      case 'reset-ddl-filter': closeFilterMenu(); clearProjectFilters(); render(); break;
      case 'open-ddl-list': openDdlList(); break;
      case 'reset-demo': confirmReset(); break;
      case 'reset-empty-data': doReset('empty'); break;
      case 'reset-demo-data': doReset('demo'); break;
      case 'export-data': exportData(); break;
      case 'import-data': importData(); break;
      case 'logout-web':
        if (window.GTD_API) window.GTD_API.setToken('');
        location.reload();
        break;
      case 'confirm-pending':
        var fn = pendingConfirm;
        pendingConfirm = null;
        closeModal();
        if (fn) fn();
        break;
      case 'drawer-add-day':
        if (addTaskToDay(ui.drawerTask, ui.date)) {
          Store.save();
          toast('已加入 ' + fmtShort(ui.date));
          refreshDrawer();
          render();
        }
        break;
      case 'drawer-return':
        if (returnToPool(ui.drawerTask, ui.date, 'returned')) {
          Store.save();
          toast('未完成，已回归工作池');
          closeDrawer();
          render();
        }
        break;
      case 'drawer-remove': {
        var drawerRemoveTask = Store.task(ui.drawerTask);
        var drawerDisposition = drawerRemoveTask && isDone(drawerRemoveTask) ? 'removed' : 'returned';
        if (returnToPool(ui.drawerTask, ui.date, drawerDisposition)) {
          Store.save();
          toast(drawerDisposition === 'returned' ? '已移出今日工作台（未完成，已回归工作池）' : '已移出今日工作台');
          closeDrawer();
          render();
        }
        break;
      }
      case 'drawer-complete': {
        var d = Store.task(ui.drawerTask);
        if (d) {
          freezeTaskOrder();
          var next = completeTask(d);
          Store.save();
          closeDrawer();
          toast(completionMessage(next));
          render();
        }
        break;
      }
      case 'drawer-close-task': {
        var c = Store.task(ui.drawerTask);
        if (c) { freezeTaskOrder(); setStatus(c, 'closed'); Store.save(); closeDrawer(); toast('任务已关闭'); render(); }
        break;
      }
      case 'drawer-reopen': {
        var rp = Store.task(ui.drawerTask);
        if (rp) { freezeTaskOrder(); setStatus(rp, rp.actualStart ? 'doing' : 'todo'); Store.save(); toast('已重新打开'); refreshDrawer(); render(); }
        break;
      }
      case 'drawer-convert': convertTaskToProject(); break;
      case 'drawer-log': {
        var dl = Store.task(ui.drawerTask);
        if (!dl) break;
        var logDate = date || todayStr();
        var mins = Number(el.getAttribute('data-mins')) || 15;
        freezeTaskOrder();
        if (logMinutes(dl.id, logDate, mins)) {
          Store.save();
          toast('已记录 ' + (minutesText(mins) || mins + 'm'));
          refreshDrawer();
          render();
        }
        break;
      }
      default: break;
    }
  }

  function onDocChange(e) {
    var el = e.target;
    if (el.matches('select[data-action="set-status"]')) {
      freezeTaskOrder();
      var t = Store.task(el.getAttribute('data-id'));
      if (t) {
        var next = null;
        if (el.value === 'done') {
          next = completeTask(t);
        } else {
          setStatus(t, el.value);
        }
        Store.save();
        toast(next ? completionMessage(next) : ('状态已更新为「' + STATUS[t.status].label + '」'));
        render();
      }
      return;
    }
    if (el.matches('select[data-action="set-quad"]')) {
      freezeTaskOrder();
      var tq = Store.task(el.getAttribute('data-id'));
      if (tq) { setQuadrant(tq, el.value); Store.save(); render(); }
      return;
    }
    if (el.matches('select[data-action="set-prio"]')) {
      freezeTaskOrder();
      var tp = Store.task(el.getAttribute('data-id'));
      if (tp) { tp.priority = Number(el.value) || 3; Store.save(); render(); }
      return;
    }
    if (el.matches('select[data-action="set-resp"]')) {
      freezeTaskOrder();
      var tr = Store.task(el.getAttribute('data-id'));
      if (tr) { tr.monkey = el.value; Store.save(); render(); }
      return;
    }
    if (el.matches('select[data-action="set-project-status"]')) {
      var p = Store.project(el.getAttribute('data-id'));
      if (p) { p.status = el.value; Store.save(); toast('项目状态已更新'); render(); }
      return;
    }
    if (el.matches('[data-filter-option]')) {
      var filterKind = el.getAttribute('data-filter-kind');
      var filterKey = el.getAttribute('data-filter-key');
      var filterValue = el.value;
      if (filterKind === 'today') {
        if (!ui.todayFilters) clearTodayFilters();
      } else if (!ui.projectFilters) {
        clearProjectFilters();
      }
      var activeFilters = filterKind === 'today' ? ui.todayFilters : ui.projectFilters;
      var activeValues = filterSelected(activeFilters, filterKey).slice();
      var activeIndex = activeValues.indexOf(filterValue);
      if (el.checked && activeIndex === -1) activeValues.push(filterValue);
      else if (!el.checked && activeIndex !== -1) activeValues.splice(activeIndex, 1);
      activeFilters[filterKey] = activeValues;
      render();
      return;
    }
    if (el.id === 'today-sort') {
      clearTodayOrder();
      if (TODAY_SORT_DEFAULT_DIR[el.value]) {
        ui.todaySort = el.value;
        ui.todayDir = TODAY_SORT_DEFAULT_DIR[el.value];
      }
      render();
      return;
    }
    if (el.id === 'project-sort') {
      clearProjectOrder();
      if (PROJECT_SORT_DEFAULT_DIR[el.value]) {
        ui.projectSort = el.value;
        ui.projectDir = PROJECT_SORT_DEFAULT_DIR[el.value];
      }
      render();
      return;
    }
    if (el.id === 'hide-assist') { ui.hideAssist = el.checked; render(); return; }
    if (el.id === 'select-all-tasks') {
      var tasks = Store.tasksOfProject(ui.projectId);
      if (el.checked) tasks.forEach(function (t) { ui.selected[t.id] = true; });
      else clearSelection();
      render();
      return;
    }
    if (el.matches('.row-check')) {
      if (el.checked) ui.selected[el.getAttribute('data-check-id')] = true;
      else delete ui.selected[el.getAttribute('data-check-id')];
      render();
      return;
    }
    if (el.matches('[data-bulk]')) {
      var field = el.getAttribute('data-bulk');
      if (!el.value) return;
      selectedIds().forEach(function (tid) {
        var task = Store.task(tid);
        if (!task) return;
        if (field === 'quad') setQuadrant(task, el.value);
        else if (field === 'prio') task.priority = Number(el.value) || 3;
        else if (field === 'status') {
          if (el.value === 'done') completeTask(task);
          else setStatus(task, el.value);
        }
        else if (field === 'resp') task.monkey = el.value;
      });
      Store.save();
      clearSelection();
      toast('已批量更新');
      render();
      return;
    }
    if (el.matches('[data-quick-project]')) {
      quick().projectId = el.value;
      Store.save();
      return;
    }
  }

  var composing = false;
  function onDocInput(e) {
    if (e.target.id === 'project-search') {
      ui.projectQuery = e.target.value;
      if (!composing) render({ focus: '#project-search' });
    }
  }

  function onCompositionStart() { composing = true; }
  function onCompositionEnd(e) {
    composing = false;
    if (e.target && e.target.id === 'project-search') render({ focus: '#project-search' });
  }

  function onKeydown(e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.target && e.target.classList && e.target.classList.contains('qa-input') && e.key === 'Enter') {
      e.preventDefault();
      handleQuickAdd(e.target);
      return;
    }
    if (e.key === 'Escape') {
      if (findState.open) { closeFindBar(); return; }
      if ($$('[data-popover]').length) { closePopover(); return; }
      if (modalRoot.innerHTML) { closeModal(); return; }
      if (ui.drawerTask || ui.drawerProject) { closeDrawer(); return; }
    }
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      openQuickCapture('inbox');
      return;
    }
    if (e.key === '/' && currentRoute() === 'projects') {
      e.preventDefault();
      var search = $('#project-search');
      if (search) search.focus();
    }
  }

  var remoteSyncBusy = false;
  function canPullRemoteState() {
    if (document.hidden) return false;
    if (Store._saving || Store._dirty) return false;
    if (drawerAutosaveDirty || modalAutosaveDirty) return false;
    if (drawerRoot.querySelector('.drawer') || modalRoot.querySelector('.modal')) return false;
    if (document.querySelector('.inline-input')) return false;
    if (dragPayload) return false;
    if (document.querySelector('[data-popover]')) return false;
    var active = document.activeElement;
    if (active && (/^(INPUT|TEXTAREA)$/i.test(active.tagName) || active.isContentEditable)) return false;
    return true;
  }

  async function pullRemoteState(announce) {
    if (remoteSyncBusy || !window.GTD_API || !canPullRemoteState()) return;
    remoteSyncBusy = true;
    var startRevision = Store.revision;
    try {
      var info = await window.GTD_API.getRevision();
      var revision = info && info.revision ? info.revision : '';
      if (revision === Store.revision) return;
      var snapshot = await window.GTD_API.getStateSnapshot();
      if (!canPullRemoteState()) return;
      if (Store.revision !== startRevision) return;
      if (snapshot.revision === Store.revision) return;
      Store.data = snapshot.state;
      Store.revision = snapshot.revision || '';
      Store.ensureSettings();
      ensureRecurringTasks();
      clearTodayOrder();
      clearSelection();
      render();
      setSync('saved');
      if (announce !== false) toast('已同步其他设备的更新');
    } catch (err) {
      /* 网络/鉴权问题留给下一次轮询；不要用报错打断当前编辑 */
    } finally {
      remoteSyncBusy = false;
    }
  }

  /* ------------------------------------------------------------------ *
   * 启动
   * ------------------------------------------------------------------ */
  async function init() {
    try {
      await Store.load();
      ensureRecurringTasks();
    } catch (err) {
      if (err && err.status === 401) {
        showLogin();
        return;
      }
      showLoadError(err);
      return;
    }
    try {
      applyAppVersion(await window.GTD_API.health());
    } catch (err) { /* 版本号展示失败不影响使用 */ }
    if (!location.hash) history.replaceState(null, '', '#/today');
    $$('[data-icon]').forEach(function (el) { el.innerHTML = icon(el.getAttribute('data-icon')); });
    var resetBtn = document.getElementById('btn-reset');
    if (resetBtn) resetBtn.addEventListener('click', confirmReset);
    var fab = document.getElementById('fab-capture');
    if (fab) fab.addEventListener('click', function () { openQuickCapture('inbox'); });
    var importInput = document.getElementById('gtd-import-file');
    if (importInput) {
      importInput.addEventListener('change', async function () {
        var file = this.files && this.files[0];
        if (!file) return;
        try {
          var parsed = JSON.parse(await file.text());
          confirmDialog('导入备份？', '当前数据会被备份文件覆盖。', '确认导入', async function () {
            try {
              resetDrawerAutosave();
              resetModalAutosave();
              var state = await window.GTD_API.importState(parsed);
              Store.data = state;
              Store.ensureSettings();
              ensureRecurringTasks();
              await Store.syncRevision();
              ui.date = todayStr();
              ui.projectId = 'inbox';
              clearTodayOrder();
              clearTodayFilters();
              clearProjectFilters();
              clearProjectOrder();
              clearSelection();
              closeModal();
              closeDrawer();
              render();
              setSync('saved');
              toast('备份已导入');
            } catch (err) {
              toast('导入失败：' + (err && err.message ? err.message : err));
            }
          });
        } catch (err) {
          toast('导入失败：备份文件不是有效 JSON');
        }
      });
    }

    window.addEventListener('hashchange', function () {
      clearDeferredOpen();
      closePopover();
      closeModal();
      closeDrawer();
      clearTodayOrder();
      clearProjectOrder();
      clearSelection();
      render();
    });
    document.addEventListener('click', onDocClick);
    document.addEventListener('contextmenu', onDocContextMenu);
    document.addEventListener('change', onDocChange);
    document.addEventListener('input', onDocInput);
    document.addEventListener('compositionstart', onCompositionStart);
    document.addEventListener('compositionend', onCompositionEnd);
    document.addEventListener('keydown', onFindKeydownCapture, true);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('mouseover', onTipOver);
    document.addEventListener('mouseout', onTipOut);
    document.addEventListener('focusin', onTipFocus);
    document.addEventListener('focusout', hideTip);
    window.addEventListener('scroll', hideTip, true);
    window.addEventListener('scroll', function (e) {
      if (e.target && e.target.closest && e.target.closest('.filter-menu')) return;
      closeFilterMenu();
    }, true);
    window.addEventListener('resize', closeFilterMenu);
    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('dragover', onDragOver);
    document.addEventListener('dragleave', onDragLeave);
    document.addEventListener('drop', onDrop);
    document.addEventListener('dragend', cleanupDrag);
    document.addEventListener('dblclick', onInlineDblClick);
    function refreshRecurringTasks() {
      var added = ensureRecurringTasks();
      if (added) render();
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        refreshRecurringTasks();
        pullRemoteState();
      }
    });
    window.addEventListener('focus', function () {
      refreshRecurringTasks();
      pullRemoteState();
    });
    setInterval(function () {
      if (document.hidden) return;
      var added = ensureRecurringTasks();
      if (added) render();
    }, 5 * 60 * 1000);
    setInterval(function () {
      if (!document.hidden) pullRemoteState();
    }, 8000);
    window.addEventListener('pagehide', function () {
      flushDrawerAutosave();
      flushModalAutosave();
      if (window.GTD_API && (Store._saving || Store._dirty)) window.GTD_API.beacon(Store.data);
    });
    window.addEventListener('blur', function () {
      flushDrawerAutosave();
      flushModalAutosave();
    });

    render();
    setSync('saved');
  }

  init();
})();
