(function () {
  function getTimeBasedTheme() {
    var hour = new Date().getHours();
    return hour >= 6 && hour < 18 ? 'light' : 'dark';
  }
  try {
    var isManual = localStorage.getItem('placefest_theme_manual') === '1';
    var saved = localStorage.getItem('placefest_theme');
    var theme = isManual && (saved === 'light' || saved === 'dark') ? saved : getTimeBasedTheme();
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#1C1F24' : '#E2E5E9');
    }
  } catch (e) {
    var fallbackTheme = getTimeBasedTheme();
    if (fallbackTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }
})();
