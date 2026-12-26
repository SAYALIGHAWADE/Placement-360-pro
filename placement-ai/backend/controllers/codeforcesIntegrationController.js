import Student from "../models/Student.js";

const CODEFORCES_API = "https://codeforces.com/api";

const fetchCodeforces = async (method, params) => {
    const url = new URL(`${CODEFORCES_API}/${method}`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const data = await response.json();
    if (!response.ok || data.status !== "OK") {
        throw new Error(data.comment || `Codeforces returned HTTP ${response.status}.`);
    }
    return data.result;
};

const buildProfile = async handle => {
    // Codeforces documents a limit of one API request per two seconds.
    const users = await fetchCodeforces("user.info", { handles: handle });
    await new Promise(resolve => setTimeout(resolve, 2100));
    const submissions = await fetchCodeforces("user.status", { handle, count: 1000 });
    await new Promise(resolve => setTimeout(resolve, 2100));
    const ratings = await fetchCodeforces("user.rating", { handle });
    const user = users?.[0];
    if (!user) throw new Error("Codeforces profile was not found.");
    const accepted = new Set(
        (submissions || [])
            .filter(item => item.verdict === "OK" && item.problem)
            .map(item => `${item.problem.contestId || "gym"}-${item.problem.index || item.problem.name}`)
    );
    return {
        handle: user.handle,
        profileUrl: `https://codeforces.com/profile/${encodeURIComponent(user.handle)}`,
        stats: {
            rating: Number.isFinite(user.rating) ? user.rating : null,
            maxRating: Number.isFinite(user.maxRating) ? user.maxRating : null,
            rank: user.rank || "",
            maxRank: user.maxRank || "",
            contests: Array.isArray(ratings) ? ratings.length : 0,
            acceptedProblemsInRecentSubmissions: accepted.size,
            recentSubmissionCount: Array.isArray(submissions) ? submissions.length : 0
        }
    };
};

export const getCodeforcesStatus = async (req, res) => {
    try {
        const student = await Student.findOne({ _id: req.user.id, role: "student" }).select("codeforcesIntegration");
        const integration = student?.codeforcesIntegration;
        if (!integration?.handle) return res.status(200).json({ success: true, connected: false });
        return res.status(200).json({
            success: true,
            connected: true,
            account: {
                handle: integration.handle,
                profileUrl: integration.profileUrl,
                connectedAt: integration.connectedAt,
                lastSyncedAt: integration.lastSyncedAt,
                stats: integration.stats || {}
            }
        });
    } catch (error) {
        console.error("Codeforces status error:", error.message);
        return res.status(500).json({ success: false, message: "Unable to load Codeforces profile." });
    }
};

export const syncCodeforcesProfile = async (req, res) => {
    try {
        const handle = String(req.body.handle || "").trim();
        if (!/^[A-Za-z0-9_.-]{1,24}$/.test(handle)) {
            return res.status(400).json({ success: false, message: "Enter a valid Codeforces handle." });
        }
        const profile = await buildProfile(handle);
        const student = await Student.findOne({ _id: req.user.id, role: "student" });
        if (!student) return res.status(404).json({ success: false, message: "Student account not found." });
        const previous = student.codeforcesIntegration || {};
        student.codeforcesIntegration = {
            ...profile,
            connectedAt: previous.connectedAt || new Date(),
            lastSyncedAt: new Date()
        };
        await student.save();
        return res.status(200).json({
            success: true,
            message: "Codeforces profile synchronized.",
            connected: true,
            account: student.codeforcesIntegration
        });
    } catch (error) {
        console.error("Codeforces sync error:", error.message);
        return res.status(502).json({ success: false, message: error.message || "Unable to synchronize Codeforces profile." });
    }
};

export const disconnectCodeforcesProfile = async (req, res) => {
    try {
        const student = await Student.findOne({ _id: req.user.id, role: "student" });
        if (!student) return res.status(404).json({ success: false, message: "Student account not found." });
        student.codeforcesIntegration = undefined;
        await student.save();
        return res.status(200).json({ success: true, message: "Codeforces profile disconnected." });
    } catch (error) {
        console.error("Codeforces disconnect error:", error.message);
        return res.status(500).json({ success: false, message: "Unable to disconnect Codeforces profile." });
    }
};
