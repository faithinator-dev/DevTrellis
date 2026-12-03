'use strict';

(() => {
  const root = document.querySelector('[data-learning-page]');
  if (!root) return;
  const TOKEN_KEY = 'devtrellis.accessToken';
  const REFRESH_KEY = 'devtrellis.refreshToken';
  const page = root.dataset.learningPage;
  const feedback = root.querySelector('[data-feedback]');
  const token = () => localStorage.getItem(TOKEN_KEY);

  function showFeedback(message, state = 'error') {
    if (!feedback) return;
    feedback.textContent = message;
    feedback.dataset.state = state;
    feedback.hidden = false;
  }
  function escapeText(value) { return String(value ?? ''); }
  function node(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = escapeText(value);
    return el;
  }
  function authRedirect() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    window.location.replace('/login');
  }
  async function api(url, options = {}) {
    const accessToken = token();
    if (!accessToken) { authRedirect(); throw new Error('Please sign in to continue.'); }
    const response = await fetch(url, {
      ...options,
      headers: { Accept: 'application/json', Authorization: 'Bearer ' + accessToken,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
    });
    if (response.status === 401) { authRedirect(); throw new Error('Your session expired. Please sign in again.'); }
    if (response.status === 204) return null;
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error?.message || 'The request could not be completed.');
    // Preserve paginated envelopes (data + meta); unwrap single-resource envelopes.
    return Array.isArray(payload.data) && payload.meta ? payload : (payload.data ?? payload);
  }
  function idFromPath() {
    const parts = window.location.pathname.split('/').filter(Boolean);
    return parts[parts.length - 1];
  }
  function statusBadge(status) {
    const label = status === 'completed' ? 'Completed' : 'Not completed';
    return node('span', 'badge ' + (status === 'completed' ? 'badge--success' : 'badge--warning'), label);
  }
  function renderError(container, message, retry) {
    container.replaceChildren();
    const text = node('p', 'empty-state', message);
    container.append(text);
    if (retry) {
      const button = node('button', 'btn btn--secondary', 'Try again');
      button.type = 'button'; button.addEventListener('click', retry); container.append(button);
    }
  }

  async function loadPaths(pageNumber = 1) {
    const list = root.querySelector('[data-path-list]');
    const pagination = root.querySelector('[data-pagination]');
    const technology = root.querySelector('[data-filter-technology]')?.value || '';
    const difficulty = root.querySelector('[data-filter-difficulty]')?.value || '';
    list.setAttribute('aria-busy', 'true');
    list.replaceChildren(node('p', 'empty-state', 'Loading learning paths…'));
    try {
      const params = new URLSearchParams({ page: String(pageNumber), limit: '12' });
      if (technology) params.set('technology', technology);
      if (difficulty) params.set('difficulty', difficulty);
      const result = await api('/api/v1/learning-paths?' + params);
      const paths = Array.isArray(result.data) ? result.data : [];
      list.replaceChildren();
      if (!paths.length) list.append(node('p', 'empty-state', 'No learning paths match these filters yet.'));
      paths.forEach((path) => {
        const card = node('article', 'card learning-card');
        const top = node('div', 'learning-card__top');
        top.append(node('span', 'badge badge--brand', path.technology), node('span', 'badge', path.difficulty));
        const title = node('h2', 'learning-card__title', path.title);
        const description = node('p', 'learning-card__description', path.description);
        const meta = node('div', 'learning-card__meta', String(path.challengeCount ?? 0) + ' challenges');
        const actions = node('div', 'learning-card__actions');
        const view = node('a', 'btn btn--secondary', 'View path');
        view.href = '/learning-paths/' + encodeURIComponent(path.id);
        const enrol = node('button', 'btn ' + (path.enrolled ? 'btn--ghost' : 'btn--primary'), path.enrolled ? 'Withdraw' : 'Enrol');
        enrol.type = 'button';
        enrol.addEventListener('click', async () => {
          enrol.disabled = true;
          try {
            await api('/api/v1/learning-paths/' + encodeURIComponent(path.id) + '/enrol', { method: path.enrolled ? 'DELETE' : 'POST' });
            path.enrolled = !path.enrolled;
            enrol.textContent = path.enrolled ? 'Withdraw' : 'Enrol';
            enrol.className = 'btn ' + (path.enrolled ? 'btn--ghost' : 'btn--primary');
            showFeedback(path.enrolled ? 'You are enrolled in ' + path.title + '.' : 'You have withdrawn from ' + path.title + '.', 'success');
          } catch (error) { showFeedback(error.message); }
          finally { enrol.disabled = false; }
        });
        actions.append(view, enrol);
        card.append(top, title, description, meta, actions);
        list.append(card);
      });
      const meta = result.meta || {};
      const totalPages = Math.max(1, Math.ceil((meta.total || 0) / (meta.limit || 12)));
      pagination.hidden = totalPages <= 1;
      pagination.querySelector('[data-page-label]').textContent = 'Page ' + (meta.page || pageNumber) + ' of ' + totalPages;
      const prev = pagination.querySelector('[data-page-prev]');
      const next = pagination.querySelector('[data-page-next]');
      prev.disabled = pageNumber <= 1;
      next.disabled = pageNumber >= totalPages;
      prev.onclick = () => loadPaths(pageNumber - 1);
      next.onclick = () => loadPaths(pageNumber + 1);
    } catch (error) { renderError(list, error.message, () => loadPaths(pageNumber)); }
    finally { list.setAttribute('aria-busy', 'false'); }
  }

  async function loadPathDetail() {
    const id = idFromPath();
    const detail = root.querySelector('[data-path-detail]');
    const challengeList = root.querySelector('[data-challenge-list]');
    detail.setAttribute('aria-busy', 'true');
    try {
      // Load the path independently so a challenge-list failure does not hide
      // the entire learning path page.
      const path = await api('/api/v1/learning-paths/' + encodeURIComponent(id));
      let challengeResult;
      let challengeLoadError = null;
      try {
        challengeResult = await api('/api/v1/challenges?learningPathId=' + encodeURIComponent(id) + '&limit=100');
      } catch (error) {
        challengeLoadError = error;
        challengeResult = { data: [] };
      }
      detail.replaceChildren();
      const header = node('header', 'path-hero card');
      const badges = node('div', 'learning-card__top');
      badges.append(node('span', 'badge badge--brand', path.technology), node('span', 'badge', path.difficulty));
      const title = node('h1', 'path-hero__title', path.title);
      const desc = node('p', 'workspace-subtitle', path.description);
      const objectives = node('ul', 'objective-list');
      (path.objectives || []).forEach((item) => objectives.append(node('li', '', item)));
      const actions = node('div', 'learning-card__actions');
      const enrol = node('button', 'btn ' + (path.enrolled ? 'btn--secondary' : 'btn--primary'), path.enrolled ? 'Withdraw from path' : 'Enrol in path');
      enrol.type = 'button';
      enrol.addEventListener('click', async () => {
        enrol.disabled = true;
        try {
          await api('/api/v1/learning-paths/' + encodeURIComponent(id) + '/enrol', { method: path.enrolled ? 'DELETE' : 'POST' });
          path.enrolled = !path.enrolled;
          enrol.textContent = path.enrolled ? 'Withdraw from path' : 'Enrol in path';
          enrol.className = 'btn ' + (path.enrolled ? 'btn--secondary' : 'btn--primary');
          showFeedback(path.enrolled ? 'You are now enrolled.' : 'You have withdrawn from this path.', 'success');
          window.dispatchEvent(new CustomEvent('devtrellis:enrolment-changed'));
        } catch (error) { showFeedback(error.message); }
        finally { enrol.disabled = false; }
      });
      const state = node('span', 'badge', path.enrolled ? 'Enrolled' : 'Not enrolled');
      actions.append(enrol, state);
      header.append(badges, title, desc);
      if (objectives.children.length) {
        header.append(node('h2', 'path-hero__subheading', 'What you will learn'), objectives);
      }
      header.append(actions);
      detail.append(header);
      const challenges = Array.isArray(challengeResult.data) ? challengeResult.data : [];
      root.querySelector('[data-challenge-count]').textContent = challenges.length + ' challenges';
      challengeList.replaceChildren();
      if (challengeLoadError) {
        const message = node('p', 'empty-state', 'The path loaded, but its challenges could not be retrieved: ' + challengeLoadError.message);
        const retry = node('button', 'btn btn--secondary', 'Retry challenges');
        retry.type = 'button';
        retry.addEventListener('click', () => loadPathDetail());
        challengeList.append(message, retry);
      } else if (!challenges.length) {
        challengeList.append(node('p', 'empty-state', 'No published challenges are available in this path yet.'));
      }
      challenges.forEach((challenge, index) => {
        const item = node('article', 'challenge-row');
        const number = node('span', 'challenge-row__number', String(index + 1).padStart(2, '0'));
        const copy = node('div', 'challenge-row__copy');
        const link = node('a', 'challenge-row__title', challenge.title);
        link.href = '/challenges/' + encodeURIComponent(challenge.id);
        const meta = node('p', 'challenge-row__meta', challenge.difficulty + ' · ' + challenge.technology);
        copy.append(link, meta);
        const right = node('div', 'challenge-row__status');
        right.append(statusBadge(challenge.completionStatus));
        const open = node('a', 'btn btn--secondary btn--sm', 'Open');
        open.href = link.href;
        right.append(open);
        item.append(number, copy, right);
        challengeList.append(item);
      });
      root.querySelector('[data-challenge-list]').setAttribute('aria-busy', 'false');
    } catch (error) { renderError(detail, error.message, loadPathDetail); renderError(challengeList, 'Challenge list could not be loaded.'); }
    finally { detail.setAttribute('aria-busy', 'false'); }
  }

  async function loadChallenge() {
    const id = idFromPath();
    const detail = root.querySelector('[data-challenge-detail]');
    try {
      const challenge = await api('/api/v1/challenges/' + encodeURIComponent(id));
      const back = root.querySelector('[data-back-link]');
      if (back && challenge.learningPathId) back.href = '/learning-paths/' + encodeURIComponent(challenge.learningPathId);
      const panel = node('article', 'card challenge-brief');
      const badges = node('div', 'learning-card__top');
      badges.append(node('span', 'badge badge--brand', challenge.technology), node('span', 'badge', challenge.difficulty));
      panel.append(badges, node('h1', 'path-hero__title', challenge.title), node('p', 'workspace-subtitle', challenge.description));
      const sections = [
        ['Requirements', challenge.requirements],
        ['Example inputs', challenge.exampleInputs],
        ['Expected outputs', challenge.expectedOutputs],
        ['Hints', challenge.hints],
      ];
      sections.forEach(([heading, values]) => {
        if (!Array.isArray(values) || !values.length) return;
        panel.append(node('h2', 'challenge-brief__heading', heading));
        const list = node('ul', 'objective-list');
        values.forEach((value) => list.append(node('li', '', typeof value === 'string' ? value : JSON.stringify(value))));
        panel.append(list);
      });
      detail.replaceChildren(panel);
      const language = root.querySelector('[data-language]');
      const tech = String(challenge.technology || '').toLowerCase();
      const option = Array.from(language.options).find((item) => item.value === tech || (tech.includes('javascript') && item.value === 'javascript'));
      if (option) language.value = option.value;
      const form = root.querySelector('[data-submission-form]');
      form.dataset.challengeId = challenge.id;
      const code = form.elements.sourceCode;
      code.addEventListener('input', () => { root.querySelector('[data-character-count]').textContent = code.value.length + ' / 50,000'; });
      form.addEventListener('submit', submitCode);
    } catch (error) { renderError(detail, error.message, loadChallenge); }
    finally { detail.setAttribute('aria-busy', 'false'); }
  }

  async function submitCode(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('[data-submit]');
    const sourceCode = form.elements.sourceCode.value;
    if (!sourceCode.trim()) { showFeedback('Write some code before submitting.'); form.elements.sourceCode.focus(); return; }
    if (sourceCode.length > 50000) { showFeedback('Your submission is too long.'); return; }
    button.disabled = true; button.textContent = 'Analysing…';
    try {
      const result = await api('/api/v1/submissions', {
        method: 'POST',
        body: JSON.stringify({ challengeId: form.dataset.challengeId, sourceCode, language: form.elements.language.value }),
      });
      window.location.assign('/submission-result?submissionId=' + encodeURIComponent(result.id));
    } catch (error) { showFeedback(error.message); }
    finally { button.disabled = false; button.textContent = 'Analyse submission'; }
  }

  async function loadResult() {
    const params = new URLSearchParams(window.location.search);
    const submissionId = params.get('submissionId');
    const container = root.querySelector('[data-result-content]');
    if (!submissionId || !/^[0-9a-f-]{36}$/i.test(submissionId)) {
      renderError(container, 'A valid submission reference is required.'); container.setAttribute('aria-busy', 'false'); return;
    }
    try {
      const result = await api('/api/v1/submissions/' + encodeURIComponent(submissionId));
      const diagnostic = result.diagnostic || {};
      const panel = node('article', 'card result-card');
      const heading = node('div', 'result-card__heading');
      const status = result.diagnosticStatus || diagnostic.diagnosticStatus || 'analysis_failed';
      const badge = node('span', 'badge ' + (status === 'clean' ? 'badge--success' : status === 'issues_found' ? 'badge--warning' : 'badge--info'), status.replace(/_/g, ' '));
      heading.append(node('div', '', result.challengeTitle || 'Challenge submission'), badge);
      panel.append(heading, node('p', 'result-card__explanation', diagnostic.explanation || 'No diagnostic explanation was returned.'));
      if (diagnostic.suggestedFix) {
        panel.append(node('h2', 'challenge-brief__heading', 'Suggested fix'), node('p', 'result-card__copy', diagnostic.suggestedFix));
      }
      if (diagnostic.correctiveExample) {
        panel.append(node('h2', 'challenge-brief__heading', 'Corrective example'), node('pre', 'code-sample', diagnostic.correctiveExample));
      }
      const limitation = node('aside', 'diagnostic-disclaimer');
      limitation.setAttribute('role', 'note');
      limitation.append(node('strong', '', 'Diagnostic limitation'), node('p', '', diagnostic.diagnosticLimitation || 'This diagnostic checks known patterns and cannot prove that code is correct, secure, or complete.'));
      panel.append(limitation);
      const actions = node('div', 'learning-card__actions');
      const complete = node('button', 'btn btn--primary', result.challengeStatus === 'completed' ? 'Challenge completed' : 'Mark as complete');
      complete.type = 'button';
      complete.disabled = result.challengeStatus === 'completed';
      complete.addEventListener('click', async () => {
        complete.disabled = true; complete.textContent = 'Saving…';
        try {
          await api('/api/v1/submissions/' + encodeURIComponent(result.id) + '/complete', { method: 'PATCH' });
          complete.textContent = 'Challenge completed';
          complete.className = 'btn btn--secondary';
          showFeedback('Challenge marked as complete. Nice work!', 'success');
        } catch (error) { complete.disabled = false; complete.textContent = 'Mark as complete'; showFeedback(error.message); }
      });
      const back = node('a', 'btn btn--secondary', 'Back to challenge');
      back.href = '/challenges/' + encodeURIComponent(result.challengeId);
      actions.append(complete, back);
      panel.append(actions);
      container.replaceChildren(panel);
      const backLink = root.querySelector('[data-result-back]');
      if (backLink) backLink.href = '/challenges/' + encodeURIComponent(result.challengeId);
    } catch (error) { renderError(container, error.message, loadResult); }
    finally { container.setAttribute('aria-busy', 'false'); }
  }

  if (page === 'paths') {
    root.querySelectorAll('[data-filter-technology], [data-filter-difficulty]').forEach((select) => select.addEventListener('change', () => loadPaths(1)));
    void loadPaths();
  } else if (page === 'path-detail') void loadPathDetail();
  else if (page === 'challenge') void loadChallenge();
  else if (page === 'result') void loadResult();
})();