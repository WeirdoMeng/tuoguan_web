import { request } from './api.js';
import photoSolvingArtwork from './photo-solving.png';
import { mountVirtualPaymentSettings } from './virtual-payment-settings.js';

export { photoSolvingArtwork };
export const photoSolvingToolKey = 'photo-solving';

const SETTINGS_PATH = '/tools/photo-solving';

export function createThirdPartyWorkspace({ root, handleUnauthorized, showToast }) {
  let dispose = null;
  return {
    show() {
      if (dispose) return;
      root.hidden = false;
      dispose = mountSettings(root, { handleUnauthorized, showToast });
    },
    hide() {
      dispose?.();
      dispose = null;
      root.hidden = true;
      root.textContent = '';
    },
  };
}

function mountSettings(section, { handleUnauthorized, showToast }) {
  section.innerHTML = `<header class="organization-heading">
    <div><h1>三方信息</h1><p>管理全部机构共用的第三方服务配置。</p></div>
  </header>
  <section class="records third-party-service third-party-payment" data-virtual-payment aria-labelledby="third-party-virtual-payment"></section>
  <p data-photo-loading role="status">正在读取配置…</p>
  <form class="third-party-form" autocomplete="off" novalidate hidden>
    <fieldset class="tools-fields third-party-services">
      <section class="records third-party-service third-party-solver" aria-labelledby="third-party-doubao">
        <header class="third-party-service-heading">
          <h2 id="third-party-doubao">豆包解题</h2>
          <p class="tools-tool-status" data-photo-doubao-status role="status"></p>
        </header>
        <div class="tools-ad-toggle tools-photo-solving-enable">
        <div><strong id="tools-photo-solving-enabled">启用拍照解题</strong>
          <p id="tools-photo-solving-enable-help">完整填写配置后，可开启小程序端的解题服务。</p></div>
        <label class="tools-switch">
          <input type="checkbox" role="switch" name="enabled" aria-labelledby="tools-photo-solving-enabled"
            aria-describedby="tools-photo-solving-enable-help">
          <span class="tools-switch-track" aria-hidden="true"></span>
        </label>
        </div>
        <div class="tools-photo-solving-fields">
          <label class="field"><span>智能体 ID（Bot ID）</span>
            <input type="text" name="botId" inputmode="numeric" maxlength="32" spellcheck="false" autocomplete="off">
          </label>
          <label class="field"><span>Access Key ID</span>
            <input type="text" name="accessKeyId" maxlength="256" spellcheck="false" autocomplete="off" autocapitalize="off">
          </label>
          <label class="field tools-photo-solving-secret"><span id="tools-photo-solving-secret-label">Secret Access Key</span>
            <input type="text" name="secretAccessKey" maxlength="256" autocomplete="off" spellcheck="false" autocapitalize="off"
              aria-labelledby="tools-photo-solving-secret-label" aria-describedby="tools-photo-solving-secret-help">
            <small id="tools-photo-solving-secret-help" data-photo-secret-help></small>
          </label>
        </div>
      </section>
      <section class="records third-party-service" aria-labelledby="third-party-youdao">
        <header class="third-party-service-heading">
          <h2 id="third-party-youdao">有道切题与识别</h2>
          <p class="tools-tool-status" data-photo-youdao-status role="status"></p>
        </header>
        <p class="third-party-service-help">用于自动框题，以及选题导出时的文字和公式识别。</p>
        <div class="tools-photo-solving-fields">
          <label class="field"><span>App ID</span>
            <input type="text" name="youdaoAppId" maxlength="128" spellcheck="false" autocomplete="off" autocapitalize="off">
          </label>
          <label class="field"><span id="tools-youdao-secret-label">App Secret</span>
            <input type="text" name="youdaoAppSecret" maxlength="256" autocomplete="off" spellcheck="false" autocapitalize="off"
              aria-labelledby="tools-youdao-secret-label" aria-describedby="tools-youdao-secret-help">
            <small id="tools-youdao-secret-help" data-photo-youdao-secret-help></small>
          </label>
        </div>
      </section>
      <section class="records third-party-service" aria-labelledby="third-party-textin">
        <header class="third-party-service-heading">
          <h2 id="third-party-textin">合合信息 TextIn 擦除</h2>
          <p class="tools-tool-status" data-photo-textin-status role="status"></p>
        </header>
        <p class="third-party-service-help">用于清除试卷上的手写笔迹。</p>
        <div class="tools-photo-solving-fields">
          <label class="field"><span>TextIn App ID</span>
            <input type="text" name="textinAppId" maxlength="128" spellcheck="false"
              autocomplete="off" autocapitalize="off">
          </label>
          <label class="field"><span>TextIn Secret Code</span>
            <input type="text" name="textinSecretCode" maxlength="256" autocomplete="off"
              spellcheck="false" autocapitalize="off" aria-describedby="tools-textin-secret-help">
            <small id="tools-textin-secret-help" data-photo-textin-secret-help></small>
          </label>
        </div>
      </section>
    </fieldset>
    <div class="tools-save-controls tools-photo-solving-actions">
      <span data-photo-save-status role="status"></span>
      <button type="submit" class="button button-primary" disabled>保存配置</button>
    </div>
  </form>
  <p class="form-error third-party-error" data-photo-error role="alert" hidden></p>
  <button type="button" class="button button-outline third-party-error" data-photo-retry hidden>重新加载配置</button>`;
  const form = section.querySelector('.third-party-form');
  const disposePayment = mountVirtualPaymentSettings(section.querySelector('[data-virtual-payment]'),
    { handleUnauthorized, showToast });
  const fields = form.elements;
  const loading = section.querySelector('[data-photo-loading]');
  const retry = section.querySelector('[data-photo-retry]');
  const error = section.querySelector('[data-photo-error]');
  const submit = form.querySelector('button[type="submit"]');
  let saved = null;
  let youdaoSecretEdited = false;
  let textinSecretEdited = false;
  let busy = false;
  let disposed = false;
  const active = () => !disposed && section.isConnected;

  function reportError(message = '', field) {
    const group = field?.closest('.tools-photo-solving-fields');
    if (group) group.before(error);
    else form.after(error);
    error.textContent = message;
    error.hidden = !message;
  }

  function showStatus(selector, message, configured) {
    const status = section.querySelector(selector);
    status.textContent = message;
    status.classList.toggle('tools-tool-connected', configured);
  }

  function readForm() {
    const youdaoAppId = fields.youdaoAppId.value.trim();
    const youdaoSecret = fields.youdaoAppSecret.value.trim();
    const resendYoudaoSecret = youdaoSecretEdited && youdaoAppId !== saved?.youdaoAppId;
    const textinAppId = fields.textinAppId.value.trim();
    const textinSecret = fields.textinSecretCode.value.trim();
    const resendTextinSecret = textinSecretEdited && textinAppId !== saved?.textinAppId;
    const enteredSecret = fields.secretAccessKey.value.trim();
    return {
      youdaoAppId,
      youdaoAppSecret: youdaoSecret === saved?.youdaoAppSecret && !resendYoudaoSecret ? '' : youdaoSecret,
      textinAppId,
      textinSecretCode: textinSecret === saved?.textinSecretCode && !resendTextinSecret ? '' : textinSecret,
      enabled: fields.enabled.checked,
      botId: fields.botId.value.trim(),
      accessKeyId: fields.accessKeyId.value.trim(),
      secretAccessKey: enteredSecret === saved?.secretAccessKey ? '' : enteredSecret,
    };
  }

  function hasYoudaoChanges({ youdaoAppId, youdaoAppSecret }) {
    return youdaoAppId !== saved.youdaoAppId || Boolean(youdaoAppSecret);
  }

  function hasEraseChanges({ textinAppId, textinSecretCode }) {
    return textinAppId !== saved.textinAppId || Boolean(textinSecretCode);
  }

  function hasDoubaoChanges({ enabled, botId, accessKeyId, secretAccessKey }) {
    return enabled !== saved.enabled || botId !== saved.botId || accessKeyId !== saved.accessKeyId
      || Boolean(secretAccessKey);
  }

  function hasChanges(draft) {
    return saved && (hasYoudaoChanges(draft) || hasEraseChanges(draft) || hasDoubaoChanges(draft));
  }

  function syncForm() {
    const dirty = hasChanges(readForm());
    form.querySelector('fieldset').disabled = busy;
    submit.disabled = busy || !dirty;
    form.querySelector('[data-photo-save-status]').textContent = busy ? '正在保存…' : dirty ? '有未保存的修改' : '';
    form.querySelector('[data-photo-secret-help]').textContent = saved?.secretConfigured
      ? '可以直接编辑。留空时保留已保存的密钥。'
      : '还未保存密钥。';
    form.querySelector('[data-photo-youdao-secret-help]').textContent = saved?.hasYoudaoAppSecret
      ? '可以直接编辑。App ID 不变时，留空会保留原密钥。清空 App ID 和 App Secret 可移除配置。'
      : '填写 App ID 和 App Secret，用于拍照自动切题和试卷选题。';
    form.querySelector('[data-photo-textin-secret-help]').textContent = saved?.hasTextinSecretCode
      ? 'App ID 不变时留空保留原密钥，更换时请重填。清空 App ID 和 Secret Code 可移除凭据。'
      : '请填写与 TextIn App ID 对应的 Secret Code。';
  }

  function apply(response) {
    if (typeof response?.botId !== 'string' || typeof response.accessKeyId !== 'string'
      || typeof response.secretAccessKey !== 'string' || typeof response.enabled !== 'boolean'
      || typeof response.secretConfigured !== 'boolean'
      || (response.youdaoAppId !== undefined && typeof response.youdaoAppId !== 'string')
      || (response.youdaoAppSecret !== undefined && typeof response.youdaoAppSecret !== 'string')
      || (response.hasYoudaoAppSecret !== undefined && typeof response.hasYoudaoAppSecret !== 'boolean')
      || (response.textinAppId !== undefined && typeof response.textinAppId !== 'string')
      || (response.textinSecretCode !== undefined && typeof response.textinSecretCode !== 'string')
      || (response.hasTextinSecretCode !== undefined && typeof response.hasTextinSecretCode !== 'boolean')) {
      throw new Error('三方服务配置格式异常，请重试。');
    }
    const {
      botId, accessKeyId, secretAccessKey, enabled, secretConfigured,
      youdaoAppId = '', youdaoAppSecret = '', hasYoudaoAppSecret = false,
      textinAppId = '', textinSecretCode = '', hasTextinSecretCode = false,
    } = response;
    saved = {
      botId, accessKeyId, secretAccessKey, enabled, secretConfigured,
      youdaoAppId, youdaoAppSecret, hasYoudaoAppSecret,
      textinAppId, textinSecretCode, hasTextinSecretCode,
    };
    youdaoSecretEdited = false;
    textinSecretEdited = false;
    fields.botId.value = botId;
    fields.accessKeyId.value = accessKeyId;
    fields.enabled.checked = enabled;
    fields.secretAccessKey.value = secretAccessKey;
    fields.youdaoAppId.value = youdaoAppId;
    fields.youdaoAppSecret.value = youdaoAppSecret;
    fields.textinAppId.value = textinAppId;
    fields.textinSecretCode.value = textinSecretCode;
    const doubao = Boolean(botId && accessKeyId && secretConfigured);
    const youdao = Boolean(youdaoAppId && hasYoudaoAppSecret);
    const textin = Boolean(textinAppId && hasTextinSecretCode);
    showStatus('[data-photo-doubao-status]', !doubao ? '配置未完成' : enabled ? '已启用' : '已配置 · 未启用', doubao && enabled);
    showStatus('[data-photo-youdao-status]', youdao ? '凭据已保存' : '凭据未配置', youdao);
    showStatus('[data-photo-textin-status]', textin ? '凭据已保存' : '凭据未配置', textin);
    form.hidden = false;
    syncForm();
  }

  async function load() {
    if (busy) return;
    busy = true;
    retry.hidden = true;
    loading.hidden = false;
    reportError();
    try {
      const result = await request(SETTINGS_PATH);
      if (active()) apply(result);
    } catch (failure) {
      if (!active() || handleUnauthorized(failure)) return;
      retry.hidden = false;
      reportError(failure.message);
    } finally {
      busy = false;
      if (active()) {
        loading.hidden = true;
        if (saved) syncForm();
      }
    }
  }

  function photoSolvingValidationError({ enabled, botId, accessKeyId, secretAccessKey }) {
    if ((enabled || botId) && !/^\d{1,32}$/.test(botId)) {
      return ['botId', '请输入有效的智能体 ID（1 至 32 位数字）。'];
    }
    if ((enabled || accessKeyId) && !/^[A-Za-z0-9_-]{1,256}$/.test(accessKeyId)) {
      return ['accessKeyId', '请输入有效的 Access Key ID。'];
    }
    if (secretAccessKey && !/^[\x21-\x7e]{1,256}$/.test(secretAccessKey)) {
      return ['secretAccessKey', 'Secret Access Key 须为不含空格的密钥。'];
    }
    if (!secretAccessKey && ((enabled && !saved.secretConfigured) || (accessKeyId !== saved.accessKeyId && saved.secretConfigured))) {
      return ['secretAccessKey', '请填写与 Access Key ID 对应的 Secret Access Key。'];
    }
    return null;
  }

  function youdaoValidationError({ youdaoAppId, youdaoAppSecret }) {
    if (!youdaoAppId && saved.youdaoAppId && fields.youdaoAppSecret.value.trim()) {
      return ['youdaoAppSecret', '请同时清空 App ID 和 App Secret 后再移除有道配置。'];
    }
    if ((youdaoAppId || youdaoAppSecret) && !/^[A-Za-z0-9_-]{1,128}$/.test(youdaoAppId)) {
      return ['youdaoAppId', '请输入有效的有道 App ID。'];
    }
    if (youdaoAppSecret && !/^[\x21-\x7e]{1,256}$/.test(youdaoAppSecret)) {
      return ['youdaoAppSecret', 'App Secret 须为不含空格的密钥。'];
    }
    if (youdaoAppId && !youdaoAppSecret && (youdaoAppId !== saved.youdaoAppId || !saved.hasYoudaoAppSecret)) {
      return ['youdaoAppSecret', '请填写与有道 App ID 对应的 App Secret。'];
    }
    return null;
  }

  function eraseValidationError({ textinAppId, textinSecretCode }) {
    if (!textinAppId && saved.textinAppId && fields.textinSecretCode.value.trim()) {
      return ['textinSecretCode', '请同时清空 Secret Code 后再移除 TextIn 凭据。'];
    }
    if (!textinAppId && !textinSecretCode) return null;
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(textinAppId)) {
      return ['textinAppId', '请输入有效的 TextIn App ID。'];
    }
    if (textinSecretCode && !/^[\x21-\x7e]{1,256}$/.test(textinSecretCode)) {
      return ['textinSecretCode', 'TextIn Secret Code 须为不含空格的密钥。'];
    }
    if (!textinSecretCode && (textinAppId !== saved.textinAppId || !saved.hasTextinSecretCode)) {
      return ['textinSecretCode', '请填写与 TextIn App ID 对应的 Secret Code。'];
    }
    return null;
  }

  async function save(event) {
    event.preventDefault();
    if (!saved || busy || submit.disabled) return;
    const draft = readForm();
    const changedDoubao = hasDoubaoChanges(draft);
    const changedYoudao = hasYoudaoChanges(draft);
    const changedErase = hasEraseChanges(draft);
    const problem = (changedDoubao && photoSolvingValidationError(draft))
      || (changedYoudao && youdaoValidationError(draft)) || (changedErase && eraseValidationError(draft));
    if (problem) {
      const input = fields.namedItem(problem[0]);
      input.setAttribute('aria-invalid', 'true');
      reportError(problem[1], input);
      input.focus();
      return;
    }
    reportError();
    busy = true;
    syncForm();
    try {
      const { youdaoAppId, youdaoAppSecret, textinAppId, textinSecretCode, ...doubao } = draft;
      const body = {
        ...(changedDoubao && doubao),
        ...(changedYoudao && { youdaoAppId, youdaoAppSecret }),
        ...(changedErase && {
          textinAppId, ...(textinSecretCode && { textinSecretCode }),
        }),
      };
      const result = await request(SETTINGS_PATH, { method: 'PUT', body });
      if (!active()) return;
      if (changedYoudao && (typeof result?.youdaoAppId !== 'string' || typeof result.hasYoudaoAppSecret !== 'boolean')) {
        throw new Error('当前后端尚未返回有道配置，请更新后端后重试。');
      }
      if (changedErase && (result?.textinAppId !== textinAppId
        || result.hasTextinSecretCode !== Boolean(textinAppId))) {
        throw new Error('TextIn 配置未生效，请检查后端后重试。');
      }
      apply(result);
      showToast('三方服务配置已保存。');
    } catch (failure) {
      if (active() && !handleUnauthorized(failure)) reportError(failure.message);
    } finally {
      busy = false;
      if (active()) syncForm();
    }
  }

  form.addEventListener('input', event => {
    if (event.target === fields.youdaoAppSecret) youdaoSecretEdited = true;
    if (event.target === fields.textinSecretCode) textinSecretEdited = true;
    form.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
    reportError();
    syncForm();
  });
  form.addEventListener('submit', save);
  retry.addEventListener('click', load);
  void load();
  return () => {
    disposed = true;
    saved = null;
    form.reset();
    disposePayment();
  };
}
