// Apps Script Web App URL (Deploy › Manage deployments › Web app URL).
// Step 116: one PicGrades website for everyone. A client with their OWN copy (Install, in their own Google account) gets
// a line below: their domain → the web app link they sent after Install. Their photos and data stay in their Google;
// the screens come from here, so every update reaches everyone. A domain not listed uses PicGrades' own backend.
var PG_SITES = {
  // 'riya-arjun.picgrades.in': 'https://script.google.com/macros/s/…/exec',
};
var PG_HOME_API = 'https://script.google.com/macros/s/AKfycbzWrKabG9hUZ0Tea2KL6gzO9ORv5UTZIdetJoVgswFXRl_hr8NmX1gYZyQshvJcxUfV/exec';

// A client's own address (riya-arjun.picgrades.in): Install told PicGrades its backend. The page asks once (a tiny
// script, before anything else loads) and remembers it; later visits use the saved link and quietly check it again.
(function () {
  var host = String(location.hostname || '').toLowerCase().replace(/^www\./, '');
  window.PG_CONFIG = { apiUrl: PG_SITES[host] || PG_HOME_API };
  var m = /^([a-z0-9-]{3,40})\.picgrades\.in$/.exec(host);
  if (!m || PG_SITES[host]) return;
  var a = m[1], saved = null;
  try { saved = localStorage.getItem('pg_site_' + a); } catch (e) {}
  if (saved) {
    window.PG_CONFIG.apiUrl = saved === 'home' ? PG_HOME_API : saved;   // 'home' = a wedding on PicGrades' own backend
    var s = document.createElement('script'); s.async = true; s.src = PG_HOME_API + '?action=site&a=' + encodeURIComponent(a); document.head.appendChild(s);   // refresh for next time
  } else {
    document.write('<script src="' + PG_HOME_API + '?action=site&a=' + encodeURIComponent(a) + '"><\/script>');
  }
})();
