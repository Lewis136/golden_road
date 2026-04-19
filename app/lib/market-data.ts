export type Ticker = "3056.HK" | "3112.HK" | "2818.HK" | "3085.HK";

export type EtfRecord = {
  ticker: Ticker;
  name: string;
  short: string;
  color: string;
  price: number;
  currency: "HKD";
  day_change_pct: number;
  day_change_abs: number;
  ytd_return_pct: number;
  sharpe_ratio: number;
  max_drawdown_pct: number;
  volume_avg: number;
  history: {
    dates: string[];
    normalized: number[];
  };
};

export type SignalAction = "Increase" | "Hold" | "Trim" | "Watch";

export type MarketSignal = {
  ticker: Ticker;
  title: string;
  summary: string;
  action: SignalAction;
  confidence: number;
  riskScore: number;
  score: number;
  drivers: string[];
};

export type WorkflowEvent = {
  stage: "ingest" | "model" | "review" | "decision" | "rebalance";
  title: string;
  detail: string;
  timeLabel: string;
};

export type MacroSnapshot = {
  bitcoinUsd: number;
  bitcoin24hChange: number;
  ethereumUsd: number;
  ethereum24hChange: number;
  totalMarketCapChange24h: number;
  fearGreedValue: number;
  fearGreedLabel: string;
  sources: string[];
};

export type MarketPayload = {
  etfs: Record<Ticker, EtfRecord>;
  portfolio: {
    avg_ytd_return_pct: number;
    best_performer: {
      ticker: Ticker;
      name: string;
      return_pct: number;
    };
    worst_performer: {
      ticker: Ticker;
      name: string;
      return_pct: number;
    };
    updated_at: string;
  };
  benchmark: {
    ticker: string;
    name: string;
    ytd_return_pct: number;
    history: {
      dates: string[];
      normalized: number[];
    };
  };
  macro: MacroSnapshot;
  signals: MarketSignal[];
  weights: Record<Ticker, number>;
  workflow: WorkflowEvent[];
  as_of: string;
};

function buildSeries(length: number, finalValue: number, seed: number) {
  const values: number[] = [];
  let current = 0;

  for (let index = 0; index < length; index += 1) {
    const wave = Math.sin((index + 1) * (0.22 + seed * 0.01)) * (1.25 + seed * 0.08);
    const sway = Math.cos((index + 2) * (0.11 + seed * 0.013)) * (0.75 + seed * 0.04);
    current += finalValue / length + wave * 0.18 + sway * 0.12;
    values.push(Number(current.toFixed(2)));
  }

  const adjustment = finalValue - values.at(-1)!;
  return values.map((value, index) =>
    Number((value + adjustment * (index / (length - 1))).toFixed(2)),
  );
}

