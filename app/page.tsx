"use client";
import { useState, useEffect, useCallback } from "react";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
  ReferenceLine, RadarChart, PolarGrid, PolarAngleAxis, Radar
} from "recharts";
import {
  generateKPIs, generateForecast, generateNILM,
  generateAnomalies, generateSchedule, generateTariff,
  APPLIANCES, type KPIData, type AnomalyEvent, type ScheduleDecision
} from "@/lib/simulation";

const fmt = (n: number, d = 1) => n.toFixed(d);
const currency = (n: number) => `£${n.toFixed(2)}`;

const NAV_ITEMS = ["Overview", "Forecast", "NILM", "Scheduler", "Anomalies", "Federated"];

export default function Dashboard() {
  const [tab, setTab] = useState("Overview");
  const [kpis, setKpis] = useState<KPIData | null>(null);
  const [forecast, setForecast] = useState<ReturnType<typeof generateForecast>>([]);
  const [nilm, setNilm] = useState<ReturnType<typeof generateNILM>>([]);
  const [anomalies, setAnomalies] = useState<AnomalyEvent[]>([]);
  const [schedule, setSchedule] = useState<ScheduleDecision[]>([]);
  const [tariff, setTariff] = useState<ReturnType<typeof generateTariff>>([]);
  const [tick, setTick] = useState(0);
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());

  const refresh = useCallback(() => {
    setKpis(generateKPIs());
    setForecast(generateForecast());
    setNilm(generateNILM());
    setAnomalies(generateAnomalies());
    setSchedule(generateSchedule());
    setTariff(generateTariff());
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const iv = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (tick > 0) setKpis(generateKPIs());
  }, [tick]);

  if (!kpis) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#22d3ee" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>⚡</div>
        <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18 }}>INITIALISING AI-AEOS...</div>
      </div>
    </div>
  );

  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const dateStr = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  const resolveAnomaly = (id: string) => setResolvedIds(s => new Set([...s, id]));

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      {/* HEADER */}
      <header style={{
        borderBottom: "1px solid var(--border)",
        background: "rgba(12, 18, 32, 0.95)",
        backdropFilter: "blur(12px)",
        position: "sticky", top: 0, zIndex: 50,
        padding: "0 24px"
      }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", display: "flex", alignItems: "center", gap: 20, height: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: "linear-gradient(135deg, #22d3ee, #4ade80)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, boxShadow: "0 0 16px rgba(34,211,238,0.3)"
            }}>⚡</div>
            <div>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 16, color: "#22d3ee", letterSpacing: "0.05em" }}>AI-AEOS</div>
              <div style={{ fontSize: 10, color: "var(--text-secondary)", letterSpacing: "0.08em" }}>APPLIANCE ENERGY OPTIMIZATION</div>
            </div>
          </div>

          <nav style={{ display: "flex", gap: 4, flex: 1, justifyContent: "center" }}>
            {NAV_ITEMS.map(item => (
              <button key={item} onClick={() => setTab(item)} style={{
                padding: "6px 14px", borderRadius: 6, border: "none", cursor: "pointer",
                fontSize: 12, fontFamily: "'JetBrains Mono', monospace", fontWeight: 500,
                background: tab === item ? "rgba(34,211,238,0.12)" : "transparent",
                color: tab === item ? "#22d3ee" : "var(--text-secondary)",
                borderBottom: tab === item ? "2px solid #22d3ee" : "2px solid transparent",
                transition: "all 0.2s"
              }}>{item}</button>
            ))}
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 11, color: "var(--text-secondary)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div className="pulse-dot" />
              <span style={{ color: "#4ade80" }}>LIVE</span>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ color: "var(--text-primary)", fontSize: 13, fontWeight: 600 }}>{timeStr}</div>
              <div>{dateStr}</div>
            </div>
            <button onClick={refresh} style={{
              padding: "6px 12px", borderRadius: 6, border: "1px solid var(--border-bright)",
              background: "transparent", color: "#22d3ee", cursor: "pointer", fontSize: 11,
              fontFamily: "inherit"
            }}>↻ REFRESH</button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1400, margin: "0 auto", padding: "24px" }}>
        {tab === "Overview" && <OverviewTab kpis={kpis} tariff={tariff} schedule={schedule} nilm={nilm} />}
        {tab === "Forecast" && <ForecastTab forecast={forecast} />}
        {tab === "NILM" && <NILMTab nilm={nilm} />}
        {tab === "Scheduler" && <SchedulerTab schedule={schedule} tariff={tariff} />}
        {tab === "Anomalies" && <AnomaliesTab anomalies={anomalies} resolvedIds={resolvedIds} onResolve={resolveAnomaly} />}
        {tab === "Federated" && <FederatedTab />}
      </main>
    </div>
  );
}

