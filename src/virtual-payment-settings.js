import { request } from './api.js';

const SETTINGS_PATH = '/tool-membership/settings';

function parsePriceFen(value) {
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null;
  const [yuan, decimal = ''] = value.split('.');
  const priceFen = Number(yuan + decimal.padEnd(2, '0'));
  return Number.isSafeInteger(priceFen) && priceFen > 0 ? priceFen : null;
}

function formatPriceYuan(priceFen) {
  const digits = String(priceFen).padStart(3, '0');
  return digits.slice(0, -2) + '.' + digits.slice(-2);
}

export function mountVirtualPaymentSettings(section, { handleUnauthorized, showToast }) {
  section.innerHTML = `<header class="third-party-service-heading">
    <h2 id="third-party-virtual-payment">微信小程序虚拟支付</h2>
    <p class="tools-tool-status" data-payment-status role="status">正在读取…</p>
  </header>
  <p class="third-party-service-help">用于实用工具终身会员开通。配置对当前环境的所有机构生效。</p>
  <form autocomplete="off" novalidate hidden>
    <fieldset class="tools-fields">
      <div class="tools-photo-solving-fields third-party-payment-account">
        <label class="field"><span>AppID</span>
          <input name="appId" type="text" maxlength="18" spellcheck="false" autocapitalize="off"
            aria-describedby="virtual-pay-app-help" required>
          <small id="virtual-pay-app-help">填写当前环境登录使用的小程序 AppID。</small>
        </label>
        <label class="field"><span>OfferID</span>
          <input name="offerId" type="text" maxlength="64" spellcheck="false" autocapitalize="off" required>
        </label>
        <label class="field tools-photo-solving-secret"><span>现网 AppKey</span>
          <input name="appKey" type="text" maxlength="256" autocomplete="off"
            spellcheck="false" autocapitalize="off" aria-describedby="virtual-pay-key-help">
          <small id="virtual-pay-key-help" data-payment-key-help></small>
        </label>
      </div>
      <div class="tools-photo-solving-fields">
        <label class="field"><span id="virtual-pay-product-label">微信道具 ID</span>
          <input name="productId" type="text" maxlength="128" spellcheck="false" autocapitalize="off"
            aria-labelledby="virtual-pay-product-label" aria-describedby="virtual-pay-product-help">
          <small id="virtual-pay-product-help">填写微信公众平台「道具管理」中已发布的会员道具 ID。</small>
        </label>
        <label class="field"><span id="virtual-pay-price-label">会员售价（元）</span>
          <input name="priceYuan" type="text" inputmode="decimal" maxlength="19" required
            aria-labelledby="virtual-pay-price-label" aria-describedby="virtual-pay-price-help">
          <small id="virtual-pay-price-help">用于小程序横幅和下单金额，请与微信道具的现网价格保持一致。</small>
        </label>
      </div>
      <section class="third-party-payment-section" aria-labelledby="virtual-pay-notify-title">
        <h3 id="virtual-pay-notify-title">消息推送</h3>
        <p class="third-party-service-help">与微信公众平台「开发管理 → 消息推送」填写一致。微信后台选择安全模式和 JSON 格式。</p>
        <div class="tools-photo-solving-fields">
          <label class="field"><span id="virtual-pay-token-label">Token</span>
            <input name="notifyToken" type="text" minlength="3" maxlength="32" autocomplete="off"
              spellcheck="false" autocapitalize="off" aria-labelledby="virtual-pay-token-label"
              aria-describedby="virtual-pay-token-help">
            <small id="virtual-pay-token-help" data-payment-token-help></small>
          </label>
          <label class="field"><span id="virtual-pay-aes-label">EncodingAESKey</span>
            <input name="encodingAesKey" type="text" minlength="43" maxlength="43" autocomplete="off"
              spellcheck="false" autocapitalize="off" aria-labelledby="virtual-pay-aes-label"
              aria-describedby="virtual-pay-aes-help">
            <small id="virtual-pay-aes-help" data-payment-aes-help></small>
          </label>
        </div>
      </section>
      <section class="third-party-payment-section" aria-labelledby="virtual-pay-popup-title">
        <h3 id="virtual-pay-popup-title">会员开通弹窗（激励视频后）</h3>
        <div class="tools-ad-toggle tools-photo-solving-enable">
          <div><strong id="virtual-pay-popup-enable-label">启用会员开通弹窗</strong>
            <p id="virtual-pay-popup-enable-help">完整观看或提前关闭激励视频后均可显示。完整观看才会获得广告奖励。已开通会员的用户跳过弹窗。</p>
          </div>
          <label class="tools-switch">
            <input name="rewardPopupEnabled" type="checkbox" role="switch"
              aria-labelledby="virtual-pay-popup-enable-label" aria-describedby="virtual-pay-popup-enable-help">
            <span class="tools-switch-track" aria-hidden="true"></span>
          </label>
        </div>
        <div class="tools-photo-solving-fields">
          <label class="field"><span id="virtual-pay-popup-limit-label">每日显示上限</span>
            <input name="rewardPopupDailyLimit" type="text" inputmode="numeric" required
              aria-labelledby="virtual-pay-popup-limit-label" aria-describedby="virtual-pay-popup-limit-help">
            <small id="virtual-pay-popup-limit-help">按北京时间为每个账号计算，填 0 时不显示。</small>
          </label>
        </div>
      </section>
      <div class="tools-save-controls tools-photo-solving-actions">
        <span data-payment-save-state role="status"></span>
        <button class="button button-primary" type="submit" disabled>保存支付配置</button>
      </div>
    </fieldset>
  </form>
  <p class="form-error third-party-error" data-payment-error role="alert" hidden></p>
  <button class="button button-outline third-party-error" data-payment-retry type="button" hidden>重新加载支付配置</button>`;

  const form = section.querySelector('form');
  const fields = form.elements;
  const fieldset = form.querySelector('fieldset');
  const submit = form.querySelector('button[type="submit"]');
  const status = section.querySelector('[data-payment-status]');
  const error = section.querySelector('[data-payment-error]');
  const retry = section.querySelector('[data-payment-retry]');
  const saveState = section.querySelector('[data-payment-save-state]');
  const keyHelp = section.querySelector('[data-payment-key-help]');
  const tokenHelp = section.querySelector('[data-payment-token-help]');
  const aesHelp = section.querySelector('[data-payment-aes-help]');
  let saved;
  let keyEdited = false;
  let busy = false;
  let disposed = false;
  const active = () => !disposed && section.isConnected;

  function readForm() {
    const appId = fields.appId.value.trim();
    const offerId = fields.offerId.value.trim();
    const key = fields.appKey.value.trim();
    const notifyToken = fields.notifyToken.value.trim();
    const encodingAesKey = fields.encodingAesKey.value.trim();
    const dailyLimit = fields.rewardPopupDailyLimit.value.trim();
    const parsedDailyLimit = Number(dailyLimit);
    const replaced = keyEdited && (key !== saved?.appKey || appId !== saved?.appId || offerId !== saved?.offerId);
    return {
      appId,
      offerId,
      appKey: replaced ? key : '',
      productId: fields.productId.value.trim(),
      priceFen: parsePriceFen(fields.priceYuan.value.trim()),
      notifyToken: notifyToken === saved?.notifyToken ? '' : notifyToken,
      encodingAesKey: encodingAesKey === saved?.encodingAesKey ? '' : encodingAesKey,
      rewardPopupEnabled: fields.rewardPopupEnabled.checked,
      rewardPopupDailyLimit: /^\d+$/.test(dailyLimit) && Number.isSafeInteger(parsedDailyLimit) ? parsedDailyLimit : null,
    };
  }

  function reportError(message = '') {
    error.textContent = message;
    error.hidden = !message;
  }

  function syncForm() {
    const { appId, offerId, appKey, productId, priceFen, notifyToken, encodingAesKey,
      rewardPopupEnabled, rewardPopupDailyLimit } = readForm();
    const dirty = Boolean(saved && (appId !== saved.appId || offerId !== saved.offerId || appKey
      || productId !== saved.productId || priceFen !== saved.priceFen || notifyToken || encodingAesKey
      || rewardPopupEnabled !== saved.rewardPopupEnabled || rewardPopupDailyLimit !== saved.rewardPopupDailyLimit));
    fieldset.disabled = busy;
    submit.disabled = busy || !dirty;
    saveState.textContent = busy ? '正在保存…' : dirty ? '有未保存的修改' : '';
  }

  function apply(result) {
    const { appId, offerId, appKey, hasAppKey, productId, priceFen, notifyToken, encodingAesKey,
      hasNotifyToken, hasEncodingAesKey, paymentAvailable, rewardPopupEnabled = false,
      rewardPopupDailyLimit = 1 } = result || {};
    if (typeof appId !== 'string' || typeof offerId !== 'string'
      || typeof appKey !== 'string' || typeof hasAppKey !== 'boolean' || typeof paymentAvailable !== 'boolean'
      || typeof productId !== 'string' || !Number.isSafeInteger(priceFen) || priceFen <= 0
      || typeof notifyToken !== 'string' || typeof encodingAesKey !== 'string'
      || typeof hasNotifyToken !== 'boolean' || typeof hasEncodingAesKey !== 'boolean'
      || typeof rewardPopupEnabled !== 'boolean' || !Number.isSafeInteger(rewardPopupDailyLimit) || rewardPopupDailyLimit < 0) {
      throw new Error('虚拟支付配置格式异常，请重试。');
    }
    saved = { appId, offerId, appKey, hasAppKey, productId, priceFen, notifyToken, encodingAesKey,
      rewardPopupEnabled, rewardPopupDailyLimit };
    keyEdited = false;
    fields.appId.value = appId;
    fields.offerId.value = offerId;
    fields.appKey.value = appKey;
    fields.productId.value = productId;
    fields.priceYuan.value = formatPriceYuan(priceFen);
    fields.notifyToken.value = notifyToken;
    fields.encodingAesKey.value = encodingAesKey;
    fields.rewardPopupEnabled.checked = rewardPopupEnabled;
    fields.rewardPopupDailyLimit.value = rewardPopupDailyLimit;
    keyHelp.textContent = hasAppKey
      ? '可以直接编辑。AppID 和 OfferID 不变时，留空会保留已保存的 AppKey。'
      : '填写微信公众平台「虚拟支付」基本配置中的现网 AppKey。';
    tokenHelp.textContent = hasNotifyToken ? '已配置。留空保留已保存的 Token。' : '填写 3 至 32 位字母或数字。';
    aesHelp.textContent = hasEncodingAesKey ? '已配置。留空保留已保存的 EncodingAESKey。' : '使用微信后台随机生成的 43 位 EncodingAESKey。';
    let statusText = '配置未完成';
    if (paymentAvailable) statusText = '支付可用';
    else if (hasAppKey && offerId) {
      if (!productId) statusText = '待配置道具';
      else if (!hasNotifyToken || !hasEncodingAesKey) statusText = '待配置消息推送';
      else statusText = '凭据已保存 · 待完成部署';
    }
    status.textContent = statusText;
    status.classList.toggle('tools-tool-connected', paymentAvailable);
    form.hidden = false;
  }

  async function load() {
    if (busy) return;
    busy = true;
    status.textContent = '正在读取…';
    retry.hidden = true;
    reportError();
    try {
      const result = await request(SETTINGS_PATH);
      if (active()) apply(result);
    } catch (failure) {
      if (!active() || handleUnauthorized(failure)) return;
      status.textContent = '读取失败';
      reportError(failure.message);
      retry.hidden = false;
    } finally {
      busy = false;
      if (active()) syncForm();
    }
  }

  function validationError({ appId, offerId, appKey, productId, priceFen, notifyToken, encodingAesKey, rewardPopupDailyLimit }) {
    if (!/^wx[0-9a-fA-F]{16}$/.test(appId)) return ['appId', '请输入有效的小程序 AppID。'];
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(offerId)) return ['offerId', '请输入有效的 OfferID。'];
    if (appKey && !/^[\x21-\x7e]{1,256}$/.test(appKey)) return ['appKey', 'AppKey 须为不含空格的密钥。'];
    if (!appKey && (!saved.hasAppKey || appId !== saved.appId || offerId !== saved.offerId)) {
      return ['appKey', '请填写与 AppID 和 OfferID 对应的 AppKey。'];
    }
    if (productId && !/^[A-Za-z0-9_-]{1,128}$/.test(productId)) {
      return ['productId', '微信道具 ID 仅支持字母、数字、下划线和连字符。'];
    }
    if (priceFen === null) return ['priceYuan', '请输入大于 0 的有效金额，最多两位小数。'];
    if (notifyToken && !/^[A-Za-z0-9]{3,32}$/.test(notifyToken)) {
      return ['notifyToken', '推送 Token 须为 3 至 32 位字母或数字。'];
    }
    if (encodingAesKey && !/^[A-Za-z0-9+/]{43}$/.test(encodingAesKey)) {
      return ['encodingAesKey', '请输入微信后台生成的 43 位 EncodingAESKey。'];
    }
    if (rewardPopupDailyLimit === null) return ['rewardPopupDailyLimit', '请输入有效的每日显示次数，填 0 表示不展示。'];
    return null;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const body = readForm();
    const problem = validationError(body);
    if (problem) {
      const [name, message] = problem;
      fields[name].setAttribute('aria-invalid', 'true');
      fields[name].focus();
      reportError(message);
      return;
    }
    reportError();
    busy = true;
    syncForm();
    try {
      const result = await request(SETTINGS_PATH, { method: 'PUT', body });
      if (!active()) return;
      apply(result);
      showToast('微信虚拟支付配置已保存。');
    } catch (failure) {
      if (active() && !handleUnauthorized(failure)) reportError(failure.message);
    } finally {
      busy = false;
      if (active()) syncForm();
    }
  });

  form.addEventListener('input', event => {
    if (event.target === fields.appKey) keyEdited = true;
    form.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
    reportError();
    syncForm();
  });
  retry.addEventListener('click', load);
  void load();
  return () => {
    disposed = true;
    saved = undefined;
    fields.appKey.value = '';
    fields.notifyToken.value = '';
    fields.encodingAesKey.value = '';
  };
}
