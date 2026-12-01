import afterSchoolArtwork from './login-after-school.webp';
import { ADMIN_MENUS, INSTITUTION_ADMIN_MENUS, adminMenuKeys, canAccessAdminMenu } from './admin-menus.js';

const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => escaped[character]);
}

export const entityNames = { organization: '机构', teacher: '教师', student: '学生', parent: '家长', account: '后台账号' };
const h = escapeHtml;
const adminPasswordMinLength = 8;
const adminPasswordMaxLength = 128;
const navigationIcons = {
  personnel: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 5a3 3 0 0 1 0 6m5 9v-2a4 4 0 0 0-3-3.9"/>',
  finance: '<path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-2M3 8h17a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-4a4 4 0 0 1 0-8"/><path d="M16 12h.01"/>',
  meals: '<path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18M19 3a6 6 0 0 0-5 6v3h5m0-9v18"/>',
  tools: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-12 0v3m6-3v3"/>',
  'membership-orders': '<path d="M4 6h16a1 1 0 0 1 1 1v2a3 3 0 0 0 0 6v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a3 3 0 0 0 0-6V7a1 1 0 0 1 1-1Zm10 0v2m0 3v2m0 3v2"/>',
  'third-party': '<path d="M9 3v4m6-4v4M7 7h10v3a5 5 0 0 1-10 0V7Zm5 8v3a3 3 0 0 1-3 3H5"/>',
  'security-logs': '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4m4-18 5 5v4m-5-9v5h5M8 9h2m-2 4h3m-3 4h1"/><circle cx="16" cy="16" r="3"/><path d="m18.2 18.2 2.8 2.8"/>',
  accounts: '<path d="M12 22s7-3 7-9V5l-7-3-7 3v8c0 6 7 9 7 9Z"/><circle cx="12" cy="9" r="2"/><path d="M9 15a3 3 0 0 1 6 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
};

function navigationIcon(key) {
  return `<svg class="sidebar-nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${navigationIcons[key]}</svg>`;
}

function mark() {
  return '<span class="brand-mark" aria-hidden="true"><i></i></span>';
}

function dataAction(action, key) {
  return `data-action="${h(action)}"${key == null ? '' : ` data-key="${h(key)}"`}`;
}

function action(label, name, { key, style = 'button', ariaLabel } = {}) {
  return `<button type="button" class="${style}" ${dataAction(name, key)}${ariaLabel ? ` aria-label="${h(ariaLabel)}"` : ''}>${h(label)}</button>`;
}

function addButton(entity) {
  return `<button type="button" class="button button-primary" ${dataAction('add', entity)}><span class="plus" aria-hidden="true">+</span>新增${entityNames[entity]}</button>`;
}

export function waitingView() {
  return `<main class="connecting"><div>${mark()}<p role="status">正在连接管理服务</p></div></main>`;
}

export function loginView(message = '', notice = '') {
  return `<main class="login">
    <div class="login-shell">
      <div class="login-wordmark">${mark()}<strong>托管管理后台</strong></div>
      <div class="login-layout">
        <section class="login-brand" aria-labelledby="login-scene-title">
          <img class="login-illustration" src="${afterSchoolArtwork}" alt="放学后，背着书包的小朋友走向托管小屋，窗边摆着作业本。" fetchpriority="high">
          <div class="login-headline">
            <h1 id="login-scene-title">放学后的托管</h1>
            <p>管理机构、老师和学生资料。</p>
          </div>
        </section>
        <section class="login-content" aria-labelledby="login-title">
          <form id="login-form" class="login-form" method="post">
            <h2 id="login-title">管理员登录</h2>
            ${notice ? `<p class="login-notice" role="status">${h(notice)}</p>` : ''}
            <label class="field"><span>管理员账号</span><input name="username" autocomplete="username" required></label>
            ${passwordField('password', '密码', { id: 'login-password', current: true, markRequired: false })}
            <p class="form-error" role="alert"${message ? '' : ' hidden'}>${h(message)}</p>
            <button type="submit" class="button button-primary login-submit">登录</button>
          </form>
        </section>
      </div>
    </div>
  </main>`;
}

function note(title, description = '', button = '') {
  return `<div class="notice" role="status"><h3>${h(title)}</h3>
    ${description ? `<p>${h(description)}</p>` : ''}
    ${button}
  </div>`;
}

export function pagination(result, label, target, compact = false) {
  if (!result?.total) return '';
  const { page, pageSize, total, hasMore } = result;
  const pageCount = Math.ceil(total / pageSize);
  if (compact && pageCount <= 1) return '';
  return `<nav class="table-footer list-pagination${compact ? ' list-pagination--compact' : ''}" aria-label="${h(label)}分页">
    <span aria-live="polite">第 ${h(page)} / ${h(pageCount)} 页 · 共 ${h(total)} 条</span>
    ${pageCount > 1 ? `<span class="pagination-controls">
      <button type="button" class="button button-outline" ${dataAction(target, page - 1)}${page === 1 ? ' disabled' : ''}>上一页</button>
      <button type="button" class="button button-outline" ${dataAction(target, page + 1)}${hasMore ? '' : ' disabled'}>下一页</button>
    </span>` : ''}
  </nav>`;
}

function organizationCode(organization) {
  return organization?.code ?? organization?.id ?? '';
}

export function organizationDirectoryItems(state) {
  if (state.organizationsError) return `<div class="directory-empty">
    <p role="status">${h(state.organizationsError)}</p>
    ${action('重新加载', 'retry-directory', { style: 'button button-outline' })}
  </div>`;
  if (state.loadingOrganizations) return '<p class="directory-empty" role="status">正在加载机构…</p>';
  const query = (state.directorySearch || '').trim().toLowerCase();
  const items = state.organizations.filter(item => !query
    || [item.name, organizationCode(item)].some(value => String(value ?? '').toLowerCase().includes(query)));
  if (!items.length) return `<p class="directory-empty" role="status">${query ? '没有找到匹配的机构' : '暂无机构'}</p>`;
  return items.map(item => {
    const current = item.id === state.organizationId;
    const code = organizationCode(item);
    const name = item.name || code;
    return `<button type="button" class="organization-option${current ? ' is-current' : ''}"
      ${dataAction('select-organization', item.id)}${current ? ' aria-current="true"' : ''}>
      <span class="organization-symbol" aria-hidden="true">${h(Array.from(name || '机')[0])}</span>
      <span class="organization-option-text"><strong title="${h(name)}">${h(name)}</strong><small title="${h(code)}">${h(code)}</small></span>
      ${current ? '<span class="directory-current-mark" aria-hidden="true">✓</span>' : ''}
    </button>`;
  }).join('');
}

