export const WEB_LOCALE_BOOT_SCRIPT = `(function(){try{
  var first=(location.pathname.split('/').filter(Boolean)[0]||'').toLowerCase();
  if(!/^[a-z]{2}(?:-[a-z0-9]{2,8})?$/.test(first)) return;
  var rtl={ar:1,he:1,iw:1,fa:1,ur:1,ps:1,sd:1,ug:1,yi:1,dv:1,ckb:1};
  var base=first.split('-')[0];
  var variant=first.split('-')[1];
  document.documentElement.lang=first;
  document.documentElement.dir=(variant==='arab'||variant==='nkoo'||rtl[base])?'rtl':'ltr';
}catch(e){}})();`;
