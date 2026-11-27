import { request } from './api.js';
import { escapeHtml as h, pagination } from './views.js';

const grantsPath = '/tool-membership/grants';
const pageSize = 10;

function workspaceView() {
  return `<section class="records member-grants-section" aria-labelledby="member-grants-parents-title">
    <header class="records-top member-orders-ledger-title">
      <h2 id="member-grants-parents-title">发放会员</h2>
    </header>
    <form class="member-grants-filters" data-grant-parent-filters aria-label="查找家长">
      <label class="field"><span>机构</span><select name="organizationId" required disabled></select></label>
      <label class="field"><span>家长关键词</span>
        <input name="keyword" type="search" maxlength="128" placeholder="家长姓名、联系电话或学生姓名">
      </label>
      <button type="submit" class="button button-primary" disabled>查询家长</button>
    </form>
    <div data-grant-parents></div>
  </section>
  <section class="records member-grants-section" aria-labelledby="member-grants-list-title">
    <header class="records-top member-orders-ledger-title">
      <h2 id="member-grants-list-title">已发放资格</h2>
    </header>
    <form class="member-grants-filters" data-grant-list-filters aria-label="筛选已发放资格">
      <label class="field"><span>机构</span><select name="organizationId" disabled><option value="">全部机构</option></select></label>
      <label class="field"><span>家长关键词</span>
        <input name="keyword" type="search" maxlength="128" placeholder="家长姓名、电话或学生姓名">
      </label>
      <div class="member-orders-filter-actions">
        <button type="submit" class="button button-primary">查询</button>
        <button type="reset" class="button button-outline">重置</button>
      </div>
    </form>
    <div data-grant-list></div>
  </section>
  <dialog class="member-grants-dialog" aria-labelledby="member-grants-dialog-title" aria-describedby="member-grants-dialog-description">
    <form>
      <header class="editor-head"><div><h2 id="member-grants-dialog-title"></h2></div></header>
      <div class="editor-body">
        <p id="member-grants-dialog-description"></p>
        <p class="member-grants-dialog-context" data-grant-dialog-context></p>
      </div>
      <footer class="editor-foot">
        <p class="form-error" role="alert" hidden></p>
        <div class="editor-actions">
          <button type="button" class="button button-outline" data-grant-cancel autofocus>返回</button>
          <button type="submit" class="button" data-grant-confirm></button>
        </div>
      </footer>
    </form>
  </dialog>`;
}

function guardianLabel(item) {
  return item.guardianName || '未登记姓名的家长';
}

function studentNames(item) {
  return Array.isArray(item.studentNames) ? item.studentNames.join('、') : '';
}

function rowView(item, isParents, time) {
  const phones = [...new Set([item.contact1, item.contact2].filter(Boolean))];
  const action = isParents
    ? item.grantActive
      ? '<span class="status member-grants-active"><i aria-hidden="true"></i>已发放</span>'
      : `<button type="button" class="text-button" data-grant-id="${h(item.id)}">发放会员</button>`
    : `<button type="button" class="text-button text-button-danger" data-revoke-id="${h(item.id)}">取消资格</button>`;
  return `<tr>
    <td data-label="家长"><strong>${h(guardianLabel(item))}</strong></td>
    ${isParents ? '' : `<td data-label="机构"><span>${h(item.organizationName || item.organizationId || '—')}</span></td>`}
    <td data-label="联系电话"><span>${h(phones.join(' / ') || '—')}</span></td>
    <td data-label="绑定学生"><span>${h(studentNames(item) || '—')}</span></td>
    ${isParents ? '' : `<td data-label="发放时间"><span>${time(item.grantedAt)}</span></td>`}
    <td data-label="操作">${action}</td>
  </tr>`;
}

function listView(result, isParents, time, filtered) {
  if (!result.items.length) {
    const message = isParents ? '没有找到符合条件的家长。'
      : filtered ? '没有符合条件的已发放资格。' : '暂无手动发放的会员资格。';
    return `<p class="member-orders-message" role="status">${message}</p>`;
  }
  const label = isParents ? '家长查询结果' : '已发放会员';
  const columns = isParents
    ? ['家长', '联系电话', '绑定学生', '操作']
    : ['家长', '机构', '联系电话', '绑定学生', '发放时间', '操作'];
  return `<div class="table-wrap">
    <table class="records-table member-orders-table member-grants-table" aria-label="${label}">
      <thead><tr>${columns.map(column => `<th scope="col">${column}</th>`).join('')}</tr></thead>
      <tbody>${result.items.map(item => rowView(item, isParents, time)).join('')}</tbody>
    </table>
  </div>
  ${pagination(result, label, isParents ? 'page-grant-parents' : 'page-membership-grants')}`;
}