function sidebar(state, organization, menus) {
  const platform = state.session?.role === 'platform';
  const organizationName = organization?.name || organizationCode(organization) || '选择机构';
  const menuItems = menus.map(({ key, label }) =>
    `<button type="button" class="sidebar-nav-button" data-action="open-${key}"${state.section === (key === 'personnel' ? 'organizations' : key) ? ' aria-current="page"' : ''}>${navigationIcon(key)}<span>${h(label)}</span></button>`).join('');
  const accountEntry = platform ? `<button type="button" class="sidebar-nav-button account-nav" data-action="open-accounts"${state.section === 'accounts' ? ' aria-current="page"' : ''}>${navigationIcon('accounts')}<span>后台账号</span></button>` : '';
  const accountPanel = `<div class="sidebar-account">
    <div class="account-initial" aria-hidden="true">${h(Array.from(state.session?.username || '管')[0].toUpperCase())}</div>
    <div class="sidebar-account-identity"><strong>${h(state.session?.username)}</strong><small>${platform ? '超级管理员' : '机构管理员'}</small></div>
    <div class="sidebar-account-actions">
      ${action('修改密码', 'change-password', { style: 'sidebar-account-action' })}
      ${action('退出登录', 'logout', { style: 'sidebar-account-action' })}
    </div>
  </div>`;
  return `<aside class="sidebar">
    <div class="sidebar-top">
      <div class="brand">${mark()}<strong>托管管理后台</strong></div>
      ${menuItems ? `<nav class="sidebar-menu" aria-label="后台菜单">${menuItems}</nav>` : ''}
    </div>
    <div class="sidebar-footer">
      <div class="organization-switcher">
        <button type="button" class="directory-toggle" data-action="toggle-directory" aria-controls="directory" aria-expanded="${state.directoryOpen}"
          aria-label="切换机构${state.organizationId ? '，当前为' + h(organizationName) : ''}" title="${h(organizationName)}">
          <span class="organization-symbol" aria-hidden="true">${h(Array.from(organization?.name || '机')[0])}</span>
          <span class="directory-current"><small>${state.organizationId ? '当前机构' : '机构'}</small><strong>${h(organizationName)}</strong></span>
          <span class="directory-chevron" aria-hidden="true"></span>
        </button>
        <section id="directory" class="directory" aria-labelledby="directory-title"${state.directoryOpen ? '' : ' hidden'}>
          <div class="directory-heading">
            <h2 id="directory-title" tabindex="-1">切换机构</h2>
            <div class="directory-actions">
              ${platform ? action('新增机构', 'add', { key: 'organization', style: 'button button-outline directory-add' }) : ''}
              <button type="button" class="directory-close" data-action="close-directory" aria-label="关闭机构列表">×</button>
            </div>
          </div>
          <label class="directory-search">
            <span class="search-icon" aria-hidden="true"></span>
            <span class="sr-only">搜索机构</span>
            <input id="directory-search" type="search" autocomplete="off" maxlength="128" placeholder="输入机构名称或标识"
              value="${h(state.directorySearch)}">
          </label>
          <nav class="organization-nav" aria-label="机构列表">${organizationDirectoryItems(state)}</nav>
        </section>
      </div>
      <button type="button" class="workspace-menu-trigger" data-action="open-workspace-menu" aria-haspopup="dialog" aria-controls="workspace-menu" aria-expanded="false">
        ${navigationIcon('menu')}<span>菜单</span>
      </button>
      ${accountPanel}
      ${accountEntry}
    </div>
    <dialog id="workspace-menu" class="workspace-menu" aria-labelledby="workspace-menu-title">
      <div class="workspace-menu-head">
        <h2 id="workspace-menu-title">后台菜单</h2>
        <button type="button" class="directory-close" data-action="close-workspace-menu" aria-label="关闭菜单">×</button>
      </div>
      ${menuItems || accountEntry ? `<nav class="workspace-menu-items" aria-label="后台功能">${menuItems}${accountEntry}</nav>` : ''}
      ${accountPanel}
    </dialog>
  </aside>`;
}

function option(value, label, selected) {
  return `<option value="${h(value)}"${selected ? ' selected' : ''}>${h(label)}</option>`;
}

function teacherLabel(teacher) {
  return teacher.name || '未命名老师';
}

function recordFilters(state, teachers) {
  const studentsTab = state.tab === 'students';
  const teachersTab = state.tab === 'teachers';
  const requestsTab = state.tab === 'requests';
  const archiveMode = state.status === 'archived';
  const searchLabels = {
    teachers: '搜索教师姓名或电话',
    students: '搜索学生、学校、家长或电话',
    parents: '搜索家长姓名、电话或孩子',
    requests: '搜索申请人、孩子或电话',
  };
  const searchLabel = searchLabels[state.tab];
  const statuses = requestsTab
    ? [['all', '全部申请'], ['pending', '待审核'], ['handled', '已处理']]
    : [['all', '全部在册'], ['active', '启用'], ['disabled', '停用'],
      ...(teachersTab ? [['unbound', '待绑定']] : []), ['archived', '已删除']];
  return `<div class="filters${studentsTab ? ' filters--students' : ''}${teachersTab ? '' : ' filters--labeled'}">
    <label class="search"><span class="search-icon" aria-hidden="true"></span><span class="sr-only">${searchLabel}</span>
      <input id="record-search" type="search" value="${h(state.search)}" placeholder="${searchLabel}" maxlength="120" autocomplete="off">
    </label>
    <div class="select-filters${teachersTab ? '' : ' select-filters--labeled'}">
      ${studentsTab ? `<label><span>分配情况</span><select id="assignment-filter" data-record-filter="assignmentFilter"${archiveMode ? ' disabled' : ''}>
        ${option('', '全部', !state.assignmentFilter)}
        ${option('assigned', '已分配', state.assignmentFilter === 'assigned')}
        ${option('unassigned', '未分配', state.assignmentFilter === 'unassigned')}
      </select></label>` : ''}
      ${state.tab === 'parents' ? `<label><span>绑定情况</span><select id="binding-filter" data-record-filter="bindingFilter">
        ${option('', '全部', !state.bindingFilter)}
        ${option('bound', '已绑定', state.bindingFilter === 'bound')}
        ${option('unbound', '未绑定', state.bindingFilter === 'unbound')}
      </select></label>` : ''}
      ${requestsTab ? `<label><span>申请类型</span><select id="request-type-filter" data-record-filter="requestTypeFilter">
        ${option('', '全部类型', !state.requestTypeFilter)}
        ${option('teacher', '教师登记', state.requestTypeFilter === 'teacher')}
        ${option('parent', '家长登记', state.requestTypeFilter === 'parent')}
      </select></label>` : ''}
      ${state.tab !== 'parents' ? `<label><span${teachersTab ? ' class="sr-only"' : ''}>${requestsTab ? '审核状态' : '状态'}</span><select id="status-filter" data-record-filter="status">
        ${statuses.map(([value, label]) => option(value, label, state.status === value)).join('')}
      </select></label>` : ''}
      ${studentsTab ? `<label><span>归属老师</span><select id="teacher-filter" data-record-filter="teacherFilter"${archiveMode || state.assignmentFilter === 'unassigned' ? ' disabled' : ''}>
        ${option('', '全部老师', !state.teacherFilter)}
        ${teachers.filter(teacher => !['archived', 'unbound'].includes(teacher.status)).map(teacher => option(teacher.openid,
          teacherLabel(teacher) + (teacher.active === false ? '（停用）' : ''), state.teacherFilter === teacher.openid)).join('')}
      </select></label>` : ''}
    </div>
  </div>`;
}

