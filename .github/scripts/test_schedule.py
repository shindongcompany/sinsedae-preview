import unittest
from datetime import datetime
from unittest.mock import patch

import blog
import refresh_blog as job


def at(day, hour, minute=0, second=0):
    return datetime(2026, 12, day, hour, minute, second, tzinfo=blog.KST)


class Schedule(unittest.TestCase):
    def setUp(self):
        self.last = None
        self.pushes = []
        self.changed = True

    def run_at(self, start, end=None, failure=None, push_time=None):
        def git(*args):
            if args[0] == 'log':
                return str(int(self.last.timestamp())) if self.last else ''
            if args[0] == 'diff':
                return 'blog-data.js' if self.changed else ''
            if args[0] == 'push':
                self.last = end or start
                self.pushes.append(self.last)
        with patch.object(job, 'git', git), patch.object(job, 'now') as clock,                 patch.object(blog, 'collect', side_effect=failure) as collect:
            clock.side_effect = [start, end or start, push_time or end or start]
            job.update()
            return collect.called

    def test_actual_runs(self):
        published = at(23, 11, 19, 23)
        for start in (at(23, 0, 51, 26), at(23, 6, 26, 29), at(23, 11, 16, 42),
                      at(23, 17, 51, 13), at(24, 2, 54, 58)):
            self.changed = start >= published
            self.run_at(start)
        self.assertEqual(self.pushes, [at(23, 17, 51, 13)])

    def test_delayed_duplicate_and_midnight(self):
        self.run_at(at(23, 23, 59), at(24, 0, 1))
        for start in (at(24, 0, 1), at(24, 23, 59), at(25, 0)):
            self.assertFalse(self.run_at(start))
        self.run_at(at(25, 0, 1))
        self.assertEqual(self.pushes, [at(24, 0, 1), at(25, 0, 1)])

    def test_blackout_and_missing_slots(self):
        self.run_at(at(24, 1, 59), at(24, 2))
        for hour in (2, 3, 4):
            self.assertFalse(self.run_at(at(24, hour, 59)))
        self.run_at(at(24, 5))
        self.run_at(at(25, 11))
        self.assertEqual(self.pushes, [at(24, 5), at(25, 11)])

    def test_blackout_before_push(self):
        self.run_at(at(24, 1, 59, 58), at(24, 1, 59, 59), push_time=at(24, 2))
        self.assertEqual(self.pushes, [])
        self.run_at(at(24, 5))
        self.assertEqual(self.pushes, [at(24, 5)])

    def test_failed_then_unchanged_then_new(self):
        with self.assertRaises(OSError):
            self.run_at(at(24, 9), failure=OSError())
        self.changed = False
        self.run_at(at(24, 12))
        self.changed = True
        self.run_at(at(24, 16))
        self.assertEqual(self.pushes, [at(24, 16)])

    def test_invalid_feed_keeps_snapshot(self):
        with patch.object(blog.DATA.__class__, 'write_bytes') as write:
            with self.assertRaises(ValueError):
                blog.refresh(b'<rss><channel/></rss>')
            write.assert_not_called()
