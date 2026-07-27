import { useState, useMemo } from "react";

const INTENT_META = {
  informational: { label: "Информационно", accent: "#4A6FA5", tint: "#EDF2F9" },
  transactional: { label: "Транзакционно", accent: "#2F8F6B", tint: "#E9F5EF" },
  commercial:    { label: "Комерсиално",   accent: "#B5852A", tint: "#F8F1E1" },
  navigational:  { label: "Навигационно",  accent: "#8A5CB0", tint: "#F1EBF7" },
};
const FALLBACK = { label: "Друго", accent: "#5B6470", tint: "#EEF0F2" };
const intentOf = (k) => INTENT_META[String(k || "").toLowerCase()] || FALLBACK;

const SAMPLE = `iphone 15 pro цена
най-добър смартфон 2025
samsung galaxy s24 ревю
как да избера телефон
телефон с добра камера
xiaomi redmi note 13 характеристики
смартфон до 500 лева
безжично зареждане какво е`;

export default function App() {
  const [input, setInput] = useState(SAMPLE);
  const [clusters, setClusters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const keywordCount = useMemo(
    () => input.split("\n").map((s) => s.trim()).filter(Boolean).length,
    [input]
  );

  async function cluster() {
    const keywords = input.split("\n").map((s) => s.trim()).filter(Boolean);
    if (keywords.length < 2) {
      setError("Въведи поне 2 ключови думи, по една на ред.");
      return;
    }
    setLoading(true);
    setError("");
    setClusters([]);
    try {
      const res = await fetch("/api/cluster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keywords }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Грешка");
      setClusters(data.clusters);
    } catch (e) {
      setError(e.message === "Грешка" ? "Групирането не успя. Опитай пак." : e.message);
    } finally {
      setLoading(false);
    }
  }

  function copyCluster(c) {
    const txt = `${c.topic} [${intentOf(c.intent).label}]\nPillar: ${c.pillar_page || "-"}\n${(c.keywords || []).map((k) => "· " + k).join("\n")}`;
    navigator.clipboard?.writeText(txt);
    setCopied(c.topic);
    setTimeout(() => setCopied(""), 1500);
  }

  function exportCsv() {
    const rows = [["topic", "intent", "pillar_page", "keyword"]];
    clusters.forEach((c) =>
      (c.keywords || []).forEach((k) =>
        rows.push([c.topic, c.intent, c.pillar_page || "", k])
      )
    );
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "keyword-clusters.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={S.page}>
      <div style={S.shell}>
        <header style={S.header}>
          <div style={S.eyebrow}>SEO · Topic clustering</div>
          <h1 style={S.h1}>Клъстери от ключови думи</h1>
          <p style={S.sub}>
            Постави списък от ключови думи. Приложението ги групира по search
            intent и предлага pillar страница за всеки клъстер.
          </p>
        </header>

        <div style={S.inputCard}>
          <textarea
            style={S.textarea}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="По една ключова дума на ред…"
            spellCheck={false}
          />
          <div style={S.controls}>
            <span style={S.count}>{keywordCount} думи</span>
            <div style={{ display: "flex", gap: 10 }}>
              {clusters.length > 0 && (
                <button style={S.ghostBtn} onClick={exportCsv}>Свали CSV</button>
              )}
              <button
                style={{ ...S.primaryBtn, opacity: loading ? 0.6 : 1 }}
                onClick={cluster}
                disabled={loading}
              >
                {loading ? "Групирам…" : "Групирай"}
              </button>
            </div>
          </div>
        </div>

        {error && <div style={S.error}>{error}</div>}

        {loading && (
          <div style={S.grid}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ ...S.card, height: 180, background: "#F3F1EB" }} />
            ))}
          </div>
        )}

        {!loading && clusters.length > 0 && (
          <div style={S.grid}>
            {clusters.map((c, i) => {
              const m = intentOf(c.intent);
              return (
                <div key={i} style={{ ...S.card, borderTopColor: m.accent }}>
                  <div style={S.cardTop}>
                    <span style={{ ...S.badge, background: m.tint, color: m.accent }}>
                      {m.label}
                    </span>
                    <button style={S.copyBtn} onClick={() => copyCluster(c)}>
                      {copied === c.topic ? "Копирано" : "Копирай"}
                    </button>
                  </div>
                  <h3 style={S.topic}>{c.topic}</h3>
                  {c.pillar_page && (
                    <div style={S.pillar}>
                      <span style={S.pillarLabel}>Pillar</span> {c.pillar_page}
                    </div>
                  )}
                  <div style={S.tags}>
                    {(c.keywords || []).map((k, j) => (
                      <span key={j} style={S.tag}>{k}</span>
                    ))}
                  </div>
                  <div style={S.cardFoot}>{(c.keywords || []).length} думи</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const S = {
  page: { minHeight: "100vh", background: "#FBFAF7", fontFamily: "'Inter', system-ui, sans-serif", color: "#1C1D1F", padding: "48px 20px" },
  shell: { maxWidth: 960, margin: "0 auto" },
  header: { marginBottom: 28 },
  eyebrow: { fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "#8A5CB0", fontWeight: 600, marginBottom: 10 },
  h1: { fontFamily: "'Georgia', serif", fontSize: 40, lineHeight: 1.1, margin: "0 0 12px", fontWeight: 600 },
  sub: { fontSize: 15, lineHeight: 1.6, color: "#5B6470", maxWidth: 560, margin: 0 },
  inputCard: { background: "#fff", border: "1px solid #EAE7DF", borderRadius: 16, padding: 18, boxShadow: "0 1px 2px rgba(0,0,0,0.03)" },
  textarea: { width: "100%", minHeight: 150, border: "none", outline: "none", resize: "vertical", fontSize: 14.5, lineHeight: 1.7, fontFamily: "ui-monospace, 'SF Mono', monospace", color: "#1C1D1F", background: "transparent", boxSizing: "border-box" },
  controls: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, paddingTop: 14, borderTop: "1px solid #F0EDE5" },
  count: { fontSize: 13, color: "#9AA0A8" },
  primaryBtn: { background: "#1C1D1F", color: "#fff", border: "none", borderRadius: 10, padding: "10px 22px", fontSize: 14, fontWeight: 600, cursor: "pointer" },
  ghostBtn: { background: "transparent", color: "#1C1D1F", border: "1px solid #D8D4CA", borderRadius: 10, padding: "10px 18px", fontSize: 14, fontWeight: 500, cursor: "pointer" },
  error: { marginTop: 16, background: "#FDECEA", color: "#B4342A", padding: "12px 16px", borderRadius: 10, fontSize: 14 },
  grid: { marginTop: 28, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 },
  card: { background: "#fff", border: "1px solid #EAE7DF", borderTop: "3px solid #ccc", borderRadius: 14, padding: 18 },
  cardTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  badge: { fontSize: 11.5, fontWeight: 600, padding: "4px 10px", borderRadius: 20 },
  copyBtn: { background: "transparent", border: "none", color: "#9AA0A8", fontSize: 12.5, cursor: "pointer", fontWeight: 500 },
  topic: { fontSize: 18, margin: "0 0 8px", fontWeight: 600, lineHeight: 1.3 },
  pillar: { fontSize: 13, color: "#5B6470", marginBottom: 14, lineHeight: 1.5 },
  pillarLabel: { fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.08em", color: "#B0A99A", fontWeight: 700, marginRight: 4 },
  tags: { display: "flex", flexWrap: "wrap", gap: 6 },
  tag: { fontSize: 12.5, background: "#F5F3ED", color: "#3A3D42", padding: "5px 10px", borderRadius: 7 },
  cardFoot: { marginTop: 14, paddingTop: 12, borderTop: "1px solid #F0EDE5", fontSize: 12, color: "#B0A99A" },
};
