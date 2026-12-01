import './security-logs.css';
import { request } from './api.js';
import { escapeHtml as h } from './views.js';

const sourceLabels = { 'api/v1': '小程序接口', 'admin-api': 'Web 管理接口' };
const scopeLabels = { admin: '后台账号', wechat: '微信账号', anonymous: '未识别账号' };
const actionLabels = {
  enrollmentSubmit: '提交登记', enrollmentConfirm: '确认登记', resolveEnrollmentRequest: '处理登记审核',
  selectOrganization: '切换机构', addAssignment: '上传作业', updateAssignment: '修改作业',
  withdrawAssignment: '撤回作业', saveFeedback: '保存完成反馈', publishPost: '发布托管动态',
  updatePost: '修改托管动态', deletePost: '删除托管动态', saveWeeklyMenu: '保存每周菜谱',
  getStudent: '查看学生资料', getDay: '查看当天作业', listAssignmentDates: '查看作业日期', listStudentParents: '查看绑定家长',
};
const statusOptions = [
  ['2xx', '2xx 成功'], ['3xx', '3xx 重定向'], ['4xx', '4xx 请求错误'], ['5xx', '5xx 服务错误'],
  [401, '401 需要登录'], [403, '403 权限不足'], [404, '404 资源不存在'], [429, '429 请求受限'],
  [499, '499 客户端断开'], [500, '500 服务出错'], [503, '503 服务不可用'],
];
const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short' });
const timeFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium', hourCycle: 'h23',
});
const today = () => dateFormat.format(new Date());
const offsetDate = (date, days) => new Date(Date.parse(date + 'T00:00:00Z') + days * 86_400_000).toISOString().slice(0, 10);
const actionName = entry => actionLabels[entry.action] || entry.action || '—';
const scopeName = entry => scopeLabels[entry.account?.scope || 'anonymous'];
const displayTime = value => {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? timeFormat.format(date) : '—';
};

function selectField(name, label, choices) {
  const options = Array.isArray(choices) ? choices : Object.entries(choices);
  return `<label class="field"><span>${label}</span><select name="${name}"><option value="">全部</option>
    ${options.map(([value, text]) => `<option value="${h(value)}">${h(text)}</option>`).join('')}
  </select></label>`;
}

function workspace() {
  return `<section class="records audit-panel" aria-label="审计日志查询">
    <header class="records-top audit-header">
      <div><h1>日志查询</h1><p>小程序与 Web 管理接口审计日志 · 北京时间</p></div>
      <div class="audit-toolbar">
        <label class="audit-auto"><input type="checkbox" name="auto" checked> 自动刷新</label>
        <button type="button" class="button button-outline" data-audit="refresh">立即刷新</button>
      </div>
    </header>
    <form class="audit-filters" aria-label="日志筛选">
      <div class="audit-presets" role="group" aria-label="快捷日期">
        <button type="button" data-audit="range" data-days="1" aria-pressed="true">今天</button>
        <button type="button" data-audit="range" data-days="7" aria-pressed="false">近 7 天</button>
        <button type="button" data-audit="range" data-days="30" aria-pressed="false">近 30 天</button>
      </div>
      <label class="field"><span>开始日期</span><input type="date" name="from" required></label>
      <label class="field"><span>结束日期</span><input type="date" name="to" required></label>
      ${selectField('service', '请求来源', sourceLabels)}
      ${selectField('status', 'HTTP 状态', statusOptions)}
      ${selectField('action', '业务操作', actionLabels)}
      ${selectField('method', '请求方法', { GET: 'GET', POST: 'POST', PUT: 'PUT', PATCH: 'PATCH', DELETE: 'DELETE', HEAD: 'HEAD', OPTIONS: 'OPTIONS' })}
      ${selectField('scope', '账号类型', scopeLabels)}
      <label class="field audit-keyword"><span>关键词</span><input type="search" name="keyword" maxlength="100" placeholder="接口路径、IP 或账号代号"></label>
      <button type="reset" class="button button-outline">重置</button>
    </form>
    <div class="audit-information">
      <span data-audit-time>等待查询</span>
      <span data-audit-mode></span>
    </div>
    <p class="form-error audit-error" role="alert" hidden></p>
    <div class="audit-result" aria-busy="false"></div>
    <footer class="table-footer list-pagination audit-footer">
      <span data-audit-page aria-live="polite"></span>
      <div class="pagination-controls">
        <button type="button" class="button button-outline" data-audit="previous" disabled>上一页</button>
        <button type="button" class="button button-outline" data-audit="next" disabled>下一页</button>
      </div>
    </footer>
    <dialog class="audit-dialog" aria-labelledby="audit-detail-title">
      <header class="records-top">
        <h2 id="audit-detail-title">日志详情</h2>
        <button type="button" class="button button-outline" data-audit="close">关闭</button>
      </header>
      <div class="audit-subjects"></div>
      <section class="audit-parameters" aria-label="请求与响应"></section>
      <dl class="audit-detail"></dl>
    </dialog>
  </section>`;
}

