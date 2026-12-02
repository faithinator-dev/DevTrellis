'use strict';

(() => {
  const TOKEN_KEY = 'devtrellis.accessToken';
  const REFRESH_KEY = 'devtrellis.refreshToken';
  const root = document.querySelector('[data-profile]');
  if (!root) return;

  const form = root.querySelector('[data-profile-form]');
  const feedback = root.querySelector('[data-profile-feedback]');
  const submit = root.querySelector('[data-profile-submit]');
  const updated = root.querySelector('[data-profile-updated]');
  const fields = ['displayName', 'username', 'skillLevel', 'preferredLanguages', 'bio', 'avatarUrl'];

  function showFeedback(message, state) {
    feedback.textContent = message;
    feedback.dataset.state = state || 'info';
    feedback.hidden = false;
  }

  function clearErrors() {
    root.querySelectorAll('[data-field-error]').forEach((node) => { node.textContent = ''; });
    form.querySelectorAll('[aria-invalid="true"]').forEach((node) => node.removeAttribute('aria-invalid'));
  }

  function showFieldError(field, message) {
    const input = form.elements.namedItem(field);
    const target = root.querySelector('[data-field-error="' + field + '"]');
    if (input) input.setAttribute('aria-invalid', 'true');
    if (target) target.textContent = message;
  }

  function applyProfile(profile) {
    form.elements.displayName.value = profile.displayName || '';
    form.elements.username.value = profile.username || '';
    form.elements.skillLevel.value = profile.skillLevel || 'beginner';
    form.elements.preferredLanguages.value = Array.isArray(profile.preferredLanguages) ? profile.preferredLanguages.join(', ') : '';
    form.elements.bio.value = profile.bio || '';
    form.elements.avatarUrl.value = profile.avatarUrl || '';

    root.querySelector('[data-profile-name]').textContent = profile.displayName || profile.username || 'Developer profile';
    root.querySelector('[data-profile-email]').textContent = profile.username ? '@' + profile.username : 'Your DevTrellis account';
    const avatar = root.querySelector('[data-profile-avatar]');
    avatar.textContent = (profile.displayName || profile.username || 'D').trim().charAt(0).toUpperCase();
    if (profile.avatarUrl) {
      const image = document.createElement('img');
      image.src = profile.avatarUrl;
      image.alt = '';
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', () => { image.remove(); }, { once: true });
      avatar.replaceChildren(image);
    }
  }

  async function apiRequest(url, options) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      window.location.replace('/login');
      throw new Error('Your session has expired. Please sign in again.');
    }
    const response = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        Authorization: 'Bearer ' + token,
        ...(options && options.headers ? options.headers : {}),
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (response.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_KEY);
      window.location.replace('/login');
      throw new Error('Your session has expired. Please sign in again.');
    }
    if (!response.ok) {
      const error = new Error(payload.error?.message || 'The request could not be completed.');
      error.details = payload.error?.details;
      throw error;
    }
    return payload.data;
  }

  async function loadProfile() {
    try {
      const profile = await apiRequest('/api/v1/profile', { method: 'GET' });
      applyProfile(profile);
    } catch (error) {
      showFeedback(error.message, 'error');
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    feedback.hidden = true;
    updated.textContent = '';

    const body = {
      displayName: form.elements.displayName.value.trim(),
      username: form.elements.username.value.trim(),
      skillLevel: form.elements.skillLevel.value,
      preferredLanguages: form.elements.preferredLanguages.value.split(',').map((value) => value.trim()).filter(Boolean),
      bio: form.elements.bio.value,
      avatarUrl: form.elements.avatarUrl.value.trim() || null,
    };

    if (!body.displayName) showFieldError('displayName', 'Enter a display name.');
    if (!/^[A-Za-z0-9_]{3,30}$/.test(body.username)) showFieldError('username', 'Use 3–30 letters, numbers, or underscores.');
    if (body.preferredLanguages.length > 10) showFieldError('preferredLanguages', 'Enter no more than 10 languages.');
    if (body.bio.length > 500) showFieldError('bio', 'Your bio must be 500 characters or fewer.');
    if (body.avatarUrl && !/^https:\/\//i.test(body.avatarUrl)) showFieldError('avatarUrl', 'Avatar URL must use HTTPS.');
    if (root.querySelector('[aria-invalid="true"]')) return;

    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.textContent = 'Saving…';
    try {
      const profile = await apiRequest('/api/v1/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      applyProfile(profile);
      showFeedback('Your profile has been updated.', 'success');
      updated.textContent = 'Changes saved.';
    } catch (error) {
      if (Array.isArray(error.details)) {
        error.details.forEach((item) => showFieldError(item.field, item.message));
      }
      showFeedback(error.message, 'error');
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.textContent = 'Save changes';
    }
  });

  void loadProfile();
})();
