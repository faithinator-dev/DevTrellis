'use strict';

(() => {
  const TOKEN_KEY = 'devtrellis.accessToken';
  const REFRESH_KEY = 'devtrellis.refreshToken';
  const form = document.querySelector('[data-auth-form]');
  const logoutButton = document.querySelector('[data-auth-logout]');
  const googleButtons = document.querySelectorAll('[data-google-login]');
  const forgotForm = document.querySelector('[data-forgot-form]');
  const resetForm = document.querySelector('[data-reset-form]');
  const callbackPanel = document.querySelector('[data-auth-callback]');
  let clientPromise;
  let appBaseUrl = window.location.origin;

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }

  function syncSession(session) {
    if (!session?.access_token || !session?.refresh_token) return;
    localStorage.setItem(TOKEN_KEY, session.access_token);
    localStorage.setItem(REFRESH_KEY, session.refresh_token);
  }

  async function getSupabaseClient() {
    if (!clientPromise) {
      clientPromise = (async () => {
        if (!window.supabase?.createClient) {
          throw new Error('The secure authentication client could not load. Refresh and try again.');
        }
        const response = await fetch('/api/v1/auth/config', { headers: { Accept: 'application/json' } });
        const payload = await response.json().catch(() => ({}));
        const config = payload.data;
        if (config?.appBaseUrl) appBaseUrl = config.appBaseUrl;
        if (!response.ok || !config?.supabaseUrl || !config?.publishableKey) {
          throw new Error('Google sign-in and password recovery are not configured yet. Please use email sign-in or contact support.');
        }
        const client = window.supabase.createClient(config.supabaseUrl, config.publishableKey, {
          auth: {
            flowType: 'pkce',
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storageKey: 'devtrellis.supabase.auth',
          },
        });
        client.auth.onAuthStateChange((_event, session) => syncSession(session));
        return client;
      })();
    }
    return clientPromise;
  }

  async function verifySession() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return false;
    try {
      const response = await fetch('/api/v1/profile', {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      });
      return response.ok;
    } catch (_error) {
      return false;
    }
  }

  function updateNavigation(isAuthenticated) {
    document.querySelectorAll('[data-auth-nav-guest], [data-mobile-auth-nav-guest]')
      .forEach((node) => { node.hidden = isAuthenticated; });
    document.querySelectorAll('[data-auth-nav-user], [data-mobile-auth-nav-user]')
      .forEach((node) => { node.hidden = !isAuthenticated; });
  }

  async function guardPage() {
    const path = window.location.pathname;
    const isGuestPage = ['/login', '/register', '/forgot-password'].includes(path);
    const isProtectedPage = path === '/dashboard' || path === '/profile';
    const validSession = await verifySession();
    updateNavigation(validSession);
    if (!isGuestPage && !isProtectedPage) return;
    if (validSession && isGuestPage) window.location.replace('/dashboard');
    else if (!validSession && isProtectedPage) {
      clearSession();
      window.location.replace('/login');
    } else if (!validSession && isGuestPage) clearSession();
  }
  void guardPage();

  document.querySelectorAll('[data-auth-logout]').forEach((button) => {
    button.addEventListener('click', () => {
      clearSession();
      updateNavigation(false);
      window.location.replace('/login');
    });
  });

  googleButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const client = await getSupabaseClient();
        const { error } = await client.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: appBaseUrl + '/auth/callback' },
        });
        if (error) throw error;
      } catch (error) {
        const feedback = document.querySelector('[data-auth-feedback]');
        if (feedback) {
          feedback.textContent = error.message || 'Google sign-in could not start. Please try again.';
          feedback.dataset.state = 'error';
          feedback.hidden = false;
        }
        button.disabled = false;
      }
    });
  });

  if (callbackPanel) {
    (async () => {
      const feedback = callbackPanel.querySelector('[data-auth-feedback]');
      try {
        const client = await getSupabaseClient();
        const { data, error } = await client.auth.getSession();
        if (error || !data.session) throw error || new Error('Google sign-in was not completed. Please try again.');
        syncSession(data.session);
        window.location.replace('/dashboard');
      } catch (error) {
        feedback.textContent = error.message || 'We could not verify your Google sign-in.';
        callbackPanel.querySelector('h1').textContent = 'Sign-in could not be completed.';
      }
    })();
  }

  if (forgotForm) {
    const feedback = forgotForm.querySelector('[data-auth-feedback]');
    const button = forgotForm.querySelector('[data-submit-button]');
    forgotForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = String(forgotForm.elements.email.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        feedback.textContent = 'Enter a valid email address.';
        feedback.dataset.state = 'error';
        feedback.hidden = false;
        return;
      }
      button.disabled = true;
      try {
        const client = await getSupabaseClient();
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: appBaseUrl + '/reset-password',
        });
        if (error) throw error;
        feedback.textContent = 'If an account exists for that email, a password-reset link has been sent. Check your inbox.';
        feedback.dataset.state = 'success';
        feedback.hidden = false;
        forgotForm.reset();
      } catch (_error) {
        feedback.textContent = 'We could not send the reset email. Please try again later.';
        feedback.dataset.state = 'error';
        feedback.hidden = false;
      } finally {
        button.disabled = false;
      }
    });
  }

  if (resetForm) {
    const feedback = resetForm.querySelector('[data-auth-feedback]');
    const button = resetForm.querySelector('[data-submit-button]');
    resetForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const password = String(resetForm.elements.password.value || '');
      const confirmation = String(resetForm.elements.confirmPassword.value || '');
      if (password.length < 8) {
        feedback.textContent = 'Your password must contain at least 8 characters.';
        feedback.dataset.state = 'error';
        feedback.hidden = false;
        return;
      }
      if (password !== confirmation) {
        feedback.textContent = 'The passwords do not match.';
        feedback.dataset.state = 'error';
        feedback.hidden = false;
        return;
      }
      button.disabled = true;
      try {
        const client = await getSupabaseClient();
        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError || !sessionData.session) {
          throw new Error('This reset link is invalid or has expired. Request a new one.');
        }
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        const { data: refreshed } = await client.auth.getSession();
        syncSession(refreshed.session || sessionData.session);
        feedback.textContent = 'Your password has been updated. Redirecting to your dashboard…';
        feedback.dataset.state = 'success';
        feedback.hidden = false;
        window.setTimeout(() => window.location.assign('/dashboard'), 900);
      } catch (error) {
        feedback.textContent = error.message || 'We could not update your password. Request a fresh reset link and try again.';
        feedback.dataset.state = 'error';
        feedback.hidden = false;
      } finally {
        button.disabled = false;
      }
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
    const target = form.querySelector('[data-field-error="' + field + '"]');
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
      const response = await fetch('/api/v1/auth/' + mode, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = payload.error?.message || 'We could not complete that request. Please try again.';
        if (Array.isArray(payload.error?.details)) {
          payload.error.details.forEach((item) => showFieldError(item.field, item.message));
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
