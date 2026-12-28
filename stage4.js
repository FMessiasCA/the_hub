(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const AFO = window.AllForOne;
  if (!AFO) return;

  const STORAGE_KEY = 'afo.productivity.v1';
  const TODAY = () => localDateKey(new Date());
  const WIDGETS = [
    { id: 'clock', label: 'Relógio e data', description: 'Hora, data e saudação.' },
    { id: 'sabbath', label: 'Sábado', description: 'Contagem para o pôr do sol e modo sábado.' },
    { id: 'tasks', label: 'Tarefas de hoje', description: 'Progresso e próximas tarefas.' },
    { id: 'reading', label: 'Leitura do dia', description: 'Registro diário e sequência de leitura.' },
    { id: 'games', label: 'Central GTA 6', description: 'Acesso rápido à sua central gamer.' },
    { id: 'ai', label: 'Inteligências artificiais', description: 'Atalhos para suas IAs favoritas.' },
    { id: 'weather', label: 'Clima', description: 'Condições e previsão da cidade escolhida.' },
    { id: 'calendar', label: 'Mini calendário', description: 'Calendário mensal com prazos.' },
    { id: 'note', label: 'Nota rápida', description: 'Anotações rápidas salvas localmente.' },
    { id: 'timer', label: 'Timer de foco', description: 'Sessões de foco e pausas.' }
  ];
  const TASK_CATEGORIES = ['Pessoal', 'Trabalho', 'Estudos', 'Igreja', 'Casa', 'Outros'];
  const PRIORITIES = { low: 'Baixa', medium: 'Média', high: 'Alta' };
  const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const defaultData = () => ({
    version: 1,
    tasks: [],
    note: '',
    noteUpdatedAt: null,
    reading: { title: '', reference: '', url: '', source: 'Bíblia' },
    readingDates: [],
    weather: { city: 'Manaus, AM', latitude: -3.1190, longitude: -60.0217, timezone: 'America/Manaus', last: null, fetchedAt: null },
    sabbath: {
      enabled: false,
      city: 'Manaus, AM',
      latitude: -3.1190,
      longitude: -60.0217,
      timezone: 'America/Manaus',
      lastSunsets: [],
      fetchedAt: null
    },
    focus: { durationMinutes: 25, remainingSeconds: 1500, running: false, endAt: null, mode: 'Foco' },
    widgetOrder: WIDGETS.map((item) => item.id),
    widgetEnabled: Object.fromEntries(WIDGETS.map((item) => [item.id, true]))
  });

  function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function parseDateKey(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day, 12, 0, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function dateKeyWeekday(value) {
    const date = parseDateKey(value);
    return date ? new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).getUTCDay() : -1;
  }

  function dateKeyInTimeZone(timestampMs, timeZone) {
    const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
    const parts = Object.fromEntries(formatter.formatToParts(new Date(timestampMs)).filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function shiftDateKey(value, days) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    if (!match) return '';
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  }

  function parseZonedDateTime(value, timeZone) {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(value || ''));
    if (!match) {
      const parsed = new Date(value);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    const parts = match.slice(1).map((part) => Number(part || 0));
    const [year, month, day, hour, minute, second] = parts;
    const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    try {
      const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
      let guess = targetAsUtc;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const current = Object.fromEntries(formatter.formatToParts(new Date(guess)).filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)]));
        const representedAsUtc = Date.UTC(current.year, current.month - 1, current.day, current.hour, current.minute, current.second);
        const difference = targetAsUtc - representedAsUtc;
        guess += difference;
        if (difference === 0) break;
      }
      return new Date(guess);
    } catch (_) {
      return new Date(targetAsUtc);
    }
  }

  function validTimestamp(value) {
    return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null;
  }

  function isValidTimeZone(value) {
    try { new Intl.DateTimeFormat('pt-BR', { timeZone: value }).format(new Date()); return true; }
    catch (_) { return false; }
  }

  function dateLabel(value, options = {}) {
    const date = parseDateKey(value);
    return date ? new Intl.DateTimeFormat('pt-BR', options).format(date) : 'Sem data';
  }

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    return Number.isFinite(number) && number >= min && number <= max ? number : fallback;
  }

  function sanitizeTask(item) {
    if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) return null;
    return {
      id: typeof item.id === 'string' ? item.id.slice(0, 100) : makeId('task'),
      title: item.title.trim().slice(0, 120),
      category: TASK_CATEGORIES.includes(item.category) ? item.category : 'Outros',
      priority: Object.hasOwn(PRIORITIES, item.priority) ? item.priority : 'medium',
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate || '') ? item.dueDate : '',
      recurrence: ['none', 'daily', 'weekly'].includes(item.recurrence) ? item.recurrence : 'none',
      completed: item.completed === true,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      completedAt: typeof item.completedAt === 'string' ? item.completedAt : null,
      seriesId: typeof item.seriesId === 'string' ? item.seriesId : null
    };
  }

  function sanitizeProductivity(raw) {
    const clean = defaultData();
    if (!raw || typeof raw !== 'object') return clean;
    clean.tasks = Array.isArray(raw.tasks) ? raw.tasks.slice(0, 2000).map(sanitizeTask).filter(Boolean) : [];
    clean.note = typeof raw.note === 'string' ? raw.note.slice(0, 2000) : '';
    clean.noteUpdatedAt = validTimestamp(raw.noteUpdatedAt);
    if (raw.reading && typeof raw.reading === 'object') {
      clean.reading = {
        title: typeof raw.reading.title === 'string' ? raw.reading.title.slice(0, 100) : '',
        reference: typeof raw.reading.reference === 'string' ? raw.reading.reference.slice(0, 160) : '',
        url: isHttpUrl(raw.reading.url) ? new URL(raw.reading.url).href : '',
        source: ['Bíblia', 'Lição da Escola Sabatina', 'Plano pessoal', 'Outro'].includes(raw.reading.source) ? raw.reading.source : 'Bíblia'
      };
    }
    clean.readingDates = Array.isArray(raw.readingDates)
      ? [...new Set(raw.readingDates.filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)))].slice(-730)
      : [];
    if (raw.weather && typeof raw.weather === 'object') {
      clean.weather.city = typeof raw.weather.city === 'string' ? raw.weather.city.slice(0, 90) : clean.weather.city;
      clean.weather.latitude = clampNumber(raw.weather.latitude, -90, 90, clean.weather.latitude);
      clean.weather.longitude = clampNumber(raw.weather.longitude, -180, 180, clean.weather.longitude);
      clean.weather.timezone = typeof raw.weather.timezone === 'string' && raw.weather.timezone.length < 80 ? raw.weather.timezone : clean.weather.timezone;
      clean.weather.fetchedAt = validTimestamp(raw.weather.fetchedAt);
      const saved = raw.weather.last;
      if (saved && typeof saved === 'object' && saved.temperature !== null && saved.temperature !== undefined && Number.isFinite(Number(saved.temperature)) && saved.code !== null && saved.code !== undefined && Number.isFinite(Number(saved.code))) {
        const optionalNumber = (value) => value !== null && value !== undefined && Number.isFinite(Number(value)) ? Number(value) : null;
        clean.weather.last = { temperature: Number(saved.temperature), apparent: optionalNumber(saved.apparent), humidity: optionalNumber(saved.humidity), wind: optionalNumber(saved.wind), code: Number(saved.code), max: optionalNumber(saved.max), min: optionalNumber(saved.min), rain: optionalNumber(saved.rain), isDay: saved.isDay !== false };
      }
    }
    if (raw.sabbath && typeof raw.sabbath === 'object') {
      clean.sabbath.enabled = raw.sabbath.enabled === true;
      clean.sabbath.city = typeof raw.sabbath.city === 'string' ? raw.sabbath.city.slice(0, 90) : clean.sabbath.city;
      clean.sabbath.latitude = clampNumber(raw.sabbath.latitude, -90, 90, clean.sabbath.latitude);
      clean.sabbath.longitude = clampNumber(raw.sabbath.longitude, -180, 180, clean.sabbath.longitude);
      clean.sabbath.timezone = typeof raw.sabbath.timezone === 'string' && raw.sabbath.timezone.length < 80 ? raw.sabbath.timezone : clean.sabbath.timezone;
      clean.sabbath.lastSunsets = Array.isArray(raw.sabbath.lastSunsets)
        ? raw.sabbath.lastSunsets.filter((entry) => entry && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && typeof entry.sunset === 'string' && !Number.isNaN(Date.parse(entry.sunset))).slice(-10)
        : [];
      clean.sabbath.fetchedAt = validTimestamp(raw.sabbath.fetchedAt);
    }
    if (raw.focus && typeof raw.focus === 'object') {
      clean.focus.durationMinutes = clampNumber(raw.focus.durationMinutes, 1, 180, 25);
      clean.focus.remainingSeconds = clampNumber(raw.focus.remainingSeconds, 0, 10800, clean.focus.durationMinutes * 60);
      clean.focus.running = raw.focus.running === true && Number.isFinite(Number(raw.focus.endAt));
      clean.focus.endAt = clean.focus.running ? Number(raw.focus.endAt) : null;
      clean.focus.mode = typeof raw.focus.mode === 'string' ? raw.focus.mode.slice(0, 30) : 'Foco';
      if (clean.focus.running && clean.focus.endAt <= Date.now()) {
        clean.focus.running = false;
        clean.focus.remainingSeconds = 0;
        clean.focus.endAt = null;
        clean.focus.mode = 'Concluído';
      }
    }
    if (Array.isArray(raw.widgetOrder)) {
      const valid = raw.widgetOrder.filter((id, index, arr) => WIDGETS.some((item) => item.id === id) && arr.indexOf(id) === index);
      clean.widgetOrder = [...valid, ...WIDGETS.map((item) => item.id).filter((id) => !valid.includes(id))];
    }
    if (raw.widgetEnabled && typeof raw.widgetEnabled === 'object') {
      WIDGETS.forEach((item) => { clean.widgetEnabled[item.id] = raw.widgetEnabled[item.id] !== false; });
    }
    return clean;
  }

  function makeId(prefix) {
    return `${prefix}-${window.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`}`;
  }

  function isHttpUrl(value) {
    try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname); }
    catch (_) { return false; }
  }

  function loadData() {
    try { return sanitizeProductivity(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')); }
    catch (_) { return defaultData(); }
  }

  let state = loadData();
  let taskFilter = 'today';
  let taskSearch = '';
  let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let noteSaveTimer = null;
  let focusTicker = null;
  let sunsetTicker = null;
  let sunsetRefreshTicker = null;
  let weatherTicker = null;

  function saveData(showError = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      if (showError) AFO.showToast('Não foi possível salvar seus dados. Verifique o espaço disponível no navegador.');
      return false;
    }
  }

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = String(text);
    return element;
  }

  function addField(form, labelText, control, hint) {
    const wrapper = make('div', 'form-field');
    const label = make('label', '', labelText);
    label.htmlFor = control.id;
    wrapper.append(label, control);
    if (hint) wrapper.append(make('small', 'field-hint', hint));
    form.append(wrapper);
    return control;
  }

  function input(type, id, value = '', placeholder = '') {
    const element = make('input', 'drawer-input');
    element.type = type;
    element.id = id;
    element.name = id;
    element.value = value;
    element.placeholder = placeholder;
    return element;
  }

  function select(id, options, value) {
    const element = make('select', 'drawer-input');
    element.id = id;
    element.name = id;
    options.forEach(([optionValue, label]) => {
      const option = make('option', '', label);
      option.value = optionValue;
      element.append(option);
    });
    element.value = value;
    return element;
  }

  function openFormDrawer(title, intro) {
    AFO.openDrawer(title);
    $('.drawer-intro').textContent = intro;
    $('#addChoices').hidden = true;
    $('#drawerNote').hidden = true;
    const container = $('#drawerFormContainer');
    container.hidden = false;
    container.replaceChildren();
    return container;
  }

  function renderTaskPage(searchTerm = taskSearch) {
    taskSearch = String(searchTerm || '').trim().toLocaleLowerCase('pt-BR');
    const today = TODAY();
    const dueToday = state.tasks.filter((task) => task.dueDate === today);
    const completedToday = dueToday.filter((task) => task.completed).length;
    const pendingAll = state.tasks.filter((task) => !task.completed).length;
    const percentage = dueToday.length ? Math.round(completedToday / dueToday.length * 100) : 0;
    $('#statToday').textContent = dueToday.length;
    $('#statCompleted').textContent = completedToday;
    $('#statPending').textContent = pendingAll;
    $('#statProgress').textContent = `${percentage}%`;
    $('#taskProgressFill').style.width = `${percentage}%`;

    const categorySelect = $('#taskCategoryFilter');
    const oldCategory = categorySelect.value || 'all';
    categorySelect.replaceChildren();
    [['all', 'Todas as categorias'], ...TASK_CATEGORIES.map((category) => [category, category])].forEach(([value, label]) => {
      const option = make('option', '', label); option.value = value; categorySelect.append(option);
    });
    categorySelect.value = oldCategory;
    $$('.task-filter-tabs [data-task-filter]').forEach((button) => button.classList.toggle('active', button.dataset.taskFilter === taskFilter));

    let tasks = state.tasks.filter((task) => {
      if (taskFilter === 'today' && task.dueDate !== today) return false;
      if (taskFilter === 'pending' && task.completed) return false;
      if (taskFilter === 'completed' && !task.completed) return false;
      if (categorySelect.value !== 'all' && task.category !== categorySelect.value) return false;
      if (taskSearch && !`${task.title} ${task.category} ${task.dueDate} ${PRIORITIES[task.priority]}`.toLocaleLowerCase('pt-BR').includes(taskSearch)) return false;
      return true;
    });
    tasks.sort((a, b) => {
      if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
      const priority = { high: 0, medium: 1, low: 2 };
      return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99') || priority[a.priority] - priority[b.priority] || a.title.localeCompare(b.title, 'pt-BR');
    });

    const list = $('#taskList');
    list.replaceChildren();
    if (!tasks.length) {
      const empty = make('div', 'task-list-empty');
      empty.append(make('span', 'empty-task-icon', '✓'), make('strong', '', taskSearch ? 'Nenhuma tarefa encontrada' : emptyTaskTitle()), make('p', '', taskSearch ? 'Tente outro termo de busca.' : emptyTaskCopy()));
      const add = make('button', 'add-button', 'Criar tarefa'); add.type = 'button'; add.addEventListener('click', () => openTaskEditor());
      empty.append(add);
      list.append(empty);
    } else {
      tasks.forEach((task) => list.append(createTaskRow(task)));
    }
    $('#clearCompletedTasks').disabled = !state.tasks.some((task) => task.completed);
    $('#clearCompletedTasks').title = $('#clearCompletedTasks').disabled ? 'Não há tarefas concluídas' : 'Excluir todas as tarefas concluídas';
  }

  function emptyTaskTitle() {
    return ({ today: 'Seu dia está livre por enquanto.', pending: 'Tudo em dia!', completed: 'Nenhuma tarefa concluída ainda.', all: 'Nenhuma tarefa cadastrada.' })[taskFilter] || 'Nenhuma tarefa por aqui.';
  }

  function emptyTaskCopy() {
    return ({ today: 'Adicione o que você deseja realizar hoje.', pending: 'Quando surgir algo novo, você pode registrar aqui.', completed: 'Cada pequeno passo também merece ser reconhecido.', all: 'Comece adicionando sua primeira tarefa.' })[taskFilter] || 'Adicione uma tarefa para começar.';
  }

  function createTaskRow(task) {
    const row = make('article', `task-row${task.completed ? ' is-completed' : ''}`);
    row.dataset.taskId = task.id;
    const check = make('input', 'task-check'); check.type = 'checkbox'; check.checked = task.completed; check.setAttribute('aria-label', `Concluir: ${task.title}`);
    check.addEventListener('change', () => toggleTask(task.id, check.checked));
    const copy = make('div', 'task-row-copy');
    const title = make('strong', 'task-title', task.title);
    const meta = make('div', 'task-meta');
    meta.append(make('span', 'task-category', task.category), make('span', `priority-label priority-${task.priority}`, `Prioridade ${PRIORITIES[task.priority].toLowerCase()}`));
    if (task.dueDate) meta.append(make('span', 'task-due', `Prazo: ${dateLabel(task.dueDate, { day: 'numeric', month: 'short' })}`));
    if (task.recurrence !== 'none') meta.append(make('span', 'task-repeat', task.recurrence === 'daily' ? '↻ Diária' : '↻ Semanal'));
    copy.append(title, meta);
    const menuButton = make('button', 'task-menu-button', '⋯'); menuButton.type = 'button'; menuButton.setAttribute('aria-label', `Opções de ${task.title}`); menuButton.setAttribute('aria-expanded', 'false');
    const menu = make('div', 'task-inline-menu'); menu.hidden = true;
    const edit = make('button', '', 'Editar'); edit.type = 'button'; edit.addEventListener('click', () => openTaskEditor(task));
    const remove = make('button', 'danger', 'Excluir'); remove.type = 'button'; remove.addEventListener('click', () => deleteTask(task.id));
    menu.append(edit, remove);
    menuButton.addEventListener('click', () => { const opening = menu.hidden; $$('.task-inline-menu').forEach((item) => { item.hidden = true; }); $$('.task-menu-button').forEach((item) => item.setAttribute('aria-expanded', 'false')); menu.hidden = !opening; menuButton.setAttribute('aria-expanded', String(opening)); });
    row.append(check, copy, menuButton, menu);
    return row;
  }

  function openTaskEditor(existing = null) {
    const editing = Boolean(existing);
    const container = openFormDrawer(editing ? 'Editar tarefa' : 'Nova tarefa', editing ? 'Atualize os detalhes da tarefa. Suas alterações serão salvas neste navegador.' : 'Registre uma tarefa e escolha quando pretende realizá-la.');
    const form = make('form', 'drawer-form');
    const title = input('text', 'taskTitle', existing?.title || '', 'Ex.: Estudar a lição da Escola Sabatina');
    title.required = true; title.maxLength = 120;
    addField(form, 'O que precisa ser feito?', title);
    const category = select('taskCategory', TASK_CATEGORIES.map((item) => [item, item]), existing?.category || 'Pessoal');
    addField(form, 'Categoria', category);
    const priority = select('taskPriority', [['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta']], existing?.priority || 'medium');
    addField(form, 'Prioridade', priority);
    const dueDate = input('date', 'taskDueDate', existing?.dueDate || TODAY());
    addField(form, 'Data', dueDate);
    const recurrence = select('taskRecurrence', [['none', 'Não se repete'], ['daily', 'Todos os dias'], ['weekly', 'Toda semana']], existing?.recurrence || 'none');
    addField(form, 'Repetição', recurrence, 'Ao concluir uma tarefa recorrente, a próxima ocorrência será criada automaticamente.');
    const actions = make('div', 'form-actions');
    const cancel = make('button', 'secondary-button', 'Cancelar'); cancel.type = 'button'; cancel.addEventListener('click', AFO.closeDrawer);
    const save = make('button', 'add-button', editing ? 'Salvar alterações' : 'Adicionar tarefa'); save.type = 'submit';
    actions.append(cancel, save); form.append(actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const taskTitle = title.value.trim();
      if (!taskTitle) { title.focus(); return; }
      if (recurrence.value !== 'none' && !dueDate.value) { AFO.showToast('Escolha uma data para configurar a repetição.'); dueDate.focus(); return; }
      const task = {
        id: existing?.id || makeId('task'), title: taskTitle, category: category.value,
        priority: priority.value, dueDate: dueDate.value, recurrence: recurrence.value,
        completed: existing?.completed || false, createdAt: existing?.createdAt || new Date().toISOString(),
        completedAt: existing?.completedAt || null, seriesId: existing?.seriesId || null
      };
      const index = state.tasks.findIndex((item) => item.id === task.id);
      if (index >= 0) state.tasks[index] = task; else state.tasks.unshift(task);
      saveData(); AFO.closeDrawer(); renderAllTasks(); AFO.showToast(editing ? 'Tarefa atualizada.' : 'Tarefa adicionada.');
    });
    container.append(form);
    title.focus();
  }

  function toggleTask(id, completed) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;
    task.completed = completed;
    task.completedAt = completed ? new Date().toISOString() : null;
    if (completed && task.recurrence !== 'none' && task.dueDate) {
      const date = parseDateKey(task.dueDate);
      date.setDate(date.getDate() + (task.recurrence === 'daily' ? 1 : 7));
      const nextDate = localDateKey(date);
      const seriesId = task.seriesId || task.id;
      task.seriesId = seriesId;
      const nextExists = state.tasks.some((item) => item.seriesId === seriesId && item.dueDate === nextDate && !item.completed);
      if (!nextExists) state.tasks.unshift({ ...task, id: makeId('task'), dueDate: nextDate, completed: false, completedAt: null, createdAt: new Date().toISOString(), seriesId });
    }
    saveData(); renderAllTasks();
    AFO.showToast(completed ? (task.recurrence !== 'none' ? 'Tarefa concluída. Próxima ocorrência criada.' : 'Tarefa concluída.') : 'Tarefa reaberta.');
  }

  function deleteTask(id) {
    const index = state.tasks.findIndex((task) => task.id === id);
    if (index < 0) return;
    const [removed] = state.tasks.splice(index, 1);
    saveData(); renderAllTasks();
    AFO.showToast('Tarefa excluída.', 'Desfazer', () => { state.tasks.splice(index, 0, removed); saveData(); renderAllTasks(); });
  }

  function renderHomeTasks() {
    const summary = $('#homeTaskSummary');
    const today = TODAY();
    const due = state.tasks.filter((task) => task.dueDate === today);
    const done = due.filter((task) => task.completed).length;
    const remaining = due.filter((task) => !task.completed).sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]));
    const pct = due.length ? Math.round(done / due.length * 100) : 0;
    summary.replaceChildren();
    const ring = make('div', 'progress-ring'); ring.setAttribute('aria-label', `${pct}% das tarefas de hoje concluídas`);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 56 56');
    const track = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); track.setAttribute('class', 'ring-track'); track.setAttribute('cx', '28'); track.setAttribute('cy', '28'); track.setAttribute('r', '23');
    const progress = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); progress.setAttribute('class', 'ring-progress'); progress.setAttribute('cx', '28'); progress.setAttribute('cy', '28'); progress.setAttribute('r', '23'); progress.style.strokeDashoffset = String(144.5 - 144.5 * pct / 100);
    svg.append(track, progress); ring.append(svg, make('span', '', `${pct}%`));
    const copy = make('div', 'home-task-copy');
    copy.append(make('strong', '', due.length ? `${done} de ${due.length} concluídas` : 'Um dia de cada vez.'));
    copy.append(make('p', '', due.length ? (remaining.length ? `${remaining.length} tarefa(s) ainda para hoje.` : 'Você concluiu tudo o que planejou para hoje.') : 'Adicione o que pretende realizar hoje.'));
    summary.append(ring, copy);
    const parent = summary.parentElement;
    const oldList = $('.home-task-list', parent); oldList?.remove();
    if (remaining.length) {
      const list = make('div', 'home-task-list');
      remaining.slice(0, 2).forEach((task) => {
        const button = make('button', 'home-task-item', task.title); button.type = 'button'; button.title = 'Abrir tarefas'; button.addEventListener('click', () => AFO.navigate('tasks'));
        list.append(button);
      });
      summary.after(list);
    }
    const homeAddButton = $('#homeAddTask');
    homeAddButton.removeAttribute('data-action');
    $('#homeAddTaskLabel').textContent = remaining.length || !due.length ? 'Nova tarefa' : 'Ver tarefas';
    homeAddButton.onclick = () => remaining.length || !due.length ? openTaskEditor() : AFO.navigate('tasks');
  }

  function renderAllTasks() {
    renderTaskPage(taskSearch);
    renderHomeTasks();
    renderCalendar();
  }

  function configureReading() {
    const config = state.reading;
    const container = openFormDrawer('Configurar leitura', 'Defina a leitura que você acompanha. O AllForOne não inventa lições ou textos: você informa a referência do seu plano.');
    const form = make('form', 'drawer-form');
    const source = select('readingSource', [['Bíblia', 'Bíblia'], ['Lição da Escola Sabatina', 'Lição da Escola Sabatina'], ['Plano pessoal', 'Plano pessoal'], ['Outro', 'Outro']], config.source);
    addField(form, 'Tipo de leitura', source);
    const title = input('text', 'readingTitle', config.title, 'Ex.: Evangelho de Marcos'); title.maxLength = 100; title.required = true;
    addField(form, 'Nome do plano ou livro', title);
    const reference = input('text', 'readingReference', config.reference, 'Ex.: Marcos 4 ou Lição 1'); reference.maxLength = 160;
    addField(form, 'Referência de hoje (opcional)', reference);
    const url = input('url', 'readingUrl', config.url, 'https://...');
    addField(form, 'Link para acompanhar (opcional)', url, 'Aceita somente endereços HTTP ou HTTPS.');
    const actions = make('div', 'form-actions');
    const cancel = make('button', 'secondary-button', 'Cancelar'); cancel.type = 'button'; cancel.addEventListener('click', AFO.closeDrawer);
    const save = make('button', 'add-button', 'Salvar leitura'); save.type = 'submit';
    actions.append(cancel, save); form.append(actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!title.value.trim()) { title.focus(); return; }
      if (url.value.trim() && !isHttpUrl(url.value.trim())) { url.setCustomValidity('Informe um endereço HTTP ou HTTPS válido.'); url.reportValidity(); return; }
      state.reading = { source: source.value, title: title.value.trim(), reference: reference.value.trim(), url: url.value.trim() ? new URL(url.value.trim()).href : '' };
      saveData(); AFO.closeDrawer(); renderReading(); AFO.showToast('Sua leitura foi configurada.');
    });
    container.append(form); title.focus();
  }

  function readingStreak() {
    const dates = new Set(state.readingDates);
    let cursor = parseDateKey(TODAY());
    if (!dates.has(TODAY())) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    for (let i = 0; i < 730; i += 1) {
      if (!dates.has(localDateKey(cursor))) break;
      streak += 1; cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function renderReading() {
    const wrapper = $('#readingSummary');
    const config = state.reading;
    wrapper.replaceChildren();
    const icon = make('div', 'book-mark');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 32 32');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', 'M16 8v17M7 12h18M10 12v8a6 6 0 0 0 12 0v-8'); svg.append(path); icon.append(svg);
    const copy = make('div');
    if (config.title) {
      copy.append(make('h2', '', config.title));
      const sub = config.reference || config.source;
      copy.append(make('p', '', `${sub} • sequência de ${readingStreak()} dia(s)`));
    } else {
      copy.append(make('h2', '', 'Alimente sua fé.'), make('p', '', 'Configure uma leitura bíblica ou a Lição da Escola Sabatina.'));
    }
    wrapper.append(icon, copy);
    const button = $('#readingCompleteButton');
    button.hidden = !config.title;
    const completed = state.readingDates.includes(TODAY());
    button.textContent = completed ? 'Leitura registrada hoje ✓' : 'Marcar como lida';
    button.disabled = completed;
    button.classList.toggle('reading-done', completed);
    if (config.url) {
      let openLink = $('#readingOpenLink');
      if (!openLink) { openLink = make('a', 'reading-open-link', 'Abrir leitura →'); openLink.id = 'readingOpenLink'; openLink.rel = 'noopener noreferrer'; $('#readingSummary').after(openLink); }
      openLink.href = config.url; openLink.hidden = false;
    } else $('#readingOpenLink')?.remove();
  }

  function markReading() {
    if (!state.reading.title) { configureReading(); return; }
    const today = TODAY();
    if (!state.readingDates.includes(today)) state.readingDates.push(today);
    saveData(); renderReading(); AFO.showToast('Leitura de hoje registrada. Continue um dia de cada vez.');
  }

  function configureWeather() {
    const settings = state.weather;
    const container = openFormDrawer('Configurar clima', 'Informe a cidade. O AllForOne localizará o município e consultará as condições atuais no Open-Meteo.');
    const form = make('form', 'drawer-form');
    const city = input('text', 'weatherCityInput', settings.city, 'Ex.: Manaus, AM'); city.maxLength = 90; city.required = true;
    addField(form, 'Cidade', city, 'Você pode informar cidade e estado. A localização será escolhida pelo serviço de geocodificação.');
    const actions = make('div', 'form-actions');
    const cancel = make('button', 'secondary-button', 'Cancelar'); cancel.type = 'button'; cancel.addEventListener('click', AFO.closeDrawer);
    const save = make('button', 'add-button', 'Salvar cidade'); save.type = 'submit';
    actions.append(cancel, save); form.append(actions);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const query = city.value.trim(); if (!query) { city.focus(); return; }
      save.disabled = true; save.textContent = 'Localizando…';
      try {
        const geoParams = new URLSearchParams({ name: query, count: '1', language: 'pt', format: 'json' });
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${geoParams.toString()}`, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json(); const place = result.results?.[0];
        if (!place) throw new Error('Cidade não encontrada');
        const region = place.admin1 ? `, ${place.admin1}` : '';
        state.weather = { ...state.weather, city: `${place.name}${region}`, latitude: place.latitude, longitude: place.longitude, timezone: place.timezone || 'auto', last: null, fetchedAt: null };
        saveData(); AFO.closeDrawer(); renderWeather();
        const ok = await fetchWeather(true);
        if (ok) AFO.showToast(`Clima de ${state.weather.city} atualizado.`);
        else AFO.showToast('Cidade salva. Sem conexão, aguardaremos a próxima atualização do clima.');
      } catch (error) {
        console.warn('AllForOne: não foi possível localizar a cidade.', error);
        save.disabled = false; save.textContent = 'Tentar novamente';
        AFO.showToast('Não foi possível localizar essa cidade. Confira o nome e tente novamente.');
      }
    });
    container.append(form); city.focus();
  }

  function weatherDescription(code) {
    if (code === 0) return 'Céu limpo';
    if ([1, 2].includes(code)) return 'Parcialmente nublado';
    if (code === 3) return 'Nublado';
    if ([45, 48].includes(code)) return 'Neblina';
    if ([51, 53, 55, 56, 57].includes(code)) return 'Garoa';
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Chuva';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Neve';
    if ([95, 96, 99].includes(code)) return 'Trovoada';
    return 'Condição variável';
  }

  function weatherEmoji(code, isDay = true) {
    if (code === 0) return isDay ? '☀️' : '🌙';
    if ([1, 2].includes(code)) return isDay ? '🌤️' : '☁️';
    if (code === 3) return '☁️';
    if ([45, 48].includes(code)) return '🌫️';
    if ([51, 53, 55, 56, 57].includes(code)) return '🌦️';
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '🌧️';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️';
    if ([95, 96, 99].includes(code)) return '⛈️';
    return '🌡️';
  }

  async function fetchWeather(force = false) {
    if (!navigator.onLine) { renderWeather(); return false; }
    if (!force && state.weather.fetchedAt && Date.now() - Date.parse(state.weather.fetchedAt) < 30 * 60 * 1000) return true;
    const settings = state.weather;
    const params = new URLSearchParams({ latitude: String(settings.latitude), longitude: String(settings.longitude), current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m', daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max', timezone: settings.timezone || 'auto', forecast_days: '1' });
    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json(); const current = result.current; const daily = result.daily;
      if (!current || !Number.isFinite(Number(current.temperature_2m))) throw new Error('Dados atuais ausentes');
      const optionalNumber = (value) => value !== null && value !== undefined && Number.isFinite(Number(value)) ? Number(value) : null;
      settings.last = { temperature: Number(current.temperature_2m), apparent: optionalNumber(current.apparent_temperature), humidity: optionalNumber(current.relative_humidity_2m), wind: optionalNumber(current.wind_speed_10m), code: optionalNumber(current.weather_code) ?? -1, max: optionalNumber(daily?.temperature_2m_max?.[0]), min: optionalNumber(daily?.temperature_2m_min?.[0]), rain: optionalNumber(daily?.precipitation_probability_max?.[0]), isDay: Number(current.is_day) === 1 };
      settings.fetchedAt = new Date().toISOString(); saveData(false); renderWeather(); return true;
    } catch (error) {
      console.warn('AllForOne: falha ao consultar clima.', error); renderWeather(); return false;
    }
  }

  function renderWeather() {
    const wrapper = $('#weatherSummary'); const saved = state.weather.last; wrapper.replaceChildren();
    if (!saved) {
      const temp = make('strong', 'weather-temperature', '—°');
      const copy = make('div'); copy.append(make('strong', '', 'Sem dados meteorológicos'), make('p', '', 'Conecte-se para consultar a previsão.')); wrapper.append(temp, copy);
    } else {
      wrapper.append(make('span', 'weather-emoji', weatherEmoji(saved.code, saved.isDay)));
      const temp = make('strong', 'weather-temperature', `${Math.round(saved.temperature)}°`);
      const copy = make('div', 'weather-copy'); copy.append(make('strong', '', weatherDescription(saved.code)));
      const details = []; if (saved.apparent !== null) details.push(`sensação ${Math.round(saved.apparent)}°`); if (saved.humidity !== null) details.push(`umidade ${Math.round(saved.humidity)}%`);
      copy.append(make('p', '', details.join(' • ') || 'Condição atual')); wrapper.append(temp, copy);
    }
    $('#weatherCity').textContent = state.weather.city;
    const fetched = state.weather.fetchedAt ? new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }).format(new Date(state.weather.fetchedAt)) : 'Sem atualização salva';
    $('#weatherUpdated').textContent = state.weather.fetchedAt ? `Atualizado ${fetched}` : fetched;
    const detail = $('#weatherDetails'); detail.querySelector('.weather-range')?.remove();
    if (saved && (saved.max !== null || saved.min !== null || saved.rain !== null)) {
      const range = make('span', 'weather-range', `Máx. ${saved.max === null ? '—' : Math.round(saved.max) + '°'} • Mín. ${saved.min === null ? '—' : Math.round(saved.min) + '°'}${saved.rain === null ? '' : ` • Chuva ${Math.round(saved.rain)}%`}`); detail.append(range);
    }
  }

  function configureSabbath() {
    const settings = state.sabbath;
    const container = openFormDrawer('Configurar sábado', 'Informe a cidade. O AllForOne localizará o município e consultará o pôr do sol usando o fuso horário local.');
    const form = make('form', 'drawer-form');
    const enabledRow = make('label', 'form-checkbox');
    const enabled = input('checkbox', 'sabbathEnabled'); enabled.checked = settings.enabled;
    enabledRow.append(enabled, make('span', '', 'Ativar modo sábado automático (sexta ao pôr do sol até sábado ao pôr do sol)'));
    form.append(enabledRow);
    const city = input('text', 'sabbathCity', settings.city, 'Ex.: Manaus, AM'); city.maxLength = 90; city.required = true;
    addField(form, 'Cidade', city, 'A localização e o fuso horário serão encontrados automaticamente.');
    const help = make('p', 'widget-settings-intro', 'O modo sábado é opcional. Quando estiver ativo no período configurado, a área Fé ganha destaque e os widgets de Games e Tarefas são recolhidos.');
    form.append(help);
    const actions = make('div', 'form-actions');
    const cancel = make('button', 'secondary-button', 'Cancelar'); cancel.type = 'button'; cancel.addEventListener('click', AFO.closeDrawer);
    const save = make('button', 'add-button', 'Salvar configuração'); save.type = 'submit';
    actions.append(cancel, save); form.append(actions);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const query = city.value.trim();
      if (!query) { city.focus(); return; }
      save.disabled = true; save.textContent = 'Localizando…';
      try {
        const geoParams = new URLSearchParams({ name: query, count: '1', language: 'pt', format: 'json' });
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${geoParams.toString()}`, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json(); const place = result.results?.[0];
        if (!place || !Number.isFinite(Number(place.latitude)) || !Number.isFinite(Number(place.longitude))) throw new Error('Cidade não encontrada');
        const region = place.admin1 ? `, ${place.admin1}` : '';
        state.sabbath = {
          ...state.sabbath,
          enabled: enabled.checked,
          city: `${place.name}${region}`,
          latitude: Number(place.latitude),
          longitude: Number(place.longitude),
          timezone: typeof place.timezone === 'string' && place.timezone ? place.timezone : 'UTC'
        };
        saveData(); AFO.closeDrawer(); renderSabbath();
        const ok = await fetchSunsets(true);
        if (ok) AFO.showToast(`Sábado configurado para ${state.sabbath.city}. Pôr do sol atualizado.`);
        else AFO.showToast('Configuração salva. Sem conexão, o último horário disponível será mantido.');
      } catch (error) {
        console.warn('AllForOne: não foi possível localizar a cidade do sábado.', error);
        save.disabled = false; save.textContent = 'Tentar novamente';
        AFO.showToast('Não foi possível localizar essa cidade. Confira o nome e tente novamente.');
      }
    });
    container.append(form); city.focus();
  }

  async function fetchSunsets(force = false) {
    const settings = state.sabbath;
    if (!navigator.onLine) return false;
    if (!force && settings.fetchedAt && Date.now() - Date.parse(settings.fetchedAt) < 6 * 60 * 60 * 1000) return true;
    const params = new URLSearchParams({ latitude: String(settings.latitude), longitude: String(settings.longitude), daily: 'sunset', timezone: settings.timezone, timeformat: 'unixtime', past_days: '1', forecast_days: '7' });
    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      if (!Array.isArray(result?.daily?.time) || !Array.isArray(result?.daily?.sunset)) throw new Error('Resposta incompleta');
      const entries = result.daily.time.map((dayTimestamp, index) => {
        if (dayTimestamp === null || dayTimestamp === undefined || result.daily.sunset[index] === null || result.daily.sunset[index] === undefined) return null;
        const daySeconds = Number(dayTimestamp); const sunsetSeconds = Number(result.daily.sunset[index]);
        if (!Number.isFinite(daySeconds) || !Number.isFinite(sunsetSeconds)) return null;
        return { date: dateKeyInTimeZone(daySeconds * 1000, settings.timezone), sunset: new Date(sunsetSeconds * 1000).toISOString() };
      }).filter(Boolean);
      if (!entries.length) throw new Error('Sem horários de pôr do sol');
      settings.lastSunsets = entries;
      settings.fetchedAt = new Date().toISOString();
      saveData(false); renderSabbath();
      return true;
    } catch (error) {
      console.warn('AllForOne: falha ao consultar pôr do sol.', error);
      renderSabbath();
      return false;
    }
  }

  function sabbathWindow(now = new Date()) {
    const sunsets = state.sabbath.lastSunsets;
    const sunsetByDate = new Map(sunsets.map((entry) => [entry.date, parseZonedDateTime(entry.sunset, state.sabbath.timezone)]));
    for (const entry of sunsets) {
      if (dateKeyWeekday(entry.date) !== 5) continue;
      const friday = sunsetByDate.get(entry.date);
      const saturday = sunsetByDate.get(shiftDateKey(entry.date, 1));
      if (friday && saturday && now >= friday && now < saturday) return { active: true, start: friday, end: saturday };
    }
    const nextFriday = sunsets.find((entry) => dateKeyWeekday(entry.date) === 5 && sunsetByDate.get(entry.date) > now);
    if (nextFriday) {
      return { active: false, start: sunsetByDate.get(nextFriday.date), end: sunsetByDate.get(shiftDateKey(nextFriday.date, 1)) || null };
    }
    return { active: false, start: null, end: null };
  }

  function countdownText(target) {
    const ms = target - Date.now();
    if (ms <= 0) return 'agora';
    const totalMinutes = Math.floor(ms / 60000);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    if (days) return `${days}d ${hours}h ${minutes}min`;
    return `${hours}h ${minutes}min`;
  }

  function renderSabbath() {
    const wrapper = $('#sabbathSummary');
    const status = sabbathWindow();
    wrapper.replaceChildren();
    const title = status.active ? 'O sábado está acontecendo.' : 'Prepare o coração para descansar.';
    wrapper.append(make('h2', '', title));
    const description = state.sabbath.lastSunsets.length
      ? status.active && status.end ? `Fim do sábado em ${countdownText(status.end)}.` : status.start ? `Próximo pôr do sol de sexta em ${countdownText(status.start)}.` : 'Sem previsão recente. Conecte-se para atualizar os horários.'
      : `Sem horário salvo para ${state.sabbath.city}. Conecte-se para consultar o pôr do sol.`;
    wrapper.append(make('p', 'card-description', description));
    const footer = make('div', 'card-footer');
    const statusLabel = state.sabbath.enabled && status.active ? 'Modo sábado ativo' : state.sabbath.enabled ? 'Modo sábado automático ligado' : `Pôr do sol • ${state.sabbath.city}`;
    const statusSpan = make('span', 'status-soft amber-soft', '');
    statusSpan.append(make('span', 'status-dot'), document.createTextNode(statusLabel));
    footer.append(statusSpan);
    const last = state.sabbath.fetchedAt ? `Atualizado ${new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }).format(new Date(state.sabbath.fetchedAt))}` : 'Sem horário salvo';
    footer.append(make('span', 'sabbath-updated', last)); wrapper.append(footer);
    const modeActive = state.sabbath.enabled && status.active;
    document.body.classList.toggle('sabbath-mode-active', modeActive);
    const faithNav = $('[data-nav="fe"]');
    if (faithNav) faithNav.classList.toggle('sabbath-emphasis', modeActive);
  }

  function renderCalendar() {
    const label = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(calendarMonth);
    $('#calendarMonthLabel').textContent = label.charAt(0).toLocaleUpperCase('pt-BR') + label.slice(1);
    const calendar = $('#miniCalendar'); calendar.replaceChildren();
    WEEKDAYS.forEach((day) => calendar.append(make('span', 'calendar-weekday', day)));
    const year = calendarMonth.getFullYear(); const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = TODAY();
    const taskDates = new Map();
    state.tasks.filter((task) => task.dueDate).forEach((task) => taskDates.set(task.dueDate, (taskDates.get(task.dueDate) || 0) + (task.completed ? 0 : 1)));
    for (let i = 0; i < firstDay; i += 1) calendar.append(make('span', 'calendar-day calendar-day-empty', ''));
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = localDateKey(new Date(year, month, day));
      const count = taskDates.get(key) || 0;
      const cell = make('button', `calendar-day${key === today ? ' is-today' : ''}${count ? ' has-task' : ''}`, String(day));
      cell.type = 'button'; cell.title = count ? `${count} tarefa(s) pendente(s) nesta data` : dateLabel(key, { day: 'numeric', month: 'long' });
      cell.addEventListener('click', () => {
        if (count) { AFO.navigate('tasks'); AFO.showToast(`${count} tarefa(s) pendente(s) para ${dateLabel(key, { day: 'numeric', month: 'long' })}.`); }
      });
      calendar.append(cell);
    }
  }

  function renderNote() {
    $('#quickNote').value = state.note;
    $('#noteCharCount').textContent = `${state.note.length.toLocaleString('pt-BR')} / 2.000`;
    $('#noteSavedLabel').textContent = state.noteUpdatedAt ? `Salva ${new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(state.noteUpdatedAt))}` : 'Salva neste navegador';
  }

  function renderFocusTimer() {
    if (state.focus.running && state.focus.endAt) {
      state.focus.remainingSeconds = Math.max(0, Math.ceil((state.focus.endAt - Date.now()) / 1000));
      if (state.focus.remainingSeconds === 0) {
        state.focus.running = false; state.focus.endAt = null; state.focus.mode = 'Concluído'; saveData(false);
        AFO.showToast('Sessão de foco concluída. Faça uma pausa.');
      }
    }
    const seconds = state.focus.remainingSeconds;
    $('#focusTime').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    $('#focusModeLabel').textContent = state.focus.mode;
    $('#focusStartButton').textContent = state.focus.running ? 'Pausar' : seconds === 0 ? 'Concluído' : 'Iniciar foco';
    $('#focusStartButton').disabled = seconds === 0;
    $$('[data-focus-minutes]').forEach((button) => button.classList.toggle('active', Number(button.dataset.focusMinutes) === state.focus.durationMinutes));
  }

  function startFocus() {
    if (state.focus.running) {
      state.focus.remainingSeconds = Math.max(0, Math.ceil((state.focus.endAt - Date.now()) / 1000));
      state.focus.running = false; state.focus.endAt = null;
    } else if (state.focus.remainingSeconds > 0) {
      state.focus.running = true; state.focus.endAt = Date.now() + state.focus.remainingSeconds * 1000; state.focus.mode = state.focus.durationMinutes === 5 ? 'Pausa' : 'Foco';
    }
    saveData(false); renderFocusTimer();
  }

  function resetFocus(minutes = state.focus.durationMinutes) {
    state.focus.durationMinutes = minutes;
    state.focus.remainingSeconds = minutes * 60;
    state.focus.running = false;
    state.focus.endAt = null;
    state.focus.mode = minutes === 5 ? 'Pausa' : 'Foco';
    saveData(false); renderFocusTimer();
  }

  function renderWidgetOrder() {
    const grid = $('#widgetGrid');
    state.widgetOrder.forEach((id) => {
      const card = $(`[data-widget="${id}"]`, grid);
      if (!card) return;
      card.hidden = state.widgetEnabled[id] === false;
      card.dataset.widgetEnabled = String(state.widgetEnabled[id] !== false);
      grid.append(card);
    });
  }

  function reorderWidget(fromId, toId) {
    if (fromId === toId) return;
    const from = state.widgetOrder.indexOf(fromId); const to = state.widgetOrder.indexOf(toId);
    if (from < 0 || to < 0) return;
    state.widgetOrder.splice(from, 1); state.widgetOrder.splice(to, 0, fromId);
    saveData(); renderWidgetOrder(); renderWidgetSettings();
  }

  function renderWidgetSettings() {
    const container = $('#drawerFormContainer');
    container.replaceChildren();
    const intro = make('p', 'widget-settings-intro', 'Ative apenas o que deseja ver e organize a ordem dos cartões. Arraste um item ou use as setas para movê-lo.');
    const list = make('div', 'widget-settings-list');
    state.widgetOrder.forEach((id, index) => {
      const widget = WIDGETS.find((item) => item.id === id);
      if (!widget) return;
      const row = make('div', 'widget-setting-row'); row.draggable = true; row.dataset.widgetId = id;
      const grip = make('span', 'widget-grip', '⠿'); grip.setAttribute('aria-hidden', 'true');
      const copy = make('span', 'widget-setting-copy'); copy.append(make('strong', '', widget.label), make('small', '', widget.description));
      const checkboxLabel = make('label', 'widget-switch');
      const checkbox = make('input'); checkbox.type = 'checkbox'; checkbox.checked = state.widgetEnabled[id] !== false; checkbox.setAttribute('aria-label', `Mostrar ${widget.label}`);
      checkbox.addEventListener('change', () => { state.widgetEnabled[id] = checkbox.checked; saveData(); renderWidgetOrder(); });
      checkboxLabel.append(checkbox, make('span', 'widget-switch-track'));
      const controls = make('span', 'widget-order-controls');
      const up = make('button', 'mini-icon-button', '↑'); up.type = 'button'; up.disabled = index === 0; up.setAttribute('aria-label', `Mover ${widget.label} para cima`); up.addEventListener('click', () => reorderWidget(id, state.widgetOrder[index - 1]));
      const down = make('button', 'mini-icon-button', '↓'); down.type = 'button'; down.disabled = index === state.widgetOrder.length - 1; down.setAttribute('aria-label', `Mover ${widget.label} para baixo`); down.addEventListener('click', () => reorderWidget(id, state.widgetOrder[index + 1]));
      controls.append(up, down); row.append(grip, copy, checkboxLabel, controls);
      row.addEventListener('dragstart', (event) => { event.dataTransfer.setData('text/plain', id); row.classList.add('dragging'); });
      row.addEventListener('dragend', () => row.classList.remove('dragging'));
      row.addEventListener('dragover', (event) => event.preventDefault());
      row.addEventListener('drop', (event) => { event.preventDefault(); const source = event.dataTransfer.getData('text/plain'); reorderWidget(source, id); });
      list.append(row);
    });
    container.append(intro, list);
  }

  function openWidgetSettings() {
    AFO.openDrawer('Personalizar widgets');
    $('.drawer-intro').textContent = 'Monte sua tela inicial do seu jeito. As escolhas ficam salvas neste navegador.';
    $('#addChoices').hidden = true; $('#drawerNote').hidden = true; containerReset(); renderWidgetSettings();
  }

  function containerReset() {
    const container = $('#drawerFormContainer'); container.hidden = false; container.replaceChildren();
  }

  function handleWidgetMenu(widget) {
    if (widget === 'tasks') { AFO.navigate('tasks'); return; }
    if (widget === 'weather') { configureWeather(); return; }
    if (widget === 'reading') { configureReading(); return; }
    if (widget === 'sabbath') { configureSabbath(); return; }
    if (widget === 'clock') { AFO.showToast('O relógio acompanha automaticamente o horário local do navegador.'); return; }
  }

  // Events emitted by the existing AllForOne shell.
  document.addEventListener('afo:new-task', () => openTaskEditor());
  document.addEventListener('afo:configure-reading', configureReading);
  document.addEventListener('afo:configure-sabbath', configureSabbath);
  document.addEventListener('afo:configure-weather', configureWeather);
  document.addEventListener('afo:customize-widgets', openWidgetSettings);
  document.addEventListener('afo:widget-menu', (event) => handleWidgetMenu(event.detail));
  document.addEventListener('afo:render-tasks', () => renderTaskPage());
  document.addEventListener('afo:search-tasks', (event) => renderTaskPage(event.detail));
  document.addEventListener('afo:focus-note', () => {
    AFO.navigate('home');
    window.setTimeout(() => { $('#quickNote').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#quickNote').focus(); }, 80);
  });

  // Task page controls.
  $$('[data-task-filter]').forEach((button) => button.addEventListener('click', () => { taskFilter = button.dataset.taskFilter; renderTaskPage(); }));
  $('#taskCategoryFilter').addEventListener('change', () => renderTaskPage());
  $('#addTaskPageButton').addEventListener('click', () => openTaskEditor());
  $('#clearCompletedTasks').addEventListener('click', () => {
    const completed = state.tasks.filter((task) => task.completed);
    if (!completed.length) return;
    if (!window.confirm(`Excluir ${completed.length} tarefa(s) concluída(s)?`)) return;
    state.tasks = state.tasks.filter((task) => !task.completed); saveData(); renderAllTasks(); AFO.showToast('Tarefas concluídas removidas.');
  });

  // Home utility widgets.
  $('#readingCompleteButton').addEventListener('click', markReading);
  $('#calendarPrev').addEventListener('click', () => { calendarMonth.setMonth(calendarMonth.getMonth() - 1); renderCalendar(); });
  $('#calendarNext').addEventListener('click', () => { calendarMonth.setMonth(calendarMonth.getMonth() + 1); renderCalendar(); });
  $('#quickNote').value = state.note;
  $('#quickNote').addEventListener('input', () => {
    state.note = $('#quickNote').value.slice(0, 2000);
    $('#noteCharCount').textContent = `${state.note.length.toLocaleString('pt-BR')} / 2.000`;
    $('#noteSavedLabel').textContent = 'Salvando…';
    window.clearTimeout(noteSaveTimer);
    noteSaveTimer = window.setTimeout(() => { state.noteUpdatedAt = new Date().toISOString(); saveData(); renderNote(); }, 280);
  });
  $('#quickNote').addEventListener('blur', () => {
    window.clearTimeout(noteSaveTimer);
    if ($('#quickNote').value !== state.note) state.note = $('#quickNote').value.slice(0, 2000);
    state.noteUpdatedAt = state.note ? new Date().toISOString() : null; saveData(); renderNote();
  });
  $('#clearNoteButton').addEventListener('click', () => {
    if (!state.note) return;
    if (!window.confirm('Apagar o conteúdo da nota rápida?')) return;
    state.note = ''; state.noteUpdatedAt = new Date().toISOString(); saveData(); renderNote(); AFO.showToast('Nota apagada.');
  });
  $('#focusStartButton').addEventListener('click', startFocus);
  $('#focusResetButton').addEventListener('click', () => resetFocus());
  $$('[data-focus-minutes]').forEach((button) => button.addEventListener('click', () => resetFocus(Number(button.dataset.focusMinutes))));

  // The current date and the sunset countdown update without reloading the page.
  function updateSabbathCountdown() { renderSabbath(); }
  window.addEventListener('online', () => { fetchSunsets(true); fetchWeather(true); });
  window.addEventListener('focus', () => { fetchSunsets(false); fetchWeather(false); renderFocusTimer(); });

  // Initial render and periodic updates.
  renderWidgetOrder();
  renderAllTasks();
  renderReading();
  renderNote();
  renderFocusTimer();
  renderSabbath();
  renderWeather();
  fetchSunsets(false);
  fetchWeather(false);
  focusTicker = window.setInterval(renderFocusTimer, 1000);
  sunsetTicker = window.setInterval(updateSabbathCountdown, 60000);
  sunsetRefreshTicker = window.setInterval(() => fetchSunsets(false), 60 * 60 * 1000);
  weatherTicker = window.setInterval(() => fetchWeather(false), 30 * 60 * 1000);

  // Public bridge for safe backup export/import in the original app.
  window.AllForOneStage4 = Object.freeze({
    getData: () => JSON.parse(JSON.stringify(state)),
    importData: (raw) => { state = sanitizeProductivity(raw); saveData(); renderWidgetOrder(); renderAllTasks(); renderReading(); renderNote(); renderFocusTimer(); renderSabbath(); renderWeather(); fetchSunsets(false); fetchWeather(false); },
    getTaskCount: () => state.tasks.length
  });
})();