function renderRows(items) {
  if (!items.length) return '<div class="audit-empty">当前范围内暂无匹配日志。</div>';
  return `<div class="table-wrap audit-table-wrap" tabindex="0" role="region" aria-label="日志结果">
    <table class="records-table audit-table">
      <thead><tr><th scope="col">时间</th><th scope="col">来源与接口</th><th scope="col">状态</th><th scope="col">来源 IP</th><th scope="col">关联信息</th><th scope="col">详情</th></tr></thead>
      <tbody>
      ${items.map((entry, index) => `<tr>
        <td data-label="时间"><time datetime="${h(entry.at)}">${h(displayTime(entry.at))}</time></td>
        <td data-label="来源与接口"><div><strong>${h(sourceLabels[entry.service])}</strong><small><code>${h(entry.method)} ${h(entry.route || '—')}</code></small>
          ${entry.action ? `<small>${h(actionName(entry))}</small>` : ''}</div></td>
        <td data-label="状态"><span class="status ${entry.status >= 400 ? 'status-inactive' : ''}"><i aria-hidden="true"></i>${h(entry.status)}</span></td>
        <td data-label="来源 IP"><code>${h(entry.sourceIp || '—')}</code></td>
        <td data-label="关联信息"><div class="audit-associations">${listAssociations(entry)}</div></td>
        <td data-label="详情"><button type="button" class="text-button" data-audit="detail" data-index="${index}">查看</button></td>
      </tr>`).join('')}
      </tbody>
    </table></div>`;
}

function detailFields(entry) {
  return [
    ['时间（北京时间）', displayTime(entry.at)],
    ['请求来源', sourceLabels[entry.service]],
    ['请求方法', entry.method],
    ['接口模板', entry.route],
    ['业务操作', actionName(entry)],
    ['HTTP 状态', entry.status],
    ['账号类型', scopeName(entry)],
    ['账号代号', entry.account?.reference],
    ['来源 IP', entry.sourceIp],
    ['客户端源端口', entry.sourcePort],
    ['目标域名', entry.targetHost],
    ['目标 IP', entry.targetAddress],
    ['目标端口', entry.targetPort],
  ].map(([label, value]) => `<div><dt>${label}</dt><dd>${h(value ?? '—')}</dd></div>`).join('');
}

function parameterDetails(entry) {
  return [
    ['请求入参', entry.requestSummary, '此条日志未记录入参摘要。'],
    ['响应出参', entry.responseSummary, '此条日志未记录出参摘要。'],
  ].map(([label, value, empty]) => `<details>
    <summary>${label}</summary>
    ${value ? `<pre><code>${h(JSON.stringify(value, null, 2))}</code></pre>` : `<p>${empty}</p>`}
  </details>`).join('');
}

function bindingRow(binding) {
  switch (binding.role) {
    case 'platform': return `<li><strong>平台账号</strong><span>${h(binding.name)}</span></li>`;
    case 'institution': {
      const organizations = binding.organizations.map(item => item.organizationName || item.organizationId).join('、');
      return `<li><strong>机构管理员${binding.active === false ? '（已停用）' : ''}</strong><span>${h(binding.name)}</span>
        <small>${h(organizations || '暂无授权机构')}</small></li>`;
    }
    case 'teacher': return `<li><strong>教师</strong><span>${h(binding.name || '未填写姓名')}</span>
      <small>${h(binding.organizationName || binding.organizationId)}</small></li>`;
    case 'parent': return `<li><strong>家长</strong><span>绑定学生 ${h(binding.studentName || binding.studentId)}</span>
      <small>${h(binding.organizationName || binding.organizationId)}</small></li>`;
    default: return '';
  }
}

function listAssociations(entry) {
  if (!entry.bindings?.length) return `<span>${entry.account ? '暂无当前关联' : '未识别账号'}</span>`;
  const remaining = entry.bindingCount - entry.bindings.length;
  return `<ul>${entry.bindings.map(bindingRow).join('')}</ul>${remaining > 0 ? `<small>另有 ${h(remaining)} 项</small>` : ''}`;
}

