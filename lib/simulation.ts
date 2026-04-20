// AI-AEOS Simulation Engine
// Simulates NILM, Transformer forecasting, VAE anomaly detection, DQN scheduling

export type Appliance = {
  id: string;
  name: string;
  icon: string;
  category: "deferrable" | "critical" | "continuous";
  basePower: number; // watts
  color: string;
};

export const APPLIANCES: Appliance[] = [
  { id: "ev", name: "EV Charger", icon: "⚡", category: "deferrable", basePower: 7200, color: "#22d3ee" },
  { id: "washing", name: "Washing Machine", icon: "🌀", category: "deferrable", basePower: 900, color: "#a78bfa" },
  { id: "dishwasher", name: "Dishwasher", icon: "💧", category: "deferrable", basePower: 1200, color: "#60a5fa" },
  { id: "hvac", name: "HVAC", icon: "❄️", category: "continuous", basePower: 3500, color: "#34d399" },
  { id: "fridge", name: "Refrigerator", icon: "🧊", category: "critical", basePower: 150, color: "#f472b6" },
  { id: "lighting", name: "Lighting", icon: "💡", category: "critical", basePower: 200, color: "#fbbf24" },
  { id: "battery", name: "Home Battery", icon: "🔋", category: "continuous", basePower: 5000, color: "#fb923c" },
];

export type TariffSlot = { hour: number; rate: number; label: string };

export function generateTariff(): TariffSlot[] {
  return Array.from({ length: 24 }, (_, h) => {
    let rate: number;
    let label: string;
    if (h >= 23 || h < 6) { rate = 0.08 + Math.random() * 0.02; label = "off-peak"; }
    else if ((h >= 7 && h <= 9) || (h >= 17 && h <= 21)) { rate = 0.28 + Math.random() * 0.04; label = "peak"; }
    else { rate = 0.14 + Math.random() * 0.03; label = "mid"; }
    return { hour: h, rate: parseFloat(rate.toFixed(3)), label };
  });
}

export type ForecastPoint = {
  hour: string;
  baseline: number;
  optimized: number;
  lower: number;
  upper: number;
};

export function generateForecast(): ForecastPoint[] {
  const tariff = generateTariff();
  return Array.from({ length: 72 }, (_, i) => {
    const hour = i % 24;
    const dayOffset = Math.floor(i / 24);
    const label = `${["Today","Tmrw","D+2"][dayOffset]} ${String(hour).padStart(2,"0")}:00`;
    const base = 2.5 + Math.sin((hour - 8) * Math.PI / 12) * 1.8 + Math.random() * 0.4;
    const tariffFactor = tariff[hour].rate / 0.14;
    const optimized = tariffFactor > 1.5 ? base * 0.45 : base * 0.92;
    const uncertainty = 0.15 + (i / 72) * 0.3;
    return {
      hour: label,
      baseline: parseFloat(base.toFixed(2)),
      optimized: parseFloat(optimized.toFixed(2)),
      lower: parseFloat((optimized - uncertainty).toFixed(2)),
      upper: parseFloat((optimized + uncertainty).toFixed(2)),
    };
  });
}

export type NILMReading = {
  timestamp: string;
  total: number;
  appliances: Record<string, number>;
};

export function generateNILM(points = 48): NILMReading[] {
  return Array.from({ length: points }, (_, i) => {
    const hour = (i / 2) % 24;
    const isNight = hour < 6 || hour >= 23;
    const isPeak = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 21);
    const applianceVals: Record<string, number> = {
      fridge: 120 + Math.random() * 60,
      lighting: isNight ? 10 : isPeak ? 250 : 150 + Math.random() * 80,
      hvac: isPeak ? 3200 + Math.random() * 600 : 800 + Math.random() * 400,
      washing: (hour === 10 || hour === 14) ? 850 + Math.random() * 100 : 0,
      dishwasher: hour === 20 ? 1100 + Math.random() * 150 : 0,
      ev: isNight ? 7000 + Math.random() * 400 : 0,
      battery: hour >= 10 && hour <= 16 ? -2000 : hour >= 18 && hour <= 22 ? 2500 : 0,
    };
    const total = Object.values(applianceVals).reduce((a, b) => a + Math.max(0, b), 0);
    const mins = (i % 2) * 30;
    const label = `${String(Math.floor(i / 2)).padStart(2, "0")}:${mins === 0 ? "00" : "30"}`;
    return { timestamp: label, total: parseFloat((total / 1000).toFixed(2)), appliances: applianceVals };
  });
}

