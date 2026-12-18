"""Integration checks against the local sandbox. No external dependencies."""
import json
import secrets
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

base = "http://127.0.0.1:8088/api/v1/"
token = Path(__file__).with_name(".env").read_text().strip().split("=", 1)[1]
count = 0


def call(path, method="GET", body=None, expected=200, key=token):
    global count
    req = Request(base + path, method=method,
                  data=json.dumps(body).encode() if body is not None else None,
                  headers={"Content-Type": "application/json", "Authorization": "Bearer " + key})
    try:
        res = urlopen(req, timeout=8)
    except HTTPError as e:
        res = e
    with res:
        data = res.read()
        assert res.status == expected, (method, path, res.status, data[:150])
        count += 1
        return json.loads(data) if data else None


def check():
    assert call("health")["status"] == "ok"
    assert call("ready")["mongodb"]
    call("providers", key="wrong", expected=401)
    call("providers/invalid", expected=400)
    call("providers?limit=101", expected=422)
    call("unknown", expected=404)
    call("providers", "POST", {"name":"incomplete"}, 422)
    temp = []
    tag = secrets.token_hex(10)
    now = "2026-12-18T12:00:00Z"

    def test(name, doc, patch):
        result = call(name, "POST", doc, 201)
        ref = name + "/" + result["_id"]
        temp.append(ref)
        assert call(ref) == result
        assert isinstance(call(name + "?limit=1"), list)
        updated = call(ref, "PATCH", patch)
        assert all(updated[k] == v for k,v in patch.items())
        assert call(ref, "PUT", doc) == result
        print(name, "OK")
        return result["_id"]

    try:
        provider = dict(name=tag, type="public_cloud", tofu_module_ref="test",
                        api_endpoint="https://example.invalid")
        p = test("providers", provider, {"type":"on_premise"})
        call("providers", "POST", provider, 409)
        e = test("environments", dict(name="dev", owner_group=tag, policies={},
                 allowed_providers=[p]), {"policies":{"cpu":4}})
        t = test("templates", dict(name=tag, service="MongoDB", version="1",
                 ansible_playbook_ref="test", description="test"), {"version":"2"})
        r = test("resources", dict(owner_id=tag, environment_id=e, template_id=t,
                 provider_id=p, type="managed-service", spec={}, status="pending",
                 workflow_id=tag, desired_state={}, created_at=now), {"status":"active"})
        call("resources/"+r, "PATCH", {"status":"bad"}, 422)
        call("environments/"+e, "PATCH", {"allowed_providers":[]}, 409)
        call("providers/"+p, "DELETE", expected=409)
        test("workflow_tasks", dict(resource_id=r, workflow_id=tag, status="running",
             steps=[], started_at=now), {"status":"completed"})
        test("drift_snapshots", dict(resource_id=r, detected_at=now, diff={},
             notified=False), {"notified":True})
        call("resources/"+r, "DELETE", expected=409)
    finally:
        for ref in reversed(temp):
            call(ref, "DELETE", expected=204)
            call(ref, expected=404)
    print(count, "HTTP checks passed")


if __name__ == "__main__":
    check()
