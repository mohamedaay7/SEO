import { useState } from "react";
import { generateSEOArticle } from "./services/gemini";

const COLORS = {
    bg: "#0a0a0f", surface: "#111118", card: "#16161f",
    border: "#252535", accent: "#7c5cfc", green: "#00e5a0",
    red: "#ff6b6b", text: "#e8e8f0", muted: "#6b6b85"
};

const S = {
    page: { fontFamily: "'DM Mono', monospace", background: COLORS.bg, color: COLORS.text, minHeight: "100vh", padding: "40px 20px" } as React.CSSProperties,
    wrap: { maxWidth: 860, margin: "0 auto" } as React.CSSProperties,
    badge: { display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(124,92,252,0.12)", border: "1px solid rgba(124,92,252,0.3)", borderRadius: 100, padding: "6px 16px", fontSize: 11, letterSpacing: "0.15em", color: COLORS.accent, textTransform: "uppercase", marginBottom: 20 } as React.CSSProperties,
    h1: { fontFamily: "'Syne', sans-serif", fontSize: "clamp(32px,5vw,54px)", fontWeight: 800, lineHeight: 1.05, letterSpacing: "-0.02em", marginBottom: 10 } as React.CSSProperties,
    sub: { color: COLORS.muted, fontSize: 13, marginBottom: 40 } as React.CSSProperties,
    card: { background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 16, padding: 24, marginBottom: 16 } as React.CSSProperties,
    label: { fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: COLORS.accent, marginBottom: 10, display: "block" } as React.CSSProperties,
    input: { width: "100%", background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "11px 14px", color: COLORS.text, fontFamily: "'DM Mono', monospace", fontSize: 13, outline: "none", boxSizing: "border-box" } as React.CSSProperties,
    select: { width: "100%", background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "11px 14px", color: COLORS.text, fontFamily: "'DM Mono', monospace", fontSize: 13, outline: "none", boxSizing: "border-box" } as React.CSSProperties,
    row: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 } as React.CSSProperties,
    field: { marginBottom: 16 } as React.CSSProperties,
    lbl: { fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: COLORS.muted, display: "block", marginBottom: 7 } as React.CSSProperties,
    btn: { width: "100%", background: COLORS.accent, border: "none", borderRadius: 12, padding: 16, fontFamily: "'Syne', sans-serif", fontSize: 15, fontWeight: 700, color: "white", cursor: "pointer", letterSpacing: "0.02em" } as React.CSSProperties,
    btnSm: { background: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.text, borderRadius: 8, padding: "9px 14px", fontFamily: "'DM Mono', monospace", fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" } as React.CSSProperties,
    tag: { background: "rgba(124,92,252,0.12)", border: "1px solid rgba(124,92,252,0.25)", borderRadius: 6, padding: "4px 10px", fontSize: 12, color: COLORS.accent, display: "inline-flex", alignItems: "center", gap: 6, margin: "3px" } as React.CSSProperties,
    err: { background: "rgba(255,107,107,0.08)", border: "1px solid rgba(255,107,107,0.3)", borderRadius: 10, padding: 14, color: COLORS.red, fontSize: 13, marginTop: 10 } as React.CSSProperties,
    article: { background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 24, fontSize: 13, lineHeight: 1.85, whiteSpace: "pre-wrap", maxHeight: 500, overflowY: "auto" } as React.CSSProperties,
    metaItem: { background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: 14 } as React.CSSProperties,
    tab: (active: boolean): React.CSSProperties => ({ padding: "10px 18px", fontSize: 12, cursor: "pointer", color: active ? COLORS.accent : COLORS.muted, borderBottom: active ? `2px solid ${COLORS.accent}` : "2px solid transparent", background: "none", border: "none", fontFamily: "'DM Mono', monospace", letterSpacing: "0.05em" }),
};

const AGENT_STEPS = ["Analyse sémantique", "Benchmark concurrentiel", "Intention de recherche", "Structure de l'article", "Rédaction SEO", "Optimisation mots-clés", "Méta-données", "Score & recommandations"];

type ResultType = {
    seoScore: number;
    readabilityScore: number;
    keywordDensity: string;
    wordCount: number;
    article: string;
    keywords: {
        keyword: string;
        volume: string;
        difficulty: string;
        intent: string;
        priority: string;
    }[];
    benchmark: {
        competitor: string;
        rank: string;
        strengths: string;
        weakness: string;
        opportunity: string;
        score: number;
    }[];
    metaTitle: string;
    metaDescription: string;
    slug: string;
    h1: string;
    schemaType: string;
    internalLinks: string[];
    recommendations: string[];
};

export default function SEOAgent() {
    const [step, setStep] = useState<"form" | "progress" | "result">("form");
    const [topic, setTopic] = useState("");
    const [mainKw, setMainKw] = useState("");
    const [audience, setAudience] = useState("");
    const [industry, setIndustry] = useState("");
    const [length, setLength] = useState("moyen");
    const [tone, setTone] = useState("Professionnel & Expert");
    const [lang, setLang] = useState("fr");
    const [intent, setIntent] = useState("Informationnelle");
    const [kwInput, setKwInput] = useState("");
    const [keywords, setKeywords] = useState<string[]>([]);
    const [compInput, setCompInput] = useState("");
    const [competitors, setCompetitors] = useState<string[]>([]);
    const [progStep, setProgStep] = useState(0);
    const [progDone, setProgDone] = useState<number[]>([]);
    const [progMsg, setProgMsg] = useState("Initialisation...");
    const [progPct, setProgPct] = useState(0);
    const [result, setResult] = useState<ResultType | null>(null);
    const [activeTab, setActiveTab] = useState<"article" | "keywords" | "benchmark" | "meta">("article");
    const [error, setError] = useState("");

    const addKw = () => { if (kwInput.trim() && !keywords.includes(kwInput.trim())) setKeywords(p => [...p, kwInput.trim()]); setKwInput(""); };
    const addComp = () => { if (compInput.trim() && !competitors.includes(compInput.trim())) setCompetitors(p => [...p, compInput.trim()]); setCompInput(""); };

    const generate = async () => {
        if (!topic.trim()) { setError("Veuillez saisir un sujet principal."); return; }
        if (!mainKw.trim()) { setError("Veuillez saisir un mot-clé principal."); return; }
        setError(""); setStep("progress"); setProgDone([]); setProgStep(0); setProgPct(0);

        const langLabel = { fr: "français", en: "anglais", ar: "arabe", es: "espagnol" }[lang as keyof typeof lang] || "français";
        const lengthGuide = ({ court: "600-900 mots", moyen: "1000-1500 mots", long: "2000-3000 mots", pilier: "3500+ mots" } as Record<string, string>)[length];

        const prompt = `Tu es un expert SEO senior. Genere un article de blog optimise SEO et une analyse complete.
Sujet: ${topic} | Secteur: ${industry || "General"} | Audience: ${audience || "Grand public"}
Mot-cle principal: ${mainKw} | Secondaires: ${keywords.join(", ") || "a determiner"}
Longueur: ${lengthGuide} | Ton: ${tone} | Langue: ${langLabel} | Intention: ${intent}
${competitors.length ? "Concurrents: " + competitors.join(", ") : ""}
`;

        // Start API call with Gemini
        const apiCall = generateSEOArticle(prompt);

        // Animate steps
        for (let i = 0; i < AGENT_STEPS.length; i++) {
            setProgStep(i); setProgMsg(AGENT_STEPS[i] + "..."); setProgPct(Math.round((i + 1) / AGENT_STEPS.length * 75));
            await new Promise(r => setTimeout(r, 500 + Math.random() * 400));
            setProgDone(d => [...d, i]);
        }
        setProgMsg("En attente de la réponse IA..."); setProgPct(90);

        try {
            const parsed = await apiCall;
            setProgPct(100); setProgMsg("Terminé ✓");
            await new Promise(r => setTimeout(r, 400));
            setResult(parsed as ResultType); setStep("result"); setActiveTab("article");
        } catch (err: any) {
            setError("Erreur: " + err.message); setStep("form");
        }
    };

    if (step === "progress") return (
        <div style={{ ...S.page, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ maxWidth: 500, width: "100%" }}>
                <div style={S.card}>
                    <span style={S.label}>— Agent SEO en cours</span>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 800, marginBottom: 20 }}>{progMsg}</div>
                    <div style={{ background: COLORS.surface, borderRadius: 100, height: 4, overflow: "hidden", marginBottom: 24 }}>
                        <div style={{ height: 4, width: progPct + "%", background: `linear-gradient(90deg,${COLORS.accent},${COLORS.green})`, borderRadius: 100, transition: "width 0.4s ease" }} />
                    </div>
                    {AGENT_STEPS.map((s2, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10, fontSize: 13, color: progDone.includes(i) ? COLORS.green : i === progStep ? COLORS.text : COLORS.muted }}>
                            <div style={{ width: 20, height: 20, borderRadius: "50%", border: `1px solid ${progDone.includes(i) ? COLORS.green : COLORS.border}`, background: progDone.includes(i) ? COLORS.green : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: progDone.includes(i) ? "#000" : COLORS.muted, flexShrink: 0 }}>
                                {progDone.includes(i) ? "✓" : i + 1}
                            </div>
                            {s2}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    if (step === "result" && result) return (
        <div style={S.page}>
            <div style={S.wrap}>
                <div style={{ textAlign: "center", marginBottom: 32 }}>
                    <div style={S.badge}>✓ Article généré</div>
                    <h1 style={{ ...S.h1, fontSize: 28 }}>Résultats SEO</h1>
                </div>
                {/* Score grid */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 20 }}>
                    {[["Score SEO", result.seoScore + "/100", COLORS.accent], ["Lisibilité", result.readabilityScore + "/100", COLORS.green], ["Densité KW", result.keywordDensity, COLORS.accent], ["Nb mots", result.wordCount, COLORS.text], ["Structure", "Optimisée", COLORS.green], ["Schema", result.schemaType, COLORS.accent]].map(([lbl, val, color], i) => (
                        <div key={i} style={S.metaItem}>
                            <div style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: COLORS.muted, marginBottom: 4 }}>{lbl}</div>
                            <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 17, fontWeight: 800, color: color as string }}>{val}</div>
                        </div>
                    ))}
                </div>
                {/* Tabs */}
                <div style={{ display: "flex", borderBottom: `1px solid ${COLORS.border}`, marginBottom: 20 }}>
                    {(["article", "keywords", "benchmark", "meta"] as const).map(t => (
                        <button key={t} style={S.tab(activeTab === t)} onClick={() => setActiveTab(t)}>
                            {{ article: "Article", keywords: "Mots-clés", benchmark: "Benchmark", meta: "Méta-données" }[t]}
                        </button>
                    ))}
                </div>

                {activeTab === "article" && (
                    <div style={S.card}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                            <span style={{ ...S.label, margin: 0 }}>— Article SEO généré</span>
                            <button style={S.btnSm} onClick={() => navigator.clipboard.writeText(result.article)}>⎘ Copier</button>
                        </div>
                        <div style={S.article}>{result.article}</div>
                    </div>
                )}

                {activeTab === "keywords" && (
                    <div style={S.card}>
                        <span style={S.label}>— Analyse sémantique</span>
                        <div style={{ marginBottom: 20 }}>{(result.keywords || []).map((k, i) => (
                            <span key={i} style={{ ...S.tag, color: k.priority === "principale" ? COLORS.green : k.priority === "secondaire" ? COLORS.accent : COLORS.muted }}>
                                {k.keyword} <span style={{ opacity: 0.6 }}>{k.volume}</span>
                            </span>
                        ))}</div>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                            <thead><tr>{["Mot-clé", "Volume", "Difficulté", "Intention", "Priorité"].map(h => <th key={h} style={{ textAlign: "left", padding: "8px 12px", color: COLORS.muted, fontSize: 10, textTransform: "uppercase", borderBottom: `1px solid ${COLORS.border}` }}>{h}</th>)}</tr></thead>
                            <tbody>{(result.keywords || []).map((k, i) => (
                                <tr key={i}><td style={{ padding: "10px 12px" }}>{k.keyword}</td><td style={{ padding: "10px 12px" }}>{k.volume}</td><td style={{ padding: "10px 12px" }}>{k.difficulty}</td><td style={{ padding: "10px 12px" }}>{k.intent}</td><td style={{ padding: "10px 12px", color: k.priority === "principale" ? COLORS.green : COLORS.accent }}>{k.priority}</td></tr>
                            ))}</tbody>
                        </table>
                    </div>
                )}

                {activeTab === "benchmark" && (
                    <div style={S.card}>
                        <span style={S.label}>— Benchmark concurrentiel</span>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                            <thead><tr>{["Concurrent", "Rang", "Forces", "Faiblesses", "Opportunité", "Score"].map(h => <th key={h} style={{ textAlign: "left", padding: "8px 10px", color: COLORS.muted, fontSize: 10, textTransform: "uppercase", borderBottom: `1px solid ${COLORS.border}` }}>{h}</th>)}</tr></thead>
                            <tbody>{(result.benchmark || []).map((b, i) => (
                                <tr key={i}>
                                    <td style={{ padding: "10px 10px", fontWeight: 600 }}>{b.competitor}</td>
                                    <td style={{ padding: "10px 10px" }}>{b.rank}</td>
                                    <td style={{ padding: "10px 10px", color: COLORS.green }}>{b.strengths}</td>
                                    <td style={{ padding: "10px 10px", color: COLORS.red }}>{b.weakness}</td>
                                    <td style={{ padding: "10px 10px", color: COLORS.accent }}>{b.opportunity}</td>
                                    <td style={{ padding: "10px 10px" }}><div style={{ height: 4, width: b.score * 0.6, background: `linear-gradient(90deg,${COLORS.accent},${COLORS.green})`, borderRadius: 2, marginBottom: 2 }} />{b.score}</td>
                                </tr>
                            ))}</tbody>
                        </table>
                    </div>
                )}

                {activeTab === "meta" && (
                    <div style={S.card}>
                        <span style={S.label}>— Méta-données SEO</span>
                        {[["Balise Title", result.metaTitle], ["Meta Description", result.metaDescription], ["Slug URL", result.slug], ["H1", result.h1]].map(([l, v]) => (
                            <div key={l} style={S.field}>
                                <label style={S.lbl}>{l}</label>
                                <input style={S.input} value={v as string || ""} readOnly />
                            </div>
                        ))}
                        <div style={S.field}>
                            <label style={S.lbl}>Recommandations SEO</label>
                            {(result.recommendations || []).map((r, i) => (
                                <div key={i} style={{ display: "flex", gap: 10, padding: "10px 12px", background: COLORS.surface, borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                                    <span style={{ color: COLORS.accent, fontWeight: 700 }}>{i + 1}.</span><span>{r}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <button style={{ ...S.btn, marginTop: 16, background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.muted }} onClick={() => { setStep("form"); setResult(null); }}>← Nouveau article</button>
            </div>
        </div>
    );

    // FORM
    return (
        <div style={S.page}>
            <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
            <div style={S.wrap}>
                <header style={{ textAlign: "center", marginBottom: 40 }}>
                    <div style={S.badge}>⬤ AI SEO Agent</div>
                    <h1 style={S.h1}>Articles <span style={{ color: COLORS.accent }}>100% SEO</span></h1>
                    <p style={S.sub}>Analyse mots-clés · Benchmark · Rédaction IA optimisée</p>
                </header>

                <div style={S.card}>
                    <span style={S.label}>— Sujet & Cible</span>
                    <div style={S.field}><label style={S.lbl}>Sujet de l'article *</label><input style={S.input} value={topic} onChange={e => setTopic(e.target.value)} placeholder="ex: Marketing digital pour PME en 2025" /></div>
                    <div style={S.row}>
                        <div style={S.field}><label style={S.lbl}>Secteur</label>
                            <select style={S.select} value={industry} onChange={e => setIndustry(e.target.value)}>
                                {["", "E-commerce", "SaaS / Tech", "Immobilier", "Santé & Bien-être", "Finance", "Marketing", "Tourisme", "Mode", "Formation"].map(o => <option key={o} value={o}>{o || "Sélectionner..."}</option>)}
                            </select>
                        </div>
                        <div style={S.field}><label style={S.lbl}>Public cible</label><input style={S.input} value={audience} onChange={e => setAudience(e.target.value)} placeholder="ex: Dirigeants PME..." /></div>
                    </div>
                </div>

                <div style={S.card}>
                    <span style={S.label}>— Mots-clés</span>
                    <div style={S.field}><label style={S.lbl}>Mot-clé principal *</label><input style={S.input} value={mainKw} onChange={e => setMainKw(e.target.value)} placeholder="ex: stratégie marketing digital PME" /></div>
                    <div style={S.field}>
                        <label style={S.lbl}>Mots-clés secondaires</label>
                        <div style={{ display: "flex", gap: 8 }}>
                            <input style={S.input} value={kwInput} onChange={e => setKwInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addKw()} placeholder="Ajouter..." />
                            <button style={S.btnSm} onClick={addKw}>+ Add</button>
                        </div>
                        <div style={{ marginTop: 8 }}>{keywords.map((k, i) => <span key={i} style={S.tag}>{k} <span style={{ cursor: "pointer", color: COLORS.muted }} onClick={() => setKeywords(p => p.filter((_, j) => j !== i))}>×</span></span>)}</div>
                    </div>
                </div>

                <div style={S.card}>
                    <span style={S.label}>— Options</span>
                    <div style={S.row}>
                        <div style={S.field}><label style={S.lbl}>Longueur</label>
                            <select style={S.select} value={length} onChange={e => setLength(e.target.value)}>
                                <option value="court">Court (600-900 mots)</option>
                                <option value="moyen">Moyen (1000-1500 mots)</option>
                                <option value="long">Long (2000-3000 mots)</option>
                                <option value="pilier">Pilier (3500+ mots)</option>
                            </select>
                        </div>
                        <div style={S.field}><label style={S.lbl}>Ton</label>
                            <select style={S.select} value={tone} onChange={e => setTone(e.target.value)}>
                                {["Professionnel & Expert", "Éducatif & Pédagogique", "Persuasif & Commercial", "Conversationnel", "Data-driven"].map(t => <option key={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                    <div style={S.row}>
                        <div style={S.field}><label style={S.lbl}>Langue</label>
                            <select style={S.select} value={lang} onChange={e => setLang(e.target.value)}>
                                <option value="fr">Français</option><option value="en">Anglais</option><option value="ar">Arabe</option><option value="es">Espagnol</option>
                            </select>
                        </div>
                        <div style={S.field}><label style={S.lbl}>Intention</label>
                            <select style={S.select} value={intent} onChange={e => setIntent(e.target.value)}>
                                {["Informationnelle", "Transactionnelle", "Navigationnelle", "Commerciale (comparaison)"].map(t => <option key={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                {error && <div style={S.err}>⚠ {error}</div>}
                <button style={S.btn} onClick={generate}>Lancer l'analyse & générer l'article →</button>
            </div>
        </div>
    );
}