/* ═══════════════════════════════════════
   OVERVIEW TAB
═══════════════════════════════════════ */
function OverviewTab({ kpis, tariff, schedule, nilm }: {
  kpis: KPIData;
  tariff: ReturnType<typeof generateTariff>;
  schedule: ScheduleDecision[];
  nilm: ReturnType<typeof generateNILM>;
}) {
  const currentHour = new Date().getHours();
  const currentTariff = tariff[currentHour];

  const kpiCards = [
    { label: "Cost Reduction", value: `${fmt(kpis.costReduction)}%`, sub: "vs no-optimisation", color: "#22d3ee", icon: "💰" },
    { label: "Daily Savings", value: currency(kpis.dailySavings), sub: `£${fmt(kpis.monthlySavings, 0)}/mo projected`, color: "#4ade80", icon: "📉" },
    { label: "PAR Reduction", value: `${fmt(kpis.parBefore, 1)} → ${fmt(kpis.parAfter, 1)}`, sub: "peak-to-average ratio", color: "#a78bfa", icon: "⚡" },
    { label: "CO₂ Saved", value: `${fmt(kpis.co2Reduction)}%`, sub: "vs baseline grid mix", color: "#fb923c", icon: "🌱" },
    { label: "Comfort Compliance", value: `${fmt(100 - kpis.comfortViolations, 1)}%`, sub: `${kpis.comfortViolations}% violations`, color: "#4ade80", icon: "✅" },
    { label: "NILM Accuracy", value: `${kpis.nilmAccuracy}%`, sub: "EV F1-score on UK-DALE", color: "#fbbf24", icon: "🔍" },
    { label: "Decision Latency", value: `${kpis.schedulingLatency}ms`, sub: "edge inference loop", color: "#22d3ee", icon: "⚙️" },
    { label: "Current Tariff", value: `£${currentTariff.rate}/kWh`, sub: currentTariff.label.toUpperCase(), color: currentTariff.label === "peak" ? "#f87171" : currentTariff.label === "off-peak" ? "#4ade80" : "#fbbf24", icon: "🔌" },
  ];

  const lastNilm = nilm[nilm.length - 1];
  const breakdown = lastNilm ? APPLIANCES.map(a => ({
    name: a.name, value: parseFloat(((lastNilm.appliances[a.id] || 0) / 1000).toFixed(2)), color: a.color, icon: a.icon
  })).filter(a => a.value > 0) : [];

  const radarData = [
    { metric: "Cost", value: kpis.costReduction, max: 60 },
    { metric: "Comfort", value: 100 - kpis.comfortViolations, max: 100 },
    { metric: "PAR", value: (1 - kpis.parAfter / kpis.parBefore) * 100, max: 60 },
    { metric: "CO₂", value: kpis.co2Reduction, max: 30 },
    { metric: "NILM", value: kpis.nilmAccuracy, max: 100 },
  ];

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPI Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        {kpiCards.map(card => (
          <div key={card.label} className="card" style={{ padding: "16px 20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <div style={{ fontSize: 10, color: "var(--text-secondary)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{card.label}</div>
              <div style={{ fontSize: 18 }}>{card.icon}</div>
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: card.color, fontFamily: "'Syne', sans-serif", lineHeight: 1 }}>{card.value}</div>
            <div style={{ fontSize: 10, color: "var(--text-secondary)", marginTop: 6 }}>{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Row 2 */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
        {/* Tariff heatmap */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>24-HOUR TARIFF SIGNAL (£/kWh)</div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={tariff} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="hour" tick={{ fill: "#475569", fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ background: "#0f1929", border: "1px solid rgba(34,211,238,0.3)", borderRadius: 8, fontSize: 11 }}
                formatter={(v) => [`£${String(v)}/kWh`, "Rate"]}
                labelFormatter={h => `Hour ${h}:00`}
              />
              <Bar dataKey="rate" radius={[3, 3, 0, 0]}>
                {tariff.map((entry, i) => (
                  <rect key={i} fill={entry.label === "peak" ? "#f87171" : entry.label === "off-peak" ? "#4ade80" : "#fbbf24"} />
                ))}
              </Bar>
              {/* Use one-color bars via cell */}
              {tariff.map((_, i) => null)}
            </BarChart>
          </ResponsiveContainer>
          {/* Manual bar render */}
          <TariffBars tariff={tariff} currentHour={currentHour} />
        </div>

        {/* Radar */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, letterSpacing: "0.08em" }}>SYSTEM PERFORMANCE</div>
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(34,211,238,0.1)" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: "#64748b", fontSize: 10 }} />
              <Radar dataKey="value" stroke="#22d3ee" fill="rgba(34,211,238,0.15)" strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3: Live load + Schedule summary */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>CURRENT APPLIANCE LOAD</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {breakdown.map(a => (
              <div key={a.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 20, fontSize: 14 }}>{a.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}>
                    <span style={{ color: "var(--text-primary)" }}>{a.name}</span>
                    <span style={{ color: a.color, fontWeight: 600 }}>{a.value} kW</span>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.05)" }}>
                    <div style={{ height: 4, borderRadius: 2, background: a.color, width: `${Math.min(100, (a.value / 8) * 100)}%`, transition: "width 0.5s" }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>DQN SCHEDULE DECISIONS</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {schedule.map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: "rgba(255,255,255,0.02)", borderRadius: 6, border: "1px solid var(--border)" }}>
                <span style={{ fontSize: 16 }}>{s.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: "var(--text-primary)", fontWeight: 600 }}>{s.appliance}</div>
                  <div style={{ fontSize: 10, color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.originalTime} → {s.scheduledTime}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, color: "#4ade80", fontWeight: 700 }}>+{currency(s.savings)}</div>
                  <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>saved</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, padding: "8px 12px", background: "rgba(74,222,128,0.08)", borderRadius: 6, display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Total daily savings</span>
            <span style={{ fontSize: 13, color: "#4ade80", fontWeight: 700 }}>{currency(schedule.reduce((a, s) => a + s.savings, 0))}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function TariffBars({ tariff, currentHour }: { tariff: ReturnType<typeof generateTariff>; currentHour: number }) {
  return (
    <div style={{ display: "flex", gap: 2, height: 40, alignItems: "flex-end", marginTop: 8 }}>
      {tariff.map((t, i) => {
        const pct = (t.rate / 0.35) * 100;
        const color = t.label === "peak" ? "#f87171" : t.label === "off-peak" ? "#4ade80" : "#fbbf24";
        return (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{
              width: "100%", background: color, borderRadius: "2px 2px 0 0",
              height: `${pct}%`, opacity: i === currentHour ? 1 : 0.5,
              boxShadow: i === currentHour ? `0 0 8px ${color}` : "none",
              transition: "all 0.3s"
            }} />
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════
   FORECAST TAB
═══════════════════════════════════════ */
function ForecastTab({ forecast }: { forecast: ReturnType<typeof generateForecast> }) {
  const [horizon, setHorizon] = useState<24 | 48 | 72>(24);
  const data = forecast.slice(0, horizon);

  const totalBaselineCost = data.reduce((a, d) => a + d.baseline * 0.18, 0);
  const totalOptCost = data.reduce((a, d) => a + d.optimized * 0.18, 0);
  const saving = totalBaselineCost - totalOptCost;

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 20, color: "#22d3ee" }}>Transformer Demand Forecast</div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>96-step input → 72-hour probabilistic forecast with pinball loss uncertainty</div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {([24, 48, 72] as const).map(h => (
            <button key={h} onClick={() => setHorizon(h)} style={{
              padding: "6px 14px", borderRadius: 6, border: "1px solid var(--border)",
              background: horizon === h ? "rgba(34,211,238,0.12)" : "transparent",
              color: horizon === h ? "#22d3ee" : "var(--text-secondary)",
              cursor: "pointer", fontSize: 12, fontFamily: "inherit"
            }}>{h}h</button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        {[
          { label: "Baseline Cost", value: `£${fmt(totalBaselineCost, 2)}`, color: "#f87171" },
          { label: "Optimized Cost", value: `£${fmt(totalOptCost, 2)}`, color: "#4ade80" },
          { label: "Projected Saving", value: `£${fmt(saving, 2)}`, color: "#22d3ee" },
        ].map(k => (
          <div key={k.label} className="card" style={{ padding: "14px 18px" }}>
            <div style={{ fontSize: 10, color: "var(--text-secondary)", letterSpacing: "0.08em", marginBottom: 6 }}>{k.label.toUpperCase()}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: k.color, fontFamily: "'Syne', sans-serif" }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 16, letterSpacing: "0.08em" }}>DEMAND FORECAST (kWh) — BASELINE vs OPTIMIZED WITH UNCERTAINTY BAND</div>
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={data} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="gradBaseline" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f87171" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradOpt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradBand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.08} />
                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(34,211,238,0.05)" />
            <XAxis dataKey="hour" tick={{ fill: "#475569", fontSize: 9 }} tickLine={false} axisLine={false} interval={Math.floor(horizon / 8)} />
            <YAxis tick={{ fill: "#475569", fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: "#0f1929", border: "1px solid rgba(34,211,238,0.3)", borderRadius: 8, fontSize: 11 }} />
            <Legend wrapperStyle={{ fontSize: 11, color: "#64748b" }} />
            <Area type="monotone" dataKey="upper" stroke="none" fill="url(#gradBand)" name="Uncertainty" />
            <Area type="monotone" dataKey="lower" stroke="none" fill="var(--bg-card)" name=" " />
            <Area type="monotone" dataKey="baseline" stroke="#f87171" strokeWidth={2} fill="url(#gradBaseline)" name="Baseline" dot={false} />
            <Area type="monotone" dataKey="optimized" stroke="#22d3ee" strokeWidth={2} fill="url(#gradOpt)" name="Optimized" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, letterSpacing: "0.08em" }}>MODEL SPECIFICATIONS</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginTop: 12 }}>
          {[
            { k: "Architecture", v: "Transformer Seq2Seq" },
            { k: "Input Window", v: "96 steps (24h @ 15min)" },
            { k: "Output Horizon", v: "72h probabilistic" },
            { k: "Loss Function", v: "MSE + Pinball" },
            { k: "RMSE", v: "0.18 kWh/h" },
            { k: "Attention Heads", v: "8 multi-head" },
            { k: "Training Data", v: "UK-DALE 4.5yr" },
            { k: "Inference", v: "<50ms on edge" },
          ].map(s => (
            <div key={s.k} style={{ padding: "10px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 6, border: "1px solid var(--border)" }}>
              <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 4 }}>{s.k}</div>
              <div style={{ fontSize: 12, color: "#22d3ee", fontWeight: 600 }}>{s.v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   NILM TAB
═══════════════════════════════════════ */
function NILMTab({ nilm }: { nilm: ReturnType<typeof generateNILM> }) {
  const [selected, setSelected] = useState<string[]>(["ev", "hvac", "washing"]);

  const colors: Record<string, string> = {};
  APPLIANCES.forEach(a => colors[a.id] = a.color);

  const chartData = nilm.map(n => ({
    time: n.timestamp,
    total: n.total,
    ...Object.fromEntries(APPLIANCES.map(a => [a.id, parseFloat(((n.appliances[a.id] || 0) / 1000).toFixed(2))]))
  }));

  const accuracyData = [
    { appliance: "EV Charger", f1: 0.97, precision: 0.98, recall: 0.96 },
    { appliance: "HVAC", f1: 0.94, precision: 0.93, recall: 0.95 },
    { appliance: "Dishwasher", f1: 0.91, precision: 0.90, recall: 0.92 },
    { appliance: "Washing M.", f1: 0.89, precision: 0.88, recall: 0.91 },
    { appliance: "Fridge", f1: 0.96, precision: 0.95, recall: 0.97 },
    { appliance: "Lighting", f1: 0.87, precision: 0.86, recall: 0.88 },
  ];

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 20, color: "#22d3ee" }}>Non-Intrusive Load Monitoring</div>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>CNN-LSTM hybrid — disaggregates per-appliance consumption from single aggregate meter</div>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>APPLIANCE FILTER</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {APPLIANCES.map(a => (
            <button key={a.id} onClick={() => setSelected(s => s.includes(a.id) ? s.filter(x => x !== a.id) : [...s, a.id])} style={{
              padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: 11,
              border: `1px solid ${selected.includes(a.id) ? a.color : "var(--border)"}`,
              background: selected.includes(a.id) ? `${a.color}18` : "transparent",
              color: selected.includes(a.id) ? a.color : "var(--text-secondary)",
              fontFamily: "inherit", transition: "all 0.15s"
            }}>{a.icon} {a.name}</button>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>DISAGGREGATED LOAD (kW) — LAST 24 HOURS</div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={chartData} margin={{ top: 0, right: 20, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(34,211,238,0.05)" />
            <XAxis dataKey="time" tick={{ fill: "#475569", fontSize: 9 }} tickLine={false} axisLine={false} interval={5} />
            <YAxis tick={{ fill: "#475569", fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: "#0f1929", border: "1px solid rgba(34,211,238,0.3)", borderRadius: 8, fontSize: 11 }} />
            <defs>
              {APPLIANCES.map(a => (
                <linearGradient key={a.id} id={`grad-${a.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={a.color} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={a.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            {APPLIANCES.filter(a => selected.includes(a.id)).map(a => (
              <Area key={a.id} type="monotone" dataKey={a.id} stroke={a.color} strokeWidth={1.5}
                fill={`url(#grad-${a.id})`} name={a.name} dot={false} stackId="1" />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>NILM ACCURACY METRICS (UK-DALE)</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {accuracyData.map(row => (
            <div key={row.appliance} style={{ display: "grid", gridTemplateColumns: "140px 1fr 60px 60px 60px", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 11, color: "var(--text-primary)" }}>{row.appliance}</span>
              <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.05)" }}>
                <div style={{ height: 6, borderRadius: 3, background: `linear-gradient(90deg, #22d3ee, #4ade80)`, width: `${row.f1 * 100}%` }} />
              </div>
              <span style={{ fontSize: 11, color: "#22d3ee", textAlign: "right" }}>F1: {row.f1}</span>
              <span style={{ fontSize: 11, color: "var(--text-secondary)", textAlign: "right" }}>P:{row.precision}</span>
              <span style={{ fontSize: 11, color: "var(--text-secondary)", textAlign: "right" }}>R:{row.recall}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   SCHEDULER TAB
═══════════════════════════════════════ */
function SchedulerTab({ schedule, tariff }: { schedule: ScheduleDecision[]; tariff: ReturnType<typeof generateTariff> }) {
  const actionColor = (a: string) => a === "run_now" ? "#22d3ee" : a === "skip" ? "#f87171" : "#4ade80";
  const actionLabel = (a: string) => ({ run_now: "RUN NOW", delay_1h: "DELAY +1H", delay_2h: "DELAY +2H", skip: "SKIP" }[a] || a);

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 20, color: "#22d3ee" }}>DQN Reinforcement Learning Scheduler</div>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>Deep Q-Network with experience replay — optimises cost, comfort, CO₂ and appliance wear simultaneously</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        {[
          { label: "Actions Available", value: "4", sub: "run_now · delay_1h · delay_2h · skip", color: "#22d3ee" },
          { label: "Decision Cycle", value: "15min", sub: "matches meter resolution", color: "#a78bfa" },
          { label: "Reward Weights", value: "4-objective", sub: "cost · PAR · CO₂ · wear", color: "#fbbf24" },
          { label: "Comfort Violations", value: "0.3%", sub: "hard constraint satisfaction", color: "#4ade80" },
        ].map(k => (
          <div key={k.label} className="card" style={{ padding: "16px 18px" }}>
            <div style={{ fontSize: 10, color: "var(--text-secondary)", letterSpacing: "0.08em", marginBottom: 6 }}>{k.label.toUpperCase()}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: k.color, fontFamily: "'Syne', sans-serif" }}>{k.value}</div>
            <div style={{ fontSize: 10, color: "var(--text-secondary)", marginTop: 4 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {schedule.map((s, i) => (
          <div key={i} className="card" style={{ padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ fontSize: 32 }}>{s.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 16 }}>{s.appliance}</span>
                  <span className="tag" style={{ background: `${actionColor(s.action)}18`, color: actionColor(s.action), border: `1px solid ${actionColor(s.action)}44` }}>
                    {actionLabel(s.action)}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5 }}>{s.reason}</div>
              </div>
              <div style={{ display: "flex", gap: 20, textAlign: "center" }}>
                <div>
                  <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 2 }}>ORIGINAL</div>
                  <div style={{ fontSize: 15, color: "#f87171", fontWeight: 600 }}>{s.originalTime}</div>
                  <div style={{ fontSize: 10, color: "#f87171" }}>£{s.tariffBefore}/kWh</div>
                </div>
                <div style={{ fontSize: 20, color: "var(--text-muted)", alignSelf: "center" }}>→</div>
                <div>
                  <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 2 }}>SCHEDULED</div>
                  <div style={{ fontSize: 15, color: "#4ade80", fontWeight: 600 }}>{s.scheduledTime}</div>
                  <div style={{ fontSize: 10, color: "#4ade80" }}>£{s.tariffAfter}/kWh</div>
                </div>
                <div style={{ borderLeft: "1px solid var(--border)", paddingLeft: 20 }}>
                  <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 2 }}>SAVING</div>
                  <div style={{ fontSize: 20, color: "#4ade80", fontWeight: 700 }}>+£{s.savings.toFixed(2)}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>MULTI-OBJECTIVE REWARD FUNCTION</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#a78bfa", background: "rgba(167,139,250,0.05)", padding: 16, borderRadius: 8, border: "1px solid rgba(167,139,250,0.15)", lineHeight: 1.8 }}>
          <span style={{ color: "var(--text-secondary)" }}>R(s,a) = </span>
          <span style={{ color: "#22d3ee" }}>α·ΔCost</span>
          <span style={{ color: "var(--text-secondary)" }}> + </span>
          <span style={{ color: "#4ade80" }}>β·ΔPAR</span>
          <span style={{ color: "var(--text-secondary)" }}> + </span>
          <span style={{ color: "#fbbf24" }}>γ·ΔCO₂</span>
          <span style={{ color: "var(--text-secondary)" }}> − </span>
          <span style={{ color: "#f87171" }}>λ·Discomfort</span>
          <span style={{ color: "var(--text-secondary)" }}> − </span>
          <span style={{ color: "#fb923c" }}>μ·Wear</span>
          <br />
          <span style={{ color: "var(--text-secondary)", fontSize: 10 }}>α=0.4  β=0.25  γ=0.15  λ=∞ (hard)  μ=0.2</span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   ANOMALIES TAB
═══════════════════════════════════════ */
function AnomaliesTab({ anomalies, resolvedIds, onResolve }: {
  anomalies: AnomalyEvent[];
  resolvedIds: Set<string>;
  onResolve: (id: string) => void;
}) {
  const vaeData = Array.from({ length: 60 }, (_, i) => ({
    t: i,
    normal: 0.8 + Math.random() * 0.4,
    anomaly: i > 45 ? 3.2 + Math.random() * 1.8 : null,
    threshold: 2.0,
  }));

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 20, color: "#22d3ee" }}>VAE Anomaly Detection</div>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>Per-appliance Variational Autoencoder — reconstruction error &gt;2σ triggers alert in &lt;30 minutes</div>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>RECONSTRUCTION ERROR — DISHWASHER (ANOMALY DETECTED)</div>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={vaeData} margin={{ top: 0, right: 20, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(34,211,238,0.05)" />
            <XAxis dataKey="t" tick={{ fill: "#475569", fontSize: 9 }} tickLine={false} axisLine={false} label={{ value: "Minutes", position: "insideBottom", fill: "#475569", fontSize: 10 }} />
            <YAxis tick={{ fill: "#475569", fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: "#0f1929", border: "1px solid rgba(34,211,238,0.3)", borderRadius: 8, fontSize: 11 }} />
            <ReferenceLine y={2.0} stroke="#fbbf24" strokeDasharray="5 5" label={{ value: "2σ threshold", fill: "#fbbf24", fontSize: 10, position: "right" }} />
            <Line type="monotone" dataKey="normal" stroke="#22d3ee" strokeWidth={1.5} dot={false} name="Recon. Error" />
            <Line type="monotone" dataKey="anomaly" stroke="#f87171" strokeWidth={2} dot={false} name="Anomaly Zone" connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {anomalies.map(a => {
          const resolved = a.resolved || resolvedIds.has(a.id);
          return (
            <div key={a.id} className="card" style={{ padding: 20, opacity: resolved ? 0.5 : 1, transition: "opacity 0.3s" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ fontSize: 28 }}>{a.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                    <span style={{ fontWeight: 700 }}>{a.appliance}</span>
                    <span className={`tag tag-${a.severity}`}>{a.severity.toUpperCase()}</span>
                    {resolved && <span className="tag tag-low">RESOLVED</span>}
                    <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>{a.time}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{a.message}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                    Reconstruction error: <span style={{ color: "#f87171" }}>{a.reconstructionError}σ</span> / threshold: <span style={{ color: "#fbbf24" }}>{a.threshold}σ</span>
                  </div>
                </div>
                {!resolved && (
                  <button onClick={() => onResolve(a.id)} style={{
                    padding: "8px 16px", borderRadius: 6, border: "1px solid rgba(74,222,128,0.3)",
                    background: "rgba(74,222,128,0.08)", color: "#4ade80", cursor: "pointer",
                    fontSize: 11, fontFamily: "inherit", fontWeight: 600
                  }}>RESOLVE</button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>VAE SPECIFICATIONS</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
          {[
            { k: "Architecture", v: "Variational AE" },
            { k: "Latent Dim", v: "32" },
            { k: "Detection Lag", v: "<30 min" },
            { k: "Per-appliance", v: "Yes — individual models" },
            { k: "Threshold", v: "μ + 2σ recon. error" },
            { k: "Training", v: "2–4 weeks normal data" },
            { k: "False Positive Rate", v: "<2.1%" },
            { k: "Inference", v: "Continuous edge loop" },
          ].map(s => (
            <div key={s.k} style={{ padding: "10px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 6, border: "1px solid var(--border)" }}>
              <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 4 }}>{s.k}</div>
              <div style={{ fontSize: 12, color: "#22d3ee", fontWeight: 600 }}>{s.v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   FEDERATED LEARNING TAB
═══════════════════════════════════════ */
function FederatedTab() {
  const homes = [
    { id: "H-001", location: "London, UK", status: "active", rounds: 142, contribution: 18.4, dataset: "UK-DALE" },
    { id: "H-002", location: "Manchester, UK", status: "active", rounds: 138, contribution: 16.1, dataset: "REFIT" },
    { id: "H-003", location: "Vancouver, CA", status: "syncing", rounds: 97, contribution: 14.8, dataset: "AMPds2" },
    { id: "H-004", location: "Birmingham, UK", status: "active", rounds: 155, contribution: 19.2, dataset: "REFIT" },
    { id: "H-005", location: "Edinburgh, UK", status: "idle", rounds: 61, contribution: 9.3, dataset: "UK-DALE" },
    { id: "H-006", location: "Bristol, UK", status: "active", rounds: 129, contribution: 15.7, dataset: "REFIT" },
  ];

  const privacySteps = [
    { icon: "🏠", label: "Local Training", desc: "Model trained on local data only. Raw data never leaves device." },
    { icon: "🔐", label: "Weight Extraction", desc: "Only model gradients extracted. No personal consumption records included." },
    { icon: "📡", label: "Encrypted Upload", desc: "Weights encrypted in transit. TLS 1.3 + differential privacy noise." },
    { icon: "🌐", label: "FedAvg Aggregation", desc: "Server aggregates weights via McMahan et al. FedAvg algorithm." },
    { icon: "⬇️", label: "Global Model Push", desc: "Improved global model distributed back. Each home benefits from all others." },
  ];

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 20, color: "#22d3ee" }}>Federated Learning Network</div>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>Share model weights — never raw data. Privacy-preserving cross-home learning via FedAvg.</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        {[
          { label: "Active Homes", value: homes.filter(h => h.status === "active").length.toString(), color: "#4ade80" },
          { label: "Total Rounds", value: homes.reduce((a, h) => a + h.rounds, 0).toString(), color: "#22d3ee" },
          { label: "Avg Improvement", value: "+3.8%", sub: "per federated round", color: "#a78bfa" },
          { label: "Data Shared", value: "0 bytes", sub: "raw data never leaves home", color: "#fbbf24" },
        ].map(k => (
          <div key={k.label} className="card" style={{ padding: "16px 18px" }}>
            <div style={{ fontSize: 10, color: "var(--text-secondary)", letterSpacing: "0.08em", marginBottom: 6 }}>{k.label.toUpperCase()}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: k.color, fontFamily: "'Syne', sans-serif" }}>{k.value}</div>
            {k.sub && <div style={{ fontSize: 10, color: "var(--text-secondary)", marginTop: 4 }}>{k.sub}</div>}
          </div>
        ))}
      </div>

      {/* Privacy pipeline */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 16, letterSpacing: "0.08em" }}>PRIVACY-PRESERVING PIPELINE</div>
        <div style={{ display: "flex", gap: 0, alignItems: "stretch" }}>
          {privacySteps.map((step, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", position: "relative" }}>
              {i < privacySteps.length - 1 && (
                <div style={{ position: "absolute", right: 0, top: 18, width: "50%", height: 2, background: "linear-gradient(90deg, #22d3ee, transparent)", zIndex: 0 }} />
              )}
              {i > 0 && (
                <div style={{ position: "absolute", left: 0, top: 18, width: "50%", height: 2, background: "linear-gradient(90deg, transparent, #22d3ee)", zIndex: 0 }} />
              )}
              <div style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(34,211,238,0.1)", border: "2px solid var(--border-bright)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, position: "relative", zIndex: 1 }}>{step.icon}</div>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#22d3ee", marginTop: 8 }}>{step.label}</div>
              <div style={{ fontSize: 10, color: "var(--text-secondary)", marginTop: 4, padding: "0 8px" }}>{step.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Home nodes */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 12, letterSpacing: "0.08em" }}>PARTICIPATING NODES</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
          {homes.map(h => (
            <div key={h.id} style={{ padding: "12px 14px", background: "rgba(255,255,255,0.02)", borderRadius: 8, border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontWeight: 700, fontSize: 12, color: "#22d3ee" }}>{h.id}</span>
                <span className={`tag tag-${h.status === "active" ? "low" : h.status === "syncing" ? "mid" : "medium"}`}>
                  {h.status.toUpperCase()}
                </span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>📍 {h.location}</div>
              <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>Dataset: {h.dataset}</div>
              <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>Rounds: {h.rounds} | Weight: {h.contribution}%</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