function organizationBody(state) {
  if (state.loadingOrganizations && !state.organizationId) return note('正在加载机构');
  if (state.organizationsError && !state.organizationId) {
    return note('加载机构失败', state.organizationsError, action('重新加载', 'reload-organizations'));
  }
  if (!state.organizationId) {
    if (state.session.role !== 'platform') return note('暂无已授权机构', '请联系超级管理员分配机构。');
    return `<section class="empty-workspace">${mark()}
      <h1>新建一个机构</h1><p>创建机构后即可添加老师和学生。</p>${addButton('organization')}</section>`;
  }
  if (state.loadingOrganization) {
    return note('正在读取机构资料');
  }
  if (state.organizationError || !state.detail) {
    return note('加载机构资料失败', state.organizationError, action('重新加载', 'reload-organization'));
  }

  const { organization, teachers, counts } = state.detail;
  const tabs = [
    ['teachers', '教师', counts.teachers], ['students', '学生', counts.students], ['parents', '家长', counts.parents],
    ['requests', '审核', counts.requests],
  ];
  return `<section class="organization-heading" aria-labelledby="organization-title">
    <div>
      <h1 id="organization-title">${h(organization.name)}</h1>
      <dl class="org-meta">
        <div><dt>机构标识</dt><dd class="identifier">${h(organizationCode(organization))}</dd></div>
        <div><dt>待分配学生</dt><dd>${h(counts.unassigned)} 人</dd></div>
      </dl>
    </div>
    <div class="management-actions">
      ${action('编辑机构', 'edit-organization', { style: 'button button-outline' })}
      ${state.session.role === 'platform' ? action('删除机构', 'delete-organization', { style: 'button button-outline organization-delete' }) : ''}
    </div>
  </section>
  ${enrollmentPanel(state)}
  <section class="records" aria-label="机构人员管理">
    <div class="records-top">
      <div class="record-tabs-group">
        <nav class="record-tabs management-tabs" aria-label="机构业务">
          ${tabs.map(([key, label, count]) => `<button type="button" ${dataAction('change-tab', key)} aria-pressed="${state.tab === key}">${label}${count == null ? '' : ` <span>${count}</span>`}</button>`).join('')}
        </nav>
        <button type="button" class="button button-outline record-refresh" data-action="refresh-records"
          aria-label="刷新当前列表" title="刷新当前列表"${state.recordsLoading ? ' disabled' : ''}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor"
            stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-13.7-5.7L4 8m0-5v5h5m-5 5a8 8 0 0 0 13.7 5.7L20 16m0 5v-5h-5"/></svg>
          <span>刷新</span>
        </button>
      </div>
      ${state.tab === 'students' ? `<div class="management-actions">
        <button type="button" class="button button-outline" data-action="assign-selected"${state.selectedStudents.size ? '' : ' disabled'}>${assignmentButtonLabel(state.selectedStudents.size)}</button>
        ${addButton('student')}
      </div>` : state.tab === 'teachers' ? addButton('teacher') : ''}
    </div>
    ${recordFilters(state, teachers)}
    ${state.tab === 'students' ? `<div class="records-selection" role="group" aria-label="学生选择">
      <button type="button" class="text-button" data-action="select-page-students" disabled>全选本页</button>
      <button type="button" class="text-button" data-action="clear-selected-students" disabled>取消全选</button>
    </div>` : ''}
    <div id="records-list">${recordsList(state)}</div>
  </section>`;
}

export function workspaceView(state) {
  const organization = state.detail?.organization ?? state.currentOrganization;
  const menus = ADMIN_MENUS.filter(({ key }) => canAccessAdminMenu(state.session, key));
  const activeMenu = menus.find(({ key }) => (key === 'personnel' ? 'organizations' : key) === state.section);
  const showingAccounts = state.section === 'accounts';
  const sectionName = showingAccounts ? '平台管理' : activeMenu?.label || '工作台';
  let body = note('暂无可用菜单', '请联系超级管理员分配菜单权限。');
  if (showingAccounts) body = accountsBody(state);
  else if (activeMenu?.key === 'personnel') body = organizationBody(state);
  else if (activeMenu) {
    if (state.organizationId || activeMenu.platformOnly) body = `<div id="${activeMenu.key}-slot"></div>`;
    else if (state.loadingOrganizations) body = note('正在读取机构');
    else if (state.organizationsError) body = note('加载机构失败', state.organizationsError, action('重试', 'reload-organizations'));
    else body = note('暂无已授权机构', '获得机构授权后即可进入管理。');
  }
  return `<div class="workspace">
    ${sidebar(state, organization, menus)}
    <main class="main" id="main">
      <header class="breadcrumb" aria-label="当前位置">
        <span>${sectionName}</span>
        ${showingAccounts ? '<span class="breadcrumb-chevron" aria-hidden="true">›</span><strong>后台账号</strong>'
          : organization && !['third-party', 'membership-orders', 'security-logs'].includes(activeMenu?.key)
            ? `<span class="breadcrumb-chevron" aria-hidden="true">›</span><strong>${h(organization.name)}</strong>` : ''}
      </header>
      ${body}
    </main>
  </div>`;
}

function status(active) {
  return statusLabel(active ? '启用' : '停用', active);
}

function statusLabel(label, active) {
  return `<span class="status${active ? '' : ' status-inactive'}"><i aria-hidden="true"></i>${h(label)}</span>`;
}

const requestStatuses = { pending: '待审核', approved: '已审核', active: '已办理', rejected: '已拒绝' };
const teacherStatuses = { active: '启用', disabled: '停用' };

function deleteAction(kind, key, name) {
  return action('删除', `delete-${kind}`, { key, style: 'text-button text-button-danger', ariaLabel: `删除${entityNames[kind]} ${name}` });
}

function personActions(kind, key, name, archived, extra = '') {
  if (archived) return '—';
  return `<div class="row-actions">${action('编辑', `edit-${kind}`, { key, style: 'text-button' })}${extra}${deleteAction(kind, key, name)}</div>`;
}

export function canSetTeacherPermissions(teacher, session) {
  return teacher && teacher.status !== 'archived' && (teacher.status === 'active'
    || teacher.canReviewEnrollment === true
    || (teacher.canManageFinance === true && canAccessAdminMenu(session, 'finance'))
    || (teacher.canManageMealExpenses === true && canAccessAdminMenu(session, 'meals')));
}

function teacherTable(records, session) {
  return `<table class="records-table teacher-table">
    <thead><tr><th scope="col">老师</th><th scope="col">联系电话</th><th scope="col">状态</th><th scope="col">启用学生</th><th scope="col">操作</th></tr></thead>
    <tbody>${records.map(teacher => `<tr>
      <td data-label="老师"><div class="row-person"><div class="person-mark" aria-hidden="true">${h(Array.from(teacherLabel(teacher))[0])}</div>
        <div><strong>${h(teacherLabel(teacher))}</strong></div></div></td>
      <td data-label="联系电话">${h(teacher.phone || '—')}</td>
      <td data-label="状态">${teacher.status === 'archived' ? statusLabel('已删除', false)
        : teacher.status === 'unbound' ? statusLabel('待绑定', false) : status(teacher.active !== false)}</td>
      <td data-label="启用学生">${['archived', 'unbound'].includes(teacher.status) ? '—' : action(`${teacher.studentCount ?? 0} 人`, 'teacher-students', { key: teacher.openid, style: 'text-button' })}</td>
      <td data-label="操作">${personActions('teacher', teacher.openid, teacherLabel(teacher), teacher.status === 'archived',
        canSetTeacherPermissions(teacher, session)
          ? action('权限设置', 'teacher-permissions', { key: teacher.openid, style: 'text-button' }) : '')}</td>
    </tr>`).join('')}</tbody>
  </table>`;
}

export function assignmentButtonLabel(count) {
  return count ? `批量分配（${count}）` : '批量分配';
}

