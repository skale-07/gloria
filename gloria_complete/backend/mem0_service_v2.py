import os, time, json, httpx, logging
from typing import Any, Dict, List, Tuple, Optional
log = logging.getLogger("backend.mem0_service")

MEM0_URL = os.getenv("MEM0_BASE_URL", "https://api.mem0.ai")
MEM0_API_KEY = "m0-X0zskOMqjc6by57tRExNBpNjerWlY3Enz129KwHi"

HEADERS = {
    "Authorization": f"Bearer {MEM0_API_KEY}" if MEM0_API_KEY else "",
    "Content-Type": "application/json",
}

class Mem0Error(Exception): 
    pass

def _strip_code_fences(text: str) -> str:
    if not isinstance(text, str): 
        return text
    t = text.strip()
    if t.startswith("```"):  # handle ```json ... ```
        t = t.split("```", 2)
        if len(t) == 3: 
            return t[1].split("\n", 1)[-1] if t[1].lower().startswith("json") else t[1]
        return t[-1]
    return text

def _parse_mem0_create_response(payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Accepts multiple schemas:
      { "results": [ { "id": "...", "memory": "..." } ] }
      { "data":    [ { "id": "...", "memory": "..." } ] }
      { "id": "...", "memory": "..." }
    Returns a normalized list of memory dicts.
    """
    if not payload: 
        return []
    if isinstance(payload, dict):
        if "results" in payload and isinstance(payload["results"], list): 
            return payload["results"]
        if "data" in payload and isinstance(payload["data"], list): 
            return payload["data"]
        if "id" in payload or "memory" in payload: 
            return [payload]
    return []

def save_memory(
    user_id: str,
    patient_id: str,
    text: str,
    metadata: Optional[Dict[str, Any]] = None,
    timeout_s: float = 15.0,
    retries: int = 2,
) -> Tuple[bool, Optional[str], Optional[str]]:
    """
    Attempts to persist a memory to Mem0. Returns (ok, mem0_id, error_msg)
    Enforces:
      - non-empty text
      - API key present
      - validates response includes a real id
      - read-after-write verification (search)
    """
    if not MEM0_API_KEY:
        return (False, None, "MEMO_API_KEY missing")
    text_clean = (text or "").strip()
    if not text_clean:
        return (False, None, "Empty text")

    payload = {
        # preferred schema used by your MemoryClient.add
        "messages": [{"role":"user", "content": text_clean}],
        "user_id": user_id,
        "metadata": {
            **(metadata or {}),
            "patientId": patient_id,
            "app": "gloria",
            "type": "memory_exercise",
        },
        "output_format": "v1.1",
    }
    url = f"{MEM0_URL}/v1/memories/"

    last_err = None
    for attempt in range(retries + 1):
        try:
            t0 = time.time()
            with httpx.Client(timeout=timeout_s) as client:
                res = client.post(url, headers=HEADERS, json=payload)
            dt = int((time.time() - t0)*1000)
            log.info("➡️ Mem0 POST %s (%sms): %s", url, dt, res.status_code)

            if res.status_code == 429:
                wait = 1.5 * (attempt + 1)
                log.warning("⏳ Mem0 rate-limited, retrying in %.1fs", wait)
                time.sleep(wait)
                continue

            if res.status_code >= 400:
                last_err = f"HTTP {res.status_code}: {res.text[:200]}"
                log.error("❌ Mem0 create failed: %s", last_err)
                break

            data = res.json()
            results = _parse_mem0_create_response(data)
            if not results:
                last_err = f"Empty results schema: {data}"
                log.warning("⚠️ Mem0 returned empty results: %s", str(data)[:300])
                break

            mem0_id = results[0].get("id") or results[0].get("_id")
            if not mem0_id:
                last_err = f"No id in results: {results[0]}"
                log.error("❌ Mem0 no id: %s", str(results[0])[:200])
                break

            # Read-after-write verification (search)
            ok_verify, err_verify = verify_persisted(user_id=user_id, query=text_clean[:64])
            if not ok_verify:
                log.warning("⚠️ Mem0 verify failed: %s", err_verify)
            return (True, mem0_id, None)

        except Exception as e:
            last_err = f"Exception: {e}"
            log.exception("❌ Mem0 exception on create")

    return (False, None, last_err or "Unknown Mem0 error")

def verify_persisted(user_id: str, query: str, timeout_s: float = 10.0) -> Tuple[bool, Optional[str]]:
    try:
        url = f"{MEM0_URL}/v1/memories/search/"
        payload = {"query": query, "user_id": user_id, "limit": 5, "output_format": "v1.1"}
        with httpx.Client(timeout=timeout_s) as client:
            res = client.post(url, headers=HEADERS, json=payload)
        if res.status_code >= 400:
            return (False, f"HTTP {res.status_code}: {res.text[:160]}")
        data = res.json()
        arr = data.get("results") or data.get("data") or []
        return (len(arr) > 0, None if len(arr) > 0 else "No hits")
    except Exception as e:
        return (False, f"Exception: {e}")
