import './membership-orders.css';
import { request } from './api.js';
import { money } from './finance-views.js';
import { createMembershipGrants } from './membership-grants.js';
import { escapeHtml as h, pagination } from './views.js';

const ordersPath = '/tool-membership/orders';
const filtersSelector = '.member-orders-filters';
const pageSize = 20;
const statusLabels = { pending: '待支付', awaiting_ack: '待发货确认', delivered: '已开通', refunded: '已退款', closed: '已关闭' };
const timestamp = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
const count = new Intl.NumberFormat('zh-CN');

function amount(cents, fallback = '—') {
  return Number.isSafeInteger(cents) ? money(cents) : fallback;
}

function time(value) {
  if (value == null) return '—';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? `<time datetime="${date.toISOString()}">${timestamp.format(date)}</time>` : '—';
}

function summaryView(summary) {
  const { orderCount, paidOrderCount, refundedOrderCount, pendingOrderCount, activeMemberCount, grossFen, refundFen, netFen,
    unknownRefundCount } = summary;
  const metrics = [
    ['实付总额', amount(grossFen)],
    [unknownRefundCount ? '已知退款' : '退款总额', amount(refundFen)],
    ['有效会员', count.format(activeMemberCount)],
    ['订单总数', count.format(orderCount)],
    ['已支付订单', count.format(paidOrderCount)],
    ['已退款订单', count.format(refundedOrderCount)],
    ['待支付订单', count.format(pendingOrderCount)],
  ];
  return `<section class="member-orders-summary" aria-labelledby="member-orders-summary-title">
    <h2 class="sr-only" id="member-orders-summary-title">筛选结果统计</h2>
    <div class="member-orders-net">
      <span>订单净额</span><strong>${amount(netFen)}</strong>
      <p>${unknownRefundCount ? `${count.format(unknownRefundCount)} 笔历史退款金额未知，暂无法计算净额。` : '实付减退款，未扣除渠道手续费。'}</p>
    </div>
    <dl class="records member-orders-metrics">
      ${metrics.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
    </dl>
  </section>`;
}

function parentView(parent = {}) {
  const identity = [...new Set([parent.guardianName || parent.guardian, parent.relationship].filter(Boolean))].join(' · ');
  const phones = [...new Set([parent.contact1, parent.contact2].map(value => String(value ?? '').trim()).filter(Boolean))];
  if (!identity && !phones.length) return '<small>家长信息未登记</small>';
  return `<div class="member-orders-parent">
    <small>家长${identity ? ` ${h(identity)}` : ''}</small>
    ${phones.length ? `<small>电话 ${h(phones.join(' / '))}</small>` : ''}
  </div>`;
}

function studentsView(students) {
  if (!Array.isArray(students) || !students.length) return '<span class="member-orders-unbound">未绑定学生</span>';
  return `<ul class="member-orders-students">${students.map(student =>
    `<li><strong>${h(student.name)}</strong><small>${h(student.organizationName || student.organizationId || '—')}</small>
      ${parentView(student.parent || undefined)}
    </li>`
  ).join('')}</ul>`;
}

function teachersView(teachers) {
  if (!Array.isArray(teachers) || !teachers.length) return '<span class="member-orders-unbound">未匹配到教师</span>';
  return `<ul class="member-orders-teachers">${teachers.map(teacher =>
    `<li><strong>${h(teacher.name || '教师')}</strong><small>${h(teacher.organizationName || teacher.organizationId || '—')}</small></li>`
  ).join('')}</ul>`;
}

function orderRow(order) {
  const state = Object.hasOwn(statusLabels, order.state) ? order.state : '';
  const isPaid = state === 'awaiting_ack' || state === 'delivered' || state === 'refunded';
  return `<tr>
    <td data-label="订单号"><strong>${h(order.id)}</strong><small>微信单号 ${h(order.wxOrderId || '—')}</small></td>
    <td data-label="用户与道具"><span>${h(order.openid)}</span><small>道具 ${h(order.productId || '—')}</small></td>
    <td data-label="绑定学生">${studentsView(order.students)}</td>
    <td data-label="教师身份">${teachersView(order.teachers)}</td>
    <td data-label="状态"><span class="status member-orders-state" data-state="${state}"><i aria-hidden="true"></i>${statusLabels[state] || '未知状态'}</span></td>
    <td data-label="实付金额" class="member-orders-amount"><strong>${amount(order.paidFen, isPaid ? '金额未知' : '—')}</strong>
      <small>下单 ${amount(order.priceFen)}</small></td>
    <td data-label="退款金额" class="member-orders-amount"><span>${amount(order.refundedFen, state === 'refunded' ? '金额未知' : '—')}</span></td>
    <td data-label="下单及支付"><div>${time(order.createdAt)}<small>支付 ${time(order.paidAt)}</small></div></td>
    <td data-label="操作">${isPaid ? `<button type="button" class="text-button" data-sync-membership-order="${h(order.id)}">同步微信状态</button>` : '—'}</td>
  </tr>`;
}