function distinctRecordPhones(student) {
  const bound = student.boundParentContacts ?? [];
  const boundPhones = new Set(bound.flatMap(({ contact1, contact2 }) => [contact1, contact2]));
  return bound.length ? [...new Set([student.contact1, student.contact2])]
    .filter(phone => phone && !boundPhones.has(phone)) : [];
}

function studentContacts(student) {
  const bound = student.boundParentContacts ?? [];
  const contacts = bound.length ? bound : [student];
  const recordPhones = distinctRecordPhones(student);
  return `<div class="student-contacts"><ul class="student-contact-list">${contacts.map(contact => `<li>
    <strong>${h(contact.guardianName || '—')}</strong>
    <small>与孩子关系 · ${h(contact.relationship || '—')}</small>
    ${!contact.guardianName && contact.guardian ? `<small>历史称呼 · ${h(contact.guardian)}</small>` : ''}
    ${contact.contact1 ? `<small>${h(contact.contact1)}</small>` : ''}${contact.contact2 ? `<small>${h(contact.contact2)}</small>` : ''}
  </li>`).join('')}</ul>
  ${recordPhones.length ? `<div class="student-record-contact"><small>档案联系方式</small>
    ${recordPhones.map(phone => `<small>${h(phone)}</small>`).join('')}</div>` : ''}
  <small>已绑定 ${h(student.boundParentCount ?? 0)} 人</small></div>`;
}

export function assignedTeacherIds(student) {
  if (Array.isArray(student?.teacherOpenids)) return student.teacherOpenids;
  return student?.teacherOpenid ? [student.teacherOpenid] : [];
}

function studentTable(records, teachers, selected, canViewFinance) {
  const teachersById = new Map(teachers.map(item => [item.openid, item]));
  return `<table class="records-table student-table">
    <thead><tr><th scope="col">学生</th><th scope="col">学校与年级</th><th scope="col">归属老师</th><th scope="col">家长联系</th><th scope="col">状态</th><th scope="col">操作</th></tr></thead>
    <tbody>${records.map(student => {
      const assignedTeachers = assignedTeacherIds(student).map(id => {
        const teacher = teachersById.get(id) || student.teachers?.find(item => item.openid === id);
        return teacher ? teacherLabel(teacher) : student.teacherName || '教师';
      });
      const homework = action('作业情况', 'student-homework', { key: student.id, style: 'text-button' });
      const finance = canViewFinance ? action('缴费记录', 'student-finance-history', { key: student.id, style: 'text-button' }) : '';
      return `<tr>
        <td data-label="学生"><div class="row-person">
          ${student.active === false ? '' : `<label class="student-select"><input type="checkbox" data-student-choice="${h(student.id)}"${selected.has(student.id) ? ' checked' : ''}><span class="sr-only">选择${h(student.name)}</span></label>`}
          <div class="person-mark" aria-hidden="true">${h(Array.from(student.name || '学')[0])}</div>
          <div><strong>${h(student.name)}</strong>${student.age != null && student.age !== '' ? `<small>${h(student.age)} 岁</small>` : ''}</div></div></td>
        <td data-label="学校与年级"><div>${h(student.school || '—')}${student.grade ? `<small>${h(student.grade)}</small>` : ''}</div></td>
        <td data-label="归属老师"><div>${assignedTeachers.length
          ? `<strong class="student-teacher-names" title="${h(assignedTeachers.join('、'))}">${h(assignedTeachers.slice(0, 2).join('、'))}${assignedTeachers.length > 2 ? '等' : ''}</strong><small>已分配 ${assignedTeachers.length} 位</small>`
          : statusLabel('待分配', false)}</div></td>
        <td data-label="家长联系">${studentContacts(student)}</td>
        <td data-label="状态">${student.status === 'archived' ? statusLabel('已删除', false) : status(student.active !== false)}</td>
        <td data-label="操作">${student.status === 'archived' ? `<div class="row-actions">${homework}${finance}</div>`
          : personActions('student', student.id, student.name, false, homework + finance)}</td>
      </tr>`;
    }).join('')}</tbody>
  </table>`;
}

export function recordsList(state) {
  const requestCounts = state.tab === 'requests' ? state.recordsPage?.statusCounts : null;
  const summary = requestCounts ? `<p class="records-status-counts" aria-live="polite">
    全部 ${h(requestCounts.all)} 件 · 待审核 ${h(requestCounts.pending)} 件 · 已处理 ${h(requestCounts.handled)} 件</p>` : '';
  if (state.recordsLoading) return summary + note('正在读取记录');
  if (state.recordsError) return summary + note('加载记录失败', state.recordsError,
    action('重新加载', 'reload-records', { style: 'button button-outline' }));
  const records = state.records;
  const pager = pagination(state.recordsPage, '机构记录', 'page-records');
  if (!records.length && (state.search.trim() || state.assignmentFilter || state.teacherFilter
      || state.bindingFilter || state.requestTypeFilter
      || (!['parents', 'requests'].includes(state.tab) && !['all', 'archived'].includes(state.status)))) {
    return summary + note('没有符合条件的记录', '', action('清除筛选', 'clear-filters', { style: 'button button-outline' }));
  }
  if (state.tab === 'parents') return parentTable(records) + pager;
  if (state.tab === 'requests') return summary + requestTable(records, state.status) + pager;
  const archiveMode = state.status === 'archived';
  const teacherMode = state.tab === 'teachers';
  if (!records.length) return note(`暂无${archiveMode ? '已删除的' : ''}${teacherMode ? '教师' : '学生'}`);
  return `<div class="table-wrap">${teacherMode
    ? teacherTable(records, state.session)
    : studentTable(records, state.detail.teachers, state.selectedStudents, canAccessAdminMenu(state.session, 'finance'))}</div>${pager}`;
}

