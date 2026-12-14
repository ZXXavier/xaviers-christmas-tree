// Some audio clients probe the first two bytes before requesting the rest.
// Serve single byte ranges even when Pages' static asset server sends a full 200.
export async function onRequest({ request, env }) {
  const headers = new Headers(request.headers);
  const range = headers.get('Range');
  headers.delete('Range');
  const asset = await env.ASSETS.fetch(new Request(request, { headers }));
  if (asset.status !== 200 || !asset.headers.get('Content-Type')?.startsWith('audio/')) return asset;

  const output = new Headers(asset.headers);
  output.set('Accept-Ranges', 'bytes');
  const full = () => new Response(asset.body, { status: 200, headers: output });
  if (request.method !== 'GET' || !range) return full();
  const validator = headers.get('If-Range');
  if (validator && validator !== output.get('ETag') && validator !== output.get('Last-Modified')) return full();

  const parts = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (!parts || !(parts[1] || parts[2])) return full();
  let bytes;
  let size = Number(output.get('Content-Length'));
  if (!size) {
    bytes = await asset.arrayBuffer();
    size = bytes.byteLength;
  }
  const start = parts[1] ? Number(parts[1]) : Math.max(0, size - Number(parts[2]));
  const end = parts[1] && parts[2] ? Math.min(size - 1, Number(parts[2])) : size - 1;
  if (start > end || start >= size) {
    if (!bytes) await asset.body.cancel();
    return new Response(null, { status: 416, headers: {
      'Content-Range': 'bytes */' + size, 'Accept-Ranges': 'bytes'
    }});
  }

  output.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  output.set('Content-Length', String(end - start + 1));
  // Stream the common bytes=0- case. The largest file is under 5 MB.
  if (!bytes && start === 0 && end === size - 1) {
    return new Response(asset.body, { status: 206, headers: output });
  }
  bytes ??= await asset.arrayBuffer();
  return new Response(new Uint8Array(bytes, start, end - start + 1), {status: 206, headers: output});
}
