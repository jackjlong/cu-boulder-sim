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

    def test_new_address_comes_up(self):
        self.fetch.side_effect = [URLError("DNS failure"), URLError("certificate failure"), json.dumps(new), page]
        release.confirm([home], expected=new)
        self.assertEqual(self.sleep.call_count, 2)

    def publish(self):
        self.mock("stage").return_value = new
        self.mock("command")
        self.mock("subprocess.run").return_value.returncode = 0
        deploy = self.mock("cloudflare")
        deploy.return_value = [home]
        return deploy

    def test_first_release_to_a_new_address(self):
        deploy = self.publish()
        self.fetch.side_effect = [URLError("DNS failure"), json.dumps(new), page]
        release.publish(True)
        deploy.assert_called_once()

    def test_server_error_stops_before_publishing(self):
        deploy = self.publish()
        self.fetch.side_effect = HTTPError(home, 500, "Server error", {}, None)
        with self.assertRaisesRegex(HTTPError, "500"):
            release.publish(True)
        deploy.assert_not_called()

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

    @patch.object(release, "site", "https://game.example/")
    def test_custom_domain_labels_are_not_part_of_the_address(self):
        addresses = release.deployment_addresses([{"type": "deploy", "targets": [
            "game.example (custom domain)",
            "play.example (custom domain - zone name: play.example) [production: enabled, previews: disabled]",
            "test.example (custom domain - zone id: 123abc) [previews: disabled]",
            "https://sim.test.workers.dev",
        ]}])
        self.fetch.side_effect = [json.dumps(new), page] * 4
        release.confirm(addresses, expected=new)
        sites = ("https://game.example/", "https://play.example/", "https://test.example/", "https://sim.test.workers.dev/")
        self.assertEqual(self.fetch.call_args_list, [
            call(path, address) for address in sites for path in ("version.json", "index.html")])

    def test_disabled_custom_domain_does_not_count_as_published(self):
        target = "game.example (custom domain) [production: disabled, previews: enabled]"
        addresses = release.deployment_addresses([{"type": "deploy", "targets": [target]}])
        self.fails("no published address", addresses)
        self.fetch.assert_not_called()

    @patch.object(release, "site", "https://game.example/")
    def test_wrong_custom_domain_is_rejected(self):
        target = "wrong.example (custom domain - zone name: game.example)"
        self.fails("homepage in package.json", release.deployment_addresses([{"type": "deploy", "targets": [target]}]))
        self.fetch.assert_not_called()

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