function listView(result) {
  const { items, page, pageSize: limit, total } = result;
  return `<section class="records member-orders-ledger" aria-labelledby="member-orders-ledger-title">
    <header class="records-top member-orders-ledger-title">
      <h2 id="member-orders-ledger-title">订单明细</h2><span>日期和时间均为北京时间</span>
    </header>
    ${items.length ? `<div class="table-wrap">
      <table class="records-table member-orders-table" aria-label="会员订单列表">
        <thead><tr><th scope="col">商户订单号</th><th scope="col">用户与道具</th><th scope="col">绑定学生</th><th scope="col">教师身份</th><th scope="col">状态</th>
          <th scope="col">实付金额</th><th scope="col">退款金额</th><th scope="col">下单及支付</th><th scope="col">操作</th></tr></thead>
        <tbody>${items.map(orderRow).join('')}</tbody>
      </table>
    </div>
    ${pagination({ page, pageSize: limit, total, hasMore: page * limit < total }, '会员订单', 'page-membership-orders')}`
    : '<p class="member-orders-message" role="status">当前条件下没有会员订单。</p>'}
  </section>`;
}

function scopeView() {
  return `<header class="organization-heading">
    <div><h1>会员订单</h1><p>查看会员支付与退款订单，管理手动发放的会员资格。</p></div>
  </header>
  <nav class="member-orders-tabs" aria-label="会员订单管理">
    <button type="button" data-member-orders-tab="orders" aria-controls="member-orders-panel" aria-pressed="true">订单明细</button>
    <button type="button" data-member-orders-tab="grants" aria-controls="member-grants-panel" aria-pressed="false">会员发放</button>
  </nav>
  <div id="member-orders-panel">
    <form class="records member-orders-filters" aria-label="筛选会员订单">
      <label class="field"><span>订单关键词</span>
        <input name="keyword" type="search" maxlength="128" placeholder="订单号、姓名或电话" title="支持商户订单号、微信单号、OpenID、道具 ID、绑定学生姓名、家长姓名、教师姓名和家长联系电话">
      </label>
      <label class="field"><span>订单状态</span>
        <select name="state"><option value="">全部状态</option>
          ${Object.entries(statusLabels).map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}
        </select>
      </label>
      <label class="field"><span>下单开始日期</span><input type="date" name="startDate"></label>
      <label class="field"><span>下单结束日期</span><input type="date" name="endDate"></label>
      <button type="reset" class="button button-outline member-orders-reset">重置</button>
      <p class="form-error" data-member-orders-filter-error role="alert" hidden></p>
    </form>
    <div class="member-orders-result" data-member-orders-result></div>
  </div>
  <div id="member-grants-panel" hidden></div>`;
}

function validatedPage(result) {
  if (!Array.isArray(result?.items) || !result.summary || !Number.isSafeInteger(result.total) || result.total < 0
    || !Number.isSafeInteger(result.page) || result.page < 1 || !Number.isSafeInteger(result.pageSize) || result.pageSize < 1) {
    throw new Error('订单列表返回格式异常，请重试。');
  }
  return result;
}

