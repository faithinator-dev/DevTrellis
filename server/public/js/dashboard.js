'use strict';

(() => {
  const TOKEN_KEY = 'devtrellis.accessToken';
  const REFRESH_KEY = 'devtrellis.refreshToken';
  const root = document.querySelector('[data-dashboard]');
  if (!root) return;

  const feedback = root.querySelector('[data-dashboard-feedback]');
  const token = localStorage.getItem(TOKEN_KEY);

  function showFeedback(message, state) {
    feedback.textContent = message;
    feedback.dataset.state = state || 'info';
    feedback.hidden = false;
  }

  function setMetric(name, value) {
    const node = root.querySelector('[data-metric="' + name + '"]');
    if (node) node.textContent = String(value);
  }

  function addEmpty(container, message) {
    const node = document.createElement('p');
    node.className = 'empty-state';
    node.textContent = message;
    container.replaceChildren(node);
  }

  function renderSkills(skills) {
    const container = root.querySelector('[data-skill-list]');
    container.replaceChildren();
    if (!Array.isArray(skills) || skills.length === 0) {
      addEmpty(container, 'Your skill estimates will appear after you complete learning activities.');
      return;
    }

    skills.forEach((skill) => {
      const item = document.createElement('div');
      item.className = 'skill-item';

      const heading = document.createElement('div');
      heading.className = 'skill-item__heading';
      const name = document.createElement('strong');
      name.textContent = skill.skillName || 'General';
      const percent = document.createElement('span');
      const numeric = Number(skill.estimatedProgress);
      const safePercent = Number.isFinite(numeric) ? Math.round(Math.max(0, Math.min(1, numeric)) * 100) : 0;
      percent.textContent = safePercent + '% estimated';
      heading.append(name, percent);

      const track = document.createElement('div');
      track.className = 'skill-track';
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-label', (skill.skillName || 'Skill') + ' estimated progress');
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      track.setAttribute('aria-valuenow', String(safePercent));
      const fill = document.createElement('span');
      fill.className = 'skill-track__fill';
      fill.style.width = safePercent + '%';
      track.append(fill);

      const note = document.createElement('span');
      note.className = 'skill-item__note';
      note.textContent = skill.label || 'Estimated progress — not a measurement of ability.';
      item.append(heading, track, note);
      container.append(item);
    });
  }

  function renderCategories(categories) {
    const container = root.querySelector('[data-category-list]');
    container.replaceChildren();
    if (!Array.isArray(categories) || categories.length === 0) {
      addEmpty(container, 'No diagnostic patterns recorded yet. Keep practising to build your history.');
      return;
    }

    categories.forEach((category) => {
      const row = document.createElement('div');
      row.className = 'category-row';
      const name = document.createElement('strong');
      name.className = 'category-row__name';
      name.textContent = String(category.category || 'Unknown').replace(/_/g, ' ');
      const meta = document.createElement('div');
      meta.className = 'category-row__meta';
      const count = document.createElement('span');
      count.className = 'badge badge--info';
      count.textContent = String(category.count || 0) + ' occurrences';
      const skill = document.createElement('span');
      skill.className = 'badge';
      skill.textContent = category.relatedSkill || 'General';
      meta.append(count, skill);
      row.append(name, meta);
      container.append(row);
    });
  }

  async function loadDashboard() {
    if (!token) {
      window.location.replace('/login');
      return;
    }

    try {
      const response = await fetch('/api/v1/analytics/overview', {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      });
      const payload = await response.json().catch(() => ({}));
      if (response.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        window.location.replace('/login');
        return;
      }
      if (!response.ok || !payload.data) {
        throw new Error(payload.error?.message || 'We could not load your dashboard data.');
      }

      const data = payload.data;
      setMetric('completed', data.totalCompletedChallenges ?? 0);
      setMetric('submissions', data.totalSubmissions ?? 0);
      setMetric('streak', String(data.streak ?? 0) + ' days');
      renderSkills(data.skillProgress);
      renderCategories(data.topErrorCategories);

      const recommendation = root.querySelector('[data-recommendation]');
      recommendation.textContent = data.recommendation || 'Complete a challenge or run a diagnostic to build your progress history.';
    } catch (error) {
      showFeedback(error.message || 'Unable to load your dashboard. Please retry.', 'error');
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn btn--secondary';
      retry.textContent = 'Retry';
      retry.addEventListener('click', () => {
        feedback.hidden = true;
        void loadDashboard();
      });
      feedback.append(' ', retry);
    }
  }

  void loadDashboard();
})();