export type AnomalyEvent = {
  id: string;
  appliance: string;
  icon: string;
  severity: "low" | "medium" | "high";
  message: string;
  time: string;
  reconstructionError: number;
  threshold: number;
  resolved: boolean;
};

export function generateAnomalies(): AnomalyEvent[] {
  return [
    {
      id: "a1", appliance: "Dishwasher", icon: "💧", severity: "high",
      message: "Continuous cycling detected — possible pump motor fault",
      time: "02:28 ago", reconstructionError: 4.7, threshold: 2.0, resolved: false,
    },
    {
      id: "a2", appliance: "HVAC", icon: "❄️", severity: "medium",
      message: "Power draw 23% above seasonal baseline",
      time: "1h 14m ago", reconstructionError: 2.6, threshold: 2.0, resolved: false,
    },
    {
      id: "a3", appliance: "EV Charger", icon: "⚡", severity: "low",
      message: "Charge rate dropped unexpectedly, auto-resolved",
      time: "3h 02m ago", reconstructionError: 2.1, threshold: 2.0, resolved: true,
    },
  ];
}

export type ScheduleDecision = {
  appliance: string;
  icon: string;
  originalTime: string;
  scheduledTime: string;
  action: "delay_1h" | "delay_2h" | "run_now" | "skip";
  savings: number;
  reason: string;
  tariffBefore: number;
  tariffAfter: number;
};

export function generateSchedule(): ScheduleDecision[] {
  return [
    {
      appliance: "EV Charger", icon: "⚡",
      originalTime: "19:00", scheduledTime: "01:00",
      action: "delay_2h", savings: 1.84,
      reason: "Electricity 40% cheaper at 01:00. Battery full before 07:00.",
      tariffBefore: 0.31, tariffAfter: 0.09,
    },
    {
      appliance: "Washing Machine", icon: "🌀",
      originalTime: "18:30", scheduledTime: "22:30",
      action: "delay_1h", savings: 0.23,
      reason: "Peak hour ends at 22:00. Cycle completes before midnight.",
      tariffBefore: 0.29, tariffAfter: 0.12,
    },
    {
      appliance: "Dishwasher", icon: "💧",
      originalTime: "20:00", scheduledTime: "23:00",
      action: "delay_2h", savings: 0.19,
      reason: "Off-peak window starts 23:00. No comfort impact.",
      tariffBefore: 0.28, tariffAfter: 0.08,
    },
    {
      appliance: "Home Battery", icon: "🔋",
      originalTime: "Now", scheduledTime: "Now",
      action: "run_now", savings: 0.67,
      reason: "Discharging during peak. Offsets 2.1 kWh from grid.",
      tariffBefore: 0.31, tariffAfter: 0.0,
    },
  ];
}

export type KPIData = {
  costReduction: number;
  parBefore: number;
  parAfter: number;
  co2Reduction: number;
  comfortViolations: number;
  nilmAccuracy: number;
  schedulingLatency: number;
  dailySavings: number;
  monthlySavings: number;
};

export function generateKPIs(): KPIData {
  return {
    costReduction: 47.3 + (Math.random() - 0.5) * 2,
    parBefore: 3.4,
    parAfter: 1.9 + (Math.random() - 0.5) * 0.1,
    co2Reduction: 22 + (Math.random() - 0.5) * 4,
    comfortViolations: 0.3,
    nilmAccuracy: 97,
    schedulingLatency: 143 + Math.floor(Math.random() * 10),
    dailySavings: 2.93 + (Math.random() - 0.5) * 0.3,
    monthlySavings: 53.1 + (Math.random() - 0.5) * 2,
  };
}
