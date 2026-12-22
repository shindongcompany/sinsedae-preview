import json
import unittest
from pathlib import Path
from unittest.mock import patch

import blog
import pages


def build(status, number=1, sha='main'):
    return dict(status=status, url=str(number), commit=sha)


class Regression(unittest.TestCase):
    def test_service(self):
        cases = json.loads(Path(__file__).with_name('services.json').read_text(encoding='utf8'))
        self.assertEqual(len(cases), 18)
        cases.update({'양주 처마물받이 업체': '빗물받이', '루버징크로 외벽을 덮을 때': '징크',
                      '징크와 칼라강판 비교': '', '옥상방수와 물받이': '', '현장 소식': ''})
        for title, expected in cases.items():
            self.assertEqual(blog.classify(title), expected, title)

    def simulate(self, history, posts, expected=None, hours=(1, 1)):
        def api(path, method='GET'):
            if method == 'POST':
                posts.append(path)
                if expected == 'reject':
                    raise OSError('request failed')
            elif path.startswith('git/'):
                return {'object': {'sha': 'main'}}
            else:
                return next(history)
        with patch.object(pages, 'api', api), patch.object(pages.time, 'sleep'), patch.object(pages, 'datetime') as clock:
            from datetime import datetime
            clock.now.side_effect = [datetime(2026, 12, 22, h, 59) for h in hours]
            if expected:
                with self.assertRaises(OSError if expected == 'reject' else RuntimeError):
                    pages.reconcile()
            else:
                pages.reconcile()

    def test_recovery(self):
        old = build('built', 0, 'old')
        posts = []
        self.simulate(iter([[old]]), posts, 'reject')
        self.simulate(iter([[old], [build('building'), old], [build('errored'), old]]), posts, 'failed')
        self.simulate(iter([[build('errored'), old], [build('built', 2), old]]), posts)
        self.assertEqual(posts, ['pages/builds'] * 3)

    def test_no_duplicate(self):
        posts = []
        self.simulate(iter([[build('queued')], [build('building')], [build('built')]]), posts)
        self.simulate(iter([[build('built')]]), posts)
        self.simulate(iter([[build('building')], [build('errored')]]), posts, 'failed')
        self.assertEqual(posts, [])

    def test_blackout(self):
        for hour in (1, 2, 3, 4, 5):
            for start in (1, hour):
                posts = []
                self.simulate(iter([[], [build('built')]]), posts, hours=(start, hour))
                self.assertEqual(len(posts), int(hour in (1, 5)))


if __name__ == '__main__':
    unittest.main()
