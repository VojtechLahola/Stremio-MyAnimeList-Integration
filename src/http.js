const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Returns parsed JSON, or null when the server says the item does not exist.
export async function getJson(url, { tries = 5, wait = 2000 } = {}) {
  for (let attempt = 1; ; attempt++) {
    let problem;
    let delay = wait * attempt;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (res.ok) return await res.json();
      if (res.status === 404) return null;
      problem = `HTTP ${res.status}`;
      const retryAfter = Number(res.headers.get('retry-after'));
      if (retryAfter) delay = Math.min(retryAfter, 120) * 1000;
    } catch (err) {
      problem = err.cause?.message || err.message;
    }
    if (attempt === tries) throw new Error(`${url} failed: ${problem}`);
    await sleep(delay);
  }
}
