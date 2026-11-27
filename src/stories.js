import './stories.css';
import { request } from './api.js';
import { escapeHtml as h } from './views.js';

export const storyToolKey = 'story-library';
export const idiomStoryToolKey = 'idiom-stories';
const storyPath = '/stories';
const libraryNames = new Map([[storyToolKey, '启蒙故事管理'], [idiomStoryToolKey, '成语故事管理']]);
const pageSize = 15;
const storyId = /^[A-Za-z0-9_-]{1,64}$/;
const maxCover = 8 * 1024 ** 2;
const maxAudio = 24 * 1024 ** 2;
const maxTranscriptLength = 12000;

function button(label, action, { style = 'button button-outline', key, disabled = false } = {}) {
  return `<button type="button" class="${style}" data-story-action="${action}"${key == null ? '' : ` data-key="${h(key)}"`}${disabled ? ' disabled' : ''}>${h(label)}</button>`;
}

function dialogHead(title, id) {
  return `<header class="editor-head">
    <div><h2 id="${id}">${h(title)}</h2></div>
    <button type="button" class="editor-close" data-story-action="close" aria-label="关闭${h(title)}">×</button>
  </header>`;
}

function dialogFoot(label) {
  return `<footer class="editor-foot">
    <p class="form-error" data-story-error role="alert" hidden></p>
    <div class="editor-actions">
      ${button('取消', 'close')}
      <button type="submit" class="button button-primary">${h(label)}</button>
    </div>
  </footer>`;
}

function mediaUrl(url) {
  return typeof url === 'string' && url.startsWith('/admin-api/stories/media/') ? url : '';
}

function mediaPreview(kind, url, title) {
  if (!url) return '';
  return kind === 'cover'
    ? `<img class="story-media-preview" src="${h(url)}" alt="${h(title)}">`
    : `<audio controls preload="metadata" src="${h(url)}" aria-label="${h(title)}"></audio>`;
}

function storyRow(story) {
  const { id, title, description, published, order, adEnabled, adProbability } = story;
  const cover = mediaUrl(story.coverUrl);
  return `<article class="story-row">
    <div class="story-thumbnail">${cover ? `<img loading="lazy" src="${h(cover)}" alt="">` : ''}</div>
    <div class="story-row-copy">
      <h3>${h(title)}</h3>
      <p class="story-metadata"><span class="story-state${published ? ' is-published' : ''}">${published ? '已上架' : '草稿'}</span><span>排序 ${h(order)}</span>
        <span>激励视频${adEnabled ? ' ' + h(adProbability ?? 0) + '%' : '关闭'}</span></p>
      ${description ? `<p class="story-description">${h(description)}</p>` : ''}
    </div>
    <div class="story-row-actions">
      ${button('试听', 'preview', { style: 'text-button', key: id })}
      ${button('编辑', 'edit', { style: 'text-button', key: id })}
      ${button('删除', 'delete', { style: 'text-button text-button-danger', key: id })}
    </div>
  </article>`;
}

function listView(current) {
  const page = current.result;
  const totalPages = page ? Math.max(1, Math.ceil(page.total / page.pageSize)) : 1;
  return `${dialogHead(libraryNames.get(current.toolKey), 'stories-title')}
    <div class="editor-body story-list-body" aria-busy="${current.loading}">
      <div class="story-toolbar">
        <form data-stories-search class="story-search">
          <label class="sr-only" for="stories-keyword">搜索故事</label>
          <input id="stories-keyword" class="story-search-input" type="search" name="keyword" maxlength="100"
            value="${h(current.search)}" placeholder="搜索故事标题或简介">
          <label class="select-filters story-search-status"><span class="sr-only">发布状态</span>
            <select id="stories-status" name="status">
              <option value="">全部状态</option>
              <option value="published"${current.status === 'published' ? ' selected' : ''}>已上架</option>
              <option value="draft"${current.status === 'draft' ? ' selected' : ''}>草稿</option>
            </select>
          </label>
          <button class="button button-outline" type="submit">查询</button>
        </form>
        <div class="story-toolbar-actions">
          ${button('批量导入', 'import')}
          ${button('新增故事', 'create', { style: 'button button-primary' })}
        </div>
      </div>
      <p class="story-list-message" role="status"${current.notice ? '' : ' hidden'}>${h(current.notice)}</p>
      ${current.error ? `<p class="form-error" role="alert">${h(current.error)}</p>` : ''}
      ${current.loading ? '<p class="notice" role="status">正在读取故事…</p>'
        : current.error ? button('重新加载', 'reload')
        : page?.items.length ? `<div class="story-list">${page.items.map(storyRow).join('')}</div>`
        : `<div class="notice"><h3>${current.keyword || current.status ? '没有匹配的故事' : '还没有故事'}</h3></div>`}
    </div>
    ${page && !current.loading && !current.error ? `<footer class="editor-foot story-pagination">
      <span>共 ${h(page.total)} 篇　${h(page.page)} / ${h(totalPages)} 页</span>
      <div>${button('上一页', 'page', { key: page.page - 1, disabled: page.page <= 1 })}
      ${button('下一页', 'page', { key: page.page + 1, disabled: !page.hasMore })}</div>
    </footer>` : ''}`;
}

