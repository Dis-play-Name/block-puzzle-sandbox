(() => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let korea = /^(Asia\/Seoul|ROK)$/.test(zone);
  try {
    korea ||= /^KR/.test(localStorage.getItem('hg-country') || '');
  } catch {}
  if (korea) window.HG_MILD = true;
})();
