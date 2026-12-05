import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse

PLUGIN = 'reactive_ble_mobile'
PINNED_VERSION = '5.4.2'
SDK = '36'
DECLARATION = re.compile(r'(?m)^([ \t]*compileSdkVersion[ \t]+)(\d+)([ \t]*)$')


def patch(config: Path, cache: Path) -> str:
    entries = [entry for entry in json.loads(config.read_text(encoding='utf-8'))['packages']
               if entry['name'] == PLUGIN]
    if len(entries) != 1:
        raise ValueError(f'Expected exactly one resolved {PLUGIN} package')
    uri = urlparse(entries[0]['rootUri'])
    if uri.scheme != 'file' or uri.netloc or uri.query or uri.fragment:
        raise ValueError('Expected a local file URI for the hosted BLE plugin')
    package = Path(unquote(uri.path)).resolve(strict=True)
    cache = cache.resolve(strict=True)
    if not package.is_relative_to(cache) or package.name != f'{PLUGIN}-{PINNED_VERSION}':
        raise ValueError(f'Expected {PLUGIN} {PINNED_VERSION} inside the isolated PUB_CACHE')
    gradle = (package / 'android/build.gradle').resolve(strict=True)
    if not gradle.is_relative_to(package):
        raise ValueError('Refusing to modify a Gradle file outside the resolved package')
    before = gradle.read_text(encoding='utf-8')
    matches = list(DECLARATION.finditer(before))
    if len(matches) != 1 or matches[0][2] not in ('33', SDK):
        raise ValueError('Unrecognized BLE compileSdk declaration; review the pinned package')
    if matches[0][2] == SDK:
        return 'already configured'
    start, end = matches[0].span(2)
    gradle.write_text(before[:start] + SDK + before[end:], encoding='utf-8')
    return 'compileSdk 33 → 36 (isolated CI cache only)'


if __name__ == '__main__':
    try:
        configured_cache = os.environ.get('PUB_CACHE')
        if not configured_cache:
            raise ValueError('Set PUB_CACHE to an isolated CI cache first')
        print(f'{PLUGIN}: {patch(Path(".dart_tool/package_config.json"), Path(configured_cache))}')
    except (OSError, ValueError, KeyError) as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(1)