function editView(story, toolKey) {
  const editing = Boolean(story);
  const idiom = toolKey === idiomStoryToolKey;
  return `<form class="editor-form" data-story-form="edit">
    ${dialogHead(editing ? '编辑故事' : '新增故事', 'story-editor-title')}
    <div class="editor-body story-editor-body">
      <label class="field"><span>故事标题</span><input name="title" maxlength="100" required value="${h(story?.title)}"></label>
      <label class="field"><span>故事简介（选填）</span><textarea name="description" rows="3" maxlength="500">${h(story?.description)}</textarea></label>
      ${idiom ? `<label class="field"><span>故事原文（选填）</span><textarea name="transcript" rows="8" maxlength="${maxTranscriptLength}">${h(story?.transcript)}</textarea></label>` : ''}
      <div class="form-grid">
        <label class="field"><span>排序</span><input name="order" type="number" min="0" max="999999" step="1" value="${h(story?.order ?? 0)}" required></label>
        <label class="field"><span>状态</span><select name="published"><option value="false">草稿</option><option value="true"${story?.published ? ' selected' : ''}>上架</option></select></label>
      </div>
      <p class="story-help">排序数字越小越靠前，只有上架的故事会在小程序显示。</p>
      <fieldset class="story-ad-fields">
        <legend>激励视频</legend>
        <label class="story-checkbox"><input type="checkbox" name="adEnabled" aria-describedby="story-ad-hint"${story?.adEnabled ? ' checked' : ''}><span>开启激励视频</span></label>
        <label class="field"><span>触发概率（%）</span><input name="adProbability" type="number" inputmode="numeric" min="0" max="100" step="1"
          value="${h(story?.adProbability ?? 0)}" required aria-describedby="story-ad-hint"></label>
        <p class="story-help" id="story-ad-hint">小程序点击播放时按概率判断，0% 不触发。机构广告总开关和${idiom ? '成语故事' : '启蒙故事'}的教师端免广告设置也会生效。</p>
      </fieldset>
      <div class="story-asset-field">
        <label class="field"><span>故事封面</span><input type="file" name="cover" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"${editing ? '' : ' required'} aria-describedby="story-cover-hint"></label>
        <p class="story-help" id="story-cover-hint">JPEG、PNG、WebP，单张最大 8 MB。${editing ? '不选文件时沿用当前封面。' : ''}</p>
        <div data-story-media="cover">${mediaPreview('cover', mediaUrl(story?.coverUrl), '当前封面')}</div>
      </div>
      <div class="story-asset-field">
        <label class="field"><span>整篇音频</span><input type="file" name="audio" accept="audio/mpeg,.mp3"${editing ? '' : ' required'} aria-describedby="story-audio-hint"></label>
        <p class="story-help" id="story-audio-hint">MP3，单段最大 24 MB。${editing ? '不选文件时沿用当前音频。' : ''}</p>
        <div data-story-media="audio">${mediaPreview('audio', mediaUrl(story?.audioUrl), '当前故事录音')}</div>
      </div>
    </div>
    ${dialogFoot('保存故事')}
  </form>`;
}

