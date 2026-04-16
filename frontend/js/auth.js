/* ═══════════════════════════════════════════
   IRONFORGE GYM — Authentication Module
   ═══════════════════════════════════════════ */

// Save JWT and user data after login/signup
function saveAuth(token, user) {
  localStorage.setItem('ironforge_token', token);
  localStorage.setItem('ironforge_user', JSON.stringify(user));
}

// Get JWT for API calls
function getToken() {
  return localStorage.getItem('ironforge_token');
}

// Get stored user data
function getUser() {
  try {
    const data = localStorage.getItem('ironforge_user');
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

// Clear auth data
function logout() {
  localStorage.removeItem('ironforge_token');
  localStorage.removeItem('ironforge_user');
  window.location.href = '/auth/login.html';
}

// Route guard — call on every protected page load
function requireAuth(requiredRole = null) {
  const token = getToken();
  if (!token) {
    window.location.href = '/auth/login.html';
    return null;
  }

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));

    // Check expiration
    if (payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('ironforge_token');
      localStorage.removeItem('ironforge_user');
      window.location.href = '/auth/login.html';
      return null;
    }

    // Check role
    if (requiredRole && payload.role !== requiredRole) {
      window.location.href = '/auth/login.html';
      return null;
    }

    return payload;
  } catch {
    window.location.href = '/auth/login.html';
    return null;
  }
}

// Check if user is logged in (without redirect)
function isLoggedIn() {
  const token = getToken();
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}
