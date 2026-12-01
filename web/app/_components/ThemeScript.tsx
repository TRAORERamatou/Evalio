import { THEME_STORAGE_KEY } from "@/lib/theme";

/** Script inline anti-flash : applique le thème avant le premier rendu. */
export function ThemeScript() {
  const code = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var s=localStorage.getItem(k);var p=(s==="light"||s==="dark"||s==="system")?s:"system";var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.dataset.themePreference=p;}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