function importView(toolKey) {
  return `<form class="editor-form" data-story-form="import">
    ${dialogHead('批量导入故事', 'story-editor-title')}
    <div class="editor-body story-editor-body">
      <label class="field"><span>素材包文件夹</span>
        <input type="file" name="folder" webkitdirectory multiple required aria-describedby="story-folder-hint">
      </label>
      <p class="story-help" id="story-folder-hint">选择包含 story.json 和 media 文件夹的素材包。每篇使用清单封面和整篇 MP3，当前故事库已有的编号会跳过。${toolKey === idiomStoryToolKey ? '原文可写入清单的 transcript 字段，也可用 transcriptFile 指定 UTF-8 文本文件，或把和 MP3 同名的 .txt 放在音频旁边。' : ''}</p>
      <label class="story-checkbox"><input type="checkbox" name="published"><span>导入后直接上架</span></label>
      <progress class="story-progress" data-import-progress max="1" value="0" aria-label="故事导入进度" hidden></progress>
      <p class="story-import-summary" data-import-summary role="status">请选择文件夹。</p>
      <ul class="story-import-errors" data-import-errors aria-label="导入失败的故事" hidden></ul>
    </div>
    <footer class="editor-foot">
      <p class="form-error" data-story-error role="alert" hidden></p>
      <div class="editor-actions">
        ${button('关闭', 'close')}
        <button type="button" class="button button-outline" data-story-action="stop" hidden>停止导入</button>
        <button type="submit" class="button button-primary" disabled>开始导入</button>
      </div>
    </footer>
  </form>`;
}

function fileProblem(kind, file) {
  if (!file?.size) return '请选择有效的' + (kind === 'cover' ? '封面图片。' : 'MP3 音频。');
  if (kind === 'cover') {
    if (!/\.(?:jpe?g|png|webp)$/i.test(file.name) && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return '封面支持 JPEG、PNG、WebP。';
    }
    if (file.size > maxCover) return '封面须小于或等于 8 MB。';
  } else {
    if (!/\.mp3$/i.test(file.name) && file.type !== 'audio/mpeg') return '整篇音频请选择 MP3。';
    if (file.size > maxAudio) return '整篇 MP3 须小于或等于 24 MB。';
  }
  return '';
}

async function readTranscript(item, audioPath, assets) {
  const explicitPath = typeof item.transcriptFile === 'string' ? item.transcriptFile.trim() : '';
  let transcript = item.transcript;
  if (typeof transcript !== 'string') {
    const textPath = explicitPath || audioPath.replace(/\.mp3$/i, '.txt');
    const file = /\.txt$/i.test(textPath) && assets.get(textPath);
    if (explicitPath && !file) throw new Error('找不到指定的原文 TXT 文件。');
    if (file?.size > maxTranscriptLength * 4) throw new Error(`故事原文最多 ${maxTranscriptLength} 字。`);
    transcript = file ? await file.text() : '';
  }
  if (transcript.length > maxTranscriptLength) throw new Error(`故事原文最多 ${maxTranscriptLength} 字。`);
  return transcript;
}

