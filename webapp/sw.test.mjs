import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
const scope = 'https://example.test/CarOS/';
function fixture({ offline = false, cached = true } = {}) {
  const handlers = new Map();
  const cacheReads = [];
  const fetches = [];
  const entries = new Map(cached ? [
    [scope, '<html>Trang chủ</html>'],
    [scope + 'index.html', '<html>Trang chính</html>'],
    [scope + 'app.js?v=13', 'static asset'],
  ] : []);
  runInNewContext(source, {
    URL,
    self: {
      registration: { scope },
      addEventListener: (name, callback) => handlers.set(name, callback),
    },
    caches: {
      open: async () => ({
        match: async value => {
          const url = typeof value === 'string' ? value : value.url;
          cacheReads.push(url);
          return entries.get(url);
        },
      }),
    },
    fetch: async request => {
      fetches.push(request.url);
      if (offline) throw new TypeError('Giả lập mất mạng');
      return 'online ' + request.url;
    },
  });
  function dispatch(url, { mode = 'navigate', method = 'GET' } = {}) {
    let response;
    handlers.get('fetch')({
      request: { url, mode, method },
      respondWith: value => { response = value; },
    });
    return response;
  }
  return { dispatch, cacheReads, fetches };
}

test('Mở URL cài đặt có tham số khi ngoại tuyến dưới đường dẫn GitHub Pages', async () => {
  const { dispatch, cacheReads } = fixture({ offline: true });
  assert.equal(await dispatch(scope + '?entry=installed'), '<html>Trang chủ</html>');
  assert.equal(await dispatch(scope + 'index.html?entry=installed'), '<html>Trang chính</html>');
  assert.deepEqual(cacheReads, [scope, scope + 'index.html']);
});

test('Giữ nguyên URL khi trực tuyến, không đọc hoặc ghi cache theo tham số', async () => {
  const { dispatch, fetches, cacheReads } = fixture();
  const url = scope + '?entry=installed';
  assert.equal(await dispatch(url), 'online ' + url);
  assert.deepEqual(fetches, [url]);
  assert.deepEqual(cacheReads, []);
});

test('Không nhận POST, tài nguyên có tham số lạ, hoặc điều hướng ngoài shell', () => {
  const { dispatch } = fixture({ offline: true });
  assert.equal(dispatch(scope + '?entry=installed', { method: 'POST' }), undefined);
  assert.equal(dispatch(scope + '?entry=installed', { mode: 'cors' }), undefined);
  assert.equal(dispatch(scope + 'app.js?other=version', { mode: 'cors' }), undefined);
  assert.equal(dispatch(scope + 'api?entry=installed'), undefined);
  assert.equal(dispatch('https://example.test/Other/?entry=installed'), undefined);
  assert.equal(dispatch('https://other.test/CarOS/?entry=installed'), undefined);
});

test('Bản app JS đúng phiên bản vẫn dùng cache đã có', async () => {
  const { dispatch, fetches } = fixture({ offline: true });
  assert.equal(await dispatch(scope + 'app.js?v=13', { mode: 'cors' }), 'static asset');
  assert.deepEqual(fetches, []);
});

test('Không giả tạo phản hồi thành công nếu chưa có cache ngoại tuyến', async () => {
  const { dispatch } = fixture({ offline: true, cached: false });
  await assert.rejects(dispatch(scope + '?entry=installed'), /Giả lập mất mạng/);
});
