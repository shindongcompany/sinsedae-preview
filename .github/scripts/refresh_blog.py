"""Run from a fresh checkout of main inside the serialized naver-blog job."""
import subprocess
from datetime import datetime, timedelta

import blog

BOT = '41898282+github-actions[bot]@users.noreply.github.com'


def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()


def now():
    return datetime.now(blog.KST)


def allowed(moment):
    return moment.hour not in (2, 3, 4)


def update():
    start = now()
    if not allowed(start):
        print('Skipping during KST blackout')
        return

    # Only a commit on main counts. Failed pushes, empty feeds and unchanged
    # snapshots must leave the next attempt eligible, even across midnight.
    last = git('log', '-1', '--format=%ct', '--fixed-strings', '--committer=' + BOT,
               '--', 'blog-data.js')
    if last:
        due = datetime.fromtimestamp(int(last), blog.KST) + timedelta(days=1)
        if start < due:
            print('Next snapshot eligible at', due)
            return

    blog.collect()
    paths = ['sitemap.xml', 'blog-data.js', 'blog/index.html', 'cases/index.html',
             'index.html', 'service/index.html']
    if blog.ARCHIVE.is_dir():
        paths.append('blog/archive')
    git('add', '--', *paths)
    if not git('diff', '--cached', '--name-only'):
        print('Snapshot unchanged')
        return
    if not allowed(now()):
        return
    git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=' + BOT,
        'commit', '-m', 'Refresh Naver blog snapshot')
    if allowed(now()):
        git('push', 'origin', 'HEAD:main')


if __name__ == '__main__':
    update()
