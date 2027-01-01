from platformKit import engine as kit


def test_the_daily_request_cap_is_the_one_handed_over(tmp_path, monkeypatch):
    monkeypatch.delenv("FBK_GOVERNOR_DAILY", raising=False)
    assert kit.governor_for(str(tmp_path), "a", 240, requests_per_day=1000).status()["daily_cap"] == 1000
    assert kit.governor_for(str(tmp_path), "b").status()["daily_cap"] == 500


def test_the_environment_still_wins(tmp_path, monkeypatch):
    monkeypatch.setenv("FBK_GOVERNOR_DAILY", "50")
    assert kit.governor_for(str(tmp_path), "a", 240, requests_per_day=1000).status()["daily_cap"] == 50


def test_the_hourly_request_cap_is_the_one_handed_over(tmp_path, monkeypatch):
    monkeypatch.delenv("FBK_GOVERNOR_HOURLY", raising=False)
    assert kit.governor_for(str(tmp_path), "a", 240, requests_per_hour=1000).status()["hourly_cap"] == 1000
    assert kit.governor_for(str(tmp_path), "b").status()["hourly_cap"] == 120
    monkeypatch.setenv("FBK_GOVERNOR_HOURLY", "30")
    assert kit.governor_for(str(tmp_path), "a", 240, requests_per_hour=1000).status()["hourly_cap"] == 30
