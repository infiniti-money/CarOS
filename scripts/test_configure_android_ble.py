import json
import tempfile
import unittest
from pathlib import Path

from configure_android_ble import patch


class ConfigureAndroidBleTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.cache = self.root / 'cache'
        self.package = self.cache / 'hosted/pub.dev/reactive_ble_mobile-5.4.2'
        self.gradle = self.package / 'android/build.gradle'
        self.gradle.parent.mkdir(parents=True)
        self.gradle.write_text('android {\n    compileSdkVersion 33\n    targetSdkVersion 33\n}\n')
        self.config = self.root / 'package_config.json'
        self.set_package(self.package)

    def set_package(self, path):
        self.config.write_text(json.dumps({'packages': [{'name': 'reactive_ble_mobile',
                                                       'rootUri': path.as_uri()}]}))

    def test_patches_only_compile_sdk_and_is_idempotent(self):
        self.assertIn('33', patch(self.config, self.cache))
        self.assertIn('compileSdkVersion 36\n    targetSdkVersion 33', self.gradle.read_text())
        self.assertEqual('already configured', patch(self.config, self.cache))

    def test_rejects_unexpected_sdk(self):
        self.gradle.write_text('compileSdkVersion 34\n')
        with self.assertRaisesRegex(ValueError, 'Unrecognized'):
            patch(self.config, self.cache)
        self.assertEqual('compileSdkVersion 34\n', self.gradle.read_text())

    def test_rejects_package_outside_cache(self):
        other = self.root / 'reactive_ble_mobile-5.4.2'
        other.mkdir()
        self.set_package(other)
        with self.assertRaisesRegex(ValueError, 'isolated PUB_CACHE'):
            patch(self.config, self.cache)

    def test_rejects_duplicate_declaration(self):
        before = 'compileSdkVersion 33\ncompileSdkVersion 33\n'
        self.gradle.write_text(before)
        with self.assertRaisesRegex(ValueError, 'Unrecognized'):
            patch(self.config, self.cache)
        self.assertEqual(before, self.gradle.read_text())