function subjectView(entry, result, message = '') {
  const subject = result?.subject || entry.subject;
  const identity = !entry.account ? '该请求未识别账号。' : (message || '暂无可匹配的当前关联。');
  return `<section class="audit-subject" aria-label="本次操作对象">
      <h3>本次操作对象</h3>
      ${subject ? `<ul><li><strong>机构</strong><span>${h(subject.organizationName || subject.organizationId)}</span></li>
        ${subject.studentId ? `<li><strong>学生</strong><span>${h(subject.studentName || subject.studentId)}</span></li>` : ''}</ul>`
        : '<p>此条日志未记录具体机构或学生。</p>'}
    </section>
    <section class="audit-subject" aria-label="账号当前关联">
      <h3>账号当前关联</h3>
      ${result?.bindings?.length ? `<ul>${result.bindings.map(bindingRow).join('')}</ul>` : `<p aria-live="polite">${h(identity)}</p>`}
    </section>`;
}

export function createSecurityLogsWorkspace({ root, handleUnauthorized }) {
  root.classList.add('audit-workspace');
  root.hidden = true;
  let scope;
  let pollTimer;
  let filterTimer;

  function stopSchedule() {
    clearTimeout(pollTimer);
  }

  function isFollowing(current) {
    return current.auto.checked && current.page === 0 && current.form.elements.to.value === today();
  }

  function schedule(current) {
    stopSchedule();
    if (scope !== current) return;
    if (!document.hidden && current.auto.checked && !current.page && current.presetDays
      && current.form.elements.to.value !== today() && !current.request) {
      setRange(current, current.presetDays);
      startOver(current);
      return;
    }
    const following = isFollowing(current);
    current.mode.textContent = !current.auto.checked ? '自动刷新已关闭'
      : following ? (current.failed ? '连接异常，稍后重试' : '每 5 秒自动刷新')
        : '查看最新页时自动刷新';
    if (!following || document.hidden) return;
    pollTimer = setTimeout(() => {
      if (current.dialog.open || current.result.contains(document.activeElement)) return schedule(current);
      void load(current, true);
    }, current.failed ? 15000 : 5000);
  }

  function showError(current, message) {
    current.error.hidden = !message;
    current.error.textContent = message;
  }

  function updateFooter(current) {
    current.previous.disabled = current.page < 1;
    current.next.disabled = !current.nextCursor;
    const summary = '第 ' + (current.page + 1) + ' 页 · 本页 ' + current.items.length + ' 条';
    const description = current.scanLimited ? summary + ' · 可继续翻页查找更早记录' : summary;
    if (current.pageLabel.textContent !== description) current.pageLabel.textContent = description;
  }

  async function load(current, polling = false, page = current.page) {
    stopSchedule();
    if (scope !== current || (polling && current.request)) return;
    const params = new URLSearchParams(new FormData(current.form));
    const from = params.get('from'), to = params.get('to');
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
    current.request?.abort();
    current.request = null;
    if (!from || !to || days < 1 || days > 190) {
      current.result.setAttribute('aria-busy', 'false');
      current.mode.textContent = '请选择有效日期后刷新';
      showError(current, '请选择有效且不超过 190 天的日期范围。');
      return;
    }
    const controller = new AbortController();
    current.request = controller;
    const cursor = current.cursors[page];
    if (cursor) params.set('cursor', cursor);
    if (polling) params.set('live', '1');
    if (!polling) {
      showError(current, '');
      current.result.setAttribute('aria-busy', 'true');
      if (!current.items.length) current.result.innerHTML = '<div class="audit-empty">正在读取日志…</div>';
    }
    const isCurrent = () => scope === current && current.request === controller;
    try {
      const data = await request('/security-logs?' + params, { signal: controller.signal });
      if (!isCurrent()) return;
      if (!Array.isArray(data?.items)) throw new Error('日志列表格式异常，请重试。');
      current.failed = false;
      current.page = page;
      showError(current, '');
      const rows = renderRows(data.items);
      if (rows !== current.rows || !polling) current.result.innerHTML = rows;
      current.rows = rows;
      current.items = data.items;
      current.nextCursor = data.nextCursor;
      current.scanLimited = data.scanLimited;
      current.time.textContent = '更新于 ' + displayTime(data.updatedAt);
    } catch (error) {
      if (!isCurrent() || handleUnauthorized(error)) return;
      current.failed = true;
      if (error.status === 403) {
        current.auto.checked = false;
        current.items = [];
        current.nextCursor = null;
      }
      showError(current, error.message || '无法读取日志，请重试。');
      if (!current.items.length) current.result.innerHTML = '<div class="audit-empty">日志读取失败。</div>';
    } finally {
      if (isCurrent()) {
        current.request = null;
        current.result.setAttribute('aria-busy', 'false');
        updateFooter(current);
        schedule(current);
      }
    }
  }

  async function openDetail(current, entry) {
    if (!entry) return;
    current.detailRequest?.abort();
    const targets = current.dialog.querySelector('.audit-subjects');
    const hasDetails = entry.account || entry.subject;
    targets.innerHTML = subjectView(entry, null, hasDetails ? '正在查询关联资料…' : '');
    current.dialog.querySelector('.audit-parameters').innerHTML = parameterDetails(entry);
    current.dialog.querySelector('.audit-detail').innerHTML = detailFields(entry);
    current.dialog.showModal();
    if (!hasDetails) return;
    const params = new URLSearchParams({ ...entry.account });
    if (entry.subject) {
      params.set('organizationId', entry.subject.organizationId);
      if (entry.subject.studentId) params.set('studentId', entry.subject.studentId);
    }
    const controller = new AbortController();
    current.detailRequest = controller;
    try {
      const result = await request('/security-logs/subjects?' + params, { signal: controller.signal });
      if (scope === current && !controller.signal.aborted) targets.innerHTML = subjectView(entry, result);
    } catch (error) {
      if (scope === current && !controller.signal.aborted && !handleUnauthorized(error)) {
        targets.innerHTML = subjectView(entry, null, error.message || '关联资料读取失败。');
      }
    }
  }

  function setRange(current, days) {
    current.presetDays = days;
    const { from, to } = current.form.elements;
    to.value = today();
    from.value = offsetDate(to.value, 1 - days);
    for (const button of current.form.querySelectorAll('[data-days]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.days) === days));
    }
  }

  function startOver(current, delay = 0) {
    stopSchedule();
    clearTimeout(filterTimer);
    current.request?.abort();
    current.request = null;
    current.page = 0;
    current.cursors = [null];
    current.nextCursor = null;
    current.items = [];
    current.rows = '';
    current.scanLimited = false;
    current.time.textContent = '等待查询';
    current.result.replaceChildren();
    updateFooter(current);
    if (delay) filterTimer = setTimeout(() => { void load(current); }, delay);
    else void load(current);
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-audit]');
    const current = scope;
    if (!button || !current) return;
    if (button.dataset.audit === 'refresh') {
      clearTimeout(filterTimer);
      void load(current);
    } else if (button.dataset.audit === 'range') {
      setRange(current, Number(button.dataset.days));
      startOver(current);
    } else if (button.dataset.audit === 'detail') {
      void openDetail(current, current.items[Number(button.dataset.index)]);
    } else if (button.dataset.audit === 'close') {
      current.dialog.close();
    } else if (!current.request && button.dataset.audit === 'next' && current.nextCursor) {
      const next = current.page + 1;
      current.cursors[next] = current.nextCursor;
      void load(current, false, next);
    } else if (!current.request && button.dataset.audit === 'previous' && current.page > 0) {
      void load(current, false, current.page - 1);
    }
  });

  root.addEventListener('input', event => {
    if (scope && event.target.name === 'keyword') startOver(scope, 300);
  });
  root.addEventListener('change', event => {
    if (!scope || event.target.name === 'keyword') return;
    if (event.target === scope.auto) {
      schedule(scope);
      return;
    }
    if (event.target.type === 'date') {
      scope.presetDays = 0;
      for (const button of scope.form.querySelectorAll('[data-days]')) button.setAttribute('aria-pressed', 'false');
    }
    startOver(scope);
  });
  root.addEventListener('reset', event => {
    if (!scope) return;
    event.preventDefault();
    for (const input of scope.form.elements) {
      if (input.name) input.value = '';
    }
    setRange(scope, 1);
    startOver(scope);
  });
  root.addEventListener('submit', event => {
    event.preventDefault();
    if (scope) startOver(scope);
  });
  document.addEventListener('visibilitychange', () => {
    if (scope) schedule(scope);
  });

  return {
    async show() {
      if (scope) return;
      root.hidden = false;
      root.innerHTML = workspace();
      scope = {
        form: root.querySelector('form'), auto: root.querySelector('[name="auto"]'),
        result: root.querySelector('.audit-result'), page: 0, cursors: [null], items: [],
        error: root.querySelector('.audit-error'), time: root.querySelector('[data-audit-time]'),
        mode: root.querySelector('[data-audit-mode]'), dialog: root.querySelector('dialog'),
        pageLabel: root.querySelector('[data-audit-page]'), previous: root.querySelector('[data-audit="previous"]'),
        next: root.querySelector('[data-audit="next"]'),
      };
      const current = scope;
      current.dialog.addEventListener('close', () => {
        if (current.dialog.open) return;
        current.detailRequest?.abort();
        current.dialog.querySelector('.audit-subjects').replaceChildren();
      });
      setRange(scope, 1);
      await load(scope);
    },
    hide() {
      clearTimeout(filterTimer);
      stopSchedule();
      scope?.request?.abort();
      scope?.detailRequest?.abort();
      if (scope?.dialog.open) scope.dialog.close();
      scope = null;
      root.hidden = true;
      root.replaceChildren();
    },
  };
}
