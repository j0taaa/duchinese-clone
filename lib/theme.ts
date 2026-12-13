export const THEME_STORAGE_KEY = "hanzilane-theme";

// Keep this string synchronous in the server layout. A client module reference can suspend <head> hydration.
export const themeInitScript = `(function(){try{var p=localStorage.getItem("${THEME_STORAGE_KEY}");var d=p==="dark"||((!p||p==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;
