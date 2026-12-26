import Student from "../models/Student.js";

const normalizeCodolioProfile = value => {
    let url;
    try {
        url = new URL(String(value || "").trim());
    } catch {
        throw new Error("Enter a valid public Codolio profile URL.");
    }

    if (
        !["codolio.com", "www.codolio.com"].includes(url.hostname.toLowerCase()) ||
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
    ) {
        throw new Error("Use a public profile link from https://codolio.com/profile/your-username.");
    }

    const match = url.pathname.match(/^\/profile\/([A-Za-z0-9_-]{3,40})\/?$/i);
    if (!match) {
        throw new Error("The link must use the format https://codolio.com/profile/your-username.");
    }

    return {
        username: match[1],
        profileUrl: `https://codolio.com/profile/${encodeURIComponent(match[1])}`
    };
};

export const getCodolioStatus = async (req, res) => {
    try {
        const student = await Student.findOne({ _id: req.user.id, role: "student" }).select("codolioIntegration");
        const integration = student?.codolioIntegration;
        if (!integration?.profileUrl) {
            return res.status(200).json({ success: true, connected: false });
        }

        return res.status(200).json({
            success: true,
            connected: true,
            account: {
                username: integration.username,
                profileUrl: integration.profileUrl,
                connectedAt: integration.connectedAt,
                updatedAt: integration.updatedAt
            }
        });
    } catch (error) {
        console.error("Codolio status error:", error.message);
        return res.status(500).json({ success: false, message: "Unable to load Codolio profile." });
    }
};

export const saveCodolioProfile = async (req, res) => {
    try {
        const profile = normalizeCodolioProfile(req.body.profileUrl);
        const student = await Student.findOne({ _id: req.user.id, role: "student" });
        if (!student) {
            return res.status(404).json({ success: false, message: "Student account not found." });
        }

        const previous = student.codolioIntegration || {};
        student.codolioIntegration = {
            ...profile,
            connectedAt: previous.connectedAt || new Date(),
            updatedAt: new Date()
        };
        await student.save();

        return res.status(200).json({
            success: true,
            connected: true,
            message: "Codolio profile link saved.",
            account: student.codolioIntegration
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message || "Unable to save Codolio profile."
        });
    }
};

export const disconnectCodolioProfile = async (req, res) => {
    try {
        const student = await Student.findOne({ _id: req.user.id, role: "student" });
        if (!student) {
            return res.status(404).json({ success: false, message: "Student account not found." });
        }

        student.codolioIntegration = undefined;
        await student.save();
        return res.status(200).json({ success: true, message: "Codolio profile removed." });
    } catch (error) {
        console.error("Codolio disconnect error:", error.message);
        return res.status(500).json({ success: false, message: "Unable to remove Codolio profile." });
    }
};
