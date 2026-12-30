"""Live release checks with no network, account, Git commands or real delays."""
from hashlib import sha256
from unittest import TestCase, main
from unittest.mock import patch, call
from urllib.error import HTTPError, URLError
import json
import release

home = release.site
other = "https://second.invalid/"
page = b"approved"
new = {"source": "new", "sha256": {"index.html": sha256(page).hexdigest()}}
old = {**new, "source": "old"}
missing = HTTPError(home, 404, "Not found", {}, None)


class LiveCheck(TestCase):
    def setUp(self):
        self.fetch = self.mock("fetch")
        self.sleep = self.mock("time.sleep")

    def mock(self, name):
        replacement = patch("release." + name)
        self.addCleanup(replacement.stop)
        return replacement.start()

    def fails(self, message, addresses=(home,), **kwargs):
        with self.assertRaisesRegex(SystemExit, message) as failure:
            release.confirm(addresses, **(kwargs or {"expected": new}))
        self.assertIn("may still arrive", str(failure.exception))
        self.assertIn("--live --all", str(failure.exception))

    def test_first_release(self):
        self.fetch.side_effect = [missing, missing, json.dumps(new), page]
        self.assertIsNone(release.served())
        release.confirm([home], expected=new)
        self.sleep.assert_called_once_with(2)

    def test_connection_errors(self):
        for reason in ("DNS failure", "certificate failure"):
            self.fetch.side_effect = URLError(reason)
            with self.assertRaisesRegex(URLError, reason):
                release.served()
            self.fails(reason)

    def test_stale(self):
        self.fetch.return_value = json.dumps(old)
        self.fails("Timed out.*expected new, found old")
        self.assertEqual(self.fetch.call_count, 30)

    def test_missing_version(self):
        self.fetch.side_effect = missing
        self.fails("Timed out.*no version.json")

    def test_wrong_list(self):
        self.fetch.return_value = json.dumps({**new, "sha256": {**new["sha256"], "extra": "hash"}})
        self.fails("different file list")

    def test_wrong_file(self):
        self.fetch.side_effect = [json.dumps(new), b"old"]
        self.fails("files differ: index.html")

    def test_no_address(self):
        self.fails("no published address", [])

    def test_wrong_homepage(self):
        self.fails("homepage in package.json", [other])

    def test_two_addresses(self):
        self.fetch.side_effect = [json.dumps(new), page] * 2
        release.confirm([other, home], expected=new)
        self.assertEqual(self.fetch.call_args_list, [
            call(path, address) for address in (other, home) for path in ("version.json", "index.html")])

    def test_retry(self):
        with patch.object(release.sys, "argv", ["release.py", "--live", "--all", "--staged", other]):
            self.mock("Path.read_text").return_value = json.dumps(new)
            self.fetch.side_effect = [json.dumps(new), page, json.dumps(new), b"wrong"]
            with self.assertRaisesRegex(SystemExit, "files differ: index.html.*\\n.*--staged " + other):
                release.main()

    def test_unchanged_rollback(self):
        self.fetch.return_value = json.dumps(new)
        self.fails("no change from new", previous=new)


if __name__ == "__main__":
    main()
