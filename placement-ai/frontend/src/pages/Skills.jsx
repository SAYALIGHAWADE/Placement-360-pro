import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import StudentSidebar from "../components/StudentSidebar";
import GithubIntegrationCard from "../components/GithubIntegrationCard";
import "./Skills.css";

const formatDate = value => value
    ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
    : "Not synchronized";

function CodeforcesCard() {
    const [account, setAccount] = useState(null);
    const [handle, setHandle] = useState("");
    const [loading, setLoading] = useState(true);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await apiRequest("/integrations/codeforces/status");
            setAccount(data.connected ? data.account : null);
            if (data.connected) setHandle(data.account.handle);
        } catch (err) {
            setError(err.message || "Unable to load Codeforces profile.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const sync = async event => {
        event.preventDefault();
        setWorking(true); setError(""); setMessage("");
        try {
            const data = await apiRequest("/integrations/codeforces/profile", {
                method: "PUT",
                body: JSON.stringify({ handle })
            });
            setAccount(data.account);
            setHandle(data.account.handle);
            setMessage(data.message || "Profile synchronized.");
        } catch (err) {
            setError(err.message || "Unable to synchronize Codeforces profile.");
        } finally { setWorking(false); }
    };

    const disconnect = async () => {
        if (!window.confirm("Disconnect this Codeforces profile from Placement 360?")) return;
        setWorking(true); setError(""); setMessage("");
        try {
            await apiRequest("/integrations/codeforces/profile", { method: "DELETE" });
            setAccount(null); setHandle("");
            setMessage("Codeforces profile disconnected.");
        } catch (err) {
            setError(err.message || "Unable to disconnect profile.");
        } finally { setWorking(false); }
    };

    const stats = account?.stats || {};
    return <section className="p360-skill-platform-card">
        <header className="p360-skill-platform-heading">
            <div className="p360-skill-platform-logo codeforces-logo">CF</div>
            <div><h2>Codeforces</h2><p>Competitive programming profile and contest performance</p></div>
            <span className={account ? "p360-skill-connected" : "p360-skill-disconnected"}>{loading ? "Checking" : account ? "Connected" : "Not connected"}</span>
        </header>
        {error && <p className="p360-skill-error" role="alert">{error}</p>}
        {message && <p className="p360-skill-success" role="status">{message}</p>}
        {loading ? <div className="p360-skill-loading"><span/><span/><span/></div> : !account ? (
            <form className="p360-skill-connect-form" onSubmit={sync}>
                <label htmlFor="codeforces-handle">Codeforces username</label>
                <div><input id="codeforces-handle" value={handle} onChange={event => setHandle(event.target.value)} placeholder="Enter your Codeforces handle" required maxLength={24}/><button disabled={working || !handle.trim()}>{working ? "Verifying…" : "Connect profile"}</button></div>
                <small>We verify the public profile and import only publicly available statistics. No password or API key is needed.</small>
            </form>
        ) : <>
            <div className="p360-skill-account-line"><strong>@{account.handle}</strong><a href={account.profileUrl} target="_blank" rel="noreferrer">Open Codeforces profile ↗</a></div>
            <div className="p360-skill-metrics">
                <div><span>Current rating</span><strong>{stats.rating ?? "Unrated"}</strong></div>
                <div><span>Peak rating</span><strong>{stats.maxRating ?? "—"}</strong></div>
                <div><span>Current rank</span><strong>{stats.rank || "Unrated"}</strong></div>
                <div><span>Peak rank</span><strong>{stats.maxRank || "—"}</strong></div>
                <div><span>Rated contests</span><strong>{stats.contests ?? "—"}</strong></div>
                <div><span>Accepted in recent submissions</span><strong>{stats.acceptedProblemsInRecentSubmissions ?? "—"}</strong></div>
            </div>
            <p className="p360-skill-sync-date">Last synchronized: {formatDate(account.lastSyncedAt)}. Accepted problems are counted from the latest {stats.recentSubmissionCount || 0} submissions returned by Codeforces, not the lifetime total.</p>
            <div className="p360-skill-platform-actions"><button onClick={sync} disabled={working}>{working ? "Syncing…" : "Sync profile"}</button><button className="secondary" onClick={disconnect} disabled={working}>Disconnect</button></div>
        </>}
    </section>;
}

function Skills() {
    return <div className="p360-skills-layout">
        <StudentSidebar />
        <main className="p360-skills-main">
            <header className="p360-skills-header">
                <p className="p360-skills-eyebrow">YOUR PRACTICAL SKILL PORTFOLIO</p>
                <h1>Skills & Platform Activity</h1>
                <p>Connect the platforms where you practise, build projects and demonstrate your technical skills. Placement 360 brings available public activity into one view.</p>
            </header>
            <section className="p360-skills-overview">
                <div><span>Platform coverage</span><strong>Multi-domain</strong><small>Coding, projects and engineering practice</small></div>
                <div><span>Account security</span><strong>Student-owned</strong><small>Connections are attached to your signed-in profile</small></div>
                <div><span>Data quality</span><strong>Source-based</strong><small>Only platform-provided data is summarized</small></div>
            </section>
            <div className="p360-skills-section-heading"><div><h2>Your platforms</h2><p>Connect accounts to display their available verified statistics.</p></div></div>
            <div className="p360-skills-platform-list">
                <GithubIntegrationCard />
                <CodeforcesCard />
            </div>
            <section className="p360-skills-coming">
                <h2>More practice platforms</h2>
                <p>LeetCode, CodeChef, GeeksforGeeks and HackerRank are planned next. Their data will only be displayed when a reliable, permitted data source is available; until then, we will not invent scores or scrape private information.</p>
            </section>
        </main>
    </div>;
}

export default Skills;
