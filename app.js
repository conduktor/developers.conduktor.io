const products = {
  console: {
    name: 'Console',
    description: 'Manage Kafka clusters, topics, and permissions.',
    introduction: 'To list your Kafka clusters, set BASE_URL to your Console URL and API_KEY to your API key, then run the example request.',
  },
  gateway: {
    name: 'Gateway',
    description: 'Configure virtual clusters, service accounts, and interceptors.',
    introduction: 'To list virtual clusters, set BASE_URL to your Gateway admin API URL and supply your admin credentials.',
  },
};

const params = new URLSearchParams(location.search);
const release = document.querySelector('#version');
const apiSwitch = document.querySelector('#gateway-api');
const statusLine = document.querySelector('#status');
const redoc = document.querySelector('#redoc');
const topbar = document.querySelector('.topbar');
const productButtons = document.querySelectorAll('[data-product]');
const apiButtons = document.querySelectorAll('[data-api]');

let product = params.get('product') === 'gateway' ? 'gateway' : 'console';
let gatewayApi = product === 'gateway' && params.get('gatewayApiVersion') === 'v1' ? 'v1' : 'v2';
const selected = {};
let manifest;

// Gateway stopped publishing its v1 API in 3.21.0.
function hasGatewayV1(version) {
  return version.localeCompare('3.21.0', 'en', { numeric: true }) < 0;
}

const redocOptions = {
  scrollYOffset: () => topbar.offsetHeight,
  hideDownloadButton: true,
  theme: {
    breakpoints: { small: '50rem', medium: '70rem', large: '100rem' },
    spacing: { unit: 5, sectionHorizontal: 36, sectionVertical: 30 },
    colors: {
      primary: { main: '#12675e' },
      text: { primary: '#243b3e', secondary: '#52676a' },
      http: { get: '#087862', post: '#206bab', put: '#a55800', delete: '#bb384a' },
    },
    typography: {
      fontFamily: 'Roobert, system-ui, sans-serif',
      fontSize: '16px',
      lineHeight: '1.6',
      fontWeightBold: 600,
      headings: { fontFamily: 'Roobert, system-ui, sans-serif', fontWeight: 500, lineHeight: '1.2' },
      code: { fontFamily: '"JetBrains Mono", monospace', fontSize: '13px', color: '#116058', backgroundColor: '#eff5f3' },
      links: { color: '#11675d', visited: '#11675d', hover: '#072024' },
    },
    sidebar: {
      width: '280px', backgroundColor: '#f7f9f8', textColor: '#324b4e',
      activeTextColor: '#072024', activeBgColor: '#e1f6ce',
    },
    rightPanel: { backgroundColor: '#072024', textColor: '#eff7f6', width: '43%' },
    codeBlock: { backgroundColor: '#0d2c30' },
  },
};

function copyOnClick(button, value) {
  const label = button.querySelector('span');
  const original = label.textContent;
  let timer;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      label.textContent = 'Copied!';
    } catch {
      label.textContent = 'Copy failed';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = original; }, 1800);
  };
}

function renderOverview(container, specUrl) {
  const info = container.querySelector('.api-info');
  const hero = document.querySelector('#overview').content.firstElementChild.cloneNode(true);
  const apiVersion = info.querySelector('h1 span')?.textContent.match(/v\d+/)?.[0];
  const legacy = product === 'gateway' && gatewayApi === 'v1';
  hero.classList.add(product);
  hero.querySelector('h1 span').textContent = products[product].name + ' API';
  hero.querySelector('small').textContent = apiVersion || '';
  hero.querySelector('p').textContent = legacy
    ? 'This API is deprecated and was removed in Gateway 3.21.0. Use v2 for new integrations.'
    : products[product].description;
  const download = hero.querySelector('a');
  download.href = new URL(specUrl, location.href).href;
  copyOnClick(hero.querySelector('button'), download.href);
  info.replaceChildren(hero);

  renderMenu(container);
  renderExample(container);
}