async function readFolder(files, toolKey) {
  const manifestFile = files.find(file => /^[^/]+\/story\.json$/.test(file.webkitRelativePath));
  if (!manifestFile) throw new Error('找不到 story.json，请选择素材包根文件夹。');
  let manifest;
  try { manifest = JSON.parse(await manifestFile.text()); }
  catch { throw new Error('无法读取 story.json，请检查文件格式。'); }
  if (!Array.isArray(manifest?.modules) || manifest.modules.length === 0) throw new Error('story.json 中没有故事。');
  const root = manifestFile.webkitRelativePath.split('/')[0] + '/';
  const assets = new Map(files.filter(file => file.webkitRelativePath.startsWith(root))
    .map(file => [file.webkitRelativePath.slice(root.length), file]));
  const mediaFile = path => typeof path === 'string' && path.startsWith('media/') ? assets.get(path) : undefined;
  const used = new Set();
  const rows = [];
  const problems = [];
  const idiom = toolKey === idiomStoryToolKey;
  for (const [index, item] of manifest.modules.entries()) {
    const id = typeof item?.id === 'string' ? item.id : '';
    const title = typeof item?.title === 'string' ? item.title.trim() : '';
    const name = title || id || '第 ' + (index + 1) + ' 条';
    if (!storyId.test(id) || !title || title.length > 100) {
      problems.push({ name, message: '故事编号或标题无效。' });
      continue;
    }
    if (used.has(id)) {
      problems.push({ name, message: '清单内故事编号重复。' });
      continue;
    }
    used.add(id);
    const audioPath = item.audioUrl || ('media/' + id + '-full.mp3');
    const cover = mediaFile(item.coverImage);
    const audio = mediaFile(audioPath);
    const issue = !cover ? '找不到封面。' : !audio ? '找不到整篇 MP3。'
      : fileProblem('cover', cover) || fileProblem('audio', audio);
    if (issue) {
      problems.push({ name, message: issue });
      continue;
    }
    try {
      rows.push({ id, title, cover, audio, order: index + 1,
        description: typeof item.description === 'string' ? item.description : '',
        ...(idiom ? { transcript: await readTranscript(item, audioPath, assets) } : {}) });
    } catch (error) {
      problems.push({ name, message: error.message });
    }
  }
  return { rows, problems, total: manifest.modules.length };
}

