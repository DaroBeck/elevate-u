"""Upload rendered question-bank crops (and listening audio) to the R2 bucket through Cloudflare's API.

    python3 upload_crops.py img_dir prefix [--skip-existing]

Authenticates the same way as scripts/mirror-papers.ts: CLOUDFLARE_API_TOKEN,
or, in a cloud session, a token the network proxy injects. Requests are
spaced to stay under Cloudflare's API rate limit.
"""
import concurrent.futures
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.request

API = "https://api.cloudflare.com/client/v4"
AUTH = {"Authorization": "Bearer " + os.environ.get("CLOUDFLARE_API_TOKEN", "injected-by-proxy")}
lock = threading.Lock()
next_slot = [0.0]


def slot():
    with lock:
        at = max(next_slot[0], time.time())
        next_slot[0] = at + 0.27
    if at > time.time():
        time.sleep(at - time.time())


def call(path, method="GET", data=None, headers=None):
    req = urllib.request.Request(API + path, data=data, method=method, headers={**AUTH, **(headers or {})})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.status, res.read()


def main(img_dir, prefix, *flags):
    status, body = call("/accounts")
    account = json.loads(body)["result"][0]["id"]
    bucket = os.environ.get("R2_BUCKET_NAME", "elevateu-papers")
    base = f"/accounts/{account}/r2/buckets/{bucket}/objects/"
    types = {".webp": "image/webp", ".mp3": "audio/mpeg"}     # crops, and MFL listening recordings
    files = sorted(f for f in os.listdir(img_dir) if os.path.splitext(f)[1] in types)
    done_file = os.path.join(img_dir, ".uploaded")
    done = set(open(done_file).read().split()) if os.path.exists(done_file) else set()
    todo = [f for f in files if f not in done]
    print(len(files), "files,", len(todo), "to upload")

    def put(name):
        data = open(os.path.join(img_dir, name), "rb").read()
        for attempt in range(14):
            slot()
            try:
                call(base + prefix + "/" + name, "PUT", data, {"Content-Type": types[os.path.splitext(name)[1]]})
                return name
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    time.sleep(30)
                elif e.code >= 500 and attempt < 4:
                    time.sleep(2 * 2 ** attempt)
                else:
                    raise
            except (urllib.error.URLError, TimeoutError, ConnectionError):
                time.sleep(5)
        raise RuntimeError("gave up on " + name)

    n = 0
    with open(done_file, "a") as log, concurrent.futures.ThreadPoolExecutor(6) as pool:
        for name in pool.map(put, todo):
            log.write(name + "\n"); log.flush()
            n += 1
            if n % 200 == 0:
                print(n, "uploaded", flush=True)
    print("done", n)


if __name__ == "__main__":
    main(*sys.argv[1:])
