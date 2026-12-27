import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import FacultySidebar from "../components/FacultySidebar";
import "./DriveAnnouncements.css";

export default function FacultyDriveAnnouncements() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const data = await apiRequest("/placement/faculty/drive-announcements");
            setItems(data.notifications || []);
        } catch (err) {
            setError(err.message || "Unable to load placement announcements.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const notifyStudents = async item => {
        const drive = item.driveId;
        if (!drive?._id || busy) return;
        setBusy(String(drive._id));
        setError("");
        setMessage("");
        try {
            const result = await apiRequest("/placement/faculty/drives/" + drive._id + "/notify-students", {
                method: "POST",
                body: JSON.stringify({})
            });
            const summary = result.summary || {};
            setMessage("Department announcement processed. " + (summary.newlyNotified || 0) +
                " new student notification(s) created from " + (summary.finalYearStudents || 0) +
                " active final-year student(s).");
        } catch (err) {
            setError(err.message || "Unable to notify students.");
        } finally {
            setBusy("");
        }
    };

    return <div className="drive-announcements-layout">
        <FacultySidebar />
        <main className="drive-announcements-main">
            <header><span>FACULTY WORKSPACE</span><h1>Placement announcements</h1>
                <p>Review placement drives shared by the placement office and notify final-year students in your assigned department(s).</p>
            </header>
            {message && <div className="da-alert success" role="status">{message}</div>}
            {error && <div className="da-alert error" role="alert">{error}</div>}
            {loading ? <div className="da-state">Loading announcements…</div> :
                items.length === 0 ? <div className="da-empty"><h2>No announcements yet</h2><p>When the placement office publishes a drive, it will appear here.</p></div> :
                <section className="da-list">{items.map(item => {
                    const drive = item.driveId;
                    return <article className="da-card" key={item._id}>
                        <div className="da-card-heading"><div><span className="da-label">{item.department || "Assigned department"}</span>
                            <h2>{drive?.companyName || item.title}</h2><p>{drive?.jobRole || "Placement opportunity"}{drive?.location ? " · " + drive.location : ""}</p></div>
                            <time>{new Date(item.createdAt).toLocaleDateString("en-IN")}</time></div>
                        <p>{item.message}</p>
                        <div className="da-meta"><span>Apply by: {drive?.applicationDeadline ? new Date(drive.applicationDeadline).toLocaleDateString("en-IN") : "See drive details"}</span>
                            <span>Status: {drive?.status || "Unavailable"}</span></div>
                        <div className="da-actions"><button disabled={!drive || drive.status !== "open" || Boolean(busy)} onClick={() => notifyStudents(item)}>
                            {busy === String(drive?._id) ? "Sending…" : "Notify final-year students"}
                        </button></div>
                    </article>;
                })}</section>}
            <footer><Link to="/faculty-dashboard">Back to department overview</Link></footer>
        </main>
    </div>;
}
