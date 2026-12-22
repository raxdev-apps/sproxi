// RXDEV1 na telefonu: robotek ne prekriva igre, odpre se iz menija "Več".
// Okno pomočnika in denarnica delujeta enako; skrije se samo plavajoči robotek oziroma gumb.
const PHONE_CSS =
  '@media (max-width:639px){.rx-anchor,.rx-anchor *,.rxl-wrap,.rxl-wrap *{visibility:hidden!important;pointer-events:none!important}}';

function tuck(el: Element | null): void {
  const root = el?.shadowRoot;
  if (!root || root.querySelector('[data-sproxi]')) return;
  const style = document.createElement('style');
  style.setAttribute('data-sproxi', '1');
  style.textContent = PHONE_CSS;
  root.appendChild(style);
}

export function tuckAssistantOnPhone(): () => void {
  const run = () => {
    tuck(document.getElementById('raxdev-pocket-os-host'));
    tuck(document.getElementById('raxdev-pocket-os-loader'));
  };
  run();
  const mo = new MutationObserver(run);
  mo.observe(document.body, { childList: true });
  return () => mo.disconnect();
}

export function openAssistant(): void {
  const os = (window as unknown as { RAXDEV_POCKET_OS?: { open?: (tab: string) => void } }).RAXDEV_POCKET_OS;
  os?.open?.('chat');
}
