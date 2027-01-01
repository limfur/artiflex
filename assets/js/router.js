export function parseHash(hash = window.location.hash) {
  const raw = String(hash || '').replace(/^#/, '');
  if (!raw || raw === '/') return { path: '/', query: {}, parts: [], hash: '#/' };
  if (/^(access_token|refresh_token|error|error_description|type)=|&(access_token|refresh_token|error_description)=/.test(raw)) {
    const params = new URLSearchParams(raw);
    if (params.get('type') === 'recovery') {
      return { path: '/profile', query: { mode: 'reset' }, parts: ['profile'], hash: '#/profile?mode=reset' };
    }
    return { path: '/profile', query: {}, parts: ['profile'], hash: '#/profile' };
  }
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const query = {};
  new URLSearchParams(queryPart).forEach((value, key) => {
    query[key] = value;
  });
  const parts = path.split('/').filter(Boolean);
  return { path, query, parts, hash: `#${raw}` };
}

export function navigate(to, options = {}) {
  const target = `#${to.startsWith('/') ? to : `/${to}`}`;
  if (options.replace) {
    window.history.replaceState(null, '', target);
    window.dispatchEvent(new Event('artiflex:navigate'));
    return;
  }
  if (window.location.hash === target) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.location.hash = target;
}

export function queryString(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value != null && value !== '') search.set(key, value);
  });
  const s = search.toString();
  return s ? `?${s}` : '';
}

export function startRouter(onRoute) {
  const positions = new Map();
  let lastHash = window.location.hash || '#/';
  let first = true;

  const handle = () => {
    const route = parseHash();
    if (!first && lastHash !== route.hash) {
      positions.set(lastHash, window.scrollY);
    }
    lastHash = route.hash;
    window.dispatchEvent(new CustomEvent('artiflex:route', { detail: route }));
    onRoute(route);
    if (first) {
      first = false;
      window.scrollTo(0, 0);
      return;
    }
    const saved = positions.get(route.hash);
    if (saved != null) {
      requestAnimationFrame(() => window.scrollTo(0, saved));
    } else {
      window.scrollTo(0, 0);
    }
  };

  window.addEventListener('hashchange', handle);
  window.addEventListener('artiflex:navigate', handle);
  handle();
}
