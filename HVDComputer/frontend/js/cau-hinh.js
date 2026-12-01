window.HVD_CONFIG = {
  apiBase: document.body?.dataset.api ||
    (["localhost","127.0.0.1"].includes(location.hostname) ? "http://127.0.0.1:8787" : location.origin)
};
