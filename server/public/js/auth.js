'use strict';

(() => {
  const TOKEN_KEY = 'devtrellis.accessToken';
  const REFRESH_KEY = 'devtrellis.refreshToken';
  const form = document.querySelector('[data-auth-form]');
  const logoutButton = document.querySelector('[data-auth-logout]');

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }

  async function verifySession() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return false;
    try {
      const response = await fetch('/api/v1/profile', {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      return response.ok;
    } catch (_error) {
      return false;
    }
  }

  // The API uses bearer tokens, so the browser persists the session between
  // reloads. Protected API data is still authorized server-side on every call.
  async function guardPage() {
    const path = window.location.pathname;
    const isGuestPage = path === '/login' || path === '/register';
    const isDashboard = path === '/dashboard';
    if (!isGuestPage && !isDashboard) return;

    const validSession = await verifySession();
    if (validSession && isGuestPage) {
      window.location.replace('/dashboard');
    } else if (!validSession && isDashboard) {
      clearSession();
      window.location.replace('/login');
    } else if (!validSession && isGuestPage) {
      clearSession();
    }
  }
  void guardPage();

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_KEY);
      window.location.replace('/login');
    });
  }

  if (!form) return;

  const mode = form.dataset.authForm;
  const feedback = form.querySelector('[data-auth-feedback]');
  const submitButton = form.querySelector('[data-submit-button]');

  function showFeedback(message, state = 'info') {
    feedback.textContent = message;
    feedback.dataset.state = state;
    feedback.hidden = false;
  }

  function clearErrors() {
    form.querySelectorAll('[data-field-error]').forEach((node) => { node.textContent = ''; });
    form.querySelectorAll('[aria-invalid="true"]').forEach((node) => node.removeAttribute('aria-invalid'));
  }

  function showFieldError(field, message) {
    const input = form.elements.namedItem(field);
    const target = form.querySelector(`[data-field-error="${field}"]`);
    if (input) input.setAttribute('aria-invalid', 'true');
    if (target) target.textContent = message;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    feedback.hidden = true;

    const email = String(form.elements.email.value || '').trim();
    const password = String(form.elements.password.value || '');
    let valid = true;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFieldError('email', 'Enter a valid email address.');
      valid = false;
    }
    if (mode === 'register' && password.length < 8) {
      showFieldError('password', 'Password must be at least 8 characters.');
      valid = false;
    } else if (!password) {
      showFieldError('password', 'Enter your password.');
      valid = false;
    }
    if (!valid) return;

    submitButton.disabled = true;
    submitButton.setAttribute('aria-busy', 'true');
    const originalLabel = submitButton.textContent;
    submitButton.textContent = mode === 'login' ? 'Signing in…' : 'Creating account…';

    try {
      const response = await fetch(`/api/v1/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = payload.error?.message || 'We could not complete that request. Please try again.';
        const details = payload.error?.details;
        if (Array.isArray(details)) {
          details.forEach((item) => showFieldError(item.field, item.message));
        }
        showFeedback(message, 'error');
        return;
      }

      if (mode === 'register') {
        showFeedback(payload.data?.message || 'Account created. Check your email for confirmation, then sign in.', 'success');
        form.reset();
        return;
      }

      const session = payload.data;
      if (!session?.token || !session?.refreshToken) {
        showFeedback('The sign-in response did not contain a valid session. Please try again.', 'error');
        return;
      }
      localStorage.setItem(TOKEN_KEY, session.token);
      localStorage.setItem(REFRESH_KEY, session.refreshToken);
      window.location.assign('/dashboard');
    } catch (_error) {
      showFeedback('Unable to reach DevTrellis. Check your connection and try again.', 'error');
    } finally {
      submitButton.disabled = false;
      submitButton.removeAttribute('aria-busy');
      submitButton.textContent = originalLabel;
    }
  });
})();