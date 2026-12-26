const BASE = (process.env.ESCO_API_BASE_URL || "https://getesco.com/api/v1").replace(/\/$/, "");
function headers() {
    const key = process.env.ESCO_API_KEY;
    if (!key) throw Object.assign(new Error("ESCO_API_KEY is not configured on the backend."), { status: 503 });
    return { Authorization: `Bearer ${key}`, Accept: "application/json" };
}
async function escoGet(path) {
    const response = await fetch(`${BASE}${path}`, { headers: headers(), signal: AbortSignal.timeout(12000) });
    const rawBody = await response.text().catch(() => "");
    let body = {};
    try { body = rawBody ? JSON.parse(rawBody) : {}; } catch { body = {}; }
    if (!response.ok) {
        const providerMessage = String(body.detail || body.message || body.error || rawBody || "No response body")
            .replace(/\s+/g, " ").slice(0, 600);
        const error = new Error(`ESCO service returned HTTP ${response.status}`);
        error.status = response.status === 401 || response.status === 403 ? 502 : response.status;
        error.providerDetails = providerMessage;
        error.providerRequestId = response.headers.get("x-request-id") || response.headers.get("request-id") || "";
        throw error;
    }
    return body;
}
const clean = value => String(value || "").trim().slice(0, 200);
export async function searchRoles(req, res) {
    try {
        const q = clean(req.query.q);
        if (q.length < 2) return res.json({ success: true, results: [] });
        const data = await escoGet(`/esco/occupations/autocomplete?${new URLSearchParams({ q, lang: "en", limit: "10" })}`);
        res.json({ success: true, results: (data.results || []).map(item => ({
            id: item.id, code: item.code, label: item.label, description: item.description || "",
            score: item.score, taxonomy: "esco"
        })) });
    } catch (error) {
        console.error("ESCO role search:", error.message, error.providerDetails || "", error.providerRequestId || "");
        res.status(error.status || 502).json({ success: false, message: error.message || "Unable to search ESCO occupations." });
    }
}
export async function searchSkills(req, res) {
    try {
        const q = clean(req.query.q);
        if (q.length < 2) return res.json({ success: true, results: [] });
        const data = await escoGet(`/esco/skills/autocomplete?${new URLSearchParams({ q, lang: "en", limit: "12" })}`);
        res.json({ success: true, results: (data.results || []).map(item => ({
            id: item.id, code: item.code, label: item.label, description: item.description || "",
            score: item.score, taxonomy: "esco"
        })) });
    } catch (error) {
        console.error("ESCO skill search:", error.message, error.providerDetails || "", error.providerRequestId || "");
        res.status(error.status || 502).json({ success: false, message: error.message || "Unable to search ESCO skills." });
    }
}
export async function getRoleSkills(req, res) {
    try {
        const code = clean(req.params.code);
        if (!code || code.length > 120) return res.status(400).json({ success: false, message: "A valid ESCO occupation code is required." });
        const data = await escoGet(`/esco/occupations/${encodeURIComponent(code)}/skills?${new URLSearchParams({ lang: "en" })}`);
        res.json({ success: true, skills: (data.skills || []).map(item => ({
            id: item.id, code: item.code, label: item.label, description: item.description || "",
            relation: item.relation || item.skillType || "related", taxonomy: "esco"
        })) });
    } catch (error) {
        console.error("ESCO role skills:", error.message, error.providerDetails || "", error.providerRequestId || "");
        res.status(error.status || 502).json({ success: false, message: error.message || "Unable to load skills for this occupation." });
    }
}
