/**
 * styles.ts - CSS del panel como string.
 */
export const STYLE = `
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;background:#0e0f12;color:#e6e6ea;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:1000px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:32px 0 10px;color:#b9bcc6;text-transform:uppercase;letter-spacing:.06em}
a{color:#e0a3b0}.muted{color:#8b8f9c;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.card{background:#16181d;border:1px solid #23262e;border-radius:10px;padding:14px}
.card b{display:block;font-size:24px}
table{width:100%;border-collapse:collapse;background:#16181d;border:1px solid #23262e;border-radius:10px;overflow:hidden}
th,td{text-align:left;padding:8px 12px;border-bottom:1px solid #23262e;vertical-align:top;font-size:14px}
th{color:#8b8f9c;font-weight:600;font-size:12px;text-transform:uppercase}tr:last-child td{border-bottom:0}
code,pre,input,textarea{font:13px ui-monospace,Menlo,Consolas,monospace}
pre{margin:0;white-space:pre-wrap;word-break:break-all;max-width:520px}
input,textarea{width:100%;background:#0e0f12;color:#e6e6ea;border:1px solid #2c303a;border-radius:8px;padding:8px}
button{background:#7a2e3f;color:#fff;border:0;border-radius:8px;padding:8px 14px;cursor:pointer;font:inherit}
button.danger{background:#5b1f1f}form{margin:0}.row{display:flex;gap:10px;flex-wrap:wrap;align-items:end}.row>*{flex:1 1 200px}
.warn{background:#2a2113;border:1px solid #5a4620;border-radius:10px;padding:12px}.key{background:#10261a;border:1px solid #1f5a3a;border-radius:10px;padding:14px}
nav{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}svg{display:block;width:100%;height:auto}`;
