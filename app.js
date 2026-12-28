(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const root = document.documentElement;
  const shell = $('#appShell');
  const themeTrigger = $('#themeTrigger');
  const themePopover = $('#themePopover');
  const popoverBackdrop = $('#popoverBackdrop');
  const drawer = $('#drawer');
  const overlay = $('#overlay');
  const commandOverlay = $('#commandOverlay');
  const helpOverlay = $('#helpOverlay');
  const toastRegion = $('#toastRegion');
  const searchInput = $('#dashboardSearch');
  const commandInput = $('#commandInput');
  const linksView = $('#linksView');
  const dashboard = $('.dashboard');
  const drawerChoices = $('#addChoices');
  const drawerNote = $('#drawerNote');
  const drawerFormContainer = $('#drawerFormContainer');

  const DATA_KEY = 'afo.appData';
  const DATA_VERSION = 2;
  const OTHER_CATEGORY_ID = 'other';
  const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
  let savedTheme = 'auto';
  let lastFocusedElement = null;
  let lastFocusedBeforeCommand = null;
  let lastFocusedBeforeHelp = null;
  let currentView = 'home';
  let selectedCategory = 'all';
  let dragSourceId = null;
  let linkMenuOpenId = null;
  let data;

  const defaultCategories = [
    { id: 'faith', name: 'Fé e Bíblia', order: 0 },
    { id: 'games', name: 'Games', order: 1 },
    { id: 'ai', name: 'Inteligências artificiais', order: 2 },
    { id: 'streaming', name: 'Meus streamings', order: 3 },
    { id: 'free', name: 'Plataformas gratuitas', order: 4 },
    { id: 'discover', name: 'Onde assistir', order: 5 },
    { id: 'public-domain', name: 'Downloads legais', order: 6 },
    { id: OTHER_CATEGORY_ID, name: 'Outros', order: 7 },
    { id: 'social', name: 'Redes sociais', order: 8 },
    { id: 'imoveis', name: 'Imóveis', order: 9 },
    { id: 'shopping', name: 'Compras', order: 10 }
  ];

  const defaultLinks = [
    ['Igreja Adventista', 'https://www.adventistas.org/pt/', 'faith', 'Site oficial da Igreja Adventista do Sétimo Dia.', true],
    ['Lição da Escola Sabatina', 'https://sabbath-school.adventech.io/pt', 'faith', 'Leitura e estudo da lição da Escola Sabatina.', false],
    ['Novo Tempo', 'https://www.novotempo.com', 'faith', 'Rede Novo Tempo de Comunicação.', false],
    ['Feliz7Play', 'https://www.feliz7play.com', 'faith', 'Conteúdo cristão em vídeo.', false],
    ['CPB', 'https://www.cpb.com.br', 'faith', 'Casa Publicadora Brasileira.', false],
    ['Bíblia Online', 'https://www.bibliaonline.com.br', 'faith', 'Leia, ouça e pesquise a Bíblia.', true],
    ['YouVersion', 'https://www.bible.com/pt', 'faith', 'Aplicativo e site da Bíblia.', false],
    ['Escritos de Ellen White', 'https://egwwritings.org', 'faith', 'Biblioteca digital dos escritos de Ellen G. White.', false],

    ['Mapa de GTA 6', 'https://www.gtabase.com/pt/gta-6/mapa/', 'games', 'Mapa interativo de Grand Theft Auto VI.', false],
    ['GTA Fits', 'https://gtafits.com/', 'games', 'Roupas, itens e mapa de lojas do GTA 6.', false],
    ['GTA VI — Rockstar Games', 'https://www.rockstargames.com/VI', 'games', 'Página oficial de Grand Theft Auto VI.', true],
    ['Flow Games', 'https://flowgames.gg/', 'games', 'Notícias, análises e cultura gamer.', true],
    ['Steam', 'https://store.steampowered.com', 'games', 'Loja e biblioteca de jogos para PC.', false],
    ['Jogos grátis da Epic', 'https://store.epicgames.com/pt-BR/free-games', 'games', 'Página de jogos gratuitos da Epic Games Store.', false],
    ['Twitch', 'https://www.twitch.tv', 'games', 'Lives e transmissões de jogos.', false],

    ['ChatGPT', 'https://chatgpt.com', 'ai', 'Assistente de IA da OpenAI.', true],
    ['Gemini', 'https://gemini.google.com', 'ai', 'Assistente de IA do Google.', false],
    ['Claude', 'https://claude.ai', 'ai', 'Assistente de IA da Anthropic.', false],
    ['Grok', 'https://grok.com', 'ai', 'Assistente de IA da xAI.', false],
    ['Muse', 'https://muse.ai', 'ai', 'Agente pessoal de IA da Meta.', false],
    ['Perplexity', 'https://www.perplexity.ai', 'ai', 'Busca e respostas assistidas por IA.', false],
    ['DeepSeek', 'https://chat.deepseek.com', 'ai', 'Assistente de IA DeepSeek.', false],
    ['Copilot', 'https://copilot.microsoft.com', 'ai', 'Assistente de IA da Microsoft.', false],
    ['NotebookLM', 'https://notebooklm.google.com', 'ai', 'Assistente de pesquisa do Google; o endereço agora redireciona para Gemini Notebook.', false],
    ['Google AI Studio', 'https://aistudio.google.com', 'ai', 'Ambiente para experimentar modelos Gemini.', false],
    ['Arena', 'https://arena.ai', 'ai', 'Plataforma de IA para criar e explorar modelos. Atenção: o site informa que conversas e alguns dados podem ser compartilhados com provedores e divulgados publicamente.', false],

    ['Netflix', 'https://www.netflix.com', 'streaming', 'Serviço de streaming por assinatura.', false],
    ['HBO Max', 'https://www.hbomax.com/br/pt', 'streaming', 'Serviço de streaming HBO Max no Brasil.', false],
    ['Disney+', 'https://www.disneyplus.com', 'streaming', 'Filmes, séries e produções Disney.', false],
    ['Prime Video', 'https://www.primevideo.com', 'streaming', 'Serviço de streaming da Amazon.', false],

    ['Pluto TV', 'https://pluto.tv', 'free', 'Canais ao vivo e conteúdo sob demanda gratuito.', false],
    ['Mercado Play', 'https://play.mercadolivre.com.br', 'free', 'Área de entretenimento do Mercado Livre.', false],
    ['Plex', 'https://watch.plex.tv', 'free', 'Filmes, séries e canais gratuitos no Plex.', false],
    ['+SBT', 'https://mais.sbt.com.br', 'free', 'Conteúdo do SBT e canais ao vivo.', false],
    ['Globoplay', 'https://globoplay.globo.com', 'free', 'Catálogo da Globo; disponibilidade gratuita varia por conteúdo.', false],
    ['Libreflix', 'https://libreflix.org', 'free', 'Plataforma colaborativa de filmes e produções livres.', false],

    ['JustWatch', 'https://www.justwatch.com/br', 'discover', 'Encontre onde filmes e séries estão disponíveis.', false],
    ['Internet Archive — filmes', 'https://archive.org/details/feature_films', 'public-domain', 'Acervo de filmes; confira a licença e o status de domínio público de cada obra.', false],

    ['X', 'https://x.com', 'social', 'Rede social para acompanhar perfis, notícias e conversas.', false],
    ['Facebook', 'https://www.facebook.com', 'social', 'Rede social para acompanhar páginas, grupos e contatos.', false],

    ['VivaReal', 'https://www.vivareal.com.br/', 'imoveis', 'Busca de casas, apartamentos e outros imóveis para comprar ou alugar.', false],
    ['ZAP Imóveis', 'https://www.zapimoveis.com.br/', 'imoveis', 'Portal para pesquisar casas, apartamentos e imóveis para venda ou aluguel.', false],
    ['OLX Imóveis', 'https://www.olx.com.br/imoveis', 'imoveis', 'Anúncios de imóveis; inclui buscas de casas e apartamentos em Manaus.', false],

    ['Amazon Brasil', 'https://www.amazon.com.br/', 'shopping', 'Acesse a Amazon Brasil para pesquisar e comparar produtos.', false],

    ['Ludopedia', 'https://ludopedia.com.br/', 'games', 'Comunidade brasileira de jogos de tabuleiro, com catálogo e informações de jogos.', false],
    ['BoardGameGeek', 'https://boardgamegeek.com/', 'games', 'Base internacional de dados e comunidade de jogos de tabuleiro.', false],
    ['Board Game Arena', 'https://boardgamearena.com/', 'games', 'Plataforma para jogar jogos de tabuleiro online.', false]
  ];

  data = loadAppData();

  function makeId(prefix = 'id') {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return `${prefix}-${window.crypto.randomUUID()}`;
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function makeDefaultData() {
    const links = defaultLinks.map((entry, index) => ({
      id: `default-${index + 1}`,
      title: entry[0],
      url: entry[1],
      categoryId: entry[2],
      description: entry[3],
      pinned: entry[4],
      order: index
    }));
    return {
      version: DATA_VERSION,
      categories: defaultCategories.map((category) => ({ ...category })),
      links,
      updatedAt: new Date().toISOString()
    };
  }

  function isHttpUrl(value) {
    try {
      const parsed = new URL(value);
      return ['http:', 'https:'].includes(parsed.protocol) && Boolean(parsed.hostname);
    } catch (_) {
      return false;
    }
  }

  function normalizeImportedData(raw) {
    if (!raw || typeof raw !== 'object' || raw.version !== DATA_VERSION || !Array.isArray(raw.categories) || !Array.isArray(raw.links)) {
      throw new Error('O arquivo não é um backup AllForOne compatível.');
    }
    const categories = [];
    const usedCategoryIds = new Set();
    raw.categories.slice(0, 100).forEach((item, index) => {
      if (!item || typeof item.name !== 'string') return;
      const name = item.name.trim().slice(0, 50);
      if (!name) return;
      let id = typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(item.id) ? item.id : makeId('category');
      if (usedCategoryIds.has(id)) id = makeId('category');
      usedCategoryIds.add(id);
      categories.push({ id, name, order: Number.isFinite(item.order) ? item.order : index });
    });
    if (!categories.some((category) => category.id === OTHER_CATEGORY_ID)) {
      categories.push({ id: OTHER_CATEGORY_ID, name: 'Outros', order: categories.length });
    }
    // Keep current built-in categories available when restoring older Etapa 2–4 backups.
    const categoryIdsBeforeDefaults = new Set(categories.map((category) => category.id));
    defaultCategories.forEach((category) => {
      if (!categoryIdsBeforeDefaults.has(category.id)) categories.push({ ...category, order: categories.length });
    });
    if (!categories.length) throw new Error('O backup precisa conter ao menos uma categoria.');
    const categoryIds = new Set(categories.map((category) => category.id));
    const seenIds = new Set();
    let skipped = 0;
    const links = [];
    raw.links.slice(0, 2000).forEach((item, index) => {
      if (!item || typeof item.title !== 'string' || typeof item.url !== 'string' || !isHttpUrl(item.url)) {
        skipped += 1;
        return;
      }
      const title = item.title.trim().slice(0, 100);
      if (!title) { skipped += 1; return; }
      let id = typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(item.id) ? item.id : makeId('link');
      if (seenIds.has(id)) id = makeId('link');
      seenIds.add(id);
      links.push({
        id,
        title,
        url: new URL(item.url).href,
        categoryId: categoryIds.has(item.categoryId) ? item.categoryId : OTHER_CATEGORY_ID,
        description: typeof item.description === 'string' ? item.description.slice(0, 220) : '',
        pinned: item.pinned === true,
        aiStatus: item.categoryId === 'ai' && ['uso-sempre', 'testando', 'descartada'].includes(item.aiStatus) ? item.aiStatus : '',
        aiNote: item.categoryId === 'ai' && typeof item.aiNote === 'string' ? item.aiNote.slice(0, 500) : '',
        order: Number.isFinite(item.order) ? item.order : index
      });
    });
    return { data: { version: DATA_VERSION, categories, links, updatedAt: new Date().toISOString() }, skipped };
  }

  function loadAppData() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) {
        const initial = makeDefaultData();
        try { localStorage.setItem('afo.stage5.defaults-migrated', 'true'); } catch (_) { /* opcional */ }
        return initial;
      }
      const parsed = JSON.parse(raw);
      const normalized = normalizeImportedData(parsed).data;
      const descriptionMigrations = new Map([
        ['NotebookLM', ['Assistente de pesquisa do Google baseado em fontes.', 'Assistente de pesquisa do Google; o endereço agora redireciona para Gemini Notebook.']],
        ['Arena', ['Arena de comparação e exploração de modelos de IA.', 'Plataforma de IA para criar e explorar modelos. Atenção: o site informa que conversas e alguns dados podem ser compartilhados com provedores e divulgados publicamente.']]
      ]);
      normalized.links.forEach((link) => {
        const migration = descriptionMigrations.get(link.title);
        if (migration && link.categoryId === 'ai' && link.description === migration[0]) link.description = migration[1];
      });
      // One-time migration: add the new interest categories and shortcuts without overwriting personal data.
      if (localStorage.getItem('afo.stage5.defaults-migrated') !== 'true') {
        const categoryIds = new Set(normalized.categories.map((category) => category.id));
        defaultCategories.forEach((category) => {
          if (!categoryIds.has(category.id)) normalized.categories.push({ ...category, order: normalized.categories.length });
        });
        const knownUrls = new Set(normalized.links.map((link) => link.url));
        defaultLinks.forEach((entry, index) => {
          const url = new URL(entry[1]).href;
          if (knownUrls.has(url)) return;
          normalized.links.push({
            id: `default-${index + 1}`,
            title: entry[0], url, categoryId: entry[2], description: entry[3], pinned: entry[4],
            order: normalized.links.filter((link) => link.categoryId === entry[2]).length
          });
          knownUrls.add(url);
        });
        try {
          localStorage.setItem(DATA_KEY, JSON.stringify(normalized));
          localStorage.setItem('afo.stage5.defaults-migrated', 'true');
        } catch (_) { /* a migração será tentada novamente enquanto o marcador não for salvo */ }
      }
      return normalized;
    } catch (_) {
      return makeDefaultData();
    }
  }

  function saveAppData(announceError = true) {
    data.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
      return true;
    } catch (_) {
      if (announceError) showToast('Não foi possível salvar. Verifique o espaço disponível no navegador.');
      return false;
    }
  }

  function readTheme() {
    try {
      const value = localStorage.getItem('afo.theme');
      return ['light', 'dark', 'auto'].includes(value) ? value : 'auto';
    } catch (_) {
      return 'auto';
    }
  }

  function applyTheme(theme, announce = false) {
    savedTheme = theme;
    const resolved = theme === 'auto' ? (themeMedia.matches ? 'dark' : 'light') : theme;
    root.dataset.theme = theme;
    root.dataset.resolvedTheme = resolved;
    root.style.colorScheme = resolved;
    const metaTheme = $('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', resolved === 'dark' ? '#0E0F17' : '#F6F6FB');
    try { localStorage.setItem('afo.theme', theme); } catch (_) { /* armazenamento pode estar indisponível */ }
    updateThemeOptions();
    if (announce) showToast(`Aparência ${themeName(theme).toLowerCase()} ativada.`);
  }

  function themeName(theme) {
    return ({ light: 'Clara', dark: 'Escura', auto: 'Automática' })[theme] || 'Automática';
  }

  function updateThemeOptions() {
    $$('[data-theme-choice]').forEach((button) => {
      button.setAttribute('aria-checked', String(button.dataset.themeChoice === savedTheme));
    });
  }

  function toggleThemePopover(force) {
    const shouldOpen = typeof force === 'boolean' ? force : themePopover.hidden;
    themePopover.hidden = !shouldOpen;
    popoverBackdrop.hidden = !shouldOpen;
    themeTrigger.setAttribute('aria-expanded', String(shouldOpen));
    if (shouldOpen) {
      updateThemeOptions();
      $('[data-theme-choice][aria-checked="true"]', themePopover)?.focus();
    } else {
      themeTrigger.focus();
    }
  }

  function formatDate(date) {
    return new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).format(date);
  }

  function updateClock() {
    const now = new Date();
    $('#clockValue').textContent = new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(now);
    $('#clockDate').textContent = formatDate(now);
    $('#greetingText').textContent = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';
    $('#todayLabel').textContent = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).format(now).replace('.', '');
    if (currentView === 'home') document.title = 'AllForOne — Início';
  }

  function showToast(message, actionLabel, actionCallback) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9Zm0 4v5l3 2');
    icon.appendChild(path);
    const text = document.createElement('span');
    text.textContent = message;
    toast.append(icon, text);
    if (actionLabel && typeof actionCallback === 'function') {
      const action = document.createElement('button');
      action.type = 'button';
      action.textContent = actionLabel;
      action.addEventListener('click', () => { actionCallback(); toast.remove(); });
      toast.appendChild(action);
    }
    toastRegion.appendChild(toast);
    window.setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      window.setTimeout(() => toast.remove(), 180);
    }, 4500);
  }

  function trapFocus(event, container) {
    if (event.key !== 'Tab') return;
    const focusable = $$('button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden]), select:not([disabled]):not([hidden]), textarea:not([disabled]):not([hidden]), a[href]:not([hidden]), [tabindex]:not([tabindex="-1"]):not([hidden])', container)
      .filter((element) => element.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openDrawer(title) {
    lastFocusedElement = document.activeElement;
    $('#drawerTitle').textContent = title || 'Adicionar ao seu espaço';
    drawer.hidden = false;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#closeDrawer').focus();
  }

  function closeDrawer() {
    if (drawer.hidden) return;
    drawer.hidden = true;
    overlay.hidden = true;
    document.body.style.overflow = '';
    drawerFormContainer.replaceChildren();
    drawerFormContainer.hidden = true;
    drawerChoices.hidden = false;
    drawerNote.hidden = false;
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
  }

  function openHelp() {
    lastFocusedBeforeHelp = document.activeElement;
    helpOverlay.hidden = false;
    $('#closeHelpButton').focus();
  }

  function closeHelp() {
    if (helpOverlay.hidden) return;
    helpOverlay.hidden = true;
    if (lastFocusedBeforeHelp && typeof lastFocusedBeforeHelp.focus === 'function') lastFocusedBeforeHelp.focus();
  }

  function openCommand() {
    lastFocusedBeforeCommand = document.activeElement;
    commandOverlay.hidden = false;
    commandInput.value = '';
    $$('.command-item[data-command]').forEach((item) => { item.hidden = false; });
    filterCommandPalette('');
    commandInput.focus();
  }

  function closeCommand() {
    if (commandOverlay.hidden) return;
    commandOverlay.hidden = true;
    if (lastFocusedBeforeCommand && typeof lastFocusedBeforeCommand.focus === 'function') lastFocusedBeforeCommand.focus();
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function appendField(form, labelText, field, hintText) {
    const wrapper = createElement('div', 'form-field');
    const label = createElement('label', '', labelText);
    label.htmlFor = field.id;
    wrapper.append(label, field);
    if (hintText) wrapper.append(createElement('small', 'field-hint', hintText));
    form.append(wrapper);
    return field;
  }

  function createTextInput(id, placeholder = '', value = '', maxLength = 100) {
    const input = createElement('input', 'drawer-input');
    input.type = 'text';
    input.id = id;
    input.name = id;
    input.placeholder = placeholder;
    input.value = value;
    input.maxLength = maxLength;
    input.required = true;
    return input;
  }

  function createLinkEditor(existingLink = null) {
    const isEditing = Boolean(existingLink);
    openDrawer(isEditing ? 'Editar link' : 'Adicionar novo link');
    $('.drawer-intro').textContent = isEditing
      ? 'Atualize as informações deste atalho. Suas alterações serão salvas neste navegador.'
      : 'Guarde um site para acessar rapidamente. O endereço precisa começar com http:// ou https://.';
    drawerChoices.hidden = true;
    drawerNote.hidden = true;
    drawerFormContainer.hidden = false;
    drawerFormContainer.replaceChildren();

    const form = createElement('form', 'drawer-form');
    const title = appendField(form, 'Nome do link', createTextInput('linkTitle', 'Ex.: Meu site favorito', existingLink?.title || '', 100));
    const url = createElement('input', 'drawer-input');
    url.type = 'text'; url.id = 'linkUrl'; url.name = 'linkUrl'; url.placeholder = 'https://exemplo.com'; url.value = existingLink?.url || ''; url.required = true; url.inputMode = 'url';
    appendField(form, 'Endereço do site', url, 'Somente endereços HTTP ou HTTPS.');
    const category = createElement('select', 'drawer-input');
    category.id = 'linkCategory'; category.name = 'linkCategory';
    data.categories.slice().sort((a, b) => a.order - b.order).forEach((item) => {
      const option = createElement('option', '', item.name);
      option.value = item.id;
      category.append(option);
    });
    category.value = existingLink?.categoryId || data.categories[0]?.id || OTHER_CATEGORY_ID;
    appendField(form, 'Categoria', category);
    const aiMeta = createElement('div', 'ai-meta-fields');
    const aiStatus = createElement('select', 'drawer-input');
    aiStatus.id = 'linkAIStatus'; aiStatus.name = 'linkAIStatus';
    [['', 'Sem etiqueta'], ['uso-sempre', 'Uso sempre'], ['testando', 'Testando'], ['descartada', 'Descartada']].forEach(([value, label]) => { const option = createElement('option', '', label); option.value = value; aiStatus.append(option); });
    aiStatus.value = existingLink?.aiStatus || '';
    appendField(aiMeta, 'Minha etiqueta', aiStatus);
    const aiNote = createElement('textarea', 'drawer-input drawer-textarea');
    aiNote.id = 'linkAINote'; aiNote.name = 'linkAINote'; aiNote.maxLength = 500; aiNote.rows = 3; aiNote.placeholder = 'Ex.: boa para pesquisas longas, testar geração de imagens...'; aiNote.value = existingLink?.aiNote || '';
    appendField(aiMeta, 'Minha anotação', aiNote, 'Até 500 caracteres. Estas informações são particulares e ficam salvas neste navegador.');
    const updateAIMetadataVisibility = () => { aiMeta.hidden = category.value !== 'ai'; };
    category.addEventListener('change', updateAIMetadataVisibility);
    updateAIMetadataVisibility();
    form.append(aiMeta);
    const description = createElement('textarea', 'drawer-input drawer-textarea');
    description.id = 'linkDescription'; description.name = 'linkDescription'; description.maxLength = 220; description.rows = 3; description.placeholder = 'Uma descrição curta (opcional)'; description.value = existingLink?.description || '';
    const descWrap = createElement('div', 'form-field');
    const descLabel = createElement('label', '', 'Descrição'); descLabel.htmlFor = description.id;
    descWrap.append(descLabel, description, createElement('small', 'field-hint', 'Máximo de 220 caracteres.'));
    form.append(descWrap);

    const pinRow = createElement('label', 'form-checkbox');
    const pin = createElement('input'); pin.type = 'checkbox'; pin.id = 'linkPinned'; pin.checked = existingLink ? existingLink.pinned : false;
    pinRow.append(pin, createElement('span', '', 'Fixar este link no Início'));
    form.append(pinRow);

    const error = createElement('p', 'form-error'); error.setAttribute('role', 'alert'); error.hidden = true;
    form.append(error);
    const actions = createElement('div', 'drawer-form-actions');
    const cancel = createElement('button', 'secondary-button', 'Cancelar'); cancel.type = 'button'; cancel.addEventListener('click', closeDrawer);
    const save = createElement('button', 'add-button', isEditing ? 'Salvar alterações' : 'Adicionar link'); save.type = 'submit';
    actions.append(cancel, save); form.append(actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const safeTitle = title.value.trim();
      let normalizedUrl = url.value.trim();
      if (!/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(normalizedUrl)) normalizedUrl = `https://${normalizedUrl}`;
      let parsed;
      try { parsed = new URL(normalizedUrl); } catch (_) { parsed = null; }
      if (!safeTitle) { error.textContent = 'Informe um nome para o link.'; error.hidden = false; title.focus(); return; }
      if (!parsed || !['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
        error.textContent = 'Informe um endereço válido começando com http:// ou https://.'; error.hidden = false; url.focus(); return;
      }
      if (existingLink) {
        existingLink.title = safeTitle;
        existingLink.url = parsed.href;
        existingLink.categoryId = category.value;
        existingLink.description = description.value.trim();
        existingLink.pinned = pin.checked;
        existingLink.aiStatus = category.value === 'ai' ? aiStatus.value : '';
        existingLink.aiNote = category.value === 'ai' ? aiNote.value.trim() : '';
      } else {
        const order = data.links.filter((item) => item.categoryId === category.value).length;
        data.links.push({ id: makeId('link'), title: safeTitle, url: parsed.href, categoryId: category.value, description: description.value.trim(), pinned: pin.checked, aiStatus: category.value === 'ai' ? aiStatus.value : '', aiNote: category.value === 'ai' ? aiNote.value.trim() : '', order });
      }
      saveAppData();
      closeDrawer();
      renderLinks();
      renderPinnedLinks();
      if (['fe', 'games', 'ias'].includes(currentView)) renderResourcePage(currentView); if (currentView === 'films') document.dispatchEvent(new CustomEvent('afo:render-films'));
      showToast(isEditing ? 'Link atualizado.' : 'Link adicionado.');
    });
    drawerFormContainer.append(form);
    title.focus();
  }

  function createCategoryEditor(existingCategory = null) {
    const isEditing = Boolean(existingCategory);
    openDrawer(isEditing ? 'Editar categoria' : 'Nova categoria');
    $('.drawer-intro').textContent = 'Organize seus sites em grupos que façam sentido para você.';
    drawerChoices.hidden = true;
    drawerNote.hidden = true;
    drawerFormContainer.hidden = false;
    drawerFormContainer.replaceChildren();
    const form = createElement('form', 'drawer-form');
    const name = appendField(form, 'Nome da categoria', createTextInput('categoryName', 'Ex.: Estudos, Trabalho...', existingCategory?.name || '', 50));
    const error = createElement('p', 'form-error'); error.setAttribute('role', 'alert'); error.hidden = true; form.append(error);
    const actions = createElement('div', 'drawer-form-actions');
    const cancel = createElement('button', 'secondary-button', 'Cancelar'); cancel.type = 'button'; cancel.addEventListener('click', closeDrawer);
    const save = createElement('button', 'add-button', isEditing ? 'Salvar categoria' : 'Criar categoria'); save.type = 'submit';
    actions.append(cancel, save); form.append(actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const cleanName = name.value.trim();
      if (!cleanName) { error.textContent = 'Informe um nome.'; error.hidden = false; name.focus(); return; }
      const duplicate = data.categories.some((item) => item.name.toLocaleLowerCase('pt-BR') === cleanName.toLocaleLowerCase('pt-BR') && item.id !== existingCategory?.id);
      if (duplicate) { error.textContent = 'Já existe uma categoria com esse nome.'; error.hidden = false; name.focus(); return; }
      if (existingCategory) existingCategory.name = cleanName;
      else data.categories.push({ id: makeId('category'), name: cleanName, order: data.categories.length });
      saveAppData();
      closeDrawer();
      renderLinks();
      if (['fe', 'games', 'ias'].includes(currentView)) renderResourcePage(currentView); if (currentView === 'films') document.dispatchEvent(new CustomEvent('afo:render-films'));
      showToast(isEditing ? 'Categoria atualizada.' : 'Categoria criada.');
    });
    drawerFormContainer.append(form);
    name.focus();
  }

  function normalizeUserUrl(value) {
    let candidate = String(value || '').trim();
    if (!/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(candidate)) candidate = `https://${candidate}`;
    try {
      const parsed = new URL(candidate);
      return ['http:', 'https:'].includes(parsed.protocol) && parsed.hostname ? parsed.href : null;
    } catch (_) {
      return null;
    }
  }

  function getCategoryName(categoryId) {
    return data.categories.find((category) => category.id === categoryId)?.name || 'Outros';
  }

  function sortedCategories() {
    return data.categories.slice().sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'pt-BR'));
  }

  function sortedLinks(categoryId) {
    return data.links.filter((link) => link.categoryId === categoryId).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'pt-BR'));
  }

  function createLinkIcon(link) {
    const wrapper = createElement('span', 'link-favicon-wrap');
    const img = createElement('img', 'link-favicon');
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    const hostname = new URL(link.url).hostname;
    img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
    img.addEventListener('error', () => {
      img.remove();
      wrapper.append(createElement('span', 'favicon-fallback', link.title.trim().slice(0, 1).toLocaleUpperCase('pt-BR')));
    }, { once: true });
    wrapper.append(img);
    return wrapper;
  }

  function createLinkMenuButton(label, callback, danger = false) {
    const button = createElement('button', danger ? 'link-menu-option is-danger' : 'link-menu-option', label);
    button.type = 'button';
    button.addEventListener('click', callback);
    return button;
  }

  function openLinkMenu(link, menu, button) {
    const open = menu.hidden;
    $$('.link-menu').forEach((other) => { other.hidden = true; });
    menu.hidden = !open;
    linkMenuOpenId = open ? link.id : null;
    button.setAttribute('aria-expanded', String(open));
  }

  function createLinkCard(link, index, linksInCategory) {
    const card = createElement('article', 'link-card');
    card.dataset.linkId = link.id;
    card.dataset.categoryId = link.categoryId;

    const dragHandle = createElement('span', 'drag-handle', '⠿');
    dragHandle.setAttribute('role', 'img');
    dragHandle.setAttribute('aria-label', 'Arraste para reordenar este link');
    dragHandle.draggable = true;
    dragHandle.title = 'Arraste para reordenar';
    dragHandle.addEventListener('dragstart', (event) => {
      dragSourceId = link.id;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', link.id);
      card.classList.add('is-dragging');
    });
    dragHandle.addEventListener('dragend', () => {
      dragSourceId = null;
      $$('.link-card').forEach((item) => item.classList.remove('is-dragging', 'drop-target'));
    });
    card.append(dragHandle);

    const main = createElement('div', 'link-card-main');
    const icon = createLinkIcon(link);
    const info = createElement('div', 'link-card-info');
    const title = createElement('a', 'link-card-title', link.title);
    title.href = link.url;
    title.title = `Clique para abrir nesta aba; Ctrl/Cmd + clique para abrir em nova aba: ${link.title}`;
    const hostname = createElement('span', 'link-card-host', new URL(link.url).hostname.replace(/^www\./, ''));
    info.append(title, hostname);
    if (link.description) info.append(createElement('p', 'link-card-description', link.description));
    main.append(icon, info);
    card.append(main);

    const actions = createElement('div', 'link-card-actions');
    if (link.pinned) {
      const pinTag = createElement('span', 'pinned-tag', 'Fixado');
      pinTag.title = 'Este link aparece no Início';
      actions.append(pinTag);
    }
    const menuButton = createElement('button', 'card-menu link-options-button', '⋯');
    menuButton.type = 'button'; menuButton.setAttribute('aria-label', `Opções de ${link.title}`); menuButton.setAttribute('aria-expanded', 'false');
    menuButton.addEventListener('click', () => openLinkMenu(link, menu, menuButton));
    actions.append(menuButton);
    card.append(actions);

    const menu = createElement('div', 'link-menu');
    menu.hidden = true;
    menu.setAttribute('role', 'group');
    menu.append(
      createLinkMenuButton('Editar', () => createLinkEditor(link)),
      createLinkMenuButton(link.pinned ? 'Desafixar do Início' : 'Fixar no Início', () => {
        link.pinned = !link.pinned; saveAppData(); renderLinks(); renderPinnedLinks(); if (['fe', 'games', 'ias'].includes(currentView)) renderResourcePage(currentView); showToast(link.pinned ? 'Link fixado no Início.' : 'Link removido dos fixados.');
      }),
      createLinkMenuButton('Mover para cima', () => moveLink(link.id, -1)),
      createLinkMenuButton('Mover para baixo', () => moveLink(link.id, 1)),
      createLinkMenuButton('Excluir', () => deleteLink(link.id), true)
    );
    card.append(menu);

    card.addEventListener('dragover', (event) => {
      if (!dragSourceId || dragSourceId === link.id) return;
      event.preventDefault();
      card.classList.add('drop-target');
    });
    card.addEventListener('dragleave', () => card.classList.remove('drop-target'));
    card.addEventListener('drop', (event) => {
      event.preventDefault();
      card.classList.remove('drop-target');
      const sourceId = event.dataTransfer.getData('text/plain') || dragSourceId;
      if (sourceId && sourceId !== link.id) reorderByDrop(sourceId, link.id);
    });
    return card;
  }

  function createCategoryMenu(category, button) {
    const menu = createElement('div', 'category-menu');
    menu.hidden = true;
    const edit = createLinkMenuButton('Renomear categoria', () => createCategoryEditor(category));
    menu.append(edit);
    if (category.id !== OTHER_CATEGORY_ID) {
      menu.append(createLinkMenuButton('Excluir categoria', () => deleteCategory(category.id), true));
    }
    button.addEventListener('click', () => {
      const willOpen = menu.hidden;
      $$('.category-menu').forEach((item) => { item.hidden = true; });
      menu.hidden = !willOpen;
      button.setAttribute('aria-expanded', String(willOpen));
    });
    return menu;
  }

  function renderCategoryFilters() {
    const filters = $('#categoryFilters');
    filters.replaceChildren();
    const all = createElement('button', selectedCategory === 'all' ? 'filter-chip active' : 'filter-chip', 'Todos');
    all.type = 'button'; all.addEventListener('click', () => { selectedCategory = 'all'; renderLinks(); });
    filters.append(all);
    sortedCategories().forEach((category) => {
      const chip = createElement('button', selectedCategory === category.id ? 'filter-chip active' : 'filter-chip', category.name);
      chip.type = 'button'; chip.addEventListener('click', () => { selectedCategory = category.id; renderLinks(); });
      filters.append(chip);
    });
  }

  function renderLinks() {
    if (!$('#linksGrid')) return;
    renderCategoryFilters();
    const grid = $('#linksGrid');
    grid.replaceChildren();
    const query = searchInput.value.trim().toLocaleLowerCase('pt-BR');
    let visibleCount = 0;
    sortedCategories().filter((category) => selectedCategory === 'all' || selectedCategory === category.id).forEach((category) => {
      const allInCategory = sortedLinks(category.id);
      const matches = allInCategory.filter((link) => {
        const searchText = `${link.title} ${link.url} ${link.description} ${category.name}`.toLocaleLowerCase('pt-BR');
        return !query || searchText.includes(query);
      });
      if (matches.length === 0 && (query || selectedCategory !== 'all')) return;

      const section = createElement('section', 'link-category-section');
      section.dataset.categoryId = category.id;
      section.addEventListener('dragover', (event) => {
        if (dragSourceId) event.preventDefault();
      });
      section.addEventListener('drop', (event) => {
        if (event.target.closest('.link-card')) return;
        event.preventDefault();
        const sourceId = event.dataTransfer.getData('text/plain') || dragSourceId;
        if (sourceId) moveLinkToCategory(sourceId, category.id);
      });

      const header = createElement('div', 'link-category-heading');
      const headingText = createElement('div', 'link-category-title-wrap');
      headingText.append(createElement('h2', '', category.name), createElement('span', 'category-count', String(matches.length)));
      const headingActions = createElement('div', 'category-heading-actions');
      const addToCategory = createElement('button', 'category-add-button', '+ Link');
      addToCategory.type = 'button'; addToCategory.addEventListener('click', () => createLinkEditorForCategory(category.id));
      const categoryMenuButton = createElement('button', 'card-menu category-options-button', '⋯');
      categoryMenuButton.type = 'button'; categoryMenuButton.setAttribute('aria-label', `Opções da categoria ${category.name}`); categoryMenuButton.setAttribute('aria-expanded', 'false');
      const categoryMenu = createCategoryMenu(category, categoryMenuButton);
      categoryMenuButton.addEventListener('click', () => categoryMenuButton.setAttribute('aria-expanded', String(!categoryMenu.hidden)));
      headingActions.append(addToCategory, categoryMenuButton, categoryMenu);
      header.append(headingText, headingActions);
      section.append(header);

      if (matches.length) {
        const cards = createElement('div', 'link-category-cards');
        matches.forEach((link) => cards.append(createLinkCard(link, visibleCount++, matches)));
        section.append(cards);
      } else {
        const empty = createElement('div', 'category-empty', 'Nenhum link nesta categoria ainda. Use “+ Link” para adicionar o primeiro.');
        section.append(empty);
      }
      grid.append(section);
    });

    const countText = `${visibleCount} ${visibleCount === 1 ? 'link encontrado' : 'links encontrados'}`;
    $('#linksCount').textContent = countText;
    if (!grid.children.length) {
      const empty = createElement('div', 'links-empty-state');
      empty.append(createElement('strong', '', query ? 'Nenhum link encontrado' : 'Esta categoria está vazia'), createElement('p', '', query ? 'Tente outra busca ou selecione uma categoria diferente.' : 'Adicione um site para começar sua coleção.' ));
      const add = createElement('button', 'add-button', 'Adicionar link'); add.type = 'button'; add.addEventListener('click', () => createLinkEditor());
      empty.append(add);
      grid.append(empty);
    }
  }

  function createLinkEditorForCategory(categoryId) {
    createLinkEditor();
    const select = $('#linkCategory');
    if (select) { select.value = categoryId; select.dispatchEvent(new Event('change', { bubbles: true })); }
  }

  function syncShortcutLinks() {
    $$('[data-ai-shortcut]').forEach((anchor) => {
      const name = anchor.dataset.aiShortcut || '';
      const match = data.links.find((link) => link.categoryId === 'ai' && link.title.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'));
      if (match) {
        anchor.href = match.url;
        anchor.rel = 'noopener noreferrer';
        anchor.title = `Clique para abrir nesta aba; Ctrl/Cmd + clique para abrir em nova aba: ${match.title}`;
      } else {
        anchor.href = '#ias';
        anchor.title = 'Abrir biblioteca de IAs';
      }
    });
    const gtaMapShortcut = $('#gtaMapShortcut');
    if (gtaMapShortcut) {
      const mapLink = data.links.find((link) => link.url.toLocaleLowerCase('pt-BR').includes('gtabase.com'));
      gtaMapShortcut.href = mapLink ? mapLink.url : '#games';
      gtaMapShortcut.title = mapLink
        ? `Clique para abrir nesta aba; Ctrl/Cmd + clique para abrir em nova aba: ${mapLink.title}`
        : 'Abrir a área Games';
    }
  }

  function renderPinnedLinks() {
    syncShortcutLinks();
    const host = $('#pinnedLinks');
    if (!host) return;
    host.replaceChildren();
    const pinned = data.links.filter((link) => link.pinned).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')).slice(0, 7);
    if (!pinned.length) {
      host.append(createElement('p', 'pinned-empty', 'Fixe seus sites favoritos para encontrá-los aqui.'));
      return;
    }
    pinned.forEach((link) => {
      const anchor = createElement('a', 'pinned-link', link.title);
      anchor.href = link.url; anchor.rel = 'noopener noreferrer';
      anchor.title = `Clique para abrir nesta aba; Ctrl/Cmd + clique para abrir em nova aba: ${link.title}`;
      const dot = createElement('span', 'pinned-link-dot', '→');
      anchor.prepend(dot);
      host.append(anchor);
    });
  }

  function moveLink(id, direction) {
    const link = data.links.find((item) => item.id === id);
    if (!link) return;
    const group = sortedLinks(link.categoryId);
    const index = group.findIndex((item) => item.id === id);
    const destination = index + direction;
    if (destination < 0 || destination >= group.length) {
      showToast(direction < 0 ? 'Este link já está no início da categoria.' : 'Este link já está no fim da categoria.');
      return;
    }
    [group[index].order, group[destination].order] = [group[destination].order, group[index].order];
    saveAppData(); renderLinks(); showToast('Ordem dos links atualizada.');
  }

  function reorderByDrop(sourceId, targetId) {
    const source = data.links.find((item) => item.id === sourceId);
    const target = data.links.find((item) => item.id === targetId);
    if (!source || !target) return;
    if (source.categoryId !== target.categoryId) {
      moveLinkToCategory(sourceId, target.categoryId, targetId);
      return;
    }
    const group = sortedLinks(source.categoryId);
    const from = group.findIndex((item) => item.id === sourceId);
    const to = group.findIndex((item) => item.id === targetId);
    const [moved] = group.splice(from, 1);
    group.splice(to, 0, moved);
    group.forEach((item, index) => { item.order = index; });
    saveAppData(); renderLinks(); showToast('Links reordenados.');
  }

  function moveLinkToCategory(linkId, categoryId, beforeId = null) {
    const link = data.links.find((item) => item.id === linkId);
    const destinationCategory = data.categories.find((item) => item.id === categoryId);
    if (!link || !destinationCategory) return;
    const oldCategoryId = link.categoryId;
    link.categoryId = categoryId;
    const destination = sortedLinks(categoryId).filter((item) => item.id !== linkId);
    const beforeIndex = beforeId ? destination.findIndex((item) => item.id === beforeId) : -1;
    if (beforeIndex >= 0) destination.splice(beforeIndex, 0, link);
    else destination.push(link);
    destination.forEach((item, index) => { item.order = index; });
    sortedLinks(oldCategoryId).forEach((item, index) => { item.order = index; });
    saveAppData(); renderLinks(); showToast(`Link movido para “${destinationCategory.name}”.`);
  }

  function deleteLink(id) {
    const index = data.links.findIndex((item) => item.id === id);
    if (index < 0) return;
    const [removed] = data.links.splice(index, 1);
    saveAppData(); renderLinks(); renderPinnedLinks();
    showToast('Link excluído.', 'Desfazer', () => {
      data.links.splice(Math.min(index, data.links.length), 0, removed);
      saveAppData(); renderLinks(); renderPinnedLinks(); showToast('Exclusão desfeita.');
    });
  }

  function deleteCategory(id) {
    const category = data.categories.find((item) => item.id === id);
    if (!category || id === OTHER_CATEGORY_ID) return;
    const count = data.links.filter((link) => link.categoryId === id).length;
    const message = count
      ? `Excluir “${category.name}”? ${count} link(s) serão movidos para “Outros”.`
      : `Excluir a categoria “${category.name}”?`;
    if (!window.confirm(message)) return;
    let other = data.categories.find((item) => item.id === OTHER_CATEGORY_ID);
    if (!other) {
      other = { id: OTHER_CATEGORY_ID, name: 'Outros', order: data.categories.length };
      data.categories.push(other);
    }
    data.links.filter((link) => link.categoryId === id).forEach((link) => {
      link.categoryId = OTHER_CATEGORY_ID;
      link.order = data.links.filter((item) => item.categoryId === OTHER_CATEGORY_ID).length;
    });
    data.categories = data.categories.filter((item) => item.id !== id);
    if (selectedCategory === id) selectedCategory = 'all';
    saveAppData(); renderLinks(); showToast('Categoria excluída.');
  }

  function exportBackup() {
    const backup = { ...data, version: DATA_VERSION, productivity: window.AllForOneStage4?.getData?.() || null, media: window.AllForOneStage5?.getData?.() || [], exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = createElement('a');
    link.href = url;
    link.download = `allforone-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Backup exportado em JSON.');
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      const normalized = normalizeImportedData(raw);
      const importedMedia = raw.media !== undefined ? window.AllForOneStage5?.normalizeData?.(raw.media) : null;
      if (raw.media !== undefined && !importedMedia) throw new Error('A lista de filmes e séries deste backup não é compatível.');
      const mediaCount = importedMedia ? importedMedia.length : (window.AllForOneStage5?.getData?.().length || 0);
      const mediaImportMessage = raw.media !== undefined
        ? `a lista de filmes e séries será substituída por ${mediaCount} título(s)`
        : 'a lista atual de filmes e séries será preservada (backup antigo)';
      if (!window.confirm(`Importar ${normalized.data.links.length} links e ${normalized.data.categories.length} categorias? ${mediaImportMessage}. Os dados de produtividade serão importados quando presentes no arquivo.`)) return;
      data = normalized.data;
      if (raw.productivity && window.AllForOneStage4?.importData) window.AllForOneStage4.importData(raw.productivity);
      if (importedMedia && window.AllForOneStage5?.importData) window.AllForOneStage5.importData(importedMedia);
      try { localStorage.setItem('afo.stage5.defaults-migrated', 'true'); } catch (_) { /* opcional */ }
      selectedCategory = 'all';
      searchInput.value = '';
      saveAppData(); renderLinks(); renderPinnedLinks(); if (['fe', 'games', 'ias'].includes(currentView)) renderResourcePage(currentView); if (currentView === 'films') document.dispatchEvent(new CustomEvent('afo:render-films'));
      showToast(`Backup importado.${normalized.skipped ? ` ${normalized.skipped} link(s) inválido(s) foram ignorados.` : ''}`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Não foi possível importar esse arquivo.');
    } finally {
      $('#backupFileInput').value = '';
    }
  }

  function restoreDefaults() {
    if (!window.confirm('Restaurar os links e categorias originais? Seus links e categorias personalizados serão substituídos.')) return;
    data = makeDefaultData();
    selectedCategory = 'all';
    searchInput.value = '';
    saveAppData(); renderLinks(); renderPinnedLinks(); if (['fe', 'games', 'ias'].includes(currentView)) renderResourcePage(currentView);
    showToast('Links e categorias padrão restaurados.');
  }

  const AI_STATUS_LABELS = {
    'uso-sempre': 'Uso sempre',
    testando: 'Testando',
    descartada: 'Descartada'
  };

  function resourceGroupFor(view, link) {
    const host = new URL(link.url).hostname.toLowerCase().replace(/^www\./, '');
    if (view === 'fe') {
      return ['adventistas.org', 'novotempo.com', 'feliz7play.com', 'cpb.com.br', 'egwwritings.org'].some((domain) => host.endsWith(domain))
        ? 'Igreja e conteúdo adventista'
        : 'Bíblia e Escola Sabatina';
    }
    if (view === 'games') {
      if (host.includes('ludopedia.com.br') || host.includes('boardgamegeek.com') || host.includes('boardgamearena.com')) return 'Jogos de tabuleiro';
      if (host.includes('gtabase.com') || host.includes('gtafits.com') || host.includes('rockstargames.com')) return 'Universo GTA VI';
      if (host.includes('flowgames.gg') || host.includes('twitch.tv')) return 'Notícias e comunidade';
      return 'Lojas e jogos';
    }
    return 'Ferramentas de inteligência artificial';
  }

  function createResourceCard(link, view) {
    const card = createElement('article', view === 'ias' ? 'resource-card ai-resource-card' : 'resource-card');
    card.dataset.linkId = link.id;
    const main = createElement('div', 'resource-card-main');
    const titleRow = createElement('div', 'resource-card-title-row');
    const title = createElement('a', 'resource-card-title', link.title);
    title.href = link.url;
    title.title = `Clique para abrir nesta aba; Ctrl/Cmd + clique para abrir em nova aba: ${link.title}`;
    titleRow.append(title);
    const icon = createLinkIcon(link);
    const copy = createElement('div', 'resource-card-copy');
    const host = new URL(link.url).hostname.replace(/^www\./, '');
    copy.append(titleRow, createElement('span', 'resource-card-host', host));
    if (link.description) copy.append(createElement('p', 'resource-card-description', link.description));
    main.append(icon, copy);
    card.append(main);

    if (view === 'ias') {
      const personal = createElement('div', 'ai-personal');
      const statusLabel = createElement('label', 'ai-status-label');
      statusLabel.append(createElement('span', '', 'Minha etiqueta'));
      const status = createElement('select', 'ai-status-select');
      status.setAttribute('aria-label', `Etiqueta pessoal de ${link.title}`);
      [['', 'Sem etiqueta'], ['uso-sempre', 'Uso sempre'], ['testando', 'Testando'], ['descartada', 'Descartada']].forEach(([value, label]) => {
        const option = createElement('option', '', label); option.value = value; status.append(option);
      });
      status.value = link.aiStatus || '';
      status.classList.toggle('status-uso-sempre', link.aiStatus === 'uso-sempre');
      status.classList.toggle('status-testando', link.aiStatus === 'testando');
      status.classList.toggle('status-descartada', link.aiStatus === 'descartada');
      status.addEventListener('change', () => {
        link.aiStatus = status.value;
        saveAppData();
        renderResourcePage('ias');
        showToast(link.aiStatus ? `Etiqueta “${AI_STATUS_LABELS[link.aiStatus]}” salva.` : 'Etiqueta removida.');
      });
      statusLabel.append(status);
      personal.append(statusLabel);
      if (new URL(link.url).hostname.toLowerCase().endsWith('arena.ai')) {
        personal.append(createElement('p', 'ai-privacy-warning', 'Privacidade: evite dados pessoais. A Arena informa que conversas e alguns dados podem ser compartilhados ou divulgados publicamente.'));
      }
      if (link.aiNote) {
        const note = createElement('p', 'ai-note', link.aiNote);
        personal.append(note);
      } else {
        personal.append(createElement('p', 'ai-note ai-note-empty', 'Nenhuma anotação pessoal ainda.'));
      }
      const editNote = createElement('button', 'ai-note-edit', link.aiNote ? 'Editar anotação' : 'Adicionar anotação');
      editNote.type = 'button';
      editNote.addEventListener('click', () => createLinkEditor(link));
      personal.append(editNote);
      card.append(personal);
    }

    const footer = createElement('div', 'resource-card-footer');
    if (view !== 'ias') {
      const group = createElement('span', 'resource-group-tag', resourceGroupFor(view, link));
      footer.append(group);
    } else {
      const statusText = link.aiStatus ? AI_STATUS_LABELS[link.aiStatus] : 'Ainda não classificada';
      footer.append(createElement('span', 'resource-group-tag ai-status-summary', statusText));
    }
    const actions = createElement('div', 'resource-card-actions');
    const pin = createElement('button', 'resource-mini-action', link.pinned ? '★' : '☆');
    pin.type = 'button';
    pin.title = link.pinned ? 'Remover dos fixados' : 'Fixar no Início';
    pin.setAttribute('aria-label', pin.title);
    pin.addEventListener('click', () => {
      link.pinned = !link.pinned;
      saveAppData(); renderPinnedLinks(); renderResourcePage(view);
      showToast(link.pinned ? 'Link fixado no Início.' : 'Link removido dos fixados.');
    });
    actions.append(pin);
    const edit = createElement('button', 'resource-mini-action', '⋯');
    edit.type = 'button'; edit.title = 'Editar link'; edit.setAttribute('aria-label', `Editar ${link.title}`);
    edit.addEventListener('click', () => createLinkEditor(link));
    actions.append(edit);
    footer.append(actions);
    card.append(footer);
    return card;
  }

  function renderResourcePage(view) {
    const host = $(`#${view}Grid`);
    if (!host) return;
    host.replaceChildren();
    const query = searchInput.value.trim().toLocaleLowerCase('pt-BR');
    let links = data.links.filter((link) => link.categoryId === (view === 'fe' ? 'faith' : view === 'games' ? 'games' : 'ai'));
    if (view === 'ias') {
      const statusFilter = $('#aiStatusFilter')?.value || 'all';
      if (statusFilter === 'none') links = links.filter((link) => !link.aiStatus);
      else if (statusFilter !== 'all') links = links.filter((link) => link.aiStatus === statusFilter);
    }
    links = links.filter((link) => `${link.title} ${link.url} ${link.description} ${link.aiNote || ''} ${AI_STATUS_LABELS[link.aiStatus] || ''}`.toLocaleLowerCase('pt-BR').includes(query));
    if (view === 'ias') {
      $('#iasCount').textContent = `${links.length} ${links.length === 1 ? 'ferramenta encontrada' : 'ferramentas encontradas'}`;
      const grid = createElement('div', 'ai-card-grid-inner');
      links.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')).forEach((link) => grid.append(createResourceCard(link, view)));
      host.append(grid);
    } else {
      const groups = new Map();
      links.forEach((link) => {
        const group = resourceGroupFor(view, link);
        if (!groups.has(group)) groups.set(group, []);
        groups.get(group).push(link);
      });
      Array.from(groups.entries()).forEach(([groupName, groupLinks]) => {
        const section = createElement('section', 'resource-group');
        const heading = createElement('div', 'resource-group-heading');
        heading.append(createElement('h3', '', groupName), createElement('span', '', String(groupLinks.length)));
        const grid = createElement('div', 'resource-card-grid');
        groupLinks.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'pt-BR')).forEach((link) => grid.append(createResourceCard(link, view)));
        section.append(heading, grid);
        host.append(section);
      });
      const count = $(`#${view}Count`);
      if (count) count.textContent = `${links.length} ${links.length === 1 ? 'recurso' : 'recursos'}`;
    }
    if (!links.length) {
      const empty = createElement('div', 'resource-empty-state');
      empty.append(createElement('strong', '', query ? 'Nada encontrado nesta busca' : 'Nenhum recurso nesta área'), createElement('p', '', query ? 'Tente outra palavra ou limpe a busca.' : 'Adicione um link em Meus links e escolha esta categoria.'));
      const clear = createElement('button', 'secondary-button', query ? 'Limpar busca' : 'Abrir Meus links');
      clear.type = 'button';
      clear.addEventListener('click', () => {
        if (query) { searchInput.value = ''; renderResourcePage(view); searchInput.focus(); }
        else activateNav('links');
      });
      empty.append(clear);
      host.append(empty);
    }
  }

  function filterCommandPalette(rawTerm) {
    const term = rawTerm.trim().toLocaleLowerCase('pt-BR');
    let actionMatches = 0;
    $$('.command-item[data-command]').forEach((item) => {
      const visible = !term || item.textContent.toLocaleLowerCase('pt-BR').includes(term);
      item.hidden = !visible;
      if (visible) actionMatches += 1;
    });
    const results = $('#commandLinkResults');
    results.replaceChildren();
    const linkMatches = term ? data.links.filter((link) => {
      const haystack = `${link.title} ${link.url} ${link.description} ${getCategoryName(link.categoryId)} ${link.aiNote || ''}`.toLocaleLowerCase('pt-BR');
      return haystack.includes(term);
    }).slice(0, 6) : [];
    linkMatches.forEach((link) => {
      const item = createElement('a', 'command-item command-link-result');
      item.href = link.url;
      item.rel = 'noopener noreferrer';
      item.title = `Clique para abrir nesta aba; Ctrl/Cmd + clique para abrir em nova aba: ${link.title}`;
      item.append(createLinkIcon(link));
      const textWrap = createElement('span', 'command-result-copy');
      textWrap.append(createElement('strong', '', link.title), createElement('small', '', new URL(link.url).hostname.replace(/^www\./, '')));
      item.append(textWrap, createElement('kbd', '', '↵'));
      item.addEventListener('click', (event) => {
        if (!(event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1)) closeCommand();
      });
      results.append(item);
    });
    $('#commandLinkLabel').hidden = linkMatches.length === 0;
    const showSearchFallbacks = Boolean(term) && actionMatches === 0 && linkMatches.length === 0;
    const google = $('#commandGoogleFallback');
    const amazon = $('#commandAmazonFallback');
    google.hidden = !showSearchFallbacks;
    amazon.hidden = !showSearchFallbacks;
    const encodedQuery = encodeURIComponent(rawTerm.trim());
    google.href = `https://www.google.com/search?q=${encodedQuery}`;
    amazon.href = `https://www.amazon.com.br/s?k=${encodedQuery}`;
    $('#commandGoogleLabel').textContent = `Pesquisar “${rawTerm.trim().slice(0, 64)}” no Google`;
    $('#commandAmazonLabel').textContent = `Pesquisar “${rawTerm.trim().slice(0, 64)}” na Amazon`;
  }

  function filterWidgets(query) {
    const term = query.trim().toLocaleLowerCase('pt-BR');
    let visible = 0;
    $$('.widget-card:not(#searchEmpty)').forEach((card) => {
      const haystack = `${card.dataset.search || ''} ${card.textContent}`.toLocaleLowerCase('pt-BR');
      const enabled = card.dataset.widgetEnabled !== 'false';
      const matches = enabled && (!term || haystack.includes(term));
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    let empty = $('#searchEmpty');
    if (!empty && visible === 0) {
      empty = createElement('div', 'widget-card');
      empty.id = 'searchEmpty';
      empty.style.gridColumn = '1 / -1';
      empty.style.minHeight = '120px';
      empty.style.display = 'grid';
      empty.style.placeItems = 'center';
      empty.style.alignContent = 'center';
      empty.style.gap = '7px';
      empty.style.textAlign = 'center';
      empty.append(createElement('strong', '', 'Nenhum widget encontrado'), createElement('span', '', 'Experimente buscar por outro termo.'));
      $('#widgetGrid').append(empty);
    } else if (empty && visible > 0) {
      empty.remove();
    } else if (empty && visible === 0) {
      empty.hidden = false;
    }
  }

  function setView(view, updateHash = true) {
    const validViews = ['home', 'links', 'fe', 'games', 'ias', 'tasks', 'films'];
    if (!validViews.includes(view)) view = 'home';
    currentView = view;
    const isLinks = view === 'links';
    const pageMap = { fe: '#feView', games: '#gamesView', ias: '#iasView', tasks: '#tasksView', films: '#filmsView' };
    dashboard.hidden = view !== 'home';
    linksView.hidden = !isLinks;
    Object.entries(pageMap).forEach(([name, selector]) => { $(selector).hidden = view !== name; });
    const labels = { home: 'Início', links: 'Meus links', fe: 'Fé e Bíblia', games: 'Games', ias: 'Inteligências artificiais', tasks: 'Tarefas', films: 'Filmes e séries' };
    searchInput.placeholder = view === 'links' ? 'Buscar nos meus links' : view === 'home' ? 'Buscar neste espaço' : `Buscar em ${labels[view]}`;
    searchInput.setAttribute('aria-label', searchInput.placeholder);
    $('.breadcrumb strong').textContent = labels[view];
    $('#addButton').querySelector('span').textContent = isLinks ? 'Novo link' : view === 'ias' ? 'Adicionar IA' : view === 'tasks' ? 'Nova tarefa' : view === 'films' ? 'Adicionar título' : 'Adicionar';
    document.title = `AllForOne — ${labels[view]}`;
    const navView = view === 'home' ? 'inicio' : view === 'tasks' ? 'tarefas' : view === 'films' ? 'filmes' : view;
    $$('[data-nav]').forEach((item) => {
      const active = item.dataset.nav === navView;
      item.classList.toggle('active', active);
      if (item.matches('a')) {
        if (active) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      }
    });
    if (view === 'links') renderLinks();
    else if (view === 'home') filterWidgets(searchInput.value);
    else if (view === 'tasks') document.dispatchEvent(new CustomEvent('afo:render-tasks'));
    else if (view === 'films') document.dispatchEvent(new CustomEvent('afo:render-films'));
    else renderResourcePage(view);
    if (updateHash) history.replaceState(null, '', `#${view === 'home' ? 'inicio' : view === 'links' ? 'links' : view === 'films' ? 'filmes' : view}`);
  }

  function activateNav(name) {
    if (['inicio', 'links', 'fe', 'games', 'ias', 'tarefas', 'filmes'].includes(name)) {
      closeDrawer();
      setView(name === 'tarefas' ? 'tasks' : name === 'filmes' ? 'films' : name);
      return;
    }
    const titles = { tarefas: 'Tarefas', filmes: 'Filmes e séries' };
    showToast(`${titles[name] || 'Esta área'} será construída na etapa correspondente.`);
  }

  function toggleSidebar() {
    if (window.matchMedia('(max-width: 820px)').matches) {
      showToast('No celular, use a navegação inferior.');
      return;
    }
    shell.classList.toggle('sidebar-collapsed');
    const collapsed = shell.classList.contains('sidebar-collapsed');
    $('#collapseSidebar').setAttribute('aria-label', collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral');
    $('#collapseSidebar').title = collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral';
    try { localStorage.setItem('afo.sidebarCollapsed', String(collapsed)); } catch (_) { /* opcional */ }
  }

  function doAction(action, name = '') {
    switch (action) {
      case 'new-task': closeDrawer(); document.dispatchEvent(new CustomEvent('afo:new-task')); break;
      case 'new-link': closeDrawer(); createLinkEditor(); break;
      case 'new-note': closeDrawer(); document.dispatchEvent(new CustomEvent('afo:focus-note')); break;
      case 'configure-reading': closeDrawer(); document.dispatchEvent(new CustomEvent('afo:configure-reading')); break;
      case 'configure-sabbath': closeDrawer(); document.dispatchEvent(new CustomEvent('afo:configure-sabbath')); break;
      case 'configure-weather': closeDrawer(); document.dispatchEvent(new CustomEvent('afo:configure-weather')); break;
      case 'open-games': closeDrawer(); activateNav('games'); break;
      case 'open-ias': closeDrawer(); activateNav('ias'); break;
      case 'open-films': closeDrawer(); activateNav('filmes'); break;
      case 'open-faith': closeDrawer(); activateNav('fe'); break;
      case 'open-more': openDrawer('Mais opções'); break;
      case 'open-links': closeDrawer(); activateNav('links'); break;
      case 'open-help': closeDrawer(); openHelp(); break;
      default: showToast('Esse recurso será disponibilizado em uma próxima etapa.');
    }
  }

  function handleCommand(command) {
    closeCommand();
    switch (command) {
      case 'home': activateNav('inicio'); break;
      case 'links': activateNav('links'); break;
      case 'faith': activateNav('fe'); break;
      case 'games': activateNav('games'); break;
      case 'ias': activateNav('ias'); break;
      case 'films': activateNav('filmes'); break;
      case 'help': openHelp(); break;
      case 'task': doAction('new-task'); break;
      case 'theme': toggleThemePopover(true); break;
      case 'add': currentView === 'links' ? createLinkEditor() : currentView === 'ias' ? createLinkEditorForCategory('ai') : openDrawer(); break;
      default:
        if (command.startsWith('open-link:')) { const link = data.links.find((item) => item.id === command.slice(10)); if (link) window.location.assign(link.url); }
        break;
    }
  }

  // Theme and clock initialization.
  applyTheme(readTheme());
  updateClock();
  window.setInterval(updateClock, 1000);
  themeMedia.addEventListener?.('change', () => {
    if (savedTheme === 'auto') applyTheme('auto');
  });

  // Theme controls.
  themeTrigger.addEventListener('click', () => toggleThemePopover());
  popoverBackdrop.addEventListener('click', () => toggleThemePopover(false));
  $$('[data-theme-choice]').forEach((button) => button.addEventListener('click', () => {
    applyTheme(button.dataset.themeChoice, true);
    toggleThemePopover(false);
  }));

  // Sidebar and navigation.
  $('#collapseSidebar').addEventListener('click', toggleSidebar);
  $('#helpButton').addEventListener('click', openHelp);
  $('#sidebarHelpButton').addEventListener('click', openHelp);
  $('#closeHelpButton').addEventListener('click', closeHelp);
  $('#helpDoneButton').addEventListener('click', closeHelp);
  helpOverlay.addEventListener('click', (event) => { if (event.target === helpOverlay) closeHelp(); });
  $('.help-dialog').addEventListener('keydown', (event) => trapFocus(event, $('.help-dialog')));

  $$('[data-nav]').forEach((item) => item.addEventListener('click', (event) => {
    event.preventDefault();
    activateNav(item.dataset.nav);
  }));
  $('#brandHome')?.addEventListener('click', (event) => { event.preventDefault(); activateNav('inicio'); });

  // Drawer / add menu.
  $('#addButton').addEventListener('click', () => currentView === 'links' ? createLinkEditor() : currentView === 'ias' ? createLinkEditorForCategory('ai') : currentView === 'tasks' ? doAction('new-task') : currentView === 'films' ? document.dispatchEvent(new CustomEvent('afo:new-media')) : openDrawer());
  $('#addAIButton').addEventListener('click', () => createLinkEditorForCategory('ai'));
  $('#aiStatusFilter').addEventListener('change', () => renderResourcePage('ias'));
  $('#closeDrawer').addEventListener('click', closeDrawer);
  drawer.addEventListener('keydown', (event) => trapFocus(event, drawer));
  overlay.addEventListener('click', closeDrawer);
  document.addEventListener('click', (event) => {
    const actionButton = event.target.closest('[data-action]');
    if (actionButton) doAction(actionButton.dataset.action, actionButton.dataset.name || '');
  });

  // Links manager.
  $('#managePinnedButton').addEventListener('click', () => activateNav('links'));
  $('#addLinkButton').addEventListener('click', () => createLinkEditor());
  $('#addCategoryButton').addEventListener('click', () => createCategoryEditor());
  $('#exportBackupButton').addEventListener('click', exportBackup);
  $('#importBackupButton').addEventListener('click', () => $('#backupFileInput').click());
  $('#backupFileInput').addEventListener('change', (event) => importBackup(event.target.files?.[0]));
  $('#restoreDefaultsButton').addEventListener('click', restoreDefaults);

  // Existing widget menus remain informative until their respective stages.
  $$('[data-menu]').forEach((button) => button.addEventListener('click', () => {
    const widget = button.dataset.menu;
    if (widget === 'ai') { activateNav('ias'); return; } if (widget === 'games') { activateNav('games'); return; } document.dispatchEvent(new CustomEvent('afo:widget-menu', { detail: widget }));
  }));
  $('#customizeButton')?.addEventListener('click', () => document.dispatchEvent(new CustomEvent('afo:customize-widgets')));

  // Search follows the current page.
  searchInput.addEventListener('input', () => {
    if (currentView === 'links') renderLinks();
    else if (currentView === 'home') filterWidgets(searchInput.value);
    else if (currentView === 'tasks') document.dispatchEvent(new CustomEvent('afo:search-tasks', { detail: searchInput.value }));
    else if (currentView === 'films') document.dispatchEvent(new CustomEvent('afo:search-films', { detail: searchInput.value }));
    else renderResourcePage(currentView);
  });

  // Command palette.
  $('#commandOverlay').addEventListener('click', (event) => {
    if (event.target === commandOverlay) closeCommand();
  });
  $('.command-dialog').addEventListener('keydown', (event) => trapFocus(event, $('.command-dialog')));
  $$('.command-item[data-command]').forEach((button) => button.addEventListener('click', () => handleCommand(button.dataset.command)));
  commandInput.addEventListener('input', () => filterCommandPalette(commandInput.value));
  commandInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      const firstAction = $('.command-item[data-command]:not([hidden])');
      const firstLink = $('.command-link-result');
      if (firstLink) firstLink.click();
      else if (firstAction) firstAction.click();
      else if (!$('#commandGoogleFallback').hidden) $('#commandGoogleFallback').click();
      else if (!$('#commandAmazonFallback').hidden) $('#commandAmazonFallback').click();
    }
  });

  // Keyboard shortcuts. They never run while the user is typing.
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target instanceof HTMLElement && (
      target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
    );
    if (event.key === 'Escape') {
      if (!helpOverlay.hidden) closeHelp();
      else if (!commandOverlay.hidden) closeCommand();
      else if (!drawer.hidden) closeDrawer();
      else if (!themePopover.hidden) toggleThemePopover(false);
      return;
    }
    if (typing || event.altKey || event.metaKey) return;
    if (event.ctrlKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openCommand();
      return;
    }
    if (event.ctrlKey || event.metaKey) return;
    if (event.key === '/') {
      event.preventDefault();
      searchInput.focus();
      return;
    }
    if (event.key === '?') {
      event.preventDefault();
      openHelp();
      return;
    }
    const key = event.key.toLocaleLowerCase('pt-BR');
    if (key === 'b') { toggleSidebar(); return; }
    if (key === 'l') { activateNav('links'); return; }
    if (key === 'f') { activateNav('fe'); return; }
    if (key === 'g') { activateNav('games'); return; }
    if (key === 'i') { activateNav('ias'); return; }
    if (key === 'm') { activateNav('filmes'); return; }
    if (key === 't') {
      const themes = ['auto', 'light', 'dark'];
      const current = themes.indexOf(savedTheme);
      applyTheme(themes[(current + 1) % themes.length], true);
      return;
    }
    if (key === 'p' && currentView === 'home') { $('#focusStartButton')?.click(); return; }
    if (key === 'n') {
      if (currentView === 'links') createLinkEditor();
      else if (currentView === 'tasks' || currentView === 'home') doAction('new-task');
    }
  });

  // Initial visual state and data.
  try {
    if (localStorage.getItem('afo.sidebarCollapsed') === 'true' && !window.matchMedia('(max-width: 820px)').matches) {
      shell.classList.add('sidebar-collapsed');
      $('#collapseSidebar').setAttribute('aria-label', 'Expandir menu lateral');
      $('#collapseSidebar').title = 'Expandir menu lateral';
    }
  } catch (_) { /* opcional */ }
  renderPinnedLinks();
  const initialHash = window.location.hash.replace(/^#/, '');
  const initialView = ({ inicio: 'home', links: 'links', fe: 'fe', games: 'games', ias: 'ias', tarefas: 'tasks', tasks: 'tasks', filmes: 'films', films: 'films' })[initialHash] || 'home';
  setView(initialView, false);
  if (window.location.hash && !['#links', '#inicio', '#fe', '#games', '#ias', '#tarefas', '#tasks', '#filmes', '#films'].includes(window.location.hash)) history.replaceState(null, '', '#inicio');

  // Expose only safe, read-only debugging metadata to automated smoke tests.
  window.AllForOne = Object.freeze({ version: DATA_VERSION, getLinkCount: () => data.links.length, getCategoryCount: () => data.categories.length, getAIStatus: (id) => data.links.find((link) => link.id === id)?.aiStatus || '', getCurrentView: () => currentView, getLinks: () => data.links.map((link) => ({ ...link })), navigate: (view) => setView(view), openDrawer, closeDrawer, showToast });
})();
