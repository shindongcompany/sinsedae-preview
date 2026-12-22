"""Reconcile branch-based Pages builds, including unchanged RSS runs."""
import json
import os
import subprocess
import time
from datetime import datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))


def allowed():
    return datetime.now(KST).hour not in (2, 3, 4)


def api(path, method='GET'):
    endpoint = f"repos/{os.environ['GITHUB_REPOSITORY']}/{path}"
    return json.loads(subprocess.check_output(
        ['gh', 'api', '--method', method, endpoint], timeout=30))


def reconcile():
    if not allowed():
        return
    target = api('git/ref/heads/main')['object']['sha']
    requested = False
    initial = set()
    watching = set()
    deadline = time.monotonic() + 360
    while time.monotonic() < deadline:
        builds = api('pages/builds?per_page=100')
        success = next((b['commit'] for b in builds if b['status'] == 'built'), None)
        if success == target:
            print('Pages current:', target)
            return
        if any(b['url'] in watching and b['status'] in ('errored', 'failed', 'canceled', 'cancelled')
               for b in builds):
            raise RuntimeError(f'Pages build failed for {target}')
        if any(b['status'] not in ('built', 'errored', 'failed', 'canceled', 'cancelled')
               for b in builds):
            # Wait for an existing build, including builds for a previous SHA.
            watching.update(b['url'] for b in builds if b['commit'] == target
                            and b['status'] in ('queued', 'building', 'pending'))
        elif requested:
            if any(b['url'] not in initial and b['commit'] == target for b in builds):
                raise RuntimeError(f'Pages build failed for {target}')
        else:
            initial = {b['url'] for b in builds}
            if api('git/ref/heads/main')['object']['sha'] != target:
                raise RuntimeError('main advanced during Pages check')
            if not allowed():
                print('Deferring Pages request until after blackout')
                return
            api('pages/builds', 'POST')
            requested = True
        time.sleep(10)
    raise TimeoutError(f'Pages did not confirm {target}')


if __name__ == '__main__':
    reconcile()
