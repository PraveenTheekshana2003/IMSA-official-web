(() => {
  const cleanup = () => {
    const body = document.body;
    if (body) {
      body.classList.remove("page-leaving", "page-entering", "is-transitioning");
    }

    const overlay = document.getElementById("imsaTransition");
    if (overlay) {
      overlay.remove();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", cleanup, { once: true });
  } else {
    cleanup();
  }

  window.addEventListener("pageshow", cleanup);
})();