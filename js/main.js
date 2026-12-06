'use strict';

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Ano automático no rodapé.
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Menu responsivo: abre, fecha ao navegar e também pela tecla Esc.
  const burger = $('#burger');
  const nav = $('#navlinks');
  const setMenu = (open) => {
    if (!burger || !nav) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav.classList.toggle('open', open);
  };
  burger?.addEventListener('click', () => {
    setMenu(burger.getAttribute('aria-expanded') !== 'true');
  });
  $$('#navlinks a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });
  document.addEventListener('click', (event) => {
    if (nav?.classList.contains('open') && !nav.contains(event.target) && !burger?.contains(event.target)) {
      setMenu(false);
    }
  });

  // Botão voltar ao topo.
  const backToTop = $('#backToTop');
  const updateBackToTop = () => backToTop?.classList.toggle('visible', window.scrollY > 420);
  window.addEventListener('scroll', updateBackToTop, { passive: true });
  updateBackToTop();
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Jornada de cursos: dados locais, filtros, cadastro, edição e importação/exportação.
  const STORAGE_KEY = 'gabrielDevJourney_v1';
  const initialCourses = [
    {
      id: 'ads-formacao',
      title: 'Análise e Desenvolvimento de Sistemas',
      provider: 'Formação acadêmica · 2º semestre',
      type: 'Graduação',
      status: 'andamento',
      progress: null,
      duration: '',
      date: '',
      description: 'Graduação em andamento, com estudos em programação, desenvolvimento de sistemas, banco de dados e engenharia de software.',
      link: ''
    },
    {
      id: 'git-github',
      title: 'Git e GitHub',
      provider: 'Curso em Vídeo',
      type: 'Curso',
      status: 'concluido',
      progress: 100,
      duration: '20 horas',
      date: '2026-04-02',
      description: 'Curso concluído. Certificado disponível na seção de certificados.',
      link: 'assets/certificados/certificado_gabriel_oliveira_bondi_martins.curso%20e%20video.pdf'
    },
    {
      id: 'itau-bootcamp-java-ia',
      title: 'Boas-vindas ao Bootcamp Itaú — Java com Inteligência Artificial',
      provider: 'Itaú / DIO',
      type: 'Bootcamp',
      status: 'concluido',
      progress: 100,
      duration: '1 hora',
      date: '2026-12-01',
      description: 'Atividade de boas-vindas concluída. Certificado disponível na seção de certificados.',
      link: 'assets/certificados/Certificado-ita%C3%BA.1.pdf'
    },
    {
      id: 'itau-fundamentos-ia',
      title: 'Fundamentos da IA Moderna: Machine Learning, LLMs, IA Generativa e Agentes',
      provider: 'Itaú / DIO',
      type: 'Curso',
      status: 'concluido',
      progress: 100,
      duration: '2 horas',
      date: '2026-12-03',
      description: 'Conteúdo introdutório sobre fundamentos da inteligência artificial. Certificado disponível na seção de certificados.',
      link: 'assets/certificados/Certificado-ita%C3%BA.2.pdf'
    }
  ];

  const courseGrid = $('#courseGrid');
  const courseManager = $('#courseManager');
  const toggleManager = $('#toggleManager');
  const courseForm = $('#courseForm');
  const formStatus = $('#formStatus');
  const importPanel = $('#importPanel');
  const importStatus = $('#importStatus');
  let memoryOnlyCourses = null;
  let courses = loadCourses();
  let activeFilter = 'todos';
  let managerIsOpen = false;

  function safeString(value, maxLength = 500) {
    return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
  }

  function normalizeCourse(input) {
    if (!input || typeof input !== 'object') return null;
    const title = safeString(input.title, 120);
    if (!title) return null;
    const allowedStatuses = ['andamento', 'concluido', 'pretendo'];
    const status = allowedStatuses.includes(input.status) ? input.status : 'andamento';
    const progressNumber = input.progress === '' || input.progress === null || input.progress === undefined
      ? null
      : Number(input.progress);
    const progress = Number.isFinite(progressNumber) ? Math.max(0, Math.min(100, progressNumber)) : null;
    const rawLink = safeString(input.link, 500);
    const link = isSafeLink(rawLink) ? rawLink : '';
    return {
      id: safeString(input.id, 80) || makeId(),
      title,
      provider: safeString(input.provider, 80),
      type: safeString(input.type, 40) || 'Curso',
      status,
      progress: status === 'concluido' && progress === null ? 100 : progress,
      duration: safeString(input.duration, 40),
      date: /^\d{4}-\d{2}-\d{2}$/.test(input.date || '') ? input.date : '',
      description: safeString(input.description, 320),
      link
    };
  }

  function isSafeLink(value) {
    if (!value) return false;
    if (/^(https?:\/\/|assets\/|\.\/)/i.test(value)) return true;
    return false;
  }

  function makeId() {
    return `curso-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function loadCourses() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return initialCourses.map((course) => ({ ...course }));
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error('Formato de dados inválido.');
      return parsed.map(normalizeCourse).filter(Boolean);
    } catch (error) {
      // Alguns navegadores restringem o localStorage em páginas abertas por file://.
      // Nesse caso, o gerenciador continua funcionando durante a sessão atual.
      if (memoryOnlyCourses) return memoryOnlyCourses.map((course) => ({ ...course }));
      console.info('Armazenamento persistente indisponível; usando dados desta sessão.', error);
      return initialCourses.map((course) => ({ ...course }));
    }
  }

  function saveCourses() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
      memoryOnlyCourses = null;
    } catch (error) {
      // Fallback para testes locais ou navegadores que bloqueiam armazenamento em arquivo.
      memoryOnlyCourses = courses.map((course) => ({ ...course }));
      console.info('Cursos mantidos apenas nesta sessão do navegador.', error);
    }
    renderCourses();
    return true;
  }

  function showStatus(element, message, type = 'ok') {
    if (!element) return;
    element.textContent = message;
    element.className = `status-msg ${type}`;
  }

  function formatDate(isoDate) {
    if (!isoDate) return '';
    const [yearPart, monthPart, dayPart] = isoDate.split('-');
    return `${dayPart}/${monthPart}/${yearPart}`;
  }

  function statusLabel(status) {
    return ({ andamento: 'Em andamento', concluido: 'Concluído', pretendo: 'Planejado' })[status] || 'Em andamento';
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function renderCourses() {
    if (!courseGrid) return;
    courseGrid.replaceChildren();
    courseGrid.classList.toggle('manager-open', managerIsOpen);

    const filtered = courses.filter((course) => activeFilter === 'todos' || course.status === activeFilter);
    if (!filtered.length) {
      const empty = createElement('div', 'empty-state', 'Nenhum registro nesta categoria. Use “Gerenciar cursos” para adicionar um curso ou atualizar sua jornada.');
      courseGrid.append(empty);
    }

    filtered.forEach((course) => {
      const card = createElement('article', 'course-card');
      const top = createElement('div', 'course-card-top');
      top.append(createElement('span', 'course-type', course.type));
      top.append(createElement('span', `status-badge status-${course.status}`, statusLabel(course.status)));
      card.append(top);
      card.append(createElement('h3', '', course.title));

      const details = [course.provider, course.duration, course.date ? `Data: ${formatDate(course.date)}` : ''].filter(Boolean);
      if (details.length) card.append(createElement('p', 'course-provider', details.join(' · ')));
      if (course.description) card.append(createElement('p', 'course-desc', course.description));

      if (course.progress !== null && course.progress !== undefined && course.progress !== '') {
        const progressLabel = createElement('div', 'progress-label');
        progressLabel.append(createElement('span', '', 'Progresso'));
        progressLabel.append(createElement('span', '', `${course.progress}%`));
        const track = createElement('div', 'progress-track');
        const fill = createElement('div', 'progress-fill');
        fill.style.width = `${course.progress}%`;
        track.append(fill);
        card.append(progressLabel, track);
      }

      if (course.link && isSafeLink(course.link)) {
        const link = createElement('a', 'course-card-link', 'Acessar curso / certificado ↗');
        link.href = course.link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        card.append(link);
      }

      if (managerIsOpen) {
        const actions = createElement('div', 'course-card-actions');
        const edit = createElement('button', 'btn btn-ghost btn-sm', 'Editar');
        edit.type = 'button';
        edit.addEventListener('click', () => editCourse(course.id));
        const remove = createElement('button', 'btn btn-ghost btn-sm', 'Excluir');
        remove.type = 'button';
        remove.addEventListener('click', () => deleteCourse(course.id));
        actions.append(edit, remove);
        card.append(actions);
      }
      courseGrid.append(card);
    });

    const allCount = $('#countAll');
    const progressCount = $('#countProgress');
    const doneCount = $('#countDone');
    if (allCount) allCount.textContent = String(courses.length);
    if (progressCount) progressCount.textContent = String(courses.filter((course) => course.status === 'andamento').length);
    if (doneCount) doneCount.textContent = String(courses.filter((course) => course.status === 'concluido').length);
  }

  function setFilter(filter) {
    activeFilter = filter;
    $$('[data-filter]').forEach((button) => {
      const selected = button.dataset.filter === filter;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    renderCourses();
  }

  $$('[data-filter]').forEach((button) => button.addEventListener('click', () => setFilter(button.dataset.filter)));

  toggleManager?.addEventListener('click', () => {
    managerIsOpen = !managerIsOpen;
    if (courseManager) courseManager.hidden = !managerIsOpen;
    toggleManager.setAttribute('aria-expanded', String(managerIsOpen));
    toggleManager.innerHTML = managerIsOpen ? 'Fechar gerenciamento <span aria-hidden="true">−</span>' : 'Gerenciar cursos <span aria-hidden="true">＋</span>';
    if (!managerIsOpen) closeCourseForm();
    renderCourses();
  });

  function openCourseForm(course = null) {
    if (!courseForm) return;
    courseForm.reset();
    $('#courseId').value = course?.id || '';
    $('#courseTitle').value = course?.title || '';
    $('#courseProvider').value = course?.provider || '';
    $('#courseType').value = course?.type || 'Curso';
    $('#courseStatus').value = course?.status || 'andamento';
    $('#courseProgress').value = course?.progress ?? '';
    $('#courseDuration').value = course?.duration || '';
    $('#courseDate').value = course?.date || '';
    $('#courseDescription').value = course?.description || '';
    $('#courseLink').value = course?.link || '';
    courseForm.classList.add('open');
    showStatus(formStatus, course ? 'Editando registro. Faça as alterações e salve.' : 'Preencha os dados do novo curso.', 'ok');
    $('#courseTitle')?.focus();
  }

  function closeCourseForm() {
    courseForm?.classList.remove('open');
    courseForm?.reset();
    if (formStatus) formStatus.textContent = '';
  }

  $('#addCourse')?.addEventListener('click', () => openCourseForm());
  $('#cancelCourse')?.addEventListener('click', closeCourseForm);

  function editCourse(id) {
    const course = courses.find((item) => item.id === id);
    if (course) openCourseForm(course);
  }

  function deleteCourse(id) {
    const course = courses.find((item) => item.id === id);
    if (!course) return;
    if (!window.confirm(`Deseja realmente excluir “${course.title}”?`)) return;
    courses = courses.filter((item) => item.id !== id);
    saveCourses();
    closeCourseForm();
  }

  courseForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = safeString($('#courseTitle').value, 120);
    if (!title) {
      showStatus(formStatus, 'Informe o nome do curso ou da formação.', 'err');
      $('#courseTitle').focus();
      return;
    }

    const rawProgress = $('#courseProgress').value.trim();
    const progress = rawProgress === '' ? null : Number(rawProgress);
    if (progress !== null && (!Number.isFinite(progress) || progress < 0 || progress > 100)) {
      showStatus(formStatus, 'O progresso deve ser um número entre 0 e 100.', 'err');
      $('#courseProgress').focus();
      return;
    }

    const rawLink = safeString($('#courseLink').value, 500);
    if (rawLink && !isSafeLink(rawLink)) {
      showStatus(formStatus, 'Use um endereço iniciado por http:// ou https://.', 'err');
      $('#courseLink').focus();
      return;
    }

    const id = $('#courseId').value || makeId();
    const updated = normalizeCourse({
      id,
      title,
      provider: $('#courseProvider').value,
      type: $('#courseType').value,
      status: $('#courseStatus').value,
      progress,
      duration: $('#courseDuration').value,
      date: $('#courseDate').value,
      description: $('#courseDescription').value,
      link: rawLink
    });
    if (!updated) {
      showStatus(formStatus, 'Não foi possível validar os dados. Revise o formulário.', 'err');
      return;
    }

    const existingIndex = courses.findIndex((course) => course.id === id);
    if (existingIndex >= 0) courses[existingIndex] = updated;
    else courses.unshift(updated);

    if (saveCourses()) {
      closeCourseForm();
      showStatus(formStatus, 'Curso salvo com sucesso.', 'ok');
    }
  });

  $('#exportCourses')?.addEventListener('click', () => {
    const payload = JSON.stringify(courses, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'jornada-gabriel-dev.json';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  });

  $('#toggleImport')?.addEventListener('click', (event) => {
    if (!importPanel) return;
    const opening = importPanel.hidden;
    importPanel.hidden = !opening;
    event.currentTarget.setAttribute('aria-expanded', String(opening));
    if (!opening && importStatus) importStatus.textContent = '';
  });

  $('#confirmImport')?.addEventListener('click', () => {
    const raw = $('#importJson')?.value.trim();
    if (!raw) {
      showStatus(importStatus, 'Cole o conteúdo JSON antes de importar.', 'err');
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      const incoming = Array.isArray(parsed) ? parsed : parsed.courses;
      if (!Array.isArray(incoming)) throw new Error('O JSON deve conter uma lista de cursos.');
      const normalized = incoming.map(normalizeCourse).filter(Boolean);
      if (!normalized.length) throw new Error('Nenhum curso válido foi encontrado no arquivo.');
      if (!window.confirm(`Importar ${normalized.length} registro(s)? Os registros atuais serão substituídos.`)) return;
      courses = normalized;
      if (saveCourses()) {
        showStatus(importStatus, `${normalized.length} registro(s) importado(s) com sucesso.`, 'ok');
        $('#importJson').value = '';
      }
    } catch (error) {
      showStatus(importStatus, `Não foi possível importar: ${error.message}`, 'err');
    }
  });

  renderCourses();
})();
