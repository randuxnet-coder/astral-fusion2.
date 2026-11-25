// Shared, idempotent HTML injection. Keep original offline and source artifacts unchanged.
export const marker='<script defer src="/astral-web-analytics.js" referrerpolicy="no-referrer" id="astral-web-analytics"></script>';
export function attachAnalytics(html){if(typeof html!=='string'||html.includes(marker)||!/<\/head>/i.test(html))return html;return html.replace(/<\/head>/i,marker+'$&');}
