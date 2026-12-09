#!/usr/bin/env python3
# Tests for scripts/pmos-drift's comparison, with fixed snapshots (no network). Run by scripts/check:
#   python3 scripts/pmos-drift.test.py
import importlib.machinery
import importlib.util
import os
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
loader = importlib.machinery.SourceFileLoader("pmos_drift", os.path.join(HERE, "pmos-drift"))
spec = importlib.util.spec_from_loader("pmos_drift", loader)
pmos_drift = importlib.util.module_from_spec(spec)
loader.exec_module(pmos_drift)

BEFORE = """\
[postmarketos-base-openrc]
pkgver=62
pkgrel=0
depends=openrc openssh-server-common-openrc
files=etc/init.d/tmpfs etc/init.d/swapfile
services=logbookd:boot sshd:default
"""


class CompareTest(unittest.TestCase):
    def test_no_drift(self):
        self.assertEqual(pmos_drift.compare(pmos_drift.parse(BEFORE), pmos_drift.parse(BEFORE)), [])

    def test_reports_each_kind_of_change(self):
        after = """\
[postmarketos-base-openrc]
pkgver=63
pkgrel=1
depends=openrc logbookd
files=etc/init.d/tmpfs etc/init.d/syslog
services=logbookd:boot klogd:boot
"""
        changes = pmos_drift.compare(pmos_drift.parse(BEFORE), pmos_drift.parse(after))
        self.assertIn("postmarketos-base-openrc: pkgrel 0 -> 1", changes)
        self.assertIn(
            "postmarketos-base-openrc: depends added: logbookd", changes)
        self.assertIn(
            "postmarketos-base-openrc: depends removed: openssh-server-common-openrc", changes)
        self.assertIn(
            "postmarketos-base-openrc: files added: etc/init.d/syslog", changes)
        self.assertIn(
            "postmarketos-base-openrc: files removed: etc/init.d/swapfile", changes)
        self.assertIn(
            "postmarketos-base-openrc: services added: klogd:boot", changes)
        self.assertIn(
            "postmarketos-base-openrc: services removed: sshd:default", changes)

    def test_reports_packages_appearing_and_going(self):
        new = BEFORE.replace("[postmarketos-base-openrc]", "[postmarketos-base-ui-openrc]")
        changes = pmos_drift.compare(pmos_drift.parse(BEFORE), pmos_drift.parse(new))
        self.assertIn("postmarketos-base-openrc: package gone", changes)
        self.assertIn("postmarketos-base-ui-openrc: new package", changes)

    def test_parse_ignores_comments_and_blank_lines(self):
        self.assertEqual(
            pmos_drift.parse("# a comment\n\n" + BEFORE),
            pmos_drift.parse(BEFORE))

    def test_expand_keeps_the_main_name_for_subpackages(self):
        self.assertEqual(
            pmos_drift.expand("$pkgname-wifi $subpkgname", "main", "main-wifi"),
            "main-wifi main-wifi")


if __name__ == "__main__":
    unittest.main()