function renderMenu(container) {
  const search = container.querySelector('.search-input');
  search.placeholder = 'Search API…';
  search.setAttribute('aria-keyshortcuts', '/');

  // ReDoc's mobile navigation toggle is a clickable div.
  const toggle = container.querySelector('.menu-content + div');
  toggle.setAttribute('role', 'button');
  toggle.setAttribute('aria-label', 'Toggle API navigation');
  toggle.tabIndex = 0;
  toggle.onkeydown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggle.click();
      requestAnimationFrame(() => { if (search.offsetWidth) search.focus(); });
    }
  };

  // Keep the original group IDs for links while dropping the emoji in the menu.
  for (const group of container.querySelectorAll('[data-item-id^="group/"]')) {
    const name = group.querySelector('label span');
    const title = name.textContent.replace(/^[^\p{L}\d]+/u, '');
    name.textContent = title.startsWith('Conduktor') ? 'Getting started' : title;
    group.setAttribute('aria-label', name.textContent);
    name.title = name.textContent;
  }
}

function renderExample(container) {
  const intro = container.querySelector('[id="tag/Introduction"]');
  const auth = container.querySelector('[id="tag/Authentication"]');
  if (!intro || !auth) return;
  // Some older specs link to the other API without pinning the release.
  const legacy = intro.querySelector('a[href*="apiVersion=v1" i]');
  if (product === 'gateway' && legacy) {
    if (apiSwitch.hidden) {
      // 3.21.0 still advertised v1 after the spec was removed.
      legacy.href = 'https://docs.conduktor.io/guide/reference/removed-apis';
      legacy.textContent = 'Removed APIs';
      legacy.closest('p').replaceChildren('Gateway 3.21.0 removed the v1 API. See ', legacy, '.');
    } else {
      legacy.href = `?product=gateway&version=${release.value}&gatewayApiVersion=v1`;
    }
  }

  // Reuse the version's actual highlighted request, including legacy paths.
  const code = auth.querySelector('pre > code.language-shell');
  if (!code) return;
  const sample = document.querySelector('#example').content.firstElementChild.cloneNode(true);
  const pre = code.parentElement;
  const caption = pre.previousElementSibling;
  if (caption?.textContent.trim() === 'Example:') caption.remove();

  // Separate the placeholder host from the path so the command fits small screens.
  const url = [...code.querySelectorAll('.string')].find(token => token.textContent.startsWith('"https://your.'));
  if (url) {
    const host = new URL(url.textContent.slice(1, -1)).origin;
    const assignment = document.createElement('span');
    assignment.className = 'variable';
    assignment.textContent = 'BASE_URL';
    const value = url.cloneNode(false);
    value.textContent = '"' + host + '"';
    code.prepend(assignment, '=', value, '\n');
    url.textContent = url.textContent.replace(host, '$BASE_URL');
    const lead = intro.querySelector('.redoc-markdown p');
    if (lead?.textContent.includes("REST API 's aim")) {
      lead.textContent = products[product].introduction;
    }
  }

  for (const node of code.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    if (node.textContent === ' GET ') node.textContent = ' GET \\\n  ';
    if (node.textContent === ' ' && node.nextSibling?.textContent === '-H') node.textContent = ' \\\n  ';
    if (/^\n +$/.test(node.textContent)) node.textContent = '\n  ';
  }
  copyOnClick(sample.querySelector('button'), code.textContent.trim());
  sample.append(pre);
  intro.append(sample);
}

function showError(message) {
  statusLine.textContent = message + ' ';
  const retry = document.createElement('a');
  retry.href = location.href;
  retry.textContent = 'Retry';
  statusLine.append(retry);
  statusLine.hidden = false;
}

