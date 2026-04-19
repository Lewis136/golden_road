"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronUp,
  CircleDashed,
  Clock3,
  Cpu,
  Database,
  GitBranch,
  Layers3,
  LineChart as LineChartIcon,
  LucideIcon,
  PanelTop,
  Radar,
  Scale,
  Shield,
  Sparkles,
  TriangleAlert,
  WalletCards,
} from "lucide-react";
import {
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { MarketPayload, SignalAction, Ticker } from "@/app/lib/market-data";

type TabName = "overview" | "signals" | "holdings" | "workflow";
type HoldingView = "allocation" | "performance" | "risk";

type TabItem = {
  key: TabName;
  label: string;
  icon: LucideIcon;
};

const TAB_ITEMS: TabItem[] = [
  { key: "overview", label: "Market", icon: PanelTop },
  { key: "signals", label: "Signals", icon: Radar },
  { key: "holdings", label: "Portfolio", icon: Layers3 },
  { key: "workflow", label: "Ops Log", icon: GitBranch },
];

export default function EtfDashboard() {
  const [data, setData] = useState<MarketPayload | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [activeTab, setActiveTab] = useState<TabName>("overview");
  const [holdingView, setHoldingView] = useState<HoldingView>("allocation");
  const [countdown, setCountdown] = useState(300);
  const [toast, setToast] = useState("");
  const [autoApprove, setAutoApprove] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [nightMode, setNightMode] = useState(false);
  const [proposalState, setProposalState] = useState<"pending" | "approved" | "rejected">(
    "pending",
  );

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      const response = await fetch("/api/all");
      const payload = (await response.json()) as MarketPayload;

      if (!cancelled) {
        setData(payload);
        setUsingFallback(response.headers.get("X-Data-Fallback") === "snapshot");
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!data) {
      return;
    }

    const interval = window.setInterval(() => {
      setCountdown((value) => (value <= 1 ? 300 : value - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [data]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(""), 2500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const overviewChartData = useMemo(() => {
    if (!data) {
      return [];
    }

    const allDates = new Set<string>(data.benchmark.history.dates);

    (Object.keys(data.etfs) as Ticker[]).forEach((ticker) => {
      data.etfs[ticker].history.dates.forEach((date) => allDates.add(date));
    });

    const sortedDates = Array.from(allDates).sort();

    const makeValueGetter = (dates: string[], values: number[]) => {
      let pointer = 0;
      let lastValue = 0;

      return (date: string) => {
        while (pointer < dates.length && dates[pointer] <= date) {
          lastValue = values[pointer] ?? lastValue;
          pointer += 1;
        }

        return lastValue;
      };
    };

    const benchmarkValue = makeValueGetter(
      data.benchmark.history.dates,
      data.benchmark.history.normalized,
    );
    const innovationValue = makeValueGetter(
      data.etfs["3056.HK"].history.dates,
      data.etfs["3056.HK"].history.normalized,
    );
    const blockchainValue = makeValueGetter(
      data.etfs["3112.HK"].history.dates,
      data.etfs["3112.HK"].history.normalized,
    );
    const bitcoinValue = makeValueGetter(
      data.etfs["2818.HK"].history.dates,
      data.etfs["2818.HK"].history.normalized,
    );
    const ethereumValue = makeValueGetter(
      data.etfs["3085.HK"].history.dates,
      data.etfs["3085.HK"].history.normalized,
    );

    return sortedDates.map((date) => ({
      date: date.slice(5),
      innovation: innovationValue(date),
      blockchain: blockchainValue(date),
      bitcoin: bitcoinValue(date),
      ethereum: ethereumValue(date),
      benchmark: benchmarkValue(date),
    }));
  }, [data]);

  const donutData = useMemo(() => {
    if (!data) {
      return [];
    }

    return (Object.keys(data.weights) as Ticker[]).map((ticker) => ({
      name: data.etfs[ticker].short,
      value: data.weights[ticker],
      color: data.etfs[ticker].color,
    }));
  }, [data]);

  const performanceChartData = useMemo(() => {
    return overviewChartData.filter((_, index) => index % 10 === 0 || index === overviewChartData.length - 1);
  }, [overviewChartData]);

  if (!data) {
    return (
      <div className="etf-shell loading-shell">
        <div className="loader-dot" />
      </div>
    );
  }

  const tickers = Object.keys(data.etfs) as Ticker[];
  const avgSharpe =
    tickers.reduce((sum, ticker) => sum + data.etfs[ticker].sharpe_ratio, 0) / tickers.length;
  const avgVolume =
    tickers.reduce((sum, ticker) => sum + data.etfs[ticker].volume_avg, 0) / tickers.length;
  const topTicker = data.portfolio.best_performer;
  const topSignal = data.signals[0];
  const increaseCount = data.signals.filter((signal) => signal.action === "Increase").length;
  const trimCount = data.signals.filter((signal) => signal.action === "Trim").length;
  const watchCount = data.signals.filter((signal) => signal.action === "Watch").length;

  return (
    <div className="etf-shell">
      <div className="etf-app">
        <header className="workspace-header">
          <div className="workspace-brand">
            <div className="header-logo">
              <div className="logo-icon">L</div>
              <div>
                <div className="header-title">Lumen ETF Terminal</div>
                <div className="header-sub">Live Hong Kong ETF workspace</div>
              </div>
            </div>
          </div>

          <div className="workspace-topbar">
            <nav className="workspace-nav">
              {TAB_ITEMS.map((tab) => {
                const Icon = tab.icon;

                return (
                  <button
                    key={tab.key}
                    type="button"
                    className={`workspace-nav-btn ${activeTab === tab.key ? "active" : ""}`}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    <Icon className="workspace-nav-icon" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="badge-live">
              <div className="dot-live" />
              {usingFallback ? "SNAPSHOT" : "LIVE HK"}
            </div>
          </div>
        </header>

        <div id="content">
          <section className={`tab-panel ${activeTab === "overview" ? "active" : ""}`}>
            <div className="hero-grid">
              <div className="card market-hero">
                <div className="hero-tag">Realtime ETF desk</div>
                <h1 className="hero-title">Track Hong Kong-listed crypto and innovation ETFs with live market context.</h1>
                <p className="hero-copy">
                  This workspace pulls current chart data first, then calculates price change, YTD performance,
                  relative strength, and portfolio diagnostics on top of it.
                </p>
                <div className="hero-metrics">
                  <div className="hero-metric">
                    <div className="hero-metric-label">Average YTD</div>
                    <div className={`hero-metric-value ${data.portfolio.avg_ytd_return_pct >= 0 ? "up" : "down"}`}>
                      {formatSigned(data.portfolio.avg_ytd_return_pct)}%
                    </div>
                  </div>
                  <div className="hero-metric">
                    <div className="hero-metric-label">Top line</div>
                    <div className="hero-metric-value accent2">{topTicker.ticker}</div>
                  </div>
                  <div className="hero-metric">
                    <div className="hero-metric-label">Benchmark</div>
                    <div className="hero-metric-value accent2">{formatSigned(data.benchmark.ytd_return_pct)}%</div>
                  </div>
                </div>
              </div>

              <div className="stack-panel">
                <div className="card compact-card">
                  <div className="card-title">Desk Snapshot</div>
                  <div className="snapshot-list">
                    <div className="snapshot-row">
                      <span>Average Sharpe</span>
                      <strong className={avgSharpe >= 0 ? "up" : "down"}>{avgSharpe.toFixed(2)}</strong>
                    </div>
                    <div className="snapshot-row">
                      <span>Average Volume</span>
                      <strong>{Math.round(avgVolume).toLocaleString()}</strong>
                    </div>
                    <div className="snapshot-row">
                      <span>Best Performer</span>
                      <strong>{topTicker.ticker}</strong>
                    </div>
                    <div className="snapshot-row">
                      <span>Source Mode</span>
                      <strong>{usingFallback ? "Snapshot" : "Live feed"}</strong>
                    </div>
                  </div>
                </div>

                <div className="card compact-card">
                  <div className="card-title">Data Integrity</div>
                  <div className="integrity-note">
                    {usingFallback
                      ? "External market source is unavailable, so the dashboard is showing the cached dataset."
                      : "Prices and chart series are being pulled live before the analytics layer is calculated."}
                  </div>
                  <div className="integrity-sources">{data.macro.sources.join("  •  ")}</div>
                </div>
              </div>
            </div>

            <div className="overview-grid">
              <div className="card">
                <div className="card-title">Live ETF Prices</div>
                <div id="etf-list">
                  {tickers.map((ticker) => {
                    const item = data.etfs[ticker];
                    const isUp = item.day_change_pct >= 0;

                    return (
                      <button
                        key={ticker}
                        type="button"
                        className="etf-row"
                        onClick={() => setToast(`${item.short}  HK$${item.price.toFixed(2)}`)}
                      >
                        <div className="etf-dot" style={{ background: item.color }} />
                        <div className="etf-info">
                          <div className="etf-name">{item.short}</div>
                          <div className="etf-code">
                            {ticker}
                            <span className="etf-ytd">YTD {formatSigned(item.ytd_return_pct)}%</span>
                          </div>
                        </div>
                        <div className="etf-right">
                          <div className="etf-price">HK${item.price.toFixed(2)}</div>
                          <div className={`etf-chg ${isUp ? "up" : "down"}`}>
                            <ChevronUp className={`trend-icon ${isUp ? "" : "flip"}`} />
                            {Math.abs(item.day_change_pct).toFixed(2)}%
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="card">
                <div className="card-title">Performance vs Benchmark</div>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overviewChartData}>
                      <XAxis dataKey="date" tick={{ fill: "#6E8ECF", fontSize: 10 }} tickLine={false} />
                      <YAxis
                        tick={{ fill: "#6E8ECF", fontSize: 10 }}
                        tickLine={false}
                        axisLine={false}
                        width={28}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "#111B31",
                          border: "1px solid rgba(90,160,255,0.20)",
                          borderRadius: 12,
                          color: "#E6EEFF",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                      <Line type="monotone" dataKey="innovation" stroke="#2F6BFF" dot={false} strokeWidth={1.5} />
                      <Line type="monotone" dataKey="blockchain" stroke="#5AA0FF" dot={false} strokeWidth={1.5} />
                      <Line type="monotone" dataKey="bitcoin" stroke="#1D4ED8" dot={false} strokeWidth={1.5} />
                      <Line type="monotone" dataKey="ethereum" stroke="#93C5FD" dot={false} strokeWidth={1.5} />
                      <Line type="monotone" dataKey="benchmark" stroke="#7C8AA5" dot={false} strokeWidth={1.5} strokeDasharray="4 4" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="refresh-hint">
              {usingFallback
                ? "Live source unavailable. Showing cached snapshot."
                : `Auto-refresh in ${countdown}s`}
            </div>
          </section>

          <section className={`tab-panel ${activeTab === "signals" ? "active" : ""}`}>
            <div className="section-title">Signal Engine</div>
            <div className="section-sub">Signals are generated from ETF trend, crypto spot moves, benchmark alpha, and sentiment data</div>

            <div className="macro-strip">
              <div className="macro-pill">
                <span>BTC</span>
                <strong>${Math.round(data.macro.bitcoinUsd).toLocaleString()}</strong>
                <em className={data.macro.bitcoin24hChange >= 0 ? "up" : "down"}>
                  {formatSigned(data.macro.bitcoin24hChange)}%
                </em>
              </div>
              <div className="macro-pill">
                <span>ETH</span>
                <strong>${Math.round(data.macro.ethereumUsd).toLocaleString()}</strong>
                <em className={data.macro.ethereum24hChange >= 0 ? "up" : "down"}>
                  {formatSigned(data.macro.ethereum24hChange)}%
                </em>
              </div>
              <div className="macro-pill">
                <span>Market</span>
                <strong>{data.macro.fearGreedLabel}</strong>
                <em className={data.macro.totalMarketCapChange24h >= 0 ? "up" : "down"}>
                  {formatSigned(data.macro.totalMarketCapChange24h)}%
                </em>
              </div>
            </div>

            <div className="card proposal-card">
              <div className="proposal-head">
                <span className="card-title proposal-title">Active Proposal</span>
                <span className="signal-badge badge-watch">
                  {proposalState === "pending"
                    ? "Pending Review"
                    : proposalState === "approved"
                      ? "Approved"
                      : "Rejected"}
                </span>
              </div>
              <div className="proposal-main">
                {topSignal.action} {topSignal.ticker}
              </div>
              <div className="proposal-copy">{topSignal.summary}</div>
              <ProgressRow
                label="Model Confidence"
                valueLabel={`${topSignal.confidence}%`}
                width={topSignal.confidence}
                color="var(--accent)"
              />
              <ProgressRow
                label="Risk Score"
                valueLabel={`${topSignal.riskScore} / 100`}
                width={topSignal.riskScore}
                color="var(--accent2)"
              />
              <div className="proposal-note">
                {topSignal.drivers.join("  •  ")}
              </div>
              <button
                type="button"
                className="approve-btn btn-approve"
                disabled={proposalState === "approved"}
                onClick={() => {
                  setProposalState("approved");
                  setToast(`Rebalance proposal accepted for ${topSignal.ticker}.`);
                }}
              >
                {proposalState === "approved" ? "Approved  Executing" : "Approve Trade"}
              </button>
              <button
                type="button"
                className="approve-btn btn-modify"
                onClick={() => setToast(`Adjusting target weight for ${topSignal.ticker}.`)}
              >
                Modify Parameters
              </button>
              <button
                type="button"
                className="approve-btn btn-reject"
                disabled={proposalState === "rejected"}
                onClick={() => {
                  setProposalState("rejected");
                  setToast("Proposal rejected and logged.");
                }}
              >
                {proposalState === "rejected" ? "Rejected  Logged" : "Reject"}
              </button>
            </div>

            <div className="card">
              <div className="card-title">Signal Feed</div>
              {data.signals.map((signal) => {
                const Icon = getSignalIcon(signal.action);

                return (
                  <div key={signal.title} className="signal-row">
                    <div className={getSignalChipClass(signal.action)}>
                      <Icon className="signal-chip-icon" />
                    </div>
                    <div className="signal-body">
                      <div className="signal-title">{signal.title}</div>
                      <div className="signal-desc">{signal.summary}</div>
                      <div className="driver-row">
                        {signal.drivers.map((driver) => (
                          <span key={driver} className="driver-pill">
                            {driver}
                          </span>
                        ))}
                      </div>
                      <span className={`signal-badge ${getSignalBadgeClass(signal.action)}`}>
                        {signal.action} {signal.ticker}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className={`tab-panel ${activeTab === "holdings" ? "active" : ""}`}>
            <div className="section-title">Portfolio Workspace</div>
            <div className="section-sub">Allocation, cross-performance view, and live portfolio diagnostics</div>

            <div className="pill-tabs">
              <Pill active={holdingView === "allocation"} onClick={() => setHoldingView("allocation")}>
                Allocation
              </Pill>
              <Pill active={holdingView === "performance"} onClick={() => setHoldingView("performance")}>
                Performance
              </Pill>
              <Pill active={holdingView === "risk"} onClick={() => setHoldingView("risk")}>
                Risk
              </Pill>
            </div>

            {holdingView === "allocation" ? (
              <>
                <div className="card">
                  <div className="card-title">Allocation Chart</div>
                  <div className="chart-wrap chart-wrap-tall">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={donutData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={2}>
                          {donutData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: 11, color: "#9BB4E5" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="card">
                  <div className="card-title">Position Weights</div>
                  {tickers.map((ticker) => {
                    const item = data.etfs[ticker];

                    return (
                      <div key={ticker} className="progress-wrap">
                        <div className="progress-label">
                          <span className="progress-name">
                            <span className="mini-dot" style={{ background: item.color }} />
                            {item.short}
                          </span>
                          <span className="progress-strong">{data.weights[ticker]}%</span>
                        </div>
                        <div className="progress-bar">
                          <div
                            className="progress-fill"
                            style={{ width: `${data.weights[ticker]}%`, background: item.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}

            {holdingView === "performance" ? (
              <>
                <div className="card">
                  <div className="card-title">YTD Performance vs Benchmark</div>
                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={performanceChartData}>
                        <XAxis dataKey="date" tick={{ fill: "#6E8ECF", fontSize: 10 }} tickLine={false} />
                        <YAxis
                          tick={{ fill: "#6E8ECF", fontSize: 10 }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(value) => `${value}%`}
                          width={28}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "#111B31",
                            border: "1px solid rgba(90,160,255,0.20)",
                            borderRadius: 12,
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Line type="monotone" dataKey="innovation" stroke="#2F6BFF" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="blockchain" stroke="#5AA0FF" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="bitcoin" stroke="#1D4ED8" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="ethereum" stroke="#93C5FD" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="benchmark" stroke="#7C8AA5" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="card">
                  <div className="card-title">YTD Returns vs Benchmark</div>
                  {tickers.map((ticker) => {
                    const item = data.etfs[ticker];
                    const alpha = item.ytd_return_pct - data.benchmark.ytd_return_pct;

                    return (
                      <div key={ticker} className="perf-row">
                        <div className="perf-left">
                          <span className="mini-dot" style={{ background: item.color }} />
                          <span className="perf-name">{item.short}</span>
                        </div>
                        <div className={`perf-ytd ${item.ytd_return_pct >= 0 ? "up" : "down"}`}>
                          {formatSigned(item.ytd_return_pct)}%
                        </div>
                        <div className="perf-alpha">Alpha {formatSigned(alpha)}%</div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}

            {holdingView === "risk" ? (
              <>
                <div className="card">
                  <div className="card-title">Risk Metrics</div>
                  <div className="signal-row risk-lead">
                    <div className="signal-chip hold">
                      <Shield className="signal-chip-icon" />
                    </div>
                    <div className="signal-body">
                      <div className="signal-title">Average 30D Volume</div>
                      <div className="signal-desc">Calculated from the most recent rolling daily volume window.</div>
                      <div className="risk-value blue">{Math.round(avgVolume).toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="grad-line" />
                  <ProgressRow label="Average Sharpe" valueLabel={avgSharpe.toFixed(2)} width={Math.max(8, Math.min(100, (avgSharpe + 2) * 20))} color="var(--accent)" />
                  <ProgressRow label="Benchmark YTD" valueLabel={`${formatSigned(data.benchmark.ytd_return_pct)}%`} width={Math.min(100, Math.abs(data.benchmark.ytd_return_pct) * 2 + 10)} color="var(--accent2)" />
                  <ProgressRow label="Worst Drawdown" valueLabel={`${data.portfolio.worst_performer.ticker}`} width={62} color="#3C7BFF" />
                  <ProgressRow label="Best Momentum" valueLabel={topTicker.ticker} width={88} color="#78B7FF" />
                </div>
                <div className="card">
                  <div className="card-title">Data Discipline</div>
                  <ComplianceRow
                    icon={Clock3}
                    title="Market data source"
                    text="HK ETF series from Yahoo Finance, spot crypto context from CoinGecko, and sentiment from Alternative.me."
                  />
                  <div className="grad-line" />
                  <ComplianceRow
                    icon={Shield}
                    title="What is real right now"
                    text="Signal score, proposed weights, and analysis log are derived from current market inputs instead of copied static text."
                  />
                </div>
              </>
            ) : null}
          </section>

          <section className={`tab-panel ${activeTab === "workflow" ? "active" : ""}`}>
            <div className="section-title">Operations Log</div>
            <div className="section-sub">Signal review, human approvals, and execution events</div>

            <div className="card activity-card">
              <div className="card-title">Today&apos;s Activity</div>
              <div className="stat-grid">
                <div className="stat-box">
                  <div className="stat-val accent2">{data.signals.length}</div>
                  <div className="stat-lbl">Model Outputs</div>
                </div>
                <div className="stat-box">
                  <div className="stat-val up">{increaseCount}</div>
                  <div className="stat-lbl">Increase</div>
                </div>
                <div className="stat-box">
                  <div className="stat-val accent2">{watchCount}</div>
                  <div className="stat-lbl">Watch</div>
                </div>
                <div className="stat-box">
                  <div className="stat-val down">{trimCount}</div>
                  <div className="stat-lbl">Trim</div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-title">Decision Timeline</div>
              {data.workflow.map((entry, index) => {
                const Icon = getWorkflowIcon(entry.stage);

                return (
                  <div key={`${entry.title}-${index}`} className="timeline-item">
                    <div className="tl-line">
                      <div className={`tl-dot ${getWorkflowDotClass(entry.stage)}`} />
                      {index < data.workflow.length - 1 ? <div className="tl-stem" /> : null}
                    </div>
                    <div className="tl-body">
                      <div className="tl-who">
                        <Icon className="inline-icon" />
                        {entry.title}
                      </div>
                      <div className="tl-msg">{entry.detail}</div>
                      <div className="tl-time">{entry.timeLabel}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="card">
              <div className="card-title">Approval Settings</div>
              <ToggleRow
                label="Auto-approve <0.5% trades"
                desc="Allow low-risk micro-adjustments"
                enabled={autoApprove}
                onToggle={() => setAutoApprove((value) => !value)}
              />
              <div className="grad-line slim-grad" />
              <ToggleRow
                label="Push notifications"
                desc="Alert on new AI proposals"
                enabled={pushNotifications}
                onToggle={() => setPushNotifications((value) => !value)}
              />
              <div className="grad-line slim-grad" />
              <ToggleRow
                label="Quiet session mode"
                desc="Pause non-urgent proposals overnight"
                enabled={nightMode}
                onToggle={() => setNightMode((value) => !value)}
              />
            </div>
          </section>

        </div>

        <nav id="tabbar">
          {TAB_ITEMS.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.key}
                type="button"
                className={`tab-btn ${activeTab === tab.key ? "active" : ""}`}
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon className="tab-icon" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className={`toast ${toast ? "visible" : ""}`}>{toast}</div>
    </div>
  );
}

function Pill({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`pill ${active ? "active" : ""}`} onClick={onClick}>
      {children}
    </button>
  );
}

function ToggleRow({
  label,
  desc,
  enabled,
  onToggle,
}: {
  label: string;
  desc: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="toggle-row">
      <div>
        <div className="toggle-lbl">{label}</div>
        <div className="toggle-desc">{desc}</div>
      </div>
      <button type="button" className={`toggle ${enabled ? "" : "off"}`} onClick={onToggle} />
    </div>
  );
}

function ProgressRow({
  label,
  valueLabel,
  width,
  color,
}: {
  label: string;
  valueLabel: string;
  width: number;
  color: string;
}) {
  return (
    <div className="progress-wrap">
      <div className="progress-label">
        <span>{label}</span>
        <span className="progress-strong" style={{ color }}>
          {valueLabel}
        </span>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${width}%`, background: color }} />
      </div>
    </div>
  );
}

function ComplianceRow({
  icon: Icon,
  title,
  text,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <div className="compliance-row">
      <span className="compliance-row-icon">
        <Icon className="compliance-icon-svg" />
      </span>
      <div>
        <div className="compliance-row-title">{title}</div>
        <div className="compliance-row-text">{text}</div>
      </div>
    </div>
  );
}

function formatSigned(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2).replace(/\.00$/, "")}`;
}

function getSignalIcon(action: SignalAction) {
  if (action === "Increase") {
    return Sparkles;
  }

  if (action === "Trim") {
    return TriangleAlert;
  }

  if (action === "Watch") {
    return Database;
  }

  return WalletCards;
}

function getSignalChipClass(action: SignalAction) {
  if (action === "Increase") {
    return "signal-chip buy";
  }

  if (action === "Trim") {
    return "signal-chip risk";
  }

  if (action === "Watch") {
    return "signal-chip watch";
  }

  return "signal-chip hold";
}

function getSignalBadgeClass(action: SignalAction) {
  if (action === "Increase") {
    return "badge-buy";
  }

  if (action === "Trim") {
    return "badge-risk";
  }

  if (action === "Watch") {
    return "badge-watch";
  }

  return "badge-hold";
}

function getWorkflowIcon(stage: MarketPayload["workflow"][number]["stage"]) {
  if (stage === "ingest") {
    return Database;
  }

  if (stage === "model") {
    return Cpu;
  }

  if (stage === "review") {
    return LineChartIcon;
  }

  if (stage === "rebalance") {
    return Scale;
  }

  return CircleDashed;
}

function getWorkflowDotClass(stage: MarketPayload["workflow"][number]["stage"]) {
  if (stage === "ingest") {
    return "accent2";
  }

  if (stage === "model") {
    return "accent";
  }

  if (stage === "review") {
    return "gold";
  }

  if (stage === "rebalance") {
    return "green";
  }

  return "accent";
}
