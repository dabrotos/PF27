async function recoverConnection() {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => r.unregister())));
    }
  } catch {
    // ignore
  }
  window.location.replace('/');
}

document.getElementById('retry-btn')?.addEventListener('click', recoverConnection);