function buildDates(length: number) {
  const start = new Date("2026-01-01T00:00:00Z");

  return Array.from({ length }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
}

const dates = buildDates(90);

export const marketData: MarketPayload = {
  etfs: {
    "3056.HK": {
      ticker: "3056.HK",
      name: "Lumen Innovation ETF",
      short: "Innovation",
      color: "#2F6BFF",
      price: 22.8,
      currency: "HKD",
      day_change_pct: -0.35,
      day_change_abs: -0.08,
      ytd_return_pct: 1.42,
      sharpe_ratio: 0.17,
      max_drawdown_pct: -11.67,
      volume_avg: 18521,
      history: {
        dates,
        normalized: buildSeries(dates.length, 1.42, 1),
      },
    },
    "3112.HK": {
      ticker: "3112.HK",
      name: "Lumen Blockchain ETF",
      short: "Blockchain",
      color: "#5AA0FF",
      price: 25.08,
      currency: "HKD",
      day_change_pct: -0.48,
      day_change_abs: -0.12,
      ytd_return_pct: 88.29,
      sharpe_ratio: 1.8,
      max_drawdown_pct: -29.12,
      volume_avg: 10874,
      history: {
        dates,
        normalized: buildSeries(dates.length, 88.29, 2),
      },
    },
    "2818.HK": {
      ticker: "2818.HK",
      name: "Lumen Bitcoin ETF",
      short: "Bitcoin",
      color: "#1D4ED8",
      price: 4.9,
      currency: "HKD",
      day_change_pct: -0.16,
      day_change_abs: -0.008,
      ytd_return_pct: -38.6,
      sharpe_ratio: -1.42,
      max_drawdown_pct: -48.67,
      volume_avg: 27420,
      history: {
        dates,
        normalized: buildSeries(dates.length, -38.6, 3),
      },
    },
    "3085.HK": {
      ticker: "3085.HK",
      name: "Lumen Ethereum ETF",
      short: "Ethereum",
      color: "#60A5FA",
      price: 6.465,
      currency: "HKD",
      day_change_pct: -0.54,
      day_change_abs: -0.035,
      ytd_return_pct: -23.31,
      sharpe_ratio: -0.85,
      max_drawdown_pct: -44.82,
      volume_avg: 2050,
      history: {
        dates,
        normalized: buildSeries(dates.length, -23.31, 4),
      },
    },
  },
  portfolio: {
    avg_ytd_return_pct: 6.95,
    best_performer: {
      ticker: "3112.HK",
      name: "Blockchain",
      return_pct: 88.29,
    },
    worst_performer: {
      ticker: "2818.HK",
      name: "Bitcoin",
      return_pct: -38.6,
    },
    updated_at: "2026-04-17T05:01:20.964668Z",
  },
  benchmark: {
    ticker: "3033.HK",
    name: "Hang Seng ETF (Benchmark)",
    ytd_return_pct: 2.68,
    history: {
      dates,
      normalized: buildSeries(dates.length, 2.68, 5),
    },
  },
  macro: {
    bitcoinUsd: 67432.51,
    bitcoin24hChange: 2.35,
    ethereumUsd: 3456.78,
    ethereum24hChange: 1.23,
    totalMarketCapChange24h: 1.84,
    fearGreedValue: 61,
    fearGreedLabel: "Greed",
    sources: ["Yahoo Finance snapshot", "CoinGecko snapshot", "Alternative.me snapshot"],
  },
  signals: [
    {
      ticker: "3056.HK",
      title: "Innovation ETF remains in accumulation range",
      summary: "Benchmark-relative momentum is stable, but not yet a breakout leader.",
      action: "Hold",
      confidence: 64,
      riskScore: 41,
      score: 11.2,
      drivers: ["ETF trend near benchmark", "Risk balanced", "Macro backdrop constructive"],
    },
    {
      ticker: "3112.HK",
      title: "Blockchain ETF leads on strength",
      summary: "Strong YTD leadership and positive risk-adjusted profile keep it overweight.",
      action: "Increase",
      confidence: 81,
      riskScore: 46,
      score: 35.9,
      drivers: ["Highest alpha", "Sharpe leads peer group", "Crypto beta supportive"],
    },
    {
      ticker: "2818.HK",
      title: "Bitcoin ETF lags but spot strength is improving",
      summary: "Spot BTC strength is better than ETF YTD trend, so we keep it on watch rather than cutting aggressively.",
      action: "Watch",
      confidence: 58,
      riskScore: 57,
      score: -4.2,
      drivers: ["ETF under benchmark", "Spot BTC positive", "Drawdown still elevated"],
    },
    {
      ticker: "3085.HK",
      title: "Ethereum ETF remains defensive",
      summary: "Weak trend and low Sharpe argue for a reduced weight until momentum improves.",
      action: "Trim",
      confidence: 74,
      riskScore: 62,
      score: -17.6,
      drivers: ["Negative YTD", "Weak Sharpe", "ETH spot support not enough yet"],
    },
  ],
  weights: {
    "3056.HK": 24,
    "3112.HK": 32,
    "2818.HK": 24,
    "3085.HK": 20,
  },
  workflow: [
    {
      stage: "ingest",
      title: "Market feeds synchronized",
      detail: "Loaded HK ETF charts, BTC/ETH spot data, and sentiment inputs for the current cycle.",
      timeLabel: "Now",
    },
    {
      stage: "model",
      title: "Ranking model scored all four ETFs",
      detail: "Momentum, benchmark alpha, Sharpe, drawdown, and crypto beta were combined into a live signal score.",
      timeLabel: "Now",
    },
    {
      stage: "review",
      title: "Highest conviction signal identified",
      detail: "3112.HK ranks first due to alpha leadership and the strongest risk-adjusted trend.",
      timeLabel: "Now",
    },
    {
      stage: "decision",
      title: "Rebalance proposal assembled",
      detail: "Model proposes increasing leaders and trimming weak trend exposure rather than replaying a fake trade history.",
      timeLabel: "Now",
    },
  ],
  as_of: "2026-04-17T05:01:20.964694Z",
};
