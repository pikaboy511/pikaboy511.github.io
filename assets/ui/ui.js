/*
  taste-skill ui.js - loops, pause buttons and UI fragment handling.
  Loaded only when the page has UI fragments; skipped if already linked.
*/
const HERE = new URL('ui.js', import.meta.url).href;

function pauseButton(host, position = 'br') {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cx-pause cx-pause--' + position;
  btn.setAttribute('aria-label', 'Pause animation');
  btn.innerHTML = '<span class="cx-pause__on">||</span><span class="cx-pause__off">▶</span>';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 10 10');
  svg.setAttribute('fill', 'currentColor');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M2 2l3 3-3 3z');
  svg.appendChild(path);
  btn.querySelector('.cx-pause__on').appendChild(svg.cloneNode(true));
  btn.querySelector('.cx-pause__off').appendChild(svg.cloneNode(true));
  host.appendChild(btn);
  let paused = false;
  btn.addEventListener('click', () => {
    paused = !paused;
    host.classList.toggle('cx-paused', paused);
    btn.classList.toggle('is-paused', paused);
    btn.setAttribute('aria-pressed', String(paused));
  });
  return btn;
}

function mountLoops() {
  document.querySelectorAll('[data-ui-loop]').forEach(host => {
    if (host.dataset.uiMounted) return;
    host.dataset.uiMounted = '1';
    pauseButton(host);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountLoops);
} else {
  mountLoops();
}

export default { pauseButton, mountLoops };
