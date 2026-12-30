export const THEME_KEY = 'theme';

/**
 * Runs in <head> before anything is painted: the visitor's choice, or else the device's setting.
 * Also marks later loads of the same visit, which skip the launch screen.
 */
export const THEME_SCRIPT = `(()=>{let t;try{t=localStorage.getItem('${THEME_KEY}')}catch{}if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';const d=document.documentElement.dataset;d.theme=t;try{if(sessionStorage.getItem('opened'))d.opened='';sessionStorage.setItem('opened','1')}catch{}})()`;
