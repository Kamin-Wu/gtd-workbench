/* ==========================================================================
   GTD 工作台 · 交互原型
   纯前端原型：无构建、无依赖，数据保存在浏览器 localStorage。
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
      var line = lines[i].replace(/^(进展|下一步|检查项)\s*[：:]\s*/, '').replace(/^[·•\-\s]+/, '');
      if (line) return line;
    }
    return '';
  }
  function uid() { return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  /* ------------------------------------------------------------------ *
   * 图标
   * ------------------------------------------------------------------ */
  var ICONS = {
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 9.5h17"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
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
    clipboard: '<rect x="5" y="4.5" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/>'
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
    q1: { label: '重要 · 紧急', action: '马上做', cls: 'q1' },
    q2: { label: '重要 · 不紧急', action: '计划做', cls: 'q2' },
    q3: { label: '紧急 · 不重要', action: '尽快处理', cls: 'q3' },
    q4: { label: '不重要 · 不紧急', action: '减少 / 删除', cls: 'q4' }
  };

  function isActive(t) { return ACTIVE.indexOf(t.status) !== -1; }
  function isDone(t) { return t.status === 'done' || t.status === 'closed'; }
  function quadrantOf(t) {
    if (t.importance === 'important') return t.urgency === 'urgent' ? 'q1' : 'q2';
    return t.urgency === 'urgent' ? 'q3' : 'q4';
  }
  function suggestPriority(importance, urgency) {
    if (importance === 'important') return urgency === 'urgent' ? 1 : 2;
    return urgency === 'urgent' ? 2 : 3;
  }

  /* ------------------------------------------------------------------ *
   * 数据存储
   * ------------------------------------------------------------------ */
  var STORE_KEY = 'gtd-demo-v1';
  var Store = {
    data: null,
    load: function () {
      var raw = null;
      try { raw = localStorage.getItem(STORE_KEY); } catch (e) { /* 忽略隐私模式限制 */ }
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.version === 1 && Array.isArray(parsed.tasks)) {
            this.data = parsed;
            return;
          }
        } catch (e) { /* 数据损坏则重建 */ }
      }
      this.data = window.GTD_SEED.build();
      this.save();
    },
    save: function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); } catch (e) { /* 忽略 */ }
    },
    reset: function () {
      this.data = window.GTD_SEED.build();
      this.save();
    },
    task: function (id) {
      return this.data.tasks.filter(function (t) { return t.id === id; })[0] || null;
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
      var day = this.day(date, false);
      if (!day) return [];
      var self = this;
      return day.items.map(function (item) {
        return { item: item, task: self.task(item.taskId) };
      }).filter(function (x) { return !!x.task; });
    }
  };

  /* ------------------------------------------------------------------ *
   * 界面状态
   * ------------------------------------------------------------------ */
  var ui = {
    date: todayStr(),
    poolTab: 'all',
    poolQuad: 'all',
    poolPrio: 'all',
    poolQuery: '',
    drawerId: null,
    hintClosed: false
  };
  var newTaskMode = 'pool';

  /* ------------------------------------------------------------------ *
   * 状态流转 / 数据操作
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

  function addTaskToDay(taskId, date, source) {
    var task = Store.task(taskId);
    if (!task || task.status === 'closed') return false;
    var day = Store.day(date, true);
    var exists = day.items.some(function (i) { return i.taskId === taskId; });
    if (exists) return false;
    day.items.push({
      taskId: taskId,
      source: source || 'pool',
      minutes: 0,
      addedAt: nowStamp()
    });
    return true;
  }

  function removeFromDay(taskId, date) {
    var day = Store.day(date, false);
    if (!day) return false;
    var before = day.items.length;
    day.items = day.items.filter(function (i) { return i.taskId !== taskId; });
    return day.items.length !== before;
  }

  function logMinutes(taskId, date, mins) {
    mins = Math.max(1, Math.round(Number(mins) || 0));
    var task = Store.task(taskId);
    var day = Store.day(date, false);
    if (!task || !day) return false;
    var item = day.items.filter(function (i) { return i.taskId === taskId; })[0];
    if (!item) return false;
    item.minutes += mins;
    task.totalMinutes = (Number(task.totalMinutes) || 0) + mins;
    if (!task.actualStart) {
      setStatus(task, task.status === 'todo' ? 'doing' : task.status);
      task.actualStart = nowStamp();
    }
    return true;
  }

  function sortToday(entries) {
    var order = { blocked: 0, doing: 1, todo: 2, followup: 3, done: 4, closed: 5 };
    return entries.slice().sort(function (a, b) {
      var d = order[a.task.status] - order[b.task.status];
      if (d) return d;
      return a.task.priority - b.task.priority;
    });
  }

  function poolCounts() {
    var counts = { all: Store.data.tasks.length };
    STATUS_ORDER.forEach(function (s) { counts[s] = 0; });
    Store.data.tasks.forEach(function (t) { counts[t.status] = (counts[t.status] || 0) + 1; });
    return counts;
  }

  function filteredPool() {
    var list = Store.data.tasks.slice();
    if (ui.poolTab !== 'all') {
      list = list.filter(function (t) { return t.status === ui.poolTab; });
    }
    if (ui.poolQuad !== 'all') {
      list = list.filter(function (t) { return quadrantOf(t) === ui.poolQuad; });
    }
    if (ui.poolPrio !== 'all') {
      list = list.filter(function (t) { return String(t.priority) === ui.poolPrio; });
    }
    var q = ui.poolQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(function (t) {
        return (t.title + ' ' + t.notes + ' ' + (t.monkey || '')).toLowerCase().indexOf(q) !== -1;
      });
    }
    list.sort(function (a, b) {
      return (a.priority - b.priority) || String(b.createdAt).localeCompare(String(a.createdAt));
    });
    if (ui.poolTab === 'all') {
      var active = list.filter(function (t) { return !isDone(t); });
      var finished = list.filter(isDone);
      list = active.concat(finished);
    }
    return list;
  }

  /* ------------------------------------------------------------------ *
   * 小组件
   * ------------------------------------------------------------------ */
  function quadTag(t) {
    var q = quadrantOf(t);
    return '<span class="quad q-' + q + '" title="' + QUAD_INFO[q].action + '">' + QUAD_INFO[q].label + '</span>';
  }
  function prioTag(t) {
    return '<span class="prio p-' + t.priority + '"><i></i>' + PRIORITY_LABEL[t.priority] + '</span>';
  }
  function statusChip(status) {
    return '<span class="status-chip st-' + status + '">' + STATUS[status].label + '</span>';
  }
  function sourceBadge(source) {
    return source === 'adhoc'
      ? '<span class="badge badge-adhoc">当天插入</span>'
      : '<span class="badge badge-pool">工作池</span>';
  }
  function statusSelect(t) {
    var opts = STATUS_ORDER.map(function (s) {
      return '<option value="' + s + '"' + (s === t.status ? ' selected' : '') + '>' + STATUS[s].label + '</option>';
    }).join('');
    return '<select class="status-select st-' + t.status + '" data-action="set-status" data-id="' + t.id + '" aria-label="状态">' + opts + '</select>';
  }
  function segRadio(name, value, label, checked) {
    return '<label><input type="radio" name="' + name + '" value="' + value + '"' +
      (checked ? ' checked' : '') + '><span>' + label + '</span></label>';
  }
  function timeBtn(task, item) {
    var txt = minutesText(item.minutes);
    return '<button type="button" class="time-btn' + (item.minutes ? '' : ' is-zero') + '" data-action="log-time" ' +
      'data-id="' + task.id + '" data-date="' + ui.date + '" title="记录耗时">' +
      icon('clock') + '<span>' + (txt || '记录') + '</span></button>';
  }

  /* ------------------------------------------------------------------ *
   * 页面：今日工作台
   * ------------------------------------------------------------------ */
  function viewToday() {
    var date = ui.date;
    var isToday = date === todayStr();
    var entries = Store.tasksOfDay(date);
    var total = entries.length;
    var done = entries.filter(function (e) { return e.task.status === 'done'; }).length;
    var doing = entries.filter(function (e) { return e.task.status === 'doing'; }).length;
    var blocked = entries.filter(function (e) { return e.task.status === 'blocked'; }).length;
    var followup = entries.filter(function (e) { return e.task.status === 'followup'; }).length;
    var minutes = entries.reduce(function (s, e) { return s + (Number(e.item.minutes) || 0); }, 0);
    var adhoc = entries.filter(function (e) { return e.item.source === 'adhoc'; }).length;
    var rate = total ? Math.round(done / total * 100) : 0;
    var sorted = sortToday(entries);
    var hint = (!ui.hintClosed && isToday) ? (
      '<div class="hint">' + icon('info') +
      '<div><b>从表格到工作台：</b>早上在「工作池」挑选今天要做的事；临时事项用「当天插入」；改状态、记耗时后自动同步回工作池，不用再下班手工回写。下班前点「日终复盘」，把没做完的顺延到明天。</div>' +
      '<button type="button" class="btn btn-icon btn-ghost hint-close" data-action="dismiss-hint" title="知道了">' + icon('x') + '</button></div>'
    ) : '';

    var rows = sorted.map(function (e) { return todayRow(e); }).join('');
    var tableBody = rows || (
      '<tr><td colspan="6"><div class="empty">' + icon('calendar') +
      '<p>这一天还没有安排事项</p>' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="pick-pool">从工作池添加</button></div></td></tr>'
    );

    return '' +
      '<div class="page-head">' +
        '<div class="page-title">' +
          '<h1>' + (isToday ? '今日工作台' : fmtCN(date)) + '</h1>' +
          '<p>' + fmtCN(date) + ' · 计划 ' + total + ' 项' + (isToday ? ' · 从工作池挑选，临时事项直接插入' : ' · 当日计划与记录') + '</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<div class="date-nav">' +
            '<button type="button" class="btn btn-icon" data-action="shift-day" data-delta="-1" title="前一天">' + icon('chevron-left') + '</button>' +
            '<button type="button" class="btn btn-sm" data-action="go-today"' + (isToday ? ' disabled' : '') + '>回到今天</button>' +
            '<button type="button" class="btn btn-icon" data-action="shift-day" data-delta="1" title="后一天">' + icon('chevron-right') + '</button>' +
          '</div>' +
          '<button type="button" class="btn" data-action="end-day">' + icon('moon') + ' 日终复盘</button>' +
          '<button type="button" class="btn" data-action="new-adhoc">' + icon('bolt') + ' 当天插入</button>' +
          '<button type="button" class="btn btn-primary" data-action="pick-pool">' + icon('calendar-plus') + ' 从工作池添加</button>' +
        '</div>' +
      '</div>' +

      '<div class="stats">' +
        '<div class="stat">' +
          '<div class="stat-label">' + icon('list') + (isToday ? '今日计划' : '当日计划') + '</div>' +
          '<div class="stat-value">' + total + '<small>项</small></div>' +
          '<div class="stat-sub">工作池 ' + (total - adhoc) + ' · 当天插入 ' + adhoc + '</div>' +
        '</div>' +
        '<div class="stat stat-accent-green">' +
          '<div class="stat-label">' + icon('check-circle') + '已完成</div>' +
          '<div class="stat-value">' + done + '<small>项</small></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + rate + '%"></div></div>' +
          '<div class="stat-sub">完成率 ' + rate + '%</div>' +
        '</div>' +
        '<div class="stat stat-accent-red">' +
          '<div class="stat-label">' + icon('clock') + '进行中 / 阻塞</div>' +
          '<div class="stat-value">' + doing + ' / ' + blocked + '<small>项</small></div>' +
          '<div class="stat-sub">跟进 ' + followup + ' 项</div>' +
        '</div>' +
        '<div class="stat stat-accent-blue">' +
          '<div class="stat-label">' + icon('chart') + (isToday ? '今日耗时' : '当日耗时') + '</div>' +
          '<div class="stat-value">' + (minutesText(minutes) || '0') + '</div>' +
          '<div class="stat-sub">按任务记录，自动累计</div>' +
        '</div>' +
      '</div>' +

      hint +

      '<div class="card table-card">' +
        '<div class="table-scroll"><table class="grid">' +
          '<thead><tr>' +
            '<th>工作项</th><th style="width:120px">四象限</th><th style="width:82px">优先级</th>' +
            '<th style="width:116px">状态</th><th style="width:104px">当日耗时</th><th style="width:118px"></th>' +
          '</tr></thead>' +
          '<tbody>' + tableBody + '</tbody>' +
        '</table></div>' +
        (total ? '<div class="table-foot"><span>共 ' + total + ' 项 · 已完成 ' + done + ' 项</span><span>当日耗时 ' + (minutesText(minutes) || '0 分钟') + '</span></div>' : '') +
      '</div>';
  }

  function todayRow(entry) {
    var t = entry.task;
    var done = isDone(t);
    var actions;
    if (done) {
      actions = '<button type="button" class="btn btn-icon" data-action="reopen-task" data-id="' + t.id + '" title="重新打开">' + icon('rotate') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="open-task" data-id="' + t.id + '" title="详情">' + icon('arrow-right') + '</button>';
    } else {
      actions = '<button type="button" class="btn btn-icon" data-action="complete-task" data-id="' + t.id + '" title="标记完成">' + icon('check') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="open-task" data-id="' + t.id + '" title="详情">' + icon('arrow-right') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="remove-from-day" data-id="' + t.id + '" data-date="' + ui.date + '" title="移出当日计划">' + icon('x') + '</button>';
    }
    return '<tr class="' + (done ? 'row-done' : '') + '">' +
      '<td class="cell-task"><div class="task-main" data-action="open-task" data-id="' + t.id + '">' +
        '<div class="task-title">' + esc(t.title) + '</div>' +
        '<div class="task-meta">' + sourceBadge(entry.item.source) +
          (t.notes ? '<span class="task-note">' + esc(firstLine(t.notes)) + '</span>' : '') +
        '</div>' +
      '</div></td>' +
      '<td>' + quadTag(t) + '</td>' +
      '<td>' + prioTag(t) + '</td>' +
      '<td>' + statusSelect(t) + '</td>' +
      '<td>' + timeBtn(t, entry.item) + '</td>' +
      '<td class="cell-actions">' + actions + '</td>' +
    '</tr>';
  }

  /* ------------------------------------------------------------------ *
   * 页面：工作池
   * ------------------------------------------------------------------ */
  function viewPool() {
    var counts = poolCounts();
    var list = filteredPool();
    var tabs = '<button type="button" class="tab' + (ui.poolTab === 'all' ? ' active' : '') + '" data-action="pool-tab" data-tab="all">全部<span class="tab-count">' + counts.all + '</span></button>';
    tabs += STATUS_ORDER.map(function (s) {
      return '<button type="button" class="tab' + (ui.poolTab === s ? ' active' : '') + '" data-action="pool-tab" data-tab="' + s + '">' +
        STATUS[s].label + '<span class="tab-count">' + (counts[s] || 0) + '</span></button>';
    }).join('');

    var quadOptions = '<option value="all">全部象限</option>' + ['q1', 'q2', 'q3', 'q4'].map(function (q) {
      return '<option value="' + q + '"' + (ui.poolQuad === q ? ' selected' : '') + '>' + QUAD_INFO[q].label + '</option>';
    }).join('');
    var prioOptions = '<option value="all">全部优先级</option>' + [['1', '高'], ['2', '中'], ['3', '低']].map(function (p) {
      return '<option value="' + p[0] + '"' + (ui.poolPrio === p[0] ? ' selected' : '') + '>' + p[1] + '优先级</option>';
    }).join('');

    var rows = list.map(poolRow).join('');
    var body = rows || '<tr><td colspan="6"><div class="empty">' + icon('layers') +
      '<p>没有符合筛选条件的任务</p><button type="button" class="btn btn-primary btn-sm" data-action="new-task">新建任务</button></div></td></tr>';

    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>工作池</h1>' +
          '<p>所有项目与待办的总入口，相当于 Excel 的「工作池」表 · 当前在办 ' + Store.data.tasks.filter(isActive).length + ' 项</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn" data-action="end-day">' + icon('moon') + ' 日终复盘</button>' +
          '<button type="button" class="btn btn-primary" data-action="new-task">' + icon('plus') + ' 新建任务</button>' +
        '</div>' +
      '</div>' +
      '<div class="tabs">' + tabs + '</div>' +
      '<div class="toolbar">' +
        '<div class="search">' + icon('search') +
          '<input id="pool-search" type="search" placeholder="搜索任务、进展、负责人…" value="' + esc(ui.poolQuery) + '">' +
        '</div>' +
        '<select id="pool-quad" class="select-compact" aria-label="四象限筛选">' + quadOptions + '</select>' +
        '<select id="pool-prio" class="select-compact" aria-label="优先级筛选">' + prioOptions + '</select>' +
        '<span class="spacer"></span>' +
        '<span class="muted" id="pool-count">共 ' + list.length + ' 项</span>' +
      '</div>' +
      '<div class="card table-card">' +
        '<div class="table-scroll"><table class="grid">' +
          '<thead><tr>' +
            '<th>任务</th><th style="width:120px">四象限</th><th style="width:82px">优先级</th>' +
            '<th style="width:116px">状态</th><th style="width:96px">计划完成</th><th style="width:118px"></th>' +
          '</tr></thead>' +
          '<tbody id="pool-rows">' + body + '</tbody>' +
        '</table></div>' +
      '</div>';
  }

  function poolRow(t) {
    var done = isDone(t);
    var inToday = Store.tasksOfDay(todayStr()).some(function (e) { return e.task.id === t.id; });
    var actions;
    if (done) {
      actions = '<button type="button" class="btn btn-icon" data-action="reopen-task" data-id="' + t.id + '" title="重新打开">' + icon('rotate') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="open-task" data-id="' + t.id + '" title="详情">' + icon('arrow-right') + '</button>';
    } else {
      actions = '<button type="button" class="btn btn-icon' + (inToday ? ' is-on' : '') + '" data-action="add-to-day" data-id="' + t.id + '" title="' + (inToday ? '已在今日计划' : '加入今日计划') + '">' + (inToday ? icon('check-circle') : icon('calendar-plus')) + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="complete-task" data-id="' + t.id + '" title="标记完成">' + icon('check') + '</button>' +
        '<button type="button" class="btn btn-icon" data-action="open-task" data-id="' + t.id + '" title="详情">' + icon('arrow-right') + '</button>';
    }
    return '<tr class="' + (done ? 'row-done' : '') + '">' +
      '<td class="cell-task"><div class="task-main" data-action="open-task" data-id="' + t.id + '">' +
        '<div class="task-title">' + esc(t.title) + '</div>' +
        '<div class="task-meta"><span>创建 ' + fmtShort(t.createdAt) + '</span>' +
          (t.monkey ? '<span>· ' + esc(t.monkey) + '</span>' : '') +
          (t.notes ? '<span class="task-note">' + esc(firstLine(t.notes)) + '</span>' : '') +
        '</div>' +
      '</div></td>' +
      '<td>' + quadTag(t) + '</td>' +
      '<td>' + prioTag(t) + '</td>' +
      '<td>' + statusSelect(t) + '</td>' +
      '<td class="cell-date">' + (t.plannedEnd ? fmtShort(t.plannedEnd) : '—') + '</td>' +
      '<td class="cell-actions">' + actions + '</td>' +
    '</tr>';
  }

  function refreshPoolRows() {
    var body = $('#pool-rows');
    if (!body) return;
    var list = filteredPool();
    body.innerHTML = list.length ? list.map(poolRow).join('') :
      '<tr><td colspan="6"><div class="empty">' + icon('layers') + '<p>没有符合筛选条件的任务</p></div></td></tr>';
    var count = $('#pool-count');
    if (count) count.textContent = '共 ' + list.length + ' 项';
  }

  /* ------------------------------------------------------------------ *
   * 页面：四象限
   * ------------------------------------------------------------------ */
  function viewMatrix() {
    var todayIds = Store.tasksOfDay(todayStr()).map(function (e) { return e.task.id; });
    var groups = { q1: [], q2: [], q3: [], q4: [] };
    Store.data.tasks.filter(isActive).forEach(function (t) {
      groups[quadrantOf(t)].push(t);
    });
    Object.keys(groups).forEach(function (q) {
      groups[q].sort(function (a, b) { return a.priority - b.priority; });
    });
    var cards = ['q1', 'q2', 'q3', 'q4'].map(function (q) { return matrixCard(q, groups[q], todayIds); }).join('');
    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>四象限</h1>' +
          '<p>用「重要 / 紧急」把工作池里的在办任务分到四个象限，一张图看清先做什么。</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn" data-action="new-task">' + icon('plus') + ' 新建任务</button>' +
        '</div>' +
      '</div>' +
      '<div class="matrix">' + cards + '</div>';
  }

  function matrixCard(q, list, todayIds) {
    var info = QUAD_INFO[q];
    var shown = list.slice(0, 6);
    var more = list.length - shown.length;
    return '<section class="quad-card ' + q + '">' +
      '<div class="quad-head"><h3>' + info.label + '</h3><span class="quad-count">' + list.length + '</span></div>' +
      '<p class="quad-sub">' + info.action + (list.length ? ' · 在办任务按优先级排序' : '') + '</p>' +
      '<div class="m-list">' +
        (shown.length ? shown.map(function (t) {
          return '<div class="m-row" data-action="open-task" data-id="' + t.id + '">' +
            '<div class="m-body"><div class="m-title">' + esc(t.title) + '</div>' +
            '<div class="m-meta">' + statusChip(t.status) +
              (todayIds.indexOf(t.id) !== -1 ? '<span class="badge badge-pool">今日</span>' : '') +
              '<span>优先级 · ' + PRIORITY_LABEL[t.priority] + '</span>' +
            '</div></div>' +
          '</div>';
        }).join('') : '<div class="m-empty">暂无在办条目</div>') +
        (more > 0 ? '<button type="button" class="m-more" data-action="open-pool-quad" data-quad="' + q + '">查看其余 ' + more + ' 项 →</button>' : '') +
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
    var completedByDay = days7.map(function (d) {
      return Store.data.tasks.filter(function (t) {
        return t.status === 'done' && String(t.actualEnd || '').slice(0, 10) === d;
      }).length;
    });
    var minutesByDay = days7.map(function (d) {
      return Store.tasksOfDay(d).reduce(function (s, e) { return s + (Number(e.item.minutes) || 0); }, 0);
    });
    var totalDone = completedByDay.reduce(function (a, b) { return a + b; }, 0);
    var totalMin = minutesByDay.reduce(function (a, b) { return a + b; }, 0);
    var maxDone = Math.max.apply(null, completedByDay.concat([1]));
    var maxMin = Math.max.apply(null, minutesByDay.concat([1]));
    var entries = Store.tasksOfDay(today);
    var unfinished = entries.filter(function (e) { return !isDone(e.task); });
    var blocked = Store.data.tasks.filter(function (t) { return t.status === 'blocked'; });
    var followup = Store.data.tasks.filter(function (t) { return t.status === 'followup'; });
    var activeTasks = Store.data.tasks.filter(isActive);
    var quadCounts = { q1: 0, q2: 0, q3: 0, q4: 0 };
    activeTasks.forEach(function (t) { quadCounts[quadrantOf(t)] += 1; });
    var totalActive = activeTasks.length || 1;

    var statusBars = STATUS_ORDER.map(function (s) {
      var n = Store.data.tasks.filter(function (t) { return t.status === s; }).length;
      var pct = Math.round(n / Store.data.tasks.length * 100);
      return '<div class="dist-row"><span class="dist-name">' + STATUS[s].label + '</span>' +
        '<div class="dist-track"><div class="dist-fill ' + s + '" style="width:' + Math.max(pct, n ? 3 : 0) + '%"></div></div>' +
        '<span class="dist-num">' + n + '</span></div>';
    }).join('');

    var QUAD_SHORT = { q1: '重要且紧急', q2: '重要不紧急', q3: '紧急不重要', q4: '不重要不紧急' };
    var quadBars = ['q1', 'q2', 'q3', 'q4'].map(function (q) {
      var n = quadCounts[q];
      var pct = Math.round(n / totalActive * 100);
      return '<div class="dist-row"><span class="dist-name">' + QUAD_SHORT[q] + '</span>' +
        '<div class="dist-track"><div class="dist-fill ' + (q === 'q1' ? 'blocked' : q === 'q2' ? 'doing' : q === 'q3' ? 'followup' : 'todo') + '" style="width:' + Math.max(pct, n ? 3 : 0) + '%"></div></div>' +
        '<span class="dist-num">' + n + '</span></div>';
    }).join('');

    var topTime = Store.data.tasks.slice().sort(function (a, b) {
      return (b.totalMinutes || 0) - (a.totalMinutes || 0);
    }).slice(0, 5).filter(function (t) { return t.totalMinutes; });

    var chart = days7.map(function (d, idx) {
      var h = Math.round(completedByDay[idx] / maxDone * 100);
      return '<div class="bar-col" title="' + fmtCN(d) + '：完成 ' + completedByDay[idx] + ' 项，投入 ' + (minutesText(minutesByDay[idx]) || '0') + '">' +
        '<span class="bar-value">' + (completedByDay[idx] || '') + '</span>' +
        '<div class="bar' + (d === today ? ' today' : '') + '" style="height:' + Math.max(h, 2) + '%"></div>' +
        '<span class="bar-label">' + (d === today ? '今天' : fmtShort(d)) + '</span>' +
      '</div>';
    }).join('');

    function attentionList(list, emptyText) {
      if (!list.length) return '<div class="m-empty">' + emptyText + '</div>';
      return '<div class="list-plain">' + list.map(function (t) {
        return '<div class="list-row" data-action="open-task" data-id="' + t.id + '">' +
          '<span class="l-title">' + esc(t.title) + '</span>' +
          '<span class="l-side">' + QUAD_INFO[quadrantOf(t)].label + ' · ' + fmtShort(String(t.actualStart || t.createdAt).slice(0, 10)) + '</span>' +
        '</div>';
      }).join('') + '</div>';
    }

    return '' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>复盘</h1><p>近 7 天的完成与投入，加上工作池里需要盯住的阻塞与跟进事项。</p></div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn" data-action="end-day">' + icon('moon') + ' 日终复盘</button>' +
          '<button type="button" class="btn btn-primary" data-action="pick-pool">' + icon('calendar-plus') + ' 安排今日</button>' +
        '</div>' +
      '</div>' +

      '<div class="review-hero">' +
        '<div class="card panel">' +
          '<div class="panel-head"><h3>近 7 天</h3><span>' + fmtShort(days7[0]) + ' — ' + fmtShort(today) + '</span></div>' +
          '<div class="hero-big"><b>' + totalDone + '</b><span>项任务完成</span></div>' +
          '<div class="kv" style="margin-top:12px"><span class="k">投入耗时</span><span class="v">' + (minutesText(totalMin) || '0 分钟') + '</span></div>' +
          '<div class="kv"><span class="k">日均完成</span><span class="v">' + (totalDone / 7).toFixed(1) + ' 项</span></div>' +
          '<div class="kv"><span class="k">日均投入</span><span class="v">' + minutesText(Math.round(totalMin / 7)) + '</span></div>' +
        '</div>' +
        '<div class="card panel">' +
          '<div class="panel-head"><h3>今日收尾</h3><span>' + fmtCN(today) + '</span></div>' +
          '<div class="hero-big"><b>' + unfinished.length + '</b><span>项待收尾 / 共 ' + entries.length + ' 项</span></div>' +
          '<div class="kv" style="margin-top:12px"><span class="k">阻塞</span><span class="v">' + blocked.length + ' 项</span></div>' +
          '<div class="kv"><span class="k">跟进</span><span class="v">' + followup.length + ' 项</span></div>' +
          '<button type="button" class="btn btn-sm" data-action="end-day" style="margin-top:6px">' + icon('moon') + ' 处理未完成项</button>' +
        '</div>' +
      '</div>' +

      '<div class="review-grid">' +
        '<div class="card panel">' +
          '<div class="panel-head"><h3>近 7 天完成情况</h3><span>柱高 = 当日完成任务数</span></div>' +
          '<div class="chart">' + chart + '</div>' +
        '</div>' +
        '<div class="card panel">' +
          '<div class="panel-head"><h3>工作池状态分布</h3><span>共 ' + Store.data.tasks.length + ' 项</span></div>' +
          statusBars +
        '</div>' +
      '</div>' +

      '<div class="review-grid" style="margin-top:14px">' +
        '<div class="card panel">' +
          '<div class="panel-head"><h3>在办任务四象限</h3><span>' + activeTasks.length + ' 项在办</span></div>' +
          quadBars +
        '</div>' +
        '<div class="card panel">' +
          '<div class="panel-head"><h3>累计耗时 Top 5</h3><span>跨天累计</span></div>' +
          (topTime.length ? '<div class="list-plain">' + topTime.map(function (t) {
            return '<div class="list-row" data-action="open-task" data-id="' + t.id + '">' +
              '<span class="l-title">' + esc(t.title) + '</span>' +
              '<span class="l-side mini-num">' + minutesText(t.totalMinutes) + '</span></div>';
          }).join('') + '</div>' : '<div class="m-empty">还没有记录耗时</div>') +
        '</div>' +
      '</div>' +

      '<div class="review-grid" style="margin-top:14px">' +
        '<div class="card panel">' +
          '<div class="panel-head"><h3>阻塞事项</h3><span>' + blocked.length + ' 项</span></div>' +
          attentionList(blocked, '没有阻塞事项') +
        '</div>' +
        '<div class="card panel">' +
          '<div class="panel-head"><h3>跟进事项</h3><span>' + followup.length + ' 项</span></div>' +
          attentionList(followup, '没有跟进事项') +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 页面：演示说明 / 待确认
   * ------------------------------------------------------------------ */
  function viewAbout() {
    var mapping = [
      ['工作池（创建日期 / 完成日期 / 任务 / 进展&下一步 / 重要 / 紧急 / 优先级 / 状态 / monkey / 实际开始 / 实际完成 / 耗时）', '工作池页：列表 + 筛选 + 详情抽屉；四象限页按轻重缓急重排'],
      ['当日工作计划&记录（日期 / 工作项 / 重要 / 紧急 / 优先级 / 状态 / monkey / 来源 / 耗时）', '今日工作台：按天查看，计划、执行、记录都在一屏'],
      ['早上从工作池筛选当天要做的事', '「从工作池添加」多选加入，来源自动标记「工作池」'],
      ['临时插入当天事项', '「当天插入」，来源标记「当天插入」'],
      ['下班更新进度，再手工写回工作池', '状态 / 耗时 / 进展实时同步，不再需要回写'],
      ['状态：未开始 / 进行中 / 阻塞 / 已完成 / 跟进 / 关闭', '同左，可在表格里直接切换'],
      ['耗时按日手工填', '点「记录」按 15 / 30 / 60 分钟或自定义累计，自动汇总']
    ];

    return '<div class="about">' +
      '<div class="page-head">' +
        '<div class="page-title"><h1>演示说明 · 待确认</h1><p>这是功能与交互原型，用来先对齐「做什么、不做什么」，不是最终应用。</p></div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn" data-action="copy-questions">' + icon('clipboard') + ' 复制待确认清单</button>' +
          '<button type="button" class="btn btn-primary" data-action="go-today">回到今日</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h2 style="margin:0 0 8px">这是什么</h2>' +
        '<p>把你在 WPS 里用的两张表——<b>「工作池」</b>（项目 / 事项）和<b>「当日工作计划&记录」</b>（当天任务）——重构成一个轻量的 GTD 桌面工具。原型里所有操作都可以点，数据保存在浏览器本地，随时可以重置。</p>' +
        '<p><b>一期目标：</b>macOS 上跑通「早上挑任务 → 白天执行记录 → 下班结转 → 周复盘」闭环；验收通过后再做 Windows 免安装版和 Android。</p>' +
      '</div>' +

      '<h2>5 分钟演示路径</h2>' +
      '<ol>' +
        '<li>在「今日工作台」看当天的计划、完成率、耗时；点工作项右侧「→」打开详情。</li>' +
        '<li>点「从工作池添加」，勾选几条任务加入今天（来源会显示「工作池」）。</li>' +
        '<li>点「当天插入」创建一件临时事项，体验它自动进入当天计划和工作池。</li>' +
        '<li>切换状态、点耗时「记录」记 30 分钟；再打开「工作池」看进度和耗时是否同步。</li>' +
        '<li>在「工作池」搜索、按状态 / 象限 / 优先级筛选，编辑「进展 & 下一步」。</li>' +
        '<li>看「四象限」和「复盘」，最后点「日终复盘」把未完成项顺延到明天。</li>' +
      '</ol>' +

      '<h2>Excel 字段 → 原型</h2>' +
      '<table class="table-simple"><thead><tr><th style="width:46%">Excel 里的用法</th><th>原型里的做法</th></tr></thead><tbody>' +
      mapping.map(function (row) { return '<tr><td>' + row[0] + '</td><td>' + row[1] + '</td></tr>'; }).join('') +
      '</tbody></table>' +

      '<h2>一期边界（macOS）</h2>' +
      '<div class="two-col">' +
        '<div class="card light"><p><b>要做的</b></p><div class="pill-row">' +
          ['工作池增删改查', '今日计划 + 当天插入', '状态流转', '四象限 / 优先级', '耗时记录', '日终结转', '复盘统计', '本地持久化', '数据备份导出', '把 Excel 数据导进来'].map(function (x) { return '<span class="pill">' + x + '</span>'; }).join('') +
        '</div></div>' +
        '<div class="card light"><p><b>一期先不做</b></p><div class="pill-row">' +
          ['多端同步', '账号 / 协作', '子任务', '附件', '日历集成', '提醒通知', '标签体系', '移动端', 'Windows / Android'].map(function (x) { return '<span class="pill no">' + x + '</span>'; }).join('') +
        '</div></div>' +
      '</div>' +
      '<p class="muted" style="font-size:12px">说明：Windows 免安装（portable）和 Android 放在一期验收之后；技术选型（如 Tauri / Electron）在确认边界后再定，不影响现在这版原型。</p>' +

      '<h2>需要你确认的问题</h2>' +
      '<div class="q-list">' +
        qItem('任务层级', '工作池里一条记录就是一个项目 / 事项，还是需要「项目 → 子任务」两级？', '原型目前是单层，项目名和具体行动混在一条里。') +
        qItem('优先级规则', '现在「重要 / 紧急」用于四象限定位，「优先级 1/2/3」是单独手填的。要不要让系统按象限自动推导优先级（重要且紧急=高，其余=中/低），还是保留手填？', '原型里新建任务时会按象限给建议值，但允许你改。') +
        qItem('monkey 字段', '表里的「monkey」列具体指什么——负责人、等待对象，还是「猴子在谁背上」的责任归属？一期保留这个字段吗？', '原型暂时放在详情里，叫「负责人 / 猴子」。') +
        qItem('每日计划的范围', '当天计划只覆盖「今天」吗，还是需要提前把某件事排到未来的某一天？', '原型支持前后翻日期，但没有「排期」概念。') +
        qItem('未完成结转', '没做完的事项，是每天自动顺延到次日，还是像现在这样手动确认更稳妥？', '原型是「日终复盘」里手动选择顺延 / 留在本日 / 退回工作池。') +
        qItem('耗时记录方式', '手动点 +15 / +30 分钟够用，还是需要「开始 / 暂停」计时器？', '手动记录对表格迁移最平滑；计时器更准但更重。') +
        qItem('历史数据迁移', '工作池里那 160 多条历史记录，一期要不要导进来？如果接受「从 Excel 复制粘贴导入」可以省很多事。', '原型未做导入，先用示例数据。') +
        qItem('数据与备份', '数据只存本地文件可以吗？要不要导出 JSON / CSV 备份？以后是否考虑 iCloud 同步（mac ↔ Windows / Android）？', '这决定一期存储层设计。') +
        qItem('提醒', '一期要不要 Mac 系统通知 / 到期提醒？', '会增加权限申请和后台逻辑，建议二期。') +
        qItem('视觉与密度', '当前这版风格可以吗？你更习惯 Excel 那种高密度表格，还是这种卡片 + 表格的混合？', '可以按你的偏好调整信息密度。') +
      '</div>' +
      '<p class="muted" style="font-size:12px">回答不用很正式，按 Q1 / Q2 编号说结论即可；也可以直接说「保持现状」，我会按原型的默认方案实现。</p>' +

      '<h2>已按以下默认方案实现（可改）</h2>' +
      '<ul>' +
        '<li>状态、耗时、进展实时同步，取消「下班手工回写」。</li>' +
        '<li>「当天插入」的事项自动进入工作池，不再需要额外补录。</li>' +
        '<li>优先级可手填，新建时按四象限给出建议。</li>' +
        '<li>未完成项默认手动结转，不做强制滚动。</li>' +
        '<li>数据保存在本地；Demo 阶段存在浏览器 localStorage，正式版改为本地文件。</li>' +
      '</ul>' +

      '<h2>操作提示</h2>' +
      '<p class="muted" style="font-size:12px">快捷键：<code>N</code> 新建任务，<code>/</code> 聚焦搜索（工作池页），<code>Esc</code> 关闭弹层。所有数据都可以在左下角「重置示例数据」恢复。</p>' +
    '</div>';
  }

  function qItem(title, question, note) {
    return '<div class="q-item"><div class="q-body"><b>' + title + '</b>　' + question +
      (note ? '<span>' + note + '</span>' : '') + '</div></div>';
  }

  function questionsText() {
    return [
      'GTD 工作台 · 一期待确认问题',
      '',
      'Q1 任务层级：工作池一条 = 一个项目/事项，还是需要「项目 → 子任务」两级？',
      'Q2 优先级：按四象限自动推导，还是保留手填 1/2/3？',
      'Q3 monkey 字段：指什么？一期保留还是去掉？',
      'Q4 每日计划：只覆盖今天，还是支持预排到未来某天？',
      'Q5 未完成结转：自动顺延，还是手动确认？',
      'Q6 耗时：手动 +15/30 分钟，还是开始/暂停计时器？',
      'Q7 历史数据：一期是否导入 Excel 里的 160+ 条记录？接受复制粘贴导入吗？',
      'Q8 数据与备份：本地文件够吗？导出 JSON/CSV？是否考虑 iCloud 同步？',
      'Q9 提醒：一期是否需要 Mac 通知 / 到期提醒？',
      'Q10 视觉与密度：当前风格 OK 吗？偏好高密度表格还是现在的表格 + 卡片？',
      '',
      '默认方案见 Demo「演示说明」页，未特别说明的按默认实现。'
    ].join('\n');
  }

  /* ------------------------------------------------------------------ *
   * 渲染入口
   * ------------------------------------------------------------------ */
  function currentRoute() {
    var h = location.hash.replace(/^#\/?/, '');
    return ['today', 'pool', 'matrix', 'review', 'about'].indexOf(h) !== -1 ? h : 'today';
  }

  function updateSidebar() {
    var route = currentRoute();
    $$('.nav-item').forEach(function (a) {
      a.classList.toggle('active', a.dataset.nav === route);
    });
    var tcount = Store.tasksOfDay(todayStr()).length;
    var pcount = Store.data.tasks.filter(isActive).length;
    var c1 = $('#count-today'), c2 = $('#count-pool');
    if (c1) c1.textContent = tcount ? String(tcount) : '';
    if (c2) c2.textContent = pcount ? String(pcount) : '';
  }

  function render(opts) {
    opts = opts || {};
    var route = currentRoute();
    var html;
    if (route === 'pool') html = viewPool();
    else if (route === 'matrix') html = viewMatrix();
    else if (route === 'review') html = viewReview();
    else if (route === 'about') html = viewAbout();
    else html = viewToday();
    $('#view').innerHTML = html;
    updateSidebar();
    if (opts.focus) {
      var el = $(opts.focus);
      if (el && el.focus) {
        el.focus();
        try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* 非文本输入 */ }
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * 弹层：通用
   * ------------------------------------------------------------------ */
  var modalRoot = document.getElementById('modal-root');
  var toastRoot = document.getElementById('toast-root');

  function openModal(html, opts) {
    opts = opts || {};
    closeModal();
    modalRoot.innerHTML = '<div class="modal-overlay" id="modal-overlay"><div class="modal' +
      (opts.size === 'lg' ? ' modal-lg' : '') + '">' + html + '</div></div>';
    var overlay = $('#modal-overlay');
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModal();
    });
    if (opts.onMount) opts.onMount(modalRoot);
  }

  function closeModal() {
    modalRoot.innerHTML = '';
  }

  function closeDrawer() {
    document.getElementById('drawer-root').innerHTML = '';
    ui.drawerId = null;
  }

  function closePopover() {
    $$('[data-popover]').forEach(function (el) { el.remove(); });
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
   * 弹层：新建任务
   * ------------------------------------------------------------------ */
  function openNewTask(mode) {
    newTaskMode = mode;
    var isToday = mode === 'today';
    var dateLabel = fmtShort(ui.date);
    var priority = 3;

    var html = '<form id="new-task-form" autocomplete="off">' +
      '<div class="modal-head">' +
        '<div style="flex:1"><h2>' + (isToday ? '当天插入事项' : '新建工作池任务') + '</h2>' +
          '<p>' + (isToday ? '会同时加入 ' + dateLabel + ' 的当日计划，并进入工作池。' : '创建一个项目 / 事项，之后可以安排到任意一天。') + '</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" aria-label="关闭">' + icon('x') + '</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div class="field"><label class="lbl" for="nt-title">工作项</label>' +
          '<input class="input" id="nt-title" name="title" placeholder="例如：完善 PKS 集群迁移演练方案" required>' +
        '</div>' +
        '<div class="field"><label class="lbl" for="nt-notes">进展 & 下一步</label>' +
          '<textarea class="textarea" id="nt-notes" name="notes" placeholder="进展：&#10;下一步："></textarea>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl">重要程度</label><div class="seg seg-wide">' +
            segRadio('importance', 'important', '重要', false) +
            segRadio('importance', 'normal', '不重要', true) +
          '</div></div>' +
          '<div class="field"><label class="lbl">紧急程度</label><div class="seg seg-wide">' +
            segRadio('urgency', 'urgent', '紧急', false) +
            segRadio('urgency', 'normal', '不紧急', true) +
          '</div></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl">优先级 <span class="hintline" id="prio-suggest">建议：低</span></label><div class="seg seg-wide">' +
            segRadio('priority', '1', '高', priority === 1) +
            segRadio('priority', '2', '中', priority === 2) +
            segRadio('priority', '3', '低', priority === 3) +
          '</div></div>' +
          '<div class="field"><label class="lbl" for="nt-status">状态</label>' +
            '<select class="select" id="nt-status" name="status">' +
              STATUS_ORDER.map(function (s) { return '<option value="' + s + '">' + STATUS[s].label + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label class="lbl" for="nt-plan">计划完成日期</label>' +
            '<input class="input" id="nt-plan" type="date" name="plannedEnd">' +
          '</div>' +
          '<div class="field"><label class="lbl" for="nt-monkey">负责人 / 猴子</label>' +
            '<input class="input" id="nt-monkey" name="monkey" placeholder="可选，例如：本人 / 运维组">' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<span class="muted">' + (isToday ? '创建后会出现在当前日期计划中' : '创建后可在工作池继续维护') + '</span>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary">' + (isToday ? '创建并加入' : '创建任务') + '</button>' +
      '</div>' +
    '</form>';

    openModal(html, {
      onMount: function (root) {
        var form = $('#new-task-form', root);
        var suggest = $('#prio-suggest', root);
        function syncPriority() {
          var importance = (form.querySelector('input[name="importance"]:checked') || {}).value || 'normal';
          var urgency = (form.querySelector('input[name="urgency"]:checked') || {}).value || 'normal';
          var value = suggestPriority(importance, urgency);
          if (!form.dataset.prioTouched) {
            var radio = form.querySelector('input[name="priority"][value="' + value + '"]');
            if (radio) radio.checked = true;
          }
          if (suggest) suggest.textContent = '建议：' + PRIORITY_LABEL[value];
        }
        form.addEventListener('change', function (e) {
          if (e.target.name === 'priority') form.dataset.prioTouched = '1';
          if (e.target.name === 'importance' || e.target.name === 'urgency') syncPriority();
        });
        syncPriority();
        setTimeout(function () {
          var title = $('#nt-title', root);
          if (title) title.focus();
        }, 30);
      }
    });
  }

  function submitNewTask(form) {
    var fd = new FormData(form);
    var title = String(fd.get('title') || '').trim();
    if (!title) { toast('请填写工作项'); return; }
    var task = {
      id: uid(),
      title: title,
      notes: String(fd.get('notes') || '').trim(),
      importance: fd.get('importance') === 'important' ? 'important' : 'normal',
      urgency: fd.get('urgency') === 'urgent' ? 'urgent' : 'normal',
      priority: Number(fd.get('priority')) || 3,
      status: fd.get('status') || 'todo',
      monkey: String(fd.get('monkey') || '').trim(),
      createdAt: newTaskMode === 'today' ? ui.date : todayStr(),
      plannedEnd: fd.get('plannedEnd') || '',
      actualStart: null,
      actualEnd: null,
      totalMinutes: 0
    };
    if (task.status === 'doing' || task.status === 'done' || task.status === 'closed') task.actualStart = nowStamp();
    if (task.status === 'done' || task.status === 'closed') task.actualEnd = nowStamp();
    Store.data.tasks.unshift(task);
    if (newTaskMode === 'today') {
      var day = Store.day(ui.date, true);
      if (!day.items.some(function (i) { return i.taskId === task.id; })) {
        day.items.push({ taskId: task.id, source: 'adhoc', minutes: 0, addedAt: nowStamp() });
      }
    }
    Store.save();
    closeModal();
    toast(newTaskMode === 'today' ? '已加入当日计划' : '任务已创建');
    render();
  }

  /* ------------------------------------------------------------------ *
   * 弹层：从工作池挑选
   * ------------------------------------------------------------------ */
  function openPoolPicker() {
    var date = ui.date;
    var existing = Store.tasksOfDay(date).map(function (e) { return e.task.id; });
    var candidates = Store.data.tasks.filter(function (t) {
      return isActive(t) && existing.indexOf(t.id) === -1;
    });
    var selected = {};
    var query = '';
    var quad = 'all';

    var html = '<form id="picker-form">' +
      '<div class="modal-head">' +
        '<div style="flex:1"><h2>从工作池添加到 ' + fmtShort(date) + '</h2>' +
          '<p>只显示未完成、且还没有安排在这一天的任务。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" aria-label="关闭">' + icon('x') + '</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div class="toolbar" style="margin-bottom:0">' +
          '<div class="search">' + icon('search') +
            '<input id="pick-search" type="search" placeholder="搜索工作池…">' +
          '</div>' +
          '<select id="pick-quad" class="select-compact">' +
            '<option value="all">全部象限</option>' +
            ['q1', 'q2', 'q3', 'q4'].map(function (q) { return '<option value="' + q + '">' + QUAD_INFO[q].label + '</option>'; }).join('') +
          '</select>' +
          '<span class="spacer"></span>' +
          '<span class="muted">共 ' + candidates.length + ' 项可加入</span>' +
        '</div>' +
        '<div class="pick-list" id="pick-list"></div>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<span class="count" id="pick-count">未选择</span>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary" id="pick-submit" disabled>加入当日计划</button>' +
      '</div>' +
    '</form>';

    openModal(html, {
      size: 'lg',
      onMount: function (root) {
        var listEl = $('#pick-list', root);

        function draw() {
          var list = candidates.filter(function (t) {
            if (quad !== 'all' && quadrantOf(t) !== quad) return false;
            if (query && (t.title + ' ' + t.notes).toLowerCase().indexOf(query) === -1) return false;
            return true;
          }).sort(function (a, b) { return a.priority - b.priority; });

          listEl.innerHTML = list.length ? list.map(function (t) {
            var checked = !!selected[t.id];
            return '<label class="pick-row' + (checked ? ' checked' : '') + '">' +
              '<input type="checkbox" value="' + t.id + '"' + (checked ? ' checked' : '') + '>' +
              '<div class="pick-main"><div class="pick-title">' + esc(t.title) + '</div>' +
                '<div class="pick-meta">' + quadTag(t) + prioTag(t) + statusChip(t.status) +
                  (t.notes ? '<span>' + esc(firstLine(t.notes)) + '</span>' : '') +
                '</div></div>' +
            '</label>';
          }).join('') : '<div class="pick-empty">没有符合条件的任务</div>';

          var count = $('#pick-count', root);
          var n = Object.keys(selected).length;
          if (count) count.textContent = n ? '已选择 ' + n + ' 项' : '未选择';
          var btn = $('#pick-submit', root);
          if (btn) btn.disabled = n === 0;
        }

        $('#pick-search', root).addEventListener('input', function (e) {
          query = e.target.value.trim().toLowerCase();
          draw();
        });
        $('#pick-quad', root).addEventListener('change', function (e) {
          quad = e.target.value;
          draw();
        });
        listEl.addEventListener('change', function (e) {
          if (!e.target.matches('input[type="checkbox"]')) return;
          var id = e.target.value;
          if (e.target.checked) selected[id] = true;
          else delete selected[id];
          e.target.closest('.pick-row').classList.toggle('checked', e.target.checked);
          draw();
        });
        $('#picker-form', root).addEventListener('submit', function (e) {
          e.preventDefault();
          var ids = Object.keys(selected);
          if (!ids.length) return;
          var added = 0;
          ids.forEach(function (id) {
            if (addTaskToDay(id, date, 'pool')) added += 1;
          });
          Store.save();
          closeModal();
          toast('已加入 ' + added + ' 项到 ' + fmtShort(date));
          render();
        });

        draw();
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 弹层：日终复盘
   * ------------------------------------------------------------------ */
  function openEndDay() {
    var date = ui.date;
    var next = addDaysStr(date, 1);
    var unfinished = Store.tasksOfDay(date).filter(function (e) { return !isDone(e.task); });

    if (!unfinished.length) {
      toast('这一天的计划已经全部完成，不用结转');
      return;
    }

    var rows = unfinished.map(function (e) {
      var t = e.task;
      return '<div class="endday-row">' +
        '<div class="endday-main"><div class="task-title">' + esc(t.title) + '</div>' +
          '<div class="task-meta">' + statusChip(t.status) + quadTag(t) + prioTag(t) + '</div>' +
        '</div>' +
        '<select class="select-compact" name="plan_' + t.id + '">' +
          '<option value="carry" selected>顺延到 ' + fmtShort(next) + '</option>' +
          '<option value="keep">留在本日</option>' +
          '<option value="drop">退回工作池</option>' +
        '</select>' +
      '</div>';
    }).join('');

    var html = '<form id="endday-form">' +
      '<div class="modal-head">' +
        '<div style="flex:1"><h2>日终复盘 · ' + fmtShort(date) + '</h2>' +
          '<p>还有 ' + unfinished.length + ' 项没完成。确认每一项的去向，然后收工。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal" aria-label="关闭">' + icon('x') + '</button>' +
      '</div>' +
      '<div class="modal-body"><div class="endday-list">' + rows + '</div>' +
        '<p class="muted" style="font-size:11.5px;margin:12px 0 0">「顺延」会把事项移动到 ' + fmtShort(next) + ' 的当日计划；「退回工作池」只从当日计划移除，事项仍在工作池。状态和耗时都会保留。</p>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<span class="muted">共 ' + unfinished.length + ' 项</span>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="submit" class="btn btn-primary">确认结转</button>' +
      '</div>' +
    '</form>';

    openModal(html, {
      size: 'lg',
      onMount: function (root) {
        $('#endday-form', root).addEventListener('submit', function (e) {
          e.preventDefault();
          var form = e.target;
          var fd = new FormData(form);
          var carried = 0, dropped = 0, kept = 0;
          unfinished.forEach(function (e) {
            var t = e.task;
            var choice = fd.get('plan_' + t.id);
            if (choice === 'carry') {
              if (addTaskToDay(t.id, next, e.item.source)) carried += 1;
              removeFromDay(t.id, date);
            } else if (choice === 'drop') {
              removeFromDay(t.id, date);
              dropped += 1;
            } else {
              kept += 1;
            }
          });
          Store.save();
          closeModal();
          if (currentRoute() === 'today') {
            ui.date = next;
            render();
          } else {
            location.hash = '#/today';
            ui.date = next;
          }
          var parts = [];
          if (carried) parts.push(carried + ' 项顺延');
          if (dropped) parts.push(dropped + ' 项退回工作池');
          if (kept) parts.push(kept + ' 项保留');
          toast('已结转：' + parts.join('，'));
        });
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 抽屉：任务详情
   * ------------------------------------------------------------------ */
  function openTaskDrawer(id) {
    var t = Store.task(id);
    if (!t) return;
    ui.drawerId = id;
    var date = ui.date;
    var inDay = Store.tasksOfDay(date).some(function (e) { return e.task.id === id; });
    var todayIn = Store.tasksOfDay(todayStr()).some(function (e) { return e.task.id === id; });
    var dayItem = null;
    var targetDate = inDay ? date : (todayIn ? todayStr() : null);
    if (targetDate) {
      Store.tasksOfDay(targetDate).forEach(function (e) { if (e.task.id === id) dayItem = e.item; });
    }
    var history = Object.keys(Store.data.days).filter(function (d) {
      return Store.data.days[d].items.some(function (i) { return i.taskId === id; });
    }).sort().slice(-8);

    var quickLog = '';
    if (dayItem) {
      quickLog = '<div class="quick-log">' +
        '<button type="button" class="btn btn-sm" data-action="drawer-log" data-mins="15">+15m</button>' +
        '<button type="button" class="btn btn-sm" data-action="drawer-log" data-mins="30">+30m</button>' +
        '<button type="button" class="btn btn-sm" data-action="drawer-log" data-mins="60">+1h</button>' +
      '</div>';
    } else {
      quickLog = '<p class="hintline">加入某一天的当日计划后，就可以记录耗时。</p>';
    }

    var html =
      '<div class="drawer-overlay" data-action="close-drawer"></div>' +
      '<aside class="drawer" role="dialog" aria-modal="true" aria-label="任务详情">' +
        '<form id="task-detail-form" autocomplete="off">' +
          '<div class="drawer-head">' +
            '<div class="dh-body">' +
              '<div class="dh-eyebrow">工作池任务 · 创建于 ' + t.createdAt + '</div>' +
              '<h2>' + esc(t.title) + '</h2>' +
            '</div>' +
            '<button type="button" class="btn btn-icon btn-ghost" data-action="close-drawer" aria-label="关闭">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="drawer-body">' +
            '<div class="field"><label class="lbl" for="dt-title">工作项</label>' +
              '<input class="input" id="dt-title" name="title" value="' + esc(t.title) + '" required>' +
            '</div>' +
            '<div class="field"><label class="lbl" for="dt-notes">进展 & 下一步</label>' +
              '<textarea class="textarea" id="dt-notes" name="notes" style="min-height:130px">' + esc(t.notes) + '</textarea>' +
            '</div>' +
            '<div class="field-row">' +
              '<div class="field"><label class="lbl">重要程度</label><div class="seg seg-wide">' +
                segRadio('importance', 'important', '重要', t.importance === 'important') +
                segRadio('importance', 'normal', '不重要', t.importance !== 'important') +
              '</div></div>' +
              '<div class="field"><label class="lbl">紧急程度</label><div class="seg seg-wide">' +
                segRadio('urgency', 'urgent', '紧急', t.urgency === 'urgent') +
                segRadio('urgency', 'normal', '不紧急', t.urgency !== 'urgent') +
              '</div></div>' +
            '</div>' +
            '<div class="field-row">' +
              '<div class="field"><label class="lbl">优先级</label><div class="seg seg-wide">' +
                segRadio('priority', '1', '高', t.priority === 1) +
                segRadio('priority', '2', '中', t.priority === 2) +
                segRadio('priority', '3', '低', t.priority === 3) +
              '</div></div>' +
              '<div class="field"><label class="lbl" for="dt-status">状态</label>' +
                '<select class="select" id="dt-status" name="status">' +
                  STATUS_ORDER.map(function (s) { return '<option value="' + s + '"' + (s === t.status ? ' selected' : '') + '>' + STATUS[s].label + '</option>'; }).join('') +
                '</select>' +
              '</div>' +
            '</div>' +
            '<div class="field-row">' +
              '<div class="field"><label class="lbl" for="dt-plan">计划完成日期</label>' +
                '<input class="input" id="dt-plan" type="date" name="plannedEnd" value="' + (t.plannedEnd || '') + '">' +
              '</div>' +
              '<div class="field"><label class="lbl" for="dt-monkey">负责人 / 猴子</label>' +
                '<input class="input" id="dt-monkey" name="monkey" value="' + esc(t.monkey || '') + '" placeholder="可选">' +
              '</div>' +
            '</div>' +
            '<div class="drawer-meta">' +
              '<div class="kv"><span class="k">累计耗时</span><span class="v">' + (minutesText(t.totalMinutes) || '0 分钟') + '</span></div>' +
              '<div class="kv"><span class="k">实际开始</span><span class="v">' + (t.actualStart || '—') + '</span></div>' +
              '<div class="kv"><span class="k">实际完成</span><span class="v">' + (t.actualEnd || '—') + '</span></div>' +
              '<div class="kv"><span class="k">出现日期</span><span class="v">' + (history.length ? history.map(fmtShort).join('、') : '—') + '</span></div>' +
              (dayItem ? '<div class="kv"><span class="k">当日耗时</span><span class="v">' + (minutesText(dayItem.minutes) || '0 分钟') + '</span></div>' : '') +
            '</div>' +
            quickLog +
          '</div>' +
          '<div class="drawer-foot">' +
            (isDone(t)
              ? '<button type="button" class="btn btn-ghost" data-action="drawer-reopen">重新打开</button>'
              : '<button type="button" class="btn btn-ghost btn-danger" data-action="drawer-close-task">关闭任务</button>') +
            (inDay
              ? '<button type="button" class="btn" data-action="drawer-remove-day">移出 ' + fmtShort(date) + '</button>'
              : '<button type="button" class="btn" data-action="drawer-add-day">加入 ' + fmtShort(date) + '</button>') +
            (!isDone(t) ? '<button type="button" class="btn" data-action="drawer-complete">' + icon('check') + ' 标记完成</button>' : '') +
            '<span class="spacer"></span>' +
            '<button type="submit" class="btn btn-primary">保存</button>' +
          '</div>' +
        '</form>' +
      '</aside>';

    document.getElementById('drawer-root').innerHTML = html;
    var form = $('#task-detail-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        saveTaskForm(form);
      });
    }
  }

  function refreshDrawer() {
    if (ui.drawerId) openTaskDrawer(ui.drawerId);
  }

  function saveTaskForm(form) {
    var t = Store.task(ui.drawerId);
    if (!t) return;
    var fd = new FormData(form);
    var title = String(fd.get('title') || '').trim();
    if (!title) { toast('工作项不能为空'); return; }
    t.title = title;
    t.notes = String(fd.get('notes') || '').trim();
    t.importance = fd.get('importance') === 'important' ? 'important' : 'normal';
    t.urgency = fd.get('urgency') === 'urgent' ? 'urgent' : 'normal';
    t.priority = Number(fd.get('priority')) || 3;
    t.plannedEnd = fd.get('plannedEnd') || '';
    t.monkey = String(fd.get('monkey') || '').trim();
    var status = fd.get('status');
    if (status !== t.status) setStatus(t, status);
    Store.save();
    closeDrawer();
    toast('已保存');
    render();
  }

  /* ------------------------------------------------------------------ *
   * 耗时 popover
   * ------------------------------------------------------------------ */
  function openTimePopover(anchor, taskId, date) {
    closePopover();
    var t = Store.task(taskId);
    if (!t) return;
    var item = null;
    Store.tasksOfDay(date).forEach(function (e) { if (e.task.id === taskId) item = e.item; });
    if (!item) { toast('请先把任务加入当日计划'); return; }

    var el = document.createElement('div');
    el.className = 'popover';
    el.setAttribute('data-popover', '1');
    el.innerHTML = '<h4>记录耗时 · ' + fmtShort(date) + '</h4>' +
      '<div class="pop-actions">' +
        '<button type="button" class="btn btn-sm" data-mins="15">+15m</button>' +
        '<button type="button" class="btn btn-sm" data-mins="30">+30m</button>' +
        '<button type="button" class="btn btn-sm" data-mins="60">+1h</button>' +
      '</div>' +
      '<div class="pop-custom">' +
        '<input class="input" type="number" min="1" max="600" step="5" placeholder="自定义分钟">' +
        '<button type="button" class="btn btn-sm btn-primary" data-custom="1">记录</button>' +
      '</div>' +
      '<div class="pop-note">当前累计 ' + (minutesText(t.totalMinutes) || '0 分钟') + ' · 今日 ' + (minutesText(item.minutes) || '0 分钟') + '</div>';
    document.body.appendChild(el);

    var rect = anchor.getBoundingClientRect();
    var width = 224;
    var height = 168;
    var left = Math.min(Math.max(12, rect.left), window.innerWidth - width - 12);
    var top = rect.bottom + 6;
    if (top + height > window.innerHeight - 12) top = Math.max(12, rect.top - height - 6);
    el.style.left = left + 'px';
    el.style.top = top + 'px';

    function apply(mins) {
      var num = Math.round(Number(mins));
      if (!num || num < 1) return;
      if (!logMinutes(taskId, date, num)) { toast('记录失败，请刷新后重试'); return; }
      Store.save();
      closePopover();
      toast('已记录 ' + (minutesText(num) || num + 'm') + ' 耗时');
      if (ui.drawerId === taskId) refreshDrawer();
      render();
    }

    el.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-mins]');
      if (btn) { apply(btn.dataset.mins); return; }
      var custom = e.target.closest('[data-custom]');
      if (custom) {
        var input = el.querySelector('input');
        apply(input.value);
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 事件
   * ------------------------------------------------------------------ */
  function confirmReset() {
    openModal(
      '<div class="modal-head"><div style="flex:1"><h2>重置示例数据？</h2><p>会清空当前所有修改，恢复到初始演示数据。</p></div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-action="close-modal">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><p class="muted" style="margin:0;font-size:12.5px">这个操作只影响浏览器里的演示数据，不涉及其他文件。</p></div>' +
      '<div class="modal-foot"><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>' +
        '<button type="button" class="btn btn-danger" data-action="confirm-reset">确认重置</button>' +
      '</div>'
    );
  }

  function copyQuestions() {
    var text = questionsText();
    function done() { toast('待确认清单已复制，可直接粘贴回复'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败，可手动选择文字'); }
      ta.remove();
    }
  }

  function onDocClick(e) {
    var el = e.target.closest('[data-action]');
    if (!el) {
      if (!e.target.closest('[data-popover]')) closePopover();
      return;
    }
    var action = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');

    switch (action) {
      case 'close-modal': closeModal(); break;
      case 'close-drawer': closeDrawer(); break;
      case 'shift-day':
        ui.date = addDaysStr(ui.date, Number(el.getAttribute('data-delta')) || 0);
        render();
        break;
      case 'go-today':
        ui.date = todayStr();
        if (currentRoute() !== 'today') location.hash = '#/today';
        else render();
        break;
      case 'new-task': openNewTask('pool'); break;
      case 'pool-tab':
        ui.poolTab = el.getAttribute('data-tab') || 'all';
        render();
        break;
      case 'new-adhoc': openNewTask('today'); break;
      case 'pick-pool': openPoolPicker(); break;
      case 'open-task': openTaskDrawer(id); break;
      case 'open-pool-quad':
        ui.poolQuad = el.getAttribute('data-quad');
        ui.poolTab = 'all';
        if (currentRoute() !== 'pool') location.hash = '#/pool';
        else render();
        break;
      case 'complete-task': {
        var t = Store.task(id);
        if (t) { setStatus(t, 'done'); Store.save(); toast('已完成'); render(); }
        break;
      }
      case 'reopen-task': {
        var r = Store.task(id);
        if (r) { setStatus(r, r.actualStart ? 'doing' : 'todo'); Store.save(); toast('已重新打开'); render(); }
        break;
      }
      case 'add-to-day': {
        if (addTaskToDay(id, todayStr(), 'pool')) {
          Store.save();
          toast('已加入今日计划');
        } else {
          toast('已经在今日计划中了');
        }
        render();
        break;
      }
      case 'remove-from-day': {
        removeFromDay(id, el.getAttribute('data-date') || ui.date);
        Store.save();
        toast('已移出当日计划');
        render();
        break;
      }
      case 'log-time': {
        openTimePopover(el, id, el.getAttribute('data-date') || ui.date);
        break;
      }
      case 'end-day': openEndDay(); break;
      case 'dismiss-hint':
        ui.hintClosed = true;
        render();
        break;
      case 'reset-demo': confirmReset(); break;
      case 'confirm-reset':
        Store.reset();
        closeModal();
        ui.date = todayStr();
        ui.poolTab = 'all';
        ui.poolQuad = 'all';
        ui.poolPrio = 'all';
        ui.poolQuery = '';
        ui.hintClosed = false;
        render();
        toast('示例数据已重置');
        break;
      case 'copy-questions': copyQuestions(); break;
      case 'drawer-add-day':
        if (addTaskToDay(ui.drawerId, ui.date, 'pool')) {
          Store.save();
          toast('已加入 ' + fmtShort(ui.date));
          refreshDrawer();
          render();
        } else {
          toast('已经在当日计划中了');
        }
        break;
      case 'drawer-remove-day':
        removeFromDay(ui.drawerId, ui.date);
        Store.save();
        toast('已移出当日计划');
        refreshDrawer();
        render();
        break;
      case 'drawer-complete': {
        var d = Store.task(ui.drawerId);
        if (d) {
          setStatus(d, 'done');
          Store.save();
          closeDrawer();
          toast('已完成');
          render();
        }
        break;
      }
      case 'drawer-close-task': {
        var c = Store.task(ui.drawerId);
        if (c) {
          setStatus(c, 'closed');
          Store.save();
          closeDrawer();
          toast('任务已关闭');
          render();
        }
        break;
      }
      case 'drawer-reopen': {
        var rp = Store.task(ui.drawerId);
        if (rp) {
          setStatus(rp, rp.actualStart ? 'doing' : 'todo');
          Store.save();
          toast('已重新打开');
          refreshDrawer();
          render();
        }
        break;
      }
      case 'drawer-log': {
        var dl = Store.task(ui.drawerId);
        if (!dl) break;
        var date = Store.tasksOfDay(ui.date).some(function (x) { return x.task.id === dl.id; }) ? ui.date : todayStr();
        logMinutes(dl.id, date, Number(el.getAttribute('data-mins')) || 15);
        Store.save();
        toast('已记录 ' + minutesText(Number(el.getAttribute('data-mins')) || 15));
        refreshDrawer();
        render();
        break;
      }
      default: break;
    }
  }

  function onDocChange(e) {
    var el = e.target;
    if (el.matches('select[data-action="set-status"]')) {
      var t = Store.task(el.dataset.id);
      if (t) {
        setStatus(t, el.value);
        Store.save();
        toast('状态已更新为「' + STATUS[t.status].label + '」');
        render();
      }
      return;
    }
    if (el.id === 'pool-quad') { ui.poolQuad = el.value; render(); return; }
    if (el.id === 'pool-prio') { ui.poolPrio = el.value; render(); return; }
  }

  function onDocInput(e) {
    if (e.target.id === 'pool-search') {
      ui.poolQuery = e.target.value;
      refreshPoolRows();
    }
  }

  function onDocSubmit(e) {
    if (e.target.id === 'new-task-form') {
      e.preventDefault();
      submitNewTask(e.target);
    } else if (e.target.id === 'task-detail-form') {
      e.preventDefault();
      saveTaskForm(e.target);
    }
  }

  function onKeydown(e) {
    if (e.key === 'Escape') {
      if ($$('[data-popover]').length) { closePopover(); return; }
      if (modalRoot.innerHTML) { closeModal(); return; }
      if (ui.drawerId) { closeDrawer(); return; }
    }
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      openNewTask(currentRoute() === 'today' ? 'today' : 'pool');
    }
    if (e.key === '/' && currentRoute() === 'pool') {
      e.preventDefault();
      var search = $('#pool-search');
      if (search) search.focus();
    }
  }

  /* ------------------------------------------------------------------ *
   * 启动
   * ------------------------------------------------------------------ */
  function init() {
    Store.load();
    if (!location.hash) history.replaceState(null, '', '#/today');
    $$('[data-icon]').forEach(function (el) { el.innerHTML = icon(el.getAttribute('data-icon')); });
    var resetBtn = document.getElementById('btn-reset');
    if (resetBtn) resetBtn.addEventListener('click', confirmReset);

    window.addEventListener('hashchange', function () {
      closePopover();
      closeModal();
      closeDrawer();
      render();
    });
    document.addEventListener('click', onDocClick);
    document.addEventListener('change', onDocChange);
    document.addEventListener('input', onDocInput);
    document.addEventListener('submit', onDocSubmit);
    document.addEventListener('keydown', onKeydown);

    render();
  }

  init();
})();
