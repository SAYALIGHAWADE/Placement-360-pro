import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import StudentSidebar from "../components/StudentSidebar";
import { submitAnswer } from "../services/interviewService";
import "./VoiceInterviewSession.css";

const SpeechRecognitionApi = typeof window !== "undefined"
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : null;

function VoiceInterviewSession() {
    const location = useLocation();
    const navigate = useNavigate();
    const { interviewId, role, department, totalQuestions, firstQuestion } = location.state || {};
    const [question, setQuestion] = useState(firstQuestion || null);
    const [questionNumber, setQuestionNumber] = useState(1);
    const [answer, setAnswer] = useState("");
    const [interim, setInterim] = useState("");
    const [listening, setListening] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("Ready when you are");
    const [evaluation, setEvaluation] = useState(null);
    const recognitionRef = useRef(null);
    const answerRef = useRef("");
    const listeningRef = useRef(false);

    useEffect(() => { answerRef.current = answer; }, [answer]);

    const speak = useCallback((text) => {
        if (!("speechSynthesis" in window) || !text) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "en-US";
        utterance.rate = 0.96;
        utterance.onstart = () => setStatus("AI interviewer is speaking");
        utterance.onend = () => setStatus("Your turn — start speaking or type your answer");
        utterance.onerror = () => setStatus("Question ready — read it below");
        window.speechSynthesis.speak(utterance);
    }, []);

    useEffect(() => {
        if (question?.question) speak(question.question);
        return () => window.speechSynthesis?.cancel();
    }, [question, speak]);

    const stopListening = useCallback(() => {
        listeningRef.current = false;
        setListening(false);
        try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
        setStatus("Speech capture stopped. Review your transcript before submitting.");
    }, []);

    const startListening = () => {
        if (!SpeechRecognitionApi) {
            setError("Speech recognition is not supported in this browser. Use the answer box below or open this page in a supported browser such as Chrome.");
            return;
        }
        setError("");
        window.speechSynthesis?.cancel();
        setInterim("");
        listeningRef.current = true;
        const recognition = new SpeechRecognitionApi();
        recognitionRef.current = recognition;
        recognition.lang = "en-IN";
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.onstart = () => { setListening(true); setStatus("Listening — speak naturally"); };
        recognition.onresult = event => {
            let finalText = "";
            let interimText = "";
            for (let index = event.resultIndex; index < event.results.length; index += 1) {
                const result = event.results[index];
                if (result.isFinal) finalText += result[0].transcript + " ";
                else interimText += result[0].transcript;
            }
            if (finalText) setAnswer(previous => (previous + " " + finalText).trim());
            setInterim(interimText);
        };
        recognition.onerror = event => {
            if (event.error !== "no-speech" && event.error !== "aborted") setError("Speech recognition error: " + event.error + ". You can type your answer instead.");
            setListening(false);
            listeningRef.current = false;
        };
        recognition.onend = () => {
            setListening(false);
            listeningRef.current = false;
            setStatus("Speech capture stopped. Review your transcript before submitting.");
        };
        try { recognition.start(); }
        catch { setError("Could not start the microphone. Check browser permissions and try again."); }
    };

    const handleSubmit = async () => {
        const finalAnswer = answerRef.current.trim();
        if (!finalAnswer) { setError("Please speak or type an answer before submitting."); return; }
        stopListening();
        try {
            setLoading(true);
            setError("");
            window.speechSynthesis?.cancel();
            const data = await submitAnswer(interviewId, finalAnswer);
            setEvaluation(data.evaluation || null);
            if (data.completed) {
                setStatus("Interview completed");
                navigate(`/interview-results/${interviewId}`);
                return;
            }
            setAnswer("");
            answerRef.current = "";
            setInterim("");
            setQuestion(data.nextQuestion);
            setQuestionNumber(previous => previous + 1);
        } catch (submitError) {
            setError(submitError.message || "Unable to submit your answer.");
        } finally { setLoading(false); }
    };

    const endInterview = () => {
        stopListening();
        window.speechSynthesis?.cancel();
        navigate("/dashboard");
    };

    useEffect(() => () => {
        listeningRef.current = false;
        try { recognitionRef.current?.abort(); } catch { /* ignore cleanup errors */ }
        window.speechSynthesis?.cancel();
    }, []);

    if (!interviewId) {
        return <><StudentSidebar /><main className="voice-interview-page"><section className="voice-interview-card"><h2>Interview session not found</h2><button onClick={() => navigate("/ai-interview")}>Start a new interview</button></section></main></>;
    }

    return (
        <>
            <StudentSidebar />
            <main className="voice-interview-page">
                <header className="voice-interview-header">
                    <div><span>PLACEMENT 360 · VOICE PROTOTYPE</span><h1>AI Mock Interview</h1><p>{role} · {department}</p></div>
                    <button className="voice-end-button" onClick={endInterview}>End interview</button>
                </header>
                <section className="voice-interview-card">
                    <div className="voice-session-meta"><span>Question {questionNumber} of {totalQuestions}</span><span className="voice-status">{status}</span></div>
                    <div className="voice-progress"><span style={{ width: `${Math.min(100, (questionNumber / totalQuestions) * 100)}%` }} /></div>
                    <div className="voice-question"><span>YOUR AI INTERVIEWER ASKS</span><h2>{question?.question || "Loading your question…"}</h2></div>
                    <div className="voice-controls">
                        {!listening
                            ? <button className="voice-primary-button" onClick={startListening} disabled={loading}>Start speaking</button>
                            : <button className="voice-stop-button" onClick={stopListening}>Stop listening</button>}
                        <button className="voice-submit-button" onClick={handleSubmit} disabled={loading || !answer.trim()}>{loading ? "Evaluating answer…" : "Submit answer"}</button>
                        <button className="voice-repeat-button" onClick={() => speak(question?.question)} disabled={listening || loading}>Repeat question</button>
                    </div>
                    <label className="voice-answer-label" htmlFor="voice-answer">Your answer transcript <span>Review or edit before submitting</span></label>
                    <textarea id="voice-answer" value={answer + (interim ? (answer ? " " : "") + interim : "")} onChange={event => { setAnswer(event.target.value); answerRef.current = event.target.value; }} placeholder="Your spoken answer will appear here. You can also type your answer." rows={7} disabled={loading} />
                    {error && <p className="voice-error" role="alert">{error}</p>}
                    {evaluation && <div className="voice-previous-evaluation"><strong>Previous answer score: {evaluation.score ?? "—"}/100</strong><p>{evaluation.feedback || "Your answer was evaluated."}</p></div>}
                    <p className="voice-privacy-note">Prototype notice: speech recognition may use your browser provider’s online service. The recognised transcript is sent to Placement-360 for the existing AI evaluation and interview history. Audio is not recorded or saved by this feature.</p>
                </section>
            </main>
        </>
    );
}

export default VoiceInterviewSession;
