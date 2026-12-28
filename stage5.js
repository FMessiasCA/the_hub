(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const STORAGE_KEY = 'afo.media.v1';
  const VALID_TYPES = new Set(['movie', 'series']);
  const VALID_STATUSES = new Set(['want', 'watching', 'watched']);
  const TYPE_LABELS = { movie: 'Filme', series: 'Série' };
  const STATUS_LABELS = { want: 'Quero ver', watching: 'Assistindo', watched: 'Visto' };
  const SERVICE_GROUPS = [
    { id: 'streaming', title: 'Assinaturas' },
    { id: 'free', title: 'Opções gratuitas' },
    { id: 'discover', title: 'Onde encontrar' },
    { id: 'public-domain', title: 'Acervos e domínio público' }
  ];

  let mediaItems = loadData();
  let menuOpenId = null;

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return `media-${window.crypto.randomUUID()}`;
    return `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function cleanText(value, limit) {
    return typeof value === 'string' ? value.trim().slice(0, limit) : '';
  }

  function normalizeData(raw) {
    if (!Array.isArray(raw)) throw new Error('A lista de filmes e séries deste backup não é válida.');
    const seen = new Set();
    const normalized = [];
    raw.slice(0, 2000).forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const title = cleanText(item.title, 120);
      const type = VALID_TYPES.has(item.type) ? item.type : 'movie';
      const status = VALID_STATUSES.has(item.status) ? item.status : 'want';
      if (!title) return;
      let id = typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(item.id) ? item.id : makeId();
      if (seen.has(id)) id = makeId();
      seen.add(id);
      normalized.push({
        id,
        title,
        type,
        where: cleanText(item.where, 100),
        status,
        notes: cleanText(item.notes, 500),
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString()
      });
    });
    return normalized;
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeData(JSON.parse(raw)) : [];
    } catch (_) {
      return [];
    }
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mediaItems));
      return true;
    } catch (_) {
      window.AllForOne?.showToast?.('Não foi possível salvar sua lista. Verifique o espaço disponível no navegador.');
      return false;
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function appendField(form, labelText, field, hintText = '') {
    const wrapper = el('div', 'form-field');
    const label = el('label', '', labelText);
    label.htmlFor = field.id;
    wrapper.append(label, field);
    if (hintText) wrapper.append(el('small', 'field-hint', hintText));
    form.append(wrapper);
    return field;
  }

  function textInput(id, placeholder, value, maxLength, required = false) {
    const input = el('input', 'drawer-input');
    input.type = 'text';
    input.id = id;
    input.name = id;
    input.placeholder = placeholder;
    input.value = value || '';
    input.maxLength = maxLength;
    input.required = required;
    return input;
  }

  function selectInput(id, options, value) {
    const select = el('select', 'drawer-input');
    select.id = id;
    select.name = id;
    options.forEach(([optionValue, label]) => {
      const option = el('option', '', label);
      option.value = optionValue;
      select.append(option);
    });
    select.value = value;
    return select;
  }

  function openEditor(existing = null) {
    if (!window.AllForOne?.openDrawer) return;
    const editing = Boolean(existing);
    window.AllForOne.openDrawer(editing ? 'Editar título' : 'Adicionar à minha lista');
    const choices = $('#addChoices');
    const note = $('#drawerNote');
    const container = $('#drawerFormContainer');
    $('.drawer-intro').textContent = editing
      ? 'Atualize os dados deste filme ou série. As alterações ficam salvas neste navegador.'
      : 'Registre o que deseja assistir, onde pretende assistir e em qual etapa está.';
    choices.hidden = true;
    note.hidden = true;
    container.hidden = false;
    container.replaceChildren();

    const form = el('form', 'drawer-form media-editor-form');
    const title = appendField(form, 'Título', textInput('mediaTitle', 'Ex.: O Senhor dos Anéis', existing?.title || '', 120, true));
    const type = appendField(form, 'Tipo', selectInput('mediaType', [['movie', 'Filme'], ['series', 'Série']], existing?.type || 'movie'));
    const where = appendField(form, 'Onde assistir', textInput('mediaWhere', 'Ex.: Netflix, Prime Video, Disney+...', existing?.where || '', 100, false), 'Campo opcional. Você pode preencher depois de encontrar onde está disponível.');
    const status = appendField(form, 'Status', selectInput('mediaStatus', [['want', 'Quero ver'], ['watching', 'Assistindo'], ['watched', 'Visto']], existing?.status || 'want'));
    const notes = el('textarea', 'drawer-input');
    notes.id = 'mediaNotes';
    notes.name = 'mediaNotes';
    notes.rows = 3;
    notes.maxLength = 500;
    notes.placeholder = 'Anotações opcionais...';
    notes.value = existing?.notes || '';
    appendField(form, 'Anotação', notes);

    const error = el('p', 'form-error');
    error.setAttribute('role', 'alert');
    error.hidden = true;
    form.append(error);

    const actions = el('div', 'drawer-form-actions');
    const cancel = el('button', 'secondary-button', 'Cancelar');
    cancel.type = 'button';
    cancel.addEventListener('click', () => window.AllForOne.closeDrawer());
    const submit = el('button', 'add-button', editing ? 'Salvar alterações' : 'Adicionar à lista');
    submit.type = 'submit';
    actions.append(cancel, submit);
    form.append(actions);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const cleanTitle = title.value.trim();
      if (!cleanTitle) {
        error.textContent = 'Informe o título do filme ou da série.';
        error.hidden = false;
        title.focus();
        return;
      }
      const now = new Date().toISOString();
      if (existing) {
        existing.title = cleanTitle;
        existing.type = type.value;
        existing.where = where.value.trim();
        existing.status = status.value;
        existing.notes = notes.value.trim();
        existing.updatedAt = now;
      } else {
        mediaItems.unshift({
          id: makeId(),
          title: cleanTitle,
          type: type.value,
          where: where.value.trim(),
          status: status.value,
          notes: notes.value.trim(),
          createdAt: now,
          updatedAt: now
        });
      }
      if (!saveData()) return;
      window.AllForOne.closeDrawer();
      renderFilmsPage();
      window.AllForOne.showToast(existing ? 'Título atualizado.' : 'Título adicionado à sua lista.');
    });

    container.append(form);
    title.focus();
  }

  function createServiceCard(link) {
    const anchor = el('a', 'film-service-card');
    anchor.href = link.url;
    anchor.rel = 'noopener noreferrer';
    anchor.title = `Clique para abrir nesta aba; Ctrl/Cmd + clique para abrir em nova aba: ${link.title}`;

    const iconWrap = el('span', 'film-service-icon');
    const img = el('img', 'film-service-favicon');
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    const hostname = new URL(link.url).hostname;
    img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
    img.addEventListener('error', () => {
      img.remove();
      iconWrap.append(el('span', 'film-service-fallback', link.title.slice(0, 1).toLocaleUpperCase('pt-BR')));
    }, { once: true });
    iconWrap.append(img);

    const copy = el('span', 'film-service-copy');
    copy.append(el('strong', '', link.title), el('small', '', link.description || hostname.replace(/^www\./, '')));
    const arrow = el('span', 'film-service-arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    anchor.append(iconWrap, copy, arrow);
    return anchor;
  }

  function renderServices() {
    const host = $('#filmServiceGroups');
    if (!host) return;
    host.replaceChildren();
    const links = window.AllForOne?.getLinks?.() || [];
    const groups = SERVICE_GROUPS.map((group) => ({
      ...group,
      links: links.filter((link) => link.categoryId === group.id).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'pt-BR'))
    }));

    groups.forEach((group) => {
      if (!group.links.length) return;
      const section = el('section', 'film-service-group');
      const header = el('div', 'film-service-group-heading');
      header.append(el('h3', '', group.title), el('span', '', String(group.links.length)));
      const grid = el('div', 'film-service-grid');
      group.links.forEach((link) => grid.append(createServiceCard(link)));
      section.append(header, grid);
      host.append(section);
    });

    if (!host.children.length) {
      const empty = el('div', 'film-services-empty');
      empty.append(el('strong', '', 'Nenhuma plataforma cadastrada nesta área.'), el('p', '', 'Adicione ou organize seus serviços em Meus links.'));
      const manage = el('button', 'secondary-button', 'Gerenciar plataformas');
      manage.type = 'button';
      manage.addEventListener('click', () => window.AllForOne.navigate('links'));
      empty.append(manage);
      host.append(empty);
    }
  }

  function createMediaCard(item, index) {
    const card = el('article', 'media-card');
    card.dataset.mediaId = item.id;
    const lead = el('span', `media-type-icon ${item.type === 'series' ? 'series-type-icon' : 'movie-type-icon'}`,
      item.type === 'series' ? 'S' : 'F');
    lead.setAttribute('aria-hidden', 'true');

    const copy = el('div', 'media-card-copy');
    const heading = el('div', 'media-card-heading');
    heading.append(el('h3', '', item.title), el('span', `media-type-label ${item.type}`, TYPE_LABELS[item.type]));
    copy.append(heading);
    const meta = el('div', 'media-card-meta');
    meta.append(el('span', 'media-where', item.where ? `Onde assistir: ${item.where}` : 'Onde assistir: não definido'));
    if (item.notes) meta.append(el('span', 'media-notes-preview', item.notes));
    copy.append(meta);

    const controls = el('div', 'media-card-controls');
    const status = selectInput(`mediaStatus-${index}`, [['want', 'Quero ver'], ['watching', 'Assistindo'], ['watched', 'Visto']], item.status);
    status.className = `drawer-input media-status-select status-${item.status}`;
    status.setAttribute('aria-label', `Status de ${item.title}`);
    status.addEventListener('change', () => {
      item.status = status.value;
      item.updatedAt = new Date().toISOString();
      if (!saveData()) return;
      renderFilmsPage();
      window.AllForOne.showToast(`Status de “${item.title}” atualizado.`);
    });
    controls.append(status);

    const menuButton = el('button', 'card-menu media-menu-button', '⋯');
    menuButton.type = 'button';
    menuButton.setAttribute('aria-label', `Opções de ${item.title}`);
    menuButton.setAttribute('aria-expanded', 'false');
    const menu = el('div', 'media-inline-menu');
    menu.hidden = true;
    const edit = el('button', '', 'Editar');
    edit.type = 'button';
    edit.addEventListener('click', () => openEditor(item));
    const remove = el('button', 'danger', 'Excluir');
    remove.type = 'button';
    remove.addEventListener('click', () => deleteMediaItem(item.id));
    menu.append(edit, remove);
    menuButton.addEventListener('click', () => {
      const open = menu.hidden;
      $('#mediaList').querySelectorAll('.media-inline-menu').forEach((other) => { other.hidden = true; });
      $('#mediaList').querySelectorAll('.media-menu-button').forEach((other) => other.setAttribute('aria-expanded', 'false'));
      menu.hidden = !open;
      menuButton.setAttribute('aria-expanded', String(open));
      menuOpenId = open ? item.id : null;
    });
    controls.append(menuButton);
    card.append(lead, copy, controls, menu);
    return card;
  }

  function deleteMediaItem(id) {
    const index = mediaItems.findIndex((item) => item.id === id);
    if (index < 0) return;
    const [removed] = mediaItems.splice(index, 1);
    saveData();
    renderFilmsPage();
    window.AllForOne.showToast('Título removido da lista.', 'Desfazer', () => {
      mediaItems.splice(Math.min(index, mediaItems.length), 0, removed);
      saveData();
      renderFilmsPage();
      window.AllForOne.showToast('Exclusão desfeita.');
    });
  }

  function renderMediaList() {
    const host = $('#mediaList');
    if (!host) return;
    host.replaceChildren();
    const query = ($('#dashboardSearch')?.value || '').trim().toLocaleLowerCase('pt-BR');
    const statusFilter = $('#mediaStatusFilter')?.value || 'all';
    const typeFilter = $('#mediaTypeFilter')?.value || 'all';
    const filtered = mediaItems.filter((item) => {
      const matchesQuery = !query || `${item.title} ${item.where} ${item.notes} ${TYPE_LABELS[item.type]} ${STATUS_LABELS[item.status]}`.toLocaleLowerCase('pt-BR').includes(query);
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesType = typeFilter === 'all' || item.type === typeFilter;
      return matchesQuery && matchesStatus && matchesType;
    });
    $('#mediaCount').textContent = `${filtered.length} de ${mediaItems.length} ${mediaItems.length === 1 ? 'título' : 'títulos'}`;

    if (!filtered.length) {
      const empty = el('div', 'media-empty-state');
      const isFiltered = Boolean(query) || statusFilter !== 'all' || typeFilter !== 'all';
      empty.append(
        el('strong', '', isFiltered ? 'Nenhum título encontrado' : 'Sua lista começa aqui.'),
        el('p', '', isFiltered ? 'Altere os filtros ou tente outra busca.' : 'Guarde filmes e séries que deseja assistir e acompanhe seu progresso.')
      );
      if (!isFiltered) {
        const add = el('button', 'add-button', 'Adicionar primeiro título');
        add.type = 'button';
        add.addEventListener('click', () => openEditor());
        empty.append(add);
      } else {
        const clear = el('button', 'secondary-button', 'Limpar filtros');
        clear.type = 'button';
        clear.addEventListener('click', () => {
          $('#dashboardSearch').value = '';
          $('#mediaStatusFilter').value = 'all';
          $('#mediaTypeFilter').value = 'all';
          renderMediaList();
        });
        empty.append(clear);
      }
      host.append(empty);
      return;
    }

    filtered.forEach((item, index) => host.append(createMediaCard(item, index)));
  }

  function renderFilmsPage() {
    renderServices();
    renderMediaList();
  }

  document.addEventListener('afo:new-media', () => openEditor());
  document.addEventListener('afo:render-films', renderFilmsPage);
  document.addEventListener('afo:search-films', renderMediaList);
  $('#addMediaButton')?.addEventListener('click', () => openEditor());
  $('#mediaStatusFilter')?.addEventListener('change', renderMediaList);
  $('#mediaTypeFilter')?.addEventListener('change', renderMediaList);

  // If the app was opened directly at #filmes, app.js has already selected the view.
  if (window.AllForOne?.getCurrentView?.() === 'films') renderFilmsPage();

  window.AllForOneStage5 = Object.freeze({
    getData: () => mediaItems.map((item) => ({ ...item })),
    normalizeData,
    importData: (raw) => {
      mediaItems = normalizeData(raw);
      saveData();
      renderFilmsPage();
    },
    renderFilmsPage,
    openEditor: () => openEditor()
  });
})();