export function createMembershipOrdersWorkspace({ root, handleUnauthorized, showToast }) {
  root.classList.add('member-orders');
  root.hidden = true;
  let scope;

  async function load(page) {
    const current = scope;
    if (!current) return;
    current.page = page;
    const sequence = ++current.sequence;
    const active = () => scope === current && current.sequence === sequence;
    const panel = current.panel;
    panel.setAttribute('aria-busy', 'true');
    panel.innerHTML = '<p class="records member-orders-message" role="status">正在加载会员订单…</p>';
    try {
      const query = new URLSearchParams({ pageSize });
      for (const [key, value] of Object.entries(current.filters)) {
        if (value) query.set(key, value);
      }
      const fetchPage = async number => {
        query.set('page', String(number));
        return validatedPage(await request(ordersPath + '?' + query));
      };
      let result = await fetchPage(page);
      if (!active()) return;
      const last = Math.max(1, Math.ceil(result.total / result.pageSize));
      if (result.page > last) result = await fetchPage(last);
      if (!active()) return;
      current.page = result.page;
      panel.innerHTML = summaryView(result.summary) + listView(result);
    } catch (error) {
      if (active() && !handleUnauthorized(error)) {
        panel.innerHTML = `<div class="records member-orders-message">
          <p role="alert">${h(error.message || '加载会员订单失败。')}</p>
          <button type="button" class="button button-outline" data-reload-membership-orders>重新加载</button>
        </div>`;
      }
    } finally {
      if (active()) panel.setAttribute('aria-busy', 'false');
    }
  }

  function syncDateRange(form) {
    const { startDate, endDate } = form.elements;
    startDate.max = endDate.value;
    endDate.min = startDate.value;
  }

  async function syncOrder(button) {
    const current = scope;
    if (!current || current.syncing) return;
    const id = button.dataset.syncMembershipOrder;
    current.syncing = true;
    button.disabled = true;
    button.textContent = '同步中…';
    try {
      const { status } = await request(`${ordersPath}/${encodeURIComponent(id)}/sync`, { method: 'POST' });
      if (scope !== current) return;
      showToast(`同步完成 · ${statusLabels[status] || '已刷新订单'}`);
      await load(current.page);
    } catch (error) {
      if (scope === current && !handleUnauthorized(error)) showToast(error.message || '同步微信订单失败，请重试。');
    } finally {
      current.syncing = false;
      if (button.isConnected) {
        button.disabled = false;
        button.textContent = '同步微信状态';
      }
    }
  }

  function searchOrders(form, delay = 0) {
    const current = scope;
    if (!current || !form?.matches(filtersSelector)) return;
    clearTimeout(current.filterTimer);
    const filters = Object.fromEntries(new FormData(form));
    const error = form.querySelector('[data-member-orders-filter-error]');
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      error.textContent = '下单开始日期不能晚于结束日期。';
      error.hidden = false;
      return;
    }
    error.hidden = true;
    const search = () => {
      if (scope !== current) return;
      current.filters = { ...filters, keyword: filters.keyword.trim() };
      void load(1);
    };
    if (delay) current.filterTimer = setTimeout(search, delay);
    else search();
  }

  root.addEventListener('submit', event => {
    if (!event.target.matches(filtersSelector)) return;
    event.preventDefault();
    searchOrders(event.target);
  });

  function onKeywordInput(event) {
    const { name, form } = event.target;
    if (!scope || name !== 'keyword' || !form?.matches(filtersSelector)) return;
    if (event.isComposing) clearTimeout(scope.filterTimer);
    else searchOrders(form, 220);
  }

  root.addEventListener('input', onKeywordInput);
  root.addEventListener('compositionend', onKeywordInput);
  root.addEventListener('change', event => {
    const { name, type, form } = event.target;
    if (!form?.matches(filtersSelector)) return;
    if (type === 'date') syncDateRange(form);
    if (type === 'date' || name === 'state') searchOrders(form);
  });

  root.addEventListener('reset', event => {
    const form = event.target;
    if (!form.matches(filtersSelector)) return;
    form.elements.startDate.max = '';
    form.elements.endDate.min = '';
    form.querySelector('[data-member-orders-filter-error]').hidden = true;
    if (scope) {
      clearTimeout(scope.filterTimer);
      scope.filters = {};
      void load(1);
    }
  });

  root.addEventListener('click', event => {
    const button = event.target.closest('button:not(:disabled)');
    if (!scope || !button) return;
    if (button.hasAttribute('data-sync-membership-order')) void syncOrder(button);
    else if (button.dataset.memberOrdersTab) {
      const grants = button.dataset.memberOrdersTab === 'grants';
      for (const tab of root.querySelectorAll('[data-member-orders-tab]')) {
        tab.setAttribute('aria-pressed', String(tab === button));
      }
      scope.ordersPanel.hidden = grants;
      scope.grantsPanel.hidden = !grants;
      if (grants && !scope.grants) {
        scope.grants = createMembershipGrants({
          root: scope.grantsPanel, organizationId: scope.organizationId, handleUnauthorized, showToast, time,
        });
      }
    } else if (button.dataset.action === 'page-membership-orders') void load(Number(button.dataset.key));
    else if (button.hasAttribute('data-reload-membership-orders')) void load(scope.page);
  });

  return {
    show({ organizationId } = {}) {
      if (scope) return;
      root.hidden = false;
      root.innerHTML = scopeView();
      scope = {
        organizationId, filters: {}, page: 1, sequence: 0,
        panel: root.querySelector('[data-member-orders-result]'),
        ordersPanel: root.querySelector('#member-orders-panel'),
        grantsPanel: root.querySelector('#member-grants-panel'),
      };
      return load(1);
    },
    hide() {
      clearTimeout(scope?.filterTimer);
      scope?.grants?.destroy();
      scope = undefined;
      root.hidden = true;
      root.textContent = '';
    },
  };
}