function checkedPage(result) {
  if (!Array.isArray(result?.items) || !Number.isSafeInteger(result.total) || result.total < 0
    || !Number.isSafeInteger(result.page) || result.page < 1 || !Number.isSafeInteger(result.pageSize) || result.pageSize < 1) {
    throw new Error('列表数据格式异常，请重试。');
  }
  return { ...result, hasMore: result.page * result.pageSize < result.total };
}

export function createMembershipGrants({ root, organizationId, handleUnauthorized, showToast, time }) {
  root.innerHTML = workspaceView();
  const form = root.querySelector('[data-grant-parent-filters]');
  const grantForm = root.querySelector('[data-grant-list-filters]');
  const organization = form.elements.organizationId;
  const grantOrganization = grantForm.elements.organizationId;
  const search = form.querySelector('button');
  const dialog = root.querySelector('dialog');
  const cancel = dialog.querySelector('[data-grant-cancel]');
  const confirm = dialog.querySelector('[data-grant-confirm]');
  const actionError = dialog.querySelector('.form-error');
  const parents = { panel: root.querySelector('[data-grant-parents]'), page: 1, sequence: 0, items: [], filters: {} };
  const grants = { panel: root.querySelector('[data-grant-list]'), page: 1, sequence: 0, items: [], filters: {} };
  let selected;
  let busy = false;
  let destroyed = false;

  function showLoadError(panel, error, key, fallback) {
    panel.innerHTML = `<div class="member-orders-message">
      <p role="alert">${h(error.message || fallback)}</p>
      <button type="button" class="button button-outline" data-grant-retry="${key}">重新加载</button>
    </div>`;
  }

  async function loadList(state, page) {
    const isParents = state === parents;
    state.page = page;
    state.items = [];
    const sequence = ++state.sequence;
    const active = () => !destroyed && state.sequence === sequence;
    if (isParents && !state.filters.organizationId) {
      state.panel.removeAttribute('aria-busy');
      state.panel.innerHTML = '<p class="member-orders-message" role="status">选择机构后查看家长。</p>';
      return;
    }
    state.panel.setAttribute('aria-busy', 'true');
    state.panel.innerHTML = '<p class="member-orders-message" role="status">正在加载…</p>';
    try {
      const query = new URLSearchParams({ pageSize, ...state.filters });
      const path = isParents ? grantsPath + '/parents' : grantsPath;
      const fetchPage = async number => {
        query.set('page', number);
        return checkedPage(await request(path + '?' + query));
      };
      let result = await fetchPage(page);
      if (!active()) return;
      const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
      if (result.page > lastPage) result = await fetchPage(lastPage);
      if (!active()) return;
      state.page = result.page;
      state.items = result.items;
      state.panel.innerHTML = listView(result, isParents, time, Object.values(state.filters).some(Boolean));
    } catch (error) {
      if (active() && !handleUnauthorized(error)) {
        showLoadError(state.panel, error, isParents ? 'parents' : 'grants', '加载列表失败。');
      }
    } finally {
      if (active()) state.panel.removeAttribute('aria-busy');
    }
  }

  function searchParents() {
    parents.filters = { organizationId: organization.value, keyword: form.elements.keyword.value.trim() };
    search.disabled = !parents.filters.organizationId;
    void loadList(parents, 1);
  }

  function searchGrants() {
    grants.filters = { organizationId: grantOrganization.value, keyword: grantForm.elements.keyword.value.trim() };
    void loadList(grants, 1);
  }

  async function loadOrganizations() {
    organization.innerHTML = '<option value="">正在加载机构…</option>';
    parents.panel.innerHTML = '<p class="member-orders-message" role="status">正在加载机构…</p>';
    try {
      const result = await request('/organizations');
      if (destroyed) return;
      if (!Array.isArray(result?.items)) throw new Error('机构列表数据格式异常，请重试。');
      const items = result.items;
      const options = items.map(item => `<option value="${h(item.id)}">${h(item.name || item.id)}</option>`).join('');
      organization.innerHTML = `<option value="">${items.length ? '请选择机构' : '暂无机构'}</option>${options}`;
      if (items.some(item => String(item.id) === organizationId)) organization.value = organizationId;
      organization.disabled = !items.length;
      grantOrganization.innerHTML = '<option value="">全部机构</option>' + options;
      grantOrganization.disabled = !items.length;
      if (items.length) searchParents();
      else parents.panel.innerHTML = '<p class="member-orders-message" role="status">暂无机构可选。</p>';
    } catch (error) {
      if (!destroyed && !handleUnauthorized(error)) {
        organization.innerHTML = '<option value="">机构加载失败</option>';
        showLoadError(parents.panel, error, 'organizations', '加载机构失败。');
      }
    }
  }

  function openAction(id, revoke) {
    if (dialog.open || busy) return;
    const item = (revoke ? grants : parents).items.find(candidate => String(candidate.id) === id);
    if (!item) return;
    selected = { id, revoke, organizationId: parents.filters.organizationId };
    const name = guardianLabel(item);
    dialog.querySelector('h2').textContent = revoke ? '取消会员资格' : '确认发放会员';
    dialog.querySelector('#member-grants-dialog-description').textContent = revoke
      ? `确定取消「${name}」的手动发放资格吗？该家长已购买的会员权益继续有效。`
      : `确定向「${name}」的微信账号发放实用工具终身会员吗？`;
    const organizationName = revoke ? item.organizationName : organization.selectedOptions[0]?.textContent;
    dialog.querySelector('[data-grant-dialog-context]').textContent = [
      organizationName, studentNames(item), item.contact1 || item.contact2,
    ].filter(Boolean).join(' · ');
    confirm.textContent = revoke ? '确认取消资格' : '确认发放';
    confirm.classList.toggle('button-danger', revoke);
    confirm.classList.toggle('button-primary', !revoke);
    actionError.hidden = true;
    dialog.showModal();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    searchParents();
  });
  organization.addEventListener('change', searchParents);
  grantForm.addEventListener('submit', event => {
    event.preventDefault();
    searchGrants();
  });
  grantForm.addEventListener('reset', () => {
    grants.filters = {};
    void loadList(grants, 1);
  });
  grantOrganization.addEventListener('change', searchGrants);
  root.addEventListener('click', event => {
    const data = event.target.closest('button:not(:disabled)')?.dataset;
    if (!data) return;
    if (data.grantId) openAction(data.grantId, false);
    else if (data.revokeId) openAction(data.revokeId, true);
    else if (data.grantRetry === 'organizations') void loadOrganizations();
    else if (data.grantRetry === 'parents') void loadList(parents, parents.page);
    else if (data.grantRetry === 'grants') void loadList(grants, grants.page);
    else if (data.action === 'page-grant-parents') void loadList(parents, Number(data.key));
    else if (data.action === 'page-membership-grants') void loadList(grants, Number(data.key));
  });
  cancel.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    if (busy) event.preventDefault();
  });
  dialog.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !selected) return;
    const { id, revoke, organizationId: selectedOrganizationId } = selected;
    busy = cancel.disabled = confirm.disabled = true;
    actionError.hidden = true;
    try {
      if (revoke) await request(grantsPath + '/' + encodeURIComponent(id), { method: 'DELETE' });
      else await request(grantsPath, { method: 'POST', body: { organizationId: selectedOrganizationId, parentId: id } });
      if (destroyed) return;
      dialog.close();
      showToast(revoke ? '已取消发放资格' : '会员资格已发放');
      if (parents.filters.organizationId) void loadList(parents, parents.page);
      void loadList(grants, revoke ? grants.page : 1);
    } catch (error) {
      if (!destroyed && !handleUnauthorized(error)) {
        actionError.textContent = error.message || '操作失败，请重试。';
        actionError.hidden = false;
      }
    } finally {
      busy = cancel.disabled = confirm.disabled = false;
    }
  });

  void loadOrganizations();
  void loadList(grants, 1);
  return { destroy() {
    destroyed = true;
    if (dialog.open) dialog.close();
  } };
}
