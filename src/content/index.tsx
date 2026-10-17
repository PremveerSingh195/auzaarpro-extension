import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import styles from './styles.css?inline';

function initToolBox() {
  const existingRoot = document.querySelector('tool-box-root, auzaar-pro-root');
  if (existingRoot) return;

  // 1. Create custom root element
  const hostElement = document.createElement('tool-box-root');
  hostElement.style.position = 'static';
  hostElement.style.zIndex = '2147483640';

  // 2. Attach Shadow DOM for complete CSS/DOM style isolation
  const shadowRoot = hostElement.attachShadow({ mode: 'open' });

  // 3. Inject encapsulated CSS into Shadow DOM
  const styleElement = document.createElement('style');
  styleElement.textContent = styles;
  shadowRoot.appendChild(styleElement);

  // 4. Create mount point inside shadow root
  const mountPoint = document.createElement('div');
  mountPoint.id = 'tool-box-mount';
  shadowRoot.appendChild(mountPoint);

  // 5. Append host element to document body/html
  (document.body || document.documentElement).appendChild(hostElement);

  // 6. Mount React root
  const root = createRoot(mountPoint);
  root.render(<App />);

  console.log('[Tool-Box] Shell mounted successfully in Shadow DOM.');
}

// Initialize on idle or when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initToolBox);
} else {
  initToolBox();
}
