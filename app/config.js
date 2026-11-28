// Apps Script Web App URL (Deploy › Manage deployments › Web app URL).
// Step 116: one PicGrades website for everyone. A client with their OWN copy (Install, in their own Google account) gets
// a line below: their domain → the web app link they sent after Install. Their photos and data stay in their Google;
// the screens come from here, so every update reaches everyone. A domain not listed uses PicGrades' own backend.
var PG_SITES = {
  // 'riya-arjun.picgrades.in': 'https://script.google.com/macros/s/…/exec',
};
window.PG_CONFIG = {
  apiUrl: PG_SITES[String(location.hostname || '').toLowerCase().replace(/^www\./, '')] ||
    'https://script.google.com/macros/s/AKfycbzWrKabG9hUZ0Tea2KL6gzO9ORv5UTZIdetJoVgswFXRl_hr8NmX1gYZyQshvJcxUfV/exec'
};