export function createStoryWorkspace({ root, handleUnauthorized }) {
  const listDialog = document.createElement('dialog');
  listDialog.className = 'story-dialog story-library-dialog';
  listDialog.setAttribute('aria-labelledby', 'stories-title');
  const editor = document.createElement('dialog');
  editor.className = 'story-dialog story-record-dialog';
  editor.setAttribute('aria-labelledby', 'story-editor-title');
  let library = null;
  let editing = null;

  function renderList(current) {
    const filterFocus = document.activeElement?.id;
    listDialog.innerHTML = listView(current);
    if (filterFocus === 'stories-keyword' || filterFocus === 'stories-status') {
      listDialog.querySelector('#' + filterFocus).focus({ preventScroll: true });
    }
  }

  async function load(current, page = 1) {
    const version = ++current.version;
    current.loading = true;
    current.error = '';
    renderList(current);
    try {
      const query = new URLSearchParams({ page, pageSize, keyword: current.keyword, status: current.status });
      if (current.toolKey === idiomStoryToolKey) query.set('toolKey', current.toolKey);
      const result = await request(storyPath + '?' + query);
      if (library !== current || current.version !== version) return;
      const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
      if (result.page > lastPage) return load(current, lastPage);
      current.result = result;
    } catch (error) {
      if (library !== current || current.version !== version || handleUnauthorized(error)) return;
      current.error = error.message;
    } finally {
      if (library === current && current.version === version) {
        current.loading = false;
        renderList(current);
      }
    }
  }

  function editorError(message = '') {
    const feedback = editor.querySelector('[data-story-error]');
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  function releaseEditor() {
    if (editing) {
      for (const url of editing.urls.values()) URL.revokeObjectURL(url);
      editing = null;
    }
    editor.innerHTML = '';
  }

  function done(current, notice) {
    if (editing !== current) return;
    editor.close();
    releaseEditor();
    library.notice = notice;
    void load(library, library.result?.page ?? 1);
  }

  function setBusy(current, busy) {
    current.busy = busy;
    editor.querySelector('form').setAttribute('aria-busy', String(busy));
    for (const control of editor.querySelectorAll('input, select, textarea, button')) {
      if (control.dataset.storyAction !== 'stop') control.disabled = busy;
    }
    if (current.action === 'import') {
      editor.querySelector('[data-story-action="stop"]').hidden = !busy;
      editor.querySelector('[type="submit"]').disabled = busy || !current.folder?.rows.length;
    }
  }

  function importFeedback(summary, failures, completed, total) {
    editor.querySelector('[data-import-summary]').textContent = summary;
    const progress = editor.querySelector('[data-import-progress]');
    progress.hidden = !total;
    progress.max = total || 1;
    progress.value = completed || 0;
    const errors = editor.querySelector('[data-import-errors]');
    errors.hidden = failures.length === 0;
    errors.innerHTML = failures.map(({ name, message }) => `<li><strong>${h(name)}</strong> <span>${h(message)}</span></li>`).join('');
  }

  function openEditor(action, story) {
    if (editor.open) return;
    const { toolKey } = library;
    editing = { action, story, toolKey, busy: false, urls: new Map(), stop: false };
    if (action === 'edit') editor.innerHTML = editView(story, toolKey);
    else if (action === 'import') editor.innerHTML = importView(toolKey);
    else if (action === 'preview') editor.innerHTML = `${dialogHead(story.title, 'story-editor-title')}
      <div class="editor-body story-editor-body">
        <div class="story-preview-cover">${mediaPreview('cover', mediaUrl(story.coverUrl), story.title + '封面')}</div>
        ${story.description ? `<p class="story-description">${h(story.description)}</p>` : ''}
        ${mediaPreview('audio', mediaUrl(story.audioUrl), story.title + '录音') || '<p class="story-help">这篇故事暂无音频。</p>'}
      </div>`;
    else editor.innerHTML = `<form class="editor-form" data-story-form="delete">
      ${dialogHead('删除故事', 'story-editor-title')}
      <div class="editor-body story-editor-body">
        <p>删除《${h(story.title)}》后，小程序将无法再打开这篇故事。</p>
      </div>
      ${dialogFoot('确认删除')}
    </form>`;
    editor.showModal();
  }

  async function saveStory(current, form) {
    const kind = form.dataset.storyForm;
    const id = current.story?.id;
    const idiom = current.toolKey === idiomStoryToolKey;
    const path = storyPath + (id ? '/' + encodeURIComponent(id) + (idiom ? '?toolKey=' + current.toolKey : '') : '');
    editorError('');
    const body = kind === 'delete' ? undefined : new FormData(form);
    if (body) {
      if (idiom && !id) body.set('toolKey', current.toolKey);
      body.set('adEnabled', String(form.elements.namedItem('adEnabled').checked));
      for (const part of ['cover', 'audio']) {
        const file = body.get(part);
        if (!file?.name) body.delete(part);
        else {
          const issue = fileProblem(part, file);
          if (issue) return editorError(issue);
        }
      }
    }
    setBusy(current, true);
    try {
      await request(path, { method: kind === 'delete' ? 'DELETE' : id ? 'PATCH' : 'POST', body });
      if (editing === current) done(current, kind === 'delete' ? '故事已删除。' : '故事已保存。');
    } catch (error) {
      if (editing === current && !handleUnauthorized(error)) editorError(error.message);
    } finally {
      if (editing === current) setBusy(current, false);
    }
  }

  async function chooseFolder(current, files) {
    const selected = current.selection = {};
    current.folder = null;
    editor.querySelector('[type="submit"]').disabled = true;
    editorError('');
    importFeedback('正在读取故事清单…', []);
    try {
      const folder = await readFolder(files, current.toolKey);
      if (editing !== current || current.selection !== selected) return;
      current.folder = folder;
      editor.querySelector('[type="submit"]').disabled = folder.rows.length === 0;
      importFeedback(`清单有 ${folder.total} 篇，可导入 ${folder.rows.length} 篇。`, folder.problems);
    } catch (error) {
      if (editing !== current || current.selection !== selected) return;
      importFeedback('未找到可导入的故事。', []);
      editorError(error.message);
    }
  }

  async function importStories(current, form) {
    if (!current.folder?.rows.length) return;
    const { rows, problems } = current.folder;
    const published = form.elements.namedItem('published').checked;
    const failures = problems.slice();
    let imported = 0;
    let skipped = 0;
    let processed = 0;
    current.stop = false;
    editorError('');
    setBusy(current, true);
    importFeedback(`正在导入 0 / ${rows.length} 篇…`, failures, 0, rows.length);
    for (const row of rows) {
      if (editing !== current || current.stop) break;
      const body = new FormData();
      for (const [name, value] of Object.entries({ ...row, published })) body.set(name, value);
      if (current.toolKey === idiomStoryToolKey) body.set('toolKey', current.toolKey);
      try {
        await request(storyPath, { method: 'POST', body });
        imported++;
      } catch (error) {
        if (editing !== current || handleUnauthorized(error)) return;
        if (error.code === 'ALREADY_EXISTS') skipped++;
        else failures.push({ name: row.title, message: error.message });
      }
      if (editing !== current) return;
      processed++;
      importFeedback(`正在导入 ${processed} / ${rows.length} 篇…`, failures, processed, rows.length);
    }
    if (editing !== current) return;
    const summary = `${current.stop ? '已停止。' : '导入完成。'}新增 ${imported} 篇，跳过 ${skipped} 篇，失败 ${failures.length} 篇。`;
    importFeedback(summary, failures, processed, rows.length);
    setBusy(current, false);
    editor.querySelector('[data-story-action="stop"]').disabled = false;
    library.notice = summary;
    void load(library, 1);
  }

  listDialog.addEventListener('submit', event => {
    if (!event.target.matches('[data-stories-search]') || !library) return;
    event.preventDefault();
    const form = event.target;
    library.keyword = form.elements.keyword.value.trim();
    library.search = library.keyword;
    library.status = form.elements.status.value;
    library.notice = '';
    void load(library, 1);
  });
  listDialog.addEventListener('input', event => {
    if (library && event.target.id === 'stories-keyword') library.search = event.target.value;
  });
  listDialog.addEventListener('change', event => {
    if (event.target.id === 'stories-status') event.target.form.requestSubmit();
  });
  listDialog.addEventListener('click', event => {
    const control = event.target.closest('[data-story-action]');
    if (!control || !library) return;
    const { storyAction, key } = control.dataset;
    if (storyAction === 'close') listDialog.close();
    else if (storyAction === 'page' || storyAction === 'reload') void load(library, Number(key) || library.result?.page || 1);
    else if (storyAction === 'create') openEditor('edit', null);
    else if (storyAction === 'import') openEditor('import');
    else {
      const story = library.result?.items.find(item => item.id === key);
      if (story) openEditor(storyAction, story);
    }
  });
  listDialog.addEventListener('close', () => {
    if (listDialog.open) return;
    const opener = library?.opener;
    library = null;
    if (opener?.isConnected) opener.focus();
    listDialog.innerHTML = '';
  });

  editor.addEventListener('click', event => {
    const action = event.target.closest('[data-story-action]')?.dataset.storyAction;
    if (action === 'close' && !editing?.busy) editor.close();
    else if (action === 'stop' && editing?.busy) {
      editing.stop = true;
      editor.querySelector('[data-story-action="stop"]').disabled = true;
      editor.querySelector('[data-import-summary]').textContent = '当前文件处理完后将停止导入。';
    }
  });
  editor.addEventListener('cancel', event => { if (editing?.busy) event.preventDefault(); });
  editor.addEventListener('close', () => { if (!editor.open) releaseEditor(); });
  editor.addEventListener('submit', event => {
    const current = editing;
    if (!event.target.matches('[data-story-form]') || !current) return;
    event.preventDefault();
    if (current.busy) return;
    if (current.action === 'import') void importStories(current, event.target);
    else void saveStory(current, event.target);
  });
  editor.addEventListener('change', event => {
    const { name, files } = event.target;
    if (!editing || !files?.length) return;
    if (name === 'folder') return void chooseFolder(editing, [...files]);
    if (name !== 'cover' && name !== 'audio') return;
    const file = files[0];
    const issue = fileProblem(name, file);
    editorError(issue);
    const previous = editing.urls.get(name);
    if (previous) URL.revokeObjectURL(previous);
    const local = issue ? '' : URL.createObjectURL(file);
    editing.urls.set(name, local);
    if (issue) event.target.value = '';
    editor.querySelector(`[data-story-media="${name}"]`).innerHTML = mediaPreview(name,
      local || mediaUrl(name === 'cover' ? editing.story?.coverUrl : editing.story?.audioUrl), file.name);
  });

  return {
    open(opener, toolKey = storyToolKey) {
      if (listDialog.open || !libraryNames.has(toolKey)) return;
      if (!listDialog.isConnected) root.append(listDialog, editor);
      library = { toolKey, keyword: '', search: '', status: '', result: null, version: 0, notice: '', opener, loading: true };
      void load(library, 1);
      listDialog.showModal();
    },
    hide() {
      library = null;
      if (editor.open) editor.close();
      if (listDialog.open) listDialog.close();
      releaseEditor();
    },
  };
}
