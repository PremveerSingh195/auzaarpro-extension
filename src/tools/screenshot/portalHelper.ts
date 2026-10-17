/**
 * Helper to get the top-level mount point inside the Auzaar Pro Shadow DOM.
 * This guarantees modals and full-screen overlays have 100vw × 100vh unconstrained
 * positioning without getting clipped by sidebar panels or CSS transforms.
 */
export function getShadowRootMount(): HTMLElement {
  try {
    const root = document.querySelector('auzaar-pro-root') || document.querySelector('tool-box-root');
    const shadowMount =
      root?.shadowRoot?.getElementById('auzaar-pro-mount') ||
      root?.shadowRoot?.getElementById('tool-box-mount');
    if (shadowMount) {
      return shadowMount as HTMLElement;
    }
  } catch {
    // Fallback
  }
  return document.body;
}