function table(headings, rows) {
  return `<div class="table-wrap"><table class="records-table management-table"><thead><tr>${headings.map(heading =>
    `<th scope="col">${h(heading)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

function cell(label, content) {
  return `<td data-label="${h(label)}"><div>${content}</div></td>`;
}

function parentTable(parents) {
  if (!parents.length) return note('暂无家长');
  return table(['家长姓名', '联系电话', '已绑定孩子', '操作'], parents.map(parent => `<tr>
    ${cell('家长姓名', `<strong>${h(parent.guardianName || '—')}</strong>`)}
    ${cell('联系电话', h([parent.contact1, parent.contact2].filter(Boolean).join(' / ') || '—'))}
    ${cell('已绑定孩子', parent.students?.length ? `<ul class="relation-list">${parent.students.map(student => `<li>
      <span>${h(student.name)} · ${h(student.relationship || '—')}</span><button type="button" class="text-button" data-action="unlink-parent"
        data-parent-id="${h(parent.id)}" data-key="${h(student.id)}" aria-label="解除和${h(student.name)}的绑定">解绑</button></li>`).join('')}</ul>` : '未绑定孩子')}
    ${cell('操作', deleteAction('parent', parent.id, parent.guardianName || '未命名家长'))}
  </tr>`));
}

function requestTable(requests, status) {
  if (!requests.length) return note(status === 'pending' ? '暂无待审核申请' : status === 'handled' ? '暂无已处理申请' : '暂无登记申请');
  return table(['类型', '申请资料', '状态', '操作'], requests.map(item => {
    const title = item.type === 'teacher' ? item.teacher?.name : item.student?.name;
    const information = item.type === 'teacher' ? item.teacher?.phone : [item.student?.school, item.student?.grade].filter(Boolean).join(' · ');
    const guardian = item.type === 'teacher' ? '' : `<small>家长 ${h(item.parent?.guardianName || '—')} · ${h(item.parent?.relationship || '—')}</small>`;
    return `<tr>
      ${cell('类型', item.type === 'teacher' ? '教师注册' : '家长绑定')}
      ${cell('申请资料', `<strong>${h(title || '—')}</strong>${information ? `<small>${h(information)}</small>` : ''}${guardian}`)}
      ${cell('状态', statusLabel(requestStatuses[item.status] || item.status, item.status === 'active'))}
      ${cell('操作', item.status === 'pending' || item.status === 'approved'
        ? action(item.status === 'approved' ? '重新审核' : '审核', 'review-request', { key: item.id, style: 'text-button' }) : '—')}
    </tr>`;
  }));
}

const codeLabels = { teacher: '教师登记码', parent: '家长登记码' };
const codeVersions = { release: '正式版', trial: '体验版', develop: '开发版' };

export function enrollmentCodeLabels(type, state) {
  const title = codeLabels[type];
  const local = state.codeGenerationMode === 'local';
  const subtitle = local ? '本机联调' : state.codeVersion === 'release' ? '' : codeVersions[state.codeVersion];
  const imageLabel = local ? title.replace('登记码', '联调登记码') : title;
  const fileName = !local && subtitle ? `${imageLabel}（${subtitle}）` : imageLabel;
  return { title, subtitle, imageLabel, fileName };
}

export function enrollmentCodeCard(code, state) {
  const { type, configured, enabled, pending, error, confirmation, downloading } = code;
  const { title, imageLabel } = enrollmentCodeLabels(type, state);
  const offline = !state.codeGenerationAvailable;
  const image = !pending && enabled && code.imageUrl;
  const stopped = configured && !enabled;
  const message = pending ? (pending === 'disable' ? '正在停用' : '正在生成二维码')
    : stopped ? '登记码已停用' : error ? '二维码暂未生成' : offline ? '暂无可用二维码' : '正在准备二维码';
  const codeStatus = pending ? '处理中' : enabled ? '启用' : stopped ? '停用' : '未生成';
  const buttons = [
    error ? action('重试', 'qr-retry', { key: type, style: 'button button-outline' }) : '',
    enabled && !offline ? action('更换', 'qr-rotate', { key: type, style: 'button button-outline' }) : '',
    enabled ? action('停用', 'qr-disable', { key: type, style: 'button button-outline' }) : '',
    stopped && !offline && !error ? action('恢复使用', 'qr-enable', { key: type, style: 'button button-outline' }) : '',
  ];
  return `<article class="code-card" data-code-card="${h(type)}" aria-labelledby="code-title-${h(type)}" tabindex="-1">
    <header><h3 id="code-title-${h(type)}">${title}</h3>${statusLabel(codeStatus, enabled && !pending)}</header>
    <p class="code-description">${type === 'teacher' ? '老师扫码提交姓名和电话，后台审核后开通。' : '家长扫码填写孩子资料，按登记情况核对档案。'}</p>
    <div class="code-preview" aria-busy="${Boolean(pending)}">
      ${image ? `<img src="${h(image)}" alt="${h(imageLabel)}" width="208" height="208">` : `<span role="status">${message}</span>`}
    </div>
    ${error ? `<p class="code-error" role="alert">${h(error)}</p>` : ''}
    ${image ? `<div class="code-downloads" aria-busy="${Boolean(downloading)}">
      <button type="button" class="button button-primary code-download" ${dataAction('qr-download-image', type)}${downloading ? ' aria-disabled="true"' : ''}>
        ${downloading === 'image' ? '正在生成图片' : '下载图片'}
      </button>
      <button type="button" class="button button-outline code-download" ${dataAction('qr-download-pdf', type)}${downloading ? ' aria-disabled="true"' : ''}>
        ${downloading === 'pdf' ? '正在生成 PDF' : '下载 PDF'}
      </button>
    </div>` : ''}
    ${!pending && buttons.some(Boolean) ? `<div class="management-actions code-actions">${buttons.join('')}</div>` : ''}
    ${confirmation ? `<div class="code-confirmation">
      <p>${confirmation === 'rotate' ? '更换后，原登记码将失效。已提交的申请仍可办理。' : '停用后将暂停通过这个二维码登记。'}</p>
      <div class="management-actions">
        ${action('取消', 'qr-cancel', { key: type, style: 'button button-outline' })}
        ${action(confirmation === 'rotate' ? '确认更换' : '确认停用', 'qr-confirm', { key: type, style: 'button button-primary' })}
      </div>
    </div>` : ''}
  </article>`;
}

function enrollmentPanel(state) {
  return `<section class="enrollment-panel" aria-labelledby="organization-codes-title">
    <h2 id="organization-codes-title">
      <button type="button" class="enrollment-toggle" data-action="toggle-codes"
        aria-expanded="${state.codesOpen}" aria-controls="organization-codes-body">
        登记码<span class="enrollment-chevron" aria-hidden="true"></span>
      </button>
    </h2>
    <div id="organization-codes-body"${state.codesOpen ? '' : ' hidden'}>${state.codesOpen ? codesView(state) : ''}</div>
  </section>`;
}

export function codesView(state) {
  if (state.codesError) return note('加载登记码失败', state.codesError, action('重新加载', 'reload-codes', { style: 'button button-outline' }));
  if (state.codesLoading || !state.codesLoaded) return note('正在读取登记码');
  const offline = !state.codeGenerationAvailable;
  const local = state.codeGenerationMode === 'local';
  const canSelectVersion = state.session.role === 'platform';
  return `${offline ? `<div class="code-notice" role="status"><strong>当前后台未连接微信发码</strong>
    <p>微信小程序码需要从已配置微信服务的后台生成。</p></div>` : local ?
    `<div class="code-notice" role="status"><strong>本机联调登记码</strong>
      <p>先用微信扫一扫打开「本地真机联调」的调试码，再在小程序里点「扫描机构二维码」，扫描下方登记码。</p></div>` :
    `<div class="code-version">
      <p id="code-version-hint">${canSelectVersion
        ? '小程序正式版发布后可对外登记，体验版和开发版仅供联调。'
        : '家长和老师用微信扫描对应的登记码，按提示完成登记。'}</p>
      ${canSelectVersion ? `<label><span>小程序版本</span><select id="code-version" aria-describedby="code-version-hint">
        ${Object.entries(codeVersions).map(([key, label]) => option(key, label, state.codeVersion === key)).join('')}
      </select></label>` : ''}
    </div>`}
    <div class="code-grid">${Object.keys(codeLabels).map(type =>
      enrollmentCodeCard(state.codes.find(item => item.type === type) || { type }, state)).join('')}</div>`;
}

function allowedAccountMenus(item) {
  const menuKeys = adminMenuKeys(item);
  return INSTITUTION_ADMIN_MENUS.filter(({ key }) => menuKeys.includes(key));
}

function accountsBody(state) {
  const names = state.organizationNames;
  const codes = new Map(state.organizations.map(organization => [organization.id, organizationCode(organization)]));
  const filtered = state.accountOrganizationFilter || state.accountStatusFilter !== 'all';
  let content = note(filtered ? '没有符合筛选条件的账号' : '暂无机构管理员账号');
  if (state.accountsLoading) content = note('正在读取后台账号');
  else if (state.accountsError) content = note('加载后台账号失败', state.accountsError, action('重新加载', 'open-accounts', { style: 'button button-outline' }));
  else if (state.accounts.length) content = table(['账号', '机构权限', '菜单权限', '状态', '操作'], state.accounts.map(item => `<tr>
    ${cell('账号', `<strong>${h(item.username)}</strong>`)}
    ${cell('机构权限', h(item.organizationIds.map(id => Object.hasOwn(names, id) ? names[id] : codes.get(id)).filter(Boolean).join('、') || '—'))}
    ${cell('菜单权限', allowedAccountMenus(item).map(({ label }) => `<span class="account-menu-tag">${h(label)}</span>`).join(' ') || '未授权')}
    ${cell('状态', status(item.active !== false))}
    ${cell('操作', `<div class="row-actions">
      ${action('编辑', 'edit-account', { key: item.username, style: 'text-button' })}
      ${action('重置密码', 'reset-password', { key: item.username, style: 'text-button' })}
    </div>`)}
  </tr>`));
  return `<section class="organization-heading" aria-labelledby="account-title"><div><h1 id="account-title">后台账号</h1>
    <p>创建机构管理员账号，设置可管理的机构和可使用的菜单。</p></div>${addButton('account')}</section>
    <section class="records account-records" aria-label="机构管理员账号">
      <div class="filters filters--labeled"><div class="select-filters select-filters--labeled">
        <label><span>授权机构</span><select id="account-organization-filter" data-account-filter="accountOrganizationFilter">
          ${option('', '全部机构', !state.accountOrganizationFilter)}
          ${state.organizations.map(({ id, name }) => option(id, name, state.accountOrganizationFilter === id)).join('')}
        </select></label>
        <label><span>状态</span><select id="account-status-filter" data-account-filter="accountStatusFilter">
          ${option('all', '全部状态', state.accountStatusFilter === 'all')}
          ${option('active', '启用', state.accountStatusFilter === 'active')}
          ${option('disabled', '停用', state.accountStatusFilter === 'disabled')}
        </select></label>
      </div></div>
      ${content}
      ${state.accountsLoading || state.accountsError ? '' : pagination(state.accountsPage, '后台账号', 'page-accounts')}</section>`;
}

function field(name, label, value = '', options = {}) {
  const { type = 'text', required, readonly, minlength, maxlength = 100, min, max, placeholder, className = '' } = options;
  return `<label class="field ${className}"><span>${h(label)}${required ? ' <span class="required" aria-hidden="true">*</span>' : ''}</span>
    <input type="${type}" name="${h(name)}" value="${h(value)}" autocomplete="off"
      ${required ? 'required' : ''} ${readonly ? 'readonly' : ''} ${minlength == null ? '' : `minlength="${minlength}"`}
      ${max == null ? '' : `max="${max}"`} ${min == null ? '' : `min="${min}"`}
      ${placeholder ? `placeholder="${h(placeholder)}"` : ''}
      ${type === 'number' ? '' : `maxlength="${maxlength}"`}>
  </label>`;
}

function passwordField(name, label, { id = `editor-${name}`, current = false, markRequired = true } = {}) {
  return `<div class="field">
    <label class="password-label" for="${h(id)}">${h(label)}${markRequired ? ' <span class="required" aria-hidden="true">*</span>' : ''}</label>
    <div class="password-control">
      <input id="${h(id)}" name="${h(name)}" type="password" autocomplete="${current ? 'current-password' : 'new-password'}"
        spellcheck="false" autocapitalize="none" maxlength="${adminPasswordMaxLength}"${current ? '' : ` minlength="${adminPasswordMinLength}"`} required>
      <button type="button" class="password-toggle" data-action="toggle-password" data-password-label="${h(label)}"
        aria-controls="${h(id)}" aria-label="显示${h(label)}" title="显示${h(label)}">
        <svg class="password-eye" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/>
        </svg>
        <svg class="password-eye-off" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 3l18 18M10.3 6.2A9 9 0 0 1 12 6c6 0 9.5 6 9.5 6a14.9 14.9 0 0 1-2.5 3M6.2 7.9A14.6 14.6 0 0 0 2.5 12s3.5 6 9.5 6a9.6 9.6 0 0 0 4.1-.9M10.2 10.2a2.6 2.6 0 0 0 3.6 3.6"/>
        </svg>
      </button>
    </div>
  </div>`;
}

function activeField(active, label = '账号状态') {
  return `<div class="activation">
    <label class="field"><span>${h(label)}</span><select name="active">
      ${option('true', '启用', active)}${option('false', '停用', !active)}
    </select></label>
  </div>`;
}

function teacherAssignmentChoices(teachers, assignments = [], { hidden = false, bulk = false } = {}) {
  const activeTeachers = teachers.filter(teacher => teacher.active !== false);
  const selected = new Set(assignments);
  return `<fieldset class="teacher-assignment" data-teacher-assignment${hidden ? ' hidden' : ''}>
    <legend>负责老师</legend>
    ${activeTeachers.length ? `<label class="field">
      <span class="sr-only">搜索负责老师</span>
      <input id="assignment-teacher-search" type="search" placeholder="搜索老师姓名或电话" autocomplete="off">
    </label>` : ''}
    <div class="account-selection-head">
      <p class="editor-hint" data-teacher-selection-count aria-live="polite">已选 ${activeTeachers.filter(teacher => selected.has(teacher.openid)).length} 位</p>
      ${editorSelectionActions('teacherOpenids', '负责老师选择', false, bulk ? '清空名单' : '取消全选')}
    </div>
    <div class="choice-list teacher-assignment-choices">
      ${activeTeachers.map(teacher => `<label class="choice-row" data-assignment-teacher-row>
        <input type="checkbox" name="teacherOpenids" value="${h(teacher.openid)}"${selected.has(teacher.openid) ? ' checked' : ''}>
        <span><strong>${h(teacherLabel(teacher))}</strong>${teacher.phone ? `<small>${h(teacher.phone)}</small>` : ''}</span>
      </label>`).join('')}
    </div>
    <p class="editor-hint" data-teacher-search-empty role="status"${activeTeachers.length ? ' hidden' : ''}>${activeTeachers.length ? '没有找到老师' : '暂无已启用的老师'}</p>
  </fieldset>`;
}

function gradeField(value) {
  const grades = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '初一', '初二', '初三'];
  const current = String(value ?? '').normalize('NFKC').replace(/\s+/g, '');
  const number = /^([1-9一二三四五六七八九])(?:年级)?$/.exec(current);
  const middle = /^(?:初中|初)([123一二三])(?:年级)?$/.exec(current);
  const position = number?.[1] || middle?.[1];
  const digit = Number(position);
  const index = Number.isNaN(digit) ? '一二三四五六七八九'.indexOf(position) : digit - 1;
  const grade = position ? grades[index + (middle ? 6 : 0)] : current;
  return `<label class="field"><span>年级 <span class="required" aria-hidden="true">*</span></span>
    <select name="grade" required>
      <option value="" disabled${grades.includes(grade) ? '' : ' selected'}>${h(value && !grades.includes(grade) ? '请选择年级（原值 ' + value + '）' : '请选择年级')}</option>
      ${grades.map(entry => option(entry, entry, entry === grade)).join('')}
    </select>
  </label>`;
}

function guardianFields(contact, prefix = '') {
  const required = !prefix;
  return `<div class="form-grid">
    ${field(prefix + 'guardianName', '家长姓名', contact.guardianName, { required, maxlength: 30 })}
    ${field(prefix + 'relationship', '与孩子关系', contact.relationship, { required, maxlength: 20, placeholder: '如妈妈、爸爸、外婆' })}
    ${field(prefix + 'contact1', '联系电话 1', contact.contact1, { type: 'tel', maxlength: 32, required })}
    ${field(prefix + 'contact2', '联系电话 2', contact.contact2, { type: 'tel', maxlength: 32 })}
  </div>`;
}

function studentFields(item, detail, editing) {
  const { teachers } = detail;
  const bound = item.boundParentContacts ?? [];
  const recordPhones = distinctRecordPhones(item);
  return `<fieldset class="student-editor"><legend>学生资料</legend>
    <div class="form-grid">
      ${field('name', '学生姓名', item.name, { required: true, maxlength: 30 })}
      ${field('age', '年龄', item.age, { type: 'number', min: 0, max: 120, required: true })}
      ${field('school', '学校', item.school, { required: true, maxlength: 60 })}
      ${gradeField(item.grade)}
    </div>
  </fieldset>
  <fieldset class="student-editor"><legend>家长联系</legend>
    ${bound.length ? bound.map((contact, index) => `<fieldset><legend>${bound.length === 1 ? '已绑定家长' : '家长 ' + (index + 1)}</legend>
      ${!contact.guardianName && contact.guardian ? `<p class="editor-hint">历史称呼 · ${h(contact.guardian)}</p>` : ''}
      ${guardianFields(contact, 'bound' + index + '-')}</fieldset>`).join('') : guardianFields(item)}
    ${recordPhones.length ? `<p class="editor-hint">档案联系方式 · ${recordPhones.map(h).join('、')}</p>` : ''}
  </fieldset>
  <fieldset><legend>归属与状态</legend>
    ${editing ? '' : `<label class="field"><span>老师分配方式</span><select name="teacherAssignmentMode">
      ${option('all', '分配给当前全部启用老师', true)}${option('custom', '手动选择老师', false)}
    </select></label>`}
    ${teacherAssignmentChoices(teachers, assignedTeacherIds(item), { hidden: !editing })}
    ${activeField(item.active !== false, '档案状态')}
  </fieldset>`;
}

export function accountOrganizationChoices(items, selected) {
  return items.map(organization => `<label class="choice-row">
    <input type="checkbox" name="organizationIds" value="${h(organization.id)}"${selected.has(organization.id) ? ' checked' : ''}>
    <span>${h(organization.name || organizationCode(organization))}</span></label>`).join('');
}

export function editorOptionPages(optionState) {
  if (optionState.loading) return '<p class="editor-hint" role="status">正在读取选项</p>';
  if (optionState.error) return `<p class="editor-hint" role="status">${h(optionState.error)}</p>
    ${action('重新加载', 'editor-retry-options', { style: 'button button-outline' })}`;
  return pagination(optionState.page, '可选档案', 'editor-page-options', true);
}

function editorSelectionActions(group, label, paginated = false, clearLabel = '取消全选') {
  return `<div class="editor-selection" role="group" aria-label="${h(label)}" data-editor-selection="${h(group)}">
    <button type="button" class="text-button" data-action="editor-select-all" disabled>${paginated ? '全选本页' : '全选'}</button>
    <button type="button" class="text-button" data-action="editor-clear-selection" disabled>${h(clearLabel)}</button>
  </div>`;
}

function accountFields(item, editing) {
  const allowedKeys = new Set(adminMenuKeys(item));
  return `${field('username', '登录账号', item.username, { required: true, readonly: editing, minlength: 3, maxlength: 64 })}
    ${editing ? '' : passwordField('password', '初始密码')}
    <fieldset class="permission-fields"><legend>菜单权限</legend>
      ${editorSelectionActions('menuKeys', '菜单权限选择')}
      ${INSTITUTION_ADMIN_MENUS.map(({ key, label }) => `<label class="choice-row">
        <input type="checkbox" name="menuKeys" value="${h(key)}"${allowedKeys.has(key) ? ' checked' : ''}>
        <span>${h(label)}</span></label>`).join('')}
    </fieldset>
    <fieldset><legend>授权机构</legend>
      <div class="account-selection-head">
        <p class="editor-hint" data-organization-selection-count aria-live="polite">已选 ${item.organizationIds?.length || 0} 家机构</p>
        ${editorSelectionActions('organizationIds', '授权机构选择', true)}
      </div>
      <div class="choice-list" data-account-organization-options></div>
      <div data-editor-option-pages></div>
    </fieldset>${activeField(item.active !== false)}`;
}

function requestFields(item, detail) {
  if (item.type === 'teacher') {
    const drafts = detail.teachers.filter(teacher => teacher.status === 'unbound');
    const applicant = item.teacher || {};
    const digits = value => String(value || '').replace(/\D/g, '');
    const matches = drafts.filter(teacher => teacher.name.trim() === applicant.name?.trim() && digits(teacher.phone) === digits(applicant.phone));
    const suggested = matches.length === 1 ? matches[0].openid : '';
    return `<dl class="review-facts"><div><dt>教师姓名</dt><dd>${h(applicant.name)}</dd></div>
      <div><dt>联系电话</dt><dd>${h(applicant.phone)}</dd></div></dl>
      <label class="field"><span>审核结果</span><select name="decision" required>${option('', '请选择', true)}
        ${option('approve', '通过并绑定微信')}${option('reject', '拒绝申请')}</select></label>
      <div data-review-target hidden>
      <label class="field"><span>关联教师档案</span><select name="teacherId" disabled>
        ${option('', '创建新教师档案', !suggested)}
        ${drafts.map(teacher => option(teacher.openid, [teacher.name, teacher.phone].filter(Boolean).join(' · '), suggested === teacher.openid)).join('')}
      </select></label><div data-editor-option-pages></div></div>`;
  }
  const { student = {}, parent = {}, candidates = [] } = item;
  const matched = new Set(candidates.map(item => item.id));
  const students = [...(detail.students || candidates)].filter(entry => entry.active !== false)
    .sort((left, right) => Number(matched.has(right.id)) - Number(matched.has(left.id)));
  return `<dl class="review-facts">
    <div><dt>学生</dt><dd>${h([student.name, student.age == null ? '' : `${student.age} 岁`, student.school, student.grade].filter(Boolean).join(' · '))}</dd></div>
    <div><dt>家长姓名</dt><dd>${h(parent.guardianName || '—')}</dd></div>
    <div><dt>与孩子关系</dt><dd>${h(parent.relationship || '—')}</dd></div>
    <div><dt>联系电话</dt><dd>${h([parent.contact1, parent.contact2].filter(Boolean).join(' · ') || '—')}</dd></div>
    <div><dt>可能重复</dt><dd>${candidates.map(candidate => h([candidate.name, candidate.school, candidate.grade].filter(Boolean).join(' · '))).join('、') || '暂无匹配档案'}</dd></div>
    </dl>
    <label class="field"><span>审核结果</span><select name="decision" required>${option('', '请选择', true)}
      ${option('approve', '绑定到已有档案')}${option('new', '核实为新生，创建并绑定')}${option('reject', '拒绝申请')}</select></label>
    <div data-review-target hidden>
    <label class="field"><span>目标学生</span><select name="studentId" disabled>${option('', '请选择学生', true)}
      ${students.map(entry => option(entry.id, [entry.name, entry.school, entry.grade, matched.has(entry.id) ? '可能匹配' : ''].filter(Boolean).join(' · '))).join('')}
    </select></label><div data-editor-option-pages></div></div>`;
}

export function editorView(editor, detail, session) {
  const { entity, original } = editor;
  let title = `${original ? '编辑' : '新增'}${entityNames[entity] || ''}`;
  let label = original ? '保存修改' : `新增${entityNames[entity] || ''}`;
  const item = original || {};
  let subtitle = entity === 'organization' || entity === 'account' ? '' : detail?.organization.name;
  let fields;
  if (entity === 'organization') {
    fields = `${field('name', '机构名称', item.name, { required: true, maxlength: 60 })}
      ${field('id', '机构标识', organizationCode(item), { required: !original, readonly: Boolean(original), maxlength: 64 })}`;
  } else if (entity === 'teacher') {
    const waitingForWechat = !original || item.status === 'unbound';
    fields = `${field('name', '老师姓名', item.name, { required: true, maxlength: 30 })}
      ${field('phone', '联系电话', item.phone, { type: 'tel', required: waitingForWechat, maxlength: 32 })}
      ${waitingForWechat ? '<p class="editor-hint">教师扫码登记后，在「审核」选择这份档案即可关联微信。</p>' :
        `<label class="field"><span>教师状态</span><select name="status">${Object.entries(teacherStatuses).map(([key, value]) => option(key, value, item.status === key)).join('')}</select></label>
         <p class="editor-hint">停用后，会从学生的负责老师名单中移除这位老师。</p>`}`;
  } else if (entity === 'account') {
    fields = accountFields(item, Boolean(original));
  } else if (entity === 'changePassword' || entity === 'resetPassword') {
    const changingOwn = entity === 'changePassword';
    title = changingOwn ? '修改密码' : '重置密码';
    label = changingOwn ? '保存新密码' : '确认重置';
    subtitle = changingOwn ? session.username : `机构管理员 · ${item.username}`;
    fields = `${changingOwn ? passwordField('currentPassword', '当前密码', { current: true }) : ''}
      ${passwordField('newPassword', '新密码')}
      ${passwordField('confirmPassword', '确认新密码')}
      <p class="editor-hint">新密码须为 ${adminPasswordMinLength}–${adminPasswordMaxLength} 个字符。${changingOwn ? '修改后请用新密码重新登录。' : '重置后，该账号需用新密码重新登录。'}</p>`;
  } else if (entity === 'teacherPermissions') {
    title = '权限设置';
    const financeFields = canAccessAdminMenu(session, 'finance') ? `
      <label class="choice-row"><input type="checkbox" name="canManageFinance" value="true"
        aria-describedby="finance-permission-hint"${item.canManageFinance === true ? ' checked' : item.status === 'active' ? '' : ' disabled'}>
        <span>财务管理</span></label>
      <p class="editor-hint" id="finance-permission-hint">${item.status === 'active'
        ? '允许教师在小程序管理本机构的收费阶段、学生账单、收退款和财务总览。'
        : item.canManageFinance === true ? '教师已停用。可取消勾选撤回授权。' : '请先启用教师账号，再开通财务管理。'}</p>` : '';
    const mealExpenseFields = canAccessAdminMenu(session, 'meals') ? `
      <label class="choice-row"><input type="checkbox" name="canManageMealExpenses" value="true"
        aria-describedby="meal-expenses-permission-hint"${item.canManageMealExpenses === true ? ' checked' : item.status === 'active' ? '' : ' disabled'}>
        <span>餐食费用</span></label>
      <p class="editor-hint" id="meal-expenses-permission-hint">${item.status === 'active'
        ? '允许教师在小程序管理本机构的餐食支出和凭证。'
        : item.canManageMealExpenses === true ? '教师已停用。可取消勾选撤回授权。' : '请先启用教师账号，再开通餐食费用。'}</p>` : '';
    fields = `<fieldset class="permission-fields"><legend>${h(teacherLabel(item))}</legend>
      ${editorSelectionActions('teacherPermissions', '教师权限选择')}
      <label class="choice-row"><input type="checkbox" name="canReviewEnrollment" value="true"
        aria-describedby="enrollment-permission-hint"${item.canReviewEnrollment === true ? ' checked' : item.status === 'active' ? '' : ' disabled'}>
        <span>登记审核</span></label>
      <p class="editor-hint" id="enrollment-permission-hint">${item.status === 'active'
        ? '允许教师在小程序审核本机构的教师和家长登记申请。'
        : item.canReviewEnrollment === true ? '教师已停用。可取消勾选撤回授权。' : '请先启用教师账号，再开通登记审核。'}</p>${financeFields}${mealExpenseFields}
    </fieldset>`;
  } else if (entity === 'review') {
    title = item.type === 'teacher' ? '审核教师注册' : '审核家长绑定';
    label = '提交审核';
    fields = requestFields(item, detail);
  } else if (entity === 'assign') {
    title = `分配 ${item.students.length} 名学生`;
    label = '确认分配';
    const activeTeachers = detail.teachers.filter(teacher => teacher.active !== false);
    const selected = item.students.length === 1 ? assignedTeacherIds(item.students[0]) : [];
    fields = `<p class="editor-hint">${item.students.map(student => h(student.name)).join('、')}</p>
      <p class="editor-hint">保存后会替换所选学生的负责老师名单。</p>
      ${teacherAssignmentChoices(detail.teachers, selected.length ? selected : activeTeachers.length === 1 ? [activeTeachers[0].openid] : [], { bulk: true })}`;
  } else if (entity === 'unlink') {
    title = '解除家长绑定';
    label = '确认解绑';
    fields = `<p class="editor-hint">解绑后，${h(item.guardianName || '该家长')}将失去访问${h(item.student.name)}资料的权限。其他孩子的绑定继续有效。</p>`;
  } else if (entity === 'delete') {
    title = `删除${entityNames[item.kind]}`;
    label = '确认删除';
    const consequences = {
      organization: '删除后，该机构将从列表移除，原登记码失效，教师、家长和机构管理员均失去访问权限。机构编号可以用于新建机构，原机构的历史档案和作业记录会保留。',
      teacher: '教师将失去本机构的访问权限，并从学生的负责老师名单中移除。历史作业和反馈保留。',
      student: '学生会从在册名单移除，老师和家长失去访问该孩子资料的权限。历史作业和反馈保留。',
      parent: `该家长在本机构的全部${item.childCount ? ` ${item.childCount} 条` : ''}孩子绑定都会解除。学生档案和其他家长的绑定保留。`,
    };
    fields = `<div class="delete-summary"><strong>${h(item.name)}</strong><p>${h(consequences[item.kind])}</p></div>`;
  } else {
    fields = studentFields(item, detail, Boolean(original));
  }
  return `<form id="editor-form" class="editor-form" method="post">
    <header class="editor-head"><div>
      <h2 id="editor-title">${h(title)}</h2>
      ${subtitle ? `<p>${h(subtitle)}</p>` : ''}
    </div>
    <button type="button" class="editor-close" data-action="close-editor" aria-label="关闭">×</button></header>
    <div class="editor-body">${fields}</div>
    <footer class="editor-foot">
      <p class="form-error" role="alert" hidden></p>
      <div class="editor-actions">
        ${action('取消', 'close-editor', { style: 'button button-outline' })}
        <button type="submit" class="button ${entity === 'delete' ? 'button-danger' : 'button-primary'}">${h(label)}</button>
      </div>
    </footer>
  </form>`;
}
