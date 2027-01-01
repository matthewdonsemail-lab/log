import random
import time

from identity import browserIdentity


PLATFORMS = {"windows": "Win32", "macos": "MacIntel", "linux": "Linux x86_64"}


DEVICE_IDS = (7250000000000000000, 7351147085025500000)


class TikTokClient:
    """One TikTok web visitor: its session, cookies, country and browser.

    The browser comes from Log's one identity, so the connection, the
    headers and the query all name the same one."""

    def __init__(self, cookies=None, proxies=None, country="us"):
        from curl_cffi.requests import Session

        cookies = cookies or {}
        identity = browserIdentity.resolve("tiktok")
        self.user_agent = identity["userAgent"]
        self.os = identity["os"]
        self.browser_platform = PLATFORMS[self.os]
        self.country = country
        self.born = time.time()
        self.device_id = cookies.get("tt_webid_v2") or str(random.randint(*DEVICE_IDS))
        self.session = Session(impersonate=browserIdentity.curl_target("tiktok"), proxies=proxies, trust_env=False)
        self.session.headers.update({**identity["headers"], "accept-language": "en-US,en;q=0.9"})
        for name, value in cookies.items():
            self.session.cookies.set(name, value, domain=".tiktok.com", path="/")

    def close(self):
        self.session.close()

    def __enter__(self):
        return self

    def __exit__(self, *error):
        self.close()
