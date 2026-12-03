// functions/_middleware.js
export async function onRequest(context) {
  const { request, next } = context;
  const ua = (request.headers.get('user-agent') || '').toLowerCase();
  const asn = request.cf?.asn;

  // [MUDANÇA 1] Bot WhatsApp de verdade = UA CURTO começando com "WhatsApp/".
  // Navegador in-app do WhatsApp = "Mozilla/5.0 ... WhatsApp/2.x" → NÃO casa.
  // Demais bots da Meta permanecem idênticos ao original.
  const isMetaBotUA =
    /facebookexternalhit|meta-externalagent|meta-externalfetcher|meta-webindexer/i.test(ua) ||
    /^whatsapp\//i.test(ua);

  // [MUDANÇA 2] Navegador real sempre envia Sec-CH-UA ou Sec-Fetch-Mode: navigate.
  // Bots de preview da Meta não enviam. Se um humano cair na ASN 32934 por
  // acidente de rota/VPN, este escape garante que ele NUNCA receba o HTML OG.
  const looksLikeRealBrowser =
    request.headers.has('sec-ch-ua') ||
    request.headers.get('sec-fetch-mode') === 'navigate';

  // Bloqueia SOMENTE se: ASN da Meta E UA de bot E NÃO parecer navegador real.
  // Cada condição adicional só RESTRINGE — nunca amplia o bloqueio.
  if (asn === 32934 && isMetaBotUA && !looksLikeRealBrowser) {
    return new Response(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta property="og:type" content="website">
    <meta property="og:title" content="Raiane Leite">
    <meta property="og:description" content="Meus links oficiais ✨">
    <meta property="og:image" content="/og-safe.jpg">
    <meta property="og:url" content="https://raianeleite.com/">
</head>
<body></body>
</html>`, {
      status: 200,
      headers: { 'Content-Type': 'text/html' }
    });
  }

  // Todo o resto continua exatamente como antes: passa para o site real.
  return next();
}