function render() {
  const version = selected[product];
  const gateway = product === 'gateway';
  const hash = location.hash;
  apiSwitch.hidden = !gateway || !hasGatewayV1(version);
  if (gateway && apiSwitch.hidden) gatewayApi = 'v2';
  for (const button of productButtons) button.setAttribute('aria-pressed', button.dataset.product === product);
  for (const button of apiButtons) button.setAttribute('aria-pressed', button.dataset.api === gatewayApi);

  params.set('product', product);
  params.set('version', version);
  if (gateway) params.set('gatewayApiVersion', gatewayApi);
  else params.delete('gatewayApiVersion');
  history.replaceState(null, '', `?${params}${hash}`);
  document.title = `Conduktor ${products[product].name} ${version} — API Reference`;
  const suffix = gateway ? '-' + gatewayApi : '';
  const specUrl = `./openapi/${product}/${product}-${version}${suffix}.yaml`;

  statusLine.textContent = 'Loading API reference…';
  statusLine.hidden = false;
  const container = document.createElement('div');
  if (redoc.firstChild) {
    // Clear ReDoc's pending search highlights before mounting the next spec.
    redoc.querySelector('[role="search"] > i')?.click();
    Redoc.destroy(redoc.firstChild);
  }
  redoc.replaceChildren(container);
  Redoc.init(specUrl, redocOptions, container, error => {
    if (!container.isConnected) return;
    if (error) {
      showError('Could not load this API specification.');
      return;
    }
    renderOverview(container, specUrl);
    statusLine.hidden = true;
    // Match ReDoc's one-pixel offset. Fractional positions below the header
    // can otherwise mark the previous operation as active and rewrite the hash.
    let anchor = hash.slice(1);
    try { anchor = decodeURIComponent(anchor); } catch { /* Keep malformed anchors literal. */ }
    const target = document.getElementById(anchor);
    if (target) window.scrollBy(0, Math.ceil(target.getBoundingClientRect().top) - topbar.offsetHeight + 1);
    window.va?.('track', 'Product Documentation Viewed', {
      product, version, ...(gateway && { gatewayApiVersion: gatewayApi }),
    });
  });
}

function selectProduct(key) {
  if (product !== key) {
    history.replaceState(null, '', location.pathname + location.search);
    product = key;
    window.scrollTo(0, 0);
  }
  release.replaceChildren(...manifest[product].map(version => new Option(version, version)));
  release.value = selected[product];
  release.disabled = false;
  render();
}

async function start() {
  if (!window.Redoc) return showError('Could not load the API viewer.');
  try {
    const response = await fetch('./openapi/manifest.json');
    if (!response.ok) throw new Error(response.status);
    manifest = await response.json();
    const version = params.get('version');
    for (const key of Object.keys(products)) {
      const versions = manifest[key];
      if (!Array.isArray(versions) || !versions.length) throw new Error('Missing releases');
      versions.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
      selected[key] = key === product && versions.includes(version) ? version : versions[0];
    }
    // Unpinned v1 links in the migration guide should open the last v1 release.
    if (gatewayApi === 'v1' && !version) {
      selected.gateway = manifest.gateway.find(hasGatewayV1) || selected.gateway;
    }
  } catch {
    return showError('Could not load the list of releases.');
  }

  for (const button of productButtons) {
    button.onclick = () => {
      if (product !== button.dataset.product) selectProduct(button.dataset.product);
    };
  }
  for (const button of apiButtons) {
    button.onclick = () => {
      if (gatewayApi === button.dataset.api) return;
      gatewayApi = button.dataset.api;
      render();
    };
  }
  release.onchange = () => {
    selected[product] = release.value;
    render();
  };
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.metaKey || event.altKey || event.ctrlKey ||
        event.target.matches('input, textarea, select, [contenteditable]')) return;
    const input = redoc.querySelector('.search-input');
    if (input?.offsetWidth) {
      event.preventDefault();
      input.focus();
    }
  });
  selectProduct(product);
}

// Keep development traffic out of production analytics.
if (location.hostname === 'developers.conduktor.io') {
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', 'G-F508MVXD3Z');
  window.va = (...args) => (window.vaq ||= []).push(args);
  for (const url of ['https://www.googletagmanager.com/gtag/js?id=G-F508MVXD3Z', '/_vercel/insights/script.js']) {
    const script = document.createElement('script');
    script.src = url;
    document.head.append(script);
  }
}

start();
