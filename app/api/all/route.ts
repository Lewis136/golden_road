import { NextResponse } from "next/server";

import {
  marketData,
  type MarketPayload,
  type MarketSignal,
  type SignalAction,
  type Ticker,
  type WorkflowEvent,
} from "@/app/lib/market-data";

export const revalidate = 300;

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        previousClose?: number;
        chartPreviousClose?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
          volume?: Array<number | null>;
        }>;
      };
    }>;
    error?: {
      description?: string;
    } | null;
  };
};

type CoinGeckoSimpleResponse = {
  bitcoin?: {
    usd?: number;
    usd_24h_change?: number;
  };
  ethereum?: {
    usd?: number;
    usd_24h_change?: number;
  };
};

type CoinGeckoGlobalResponse = {
  data?: {
    market_cap_change_percentage_24h_usd?: number;
  };
};

type FearGreedResponse = {
  data?: Array<{
    value?: string;
    value_classification?: string;
  }>;
};

const ETF_CONFIG: Record<
  Ticker,
  { ticker: Ticker; name: string; short: string; color: string; linkedAsset: "bitcoin" | "ethereum" | "market" }
> = {
  "3056.HK": {
    ticker: "3056.HK",
    name: "Lumen Innovation ETF",
    short: "Innovation",
    color: "#2F6BFF",
    linkedAsset: "market",
  },
  "3112.HK": {
    ticker: "3112.HK",
    name: "Lumen Blockchain ETF",
    short: "Blockchain",
    color: "#5AA0FF",
    linkedAsset: "market",
  },
  "2818.HK": {
    ticker: "2818.HK",
    name: "Lumen Bitcoin ETF",
    short: "Bitcoin",
    color: "#1D4ED8",
    linkedAsset: "bitcoin",
  },
  "3085.HK": {
    ticker: "3085.HK",
    name: "Lumen Ethereum ETF",
    short: "Ethereum",
    color: "#60A5FA",
    linkedAsset: "ethereum",
  },
};

const BENCHMARK = {
  ticker: "3033.HK",
  name: "Hang Seng ETF (Benchmark)",
};

async function fetchYahooChart(ticker: string) {
  const response = await fetch(
    `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=ytd&interval=1d&includePrePost=false&events=div%2Csplits`,
    {
      next: { revalidate },
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Yahoo request failed for ${ticker}: ${response.status}`);
  }

  const payload = (await response.json()) as YahooChartResponse;
  const result = payload.chart?.result?.[0];

  if (!result?.timestamp || !result.indicators?.quote?.[0]?.close) {
    throw new Error(payload.chart?.error?.description ?? `Missing chart data for ${ticker}`);
  }

  return result;
}

async function fetchCoinGeckoSimple() {
  const response = await fetch(
    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true",
    {
      next: { revalidate },
      headers: { Accept: "application/json" },
    },
  );

  if (!response.ok) {
    throw new Error(`CoinGecko simple price failed: ${response.status}`);
  }

  return (await response.json()) as CoinGeckoSimpleResponse;
}

async function fetchCoinGeckoGlobal() {
  const response = await fetch("https://api.coingecko.com/api/v3/global", {
    next: { revalidate },
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`CoinGecko global failed: ${response.status}`);
  }

  return (await response.json()) as CoinGeckoGlobalResponse;
}

async function fetchFearGreed() {
  const response = await fetch("https://api.alternative.me/fng/?limit=1", {
    next: { revalidate },
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Fear & Greed fetch failed: ${response.status}`);
  }

  return (await response.json()) as FearGreedResponse;
}

function toDailySeries(
  timestamps: number[],
  closes: Array<number | null>,
  volumes: Array<number | null>,
) {
  const points: Array<{ date: string; close: number; volume: number }> = [];

  timestamps.forEach((timestamp, index) => {
    const close = closes[index];

    if (typeof close !== "number" || Number.isNaN(close)) {
      return;
    }

    points.push({
      date: new Date(timestamp * 1000).toISOString().slice(0, 10),
      close,
      volume: volumes[index] ?? 0,
    });
  });

  return points;
}

function calcSharpe(closes: number[]) {
  if (closes.length < 3) {
    return 0;
  }

  const returns = closes.slice(1).map((close, index) => (close - closes[index]) / closes[index]);
  const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
  const variance =
    returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / returns.length;
  const stdDev = Math.sqrt(variance);

  if (!stdDev) {
    return 0;
  }

  return (mean / stdDev) * Math.sqrt(252);
}

function calcMaxDrawdown(closes: number[]) {
  let peak = closes[0] ?? 0;
  let maxDrawdown = 0;

  closes.forEach((close) => {
    if (close > peak) {
      peak = close;
    }

    if (peak > 0) {
      const drawdown = ((close - peak) / peak) * 100;
      if (drawdown < maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }
  });

  return maxDrawdown;
}

function normalizeSeries(closes: number[]) {
  const first = closes[0];

  if (!first) {
    return closes.map(() => 0);
  }

  return closes.map((close) => Number((((close - first) / first) * 100).toFixed(2)));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function buildSignal({
  ticker,
  short,
  ytd,
  dayChange,
  sharpe,
  drawdown,
  benchmarkYtd,
  linkedMove,
  marketMove,
  fearGreedValue,
}: {
  ticker: Ticker;
  short: string;
  ytd: number;
  dayChange: number;
  sharpe: number;
  drawdown: number;
  benchmarkYtd: number;
  linkedMove: number;
  marketMove: number;
  fearGreedValue: number;
}) {
  const alpha = ytd - benchmarkYtd;
  const sentimentComponent = (fearGreedValue - 50) * 0.18;
  const score =
    alpha * 0.65 +
    sharpe * 10 +
    dayChange * 1.6 +
    linkedMove * 1.8 +
    marketMove * 0.5 +
    sentimentComponent +
    drawdown * 0.18;
  const roundedScore = Number(score.toFixed(1));
  const confidence = clamp(Math.round(55 + Math.abs(roundedScore) * 1.2), 52, 92);
  const riskScore = clamp(Math.round(35 + Math.abs(drawdown) * 0.55 - sharpe * 4), 22, 84);

  let action: SignalAction = "Hold";
  if (roundedScore >= 18) {
    action = "Increase";
  } else if (roundedScore <= -12) {
    action = "Trim";
  } else if (roundedScore <= 2) {
    action = "Watch";
  }

  const drivers = [
    `Alpha vs benchmark: ${alpha >= 0 ? "+" : ""}${alpha.toFixed(2)}%`,
    `Linked market move: ${linkedMove >= 0 ? "+" : ""}${linkedMove.toFixed(2)}%`,
    `Sharpe estimate: ${sharpe.toFixed(2)}`,
  ];

  let title = `${short} trend is balanced`;
  let summary =
    "Current factors are mixed, so the model keeps this ETF close to neutral until momentum becomes clearer.";

  if (action === "Increase") {
    title = `${short} ranks as an overweight candidate`;
    summary =
      "Model score is positive because benchmark-relative performance, risk-adjusted strength, and linked market support are aligned.";
  } else if (action === "Trim") {
    title = `${short} loses rank in the rebalance model`;
    summary =
      "Weak relative trend and elevated drawdown lower target weight even if the broader market backdrop is improving.";
  } else if (action === "Watch") {
    title = `${short} needs confirmation before reweighting`;
    summary =
      "Short-term improvement exists, but the full trend stack is not strong enough yet for a confident increase.";
  }

  return {
    ticker,
    title,
    summary,
    action,
    confidence,
    riskScore,
    score: roundedScore,
    drivers,
  } satisfies MarketSignal;
}

function buildWeights(signals: MarketSignal[]) {
  const rawScores = signals.map((signal) => clamp(signal.score + 40, 5, 80));
  const total = rawScores.reduce((sum, value) => sum + value, 0);

  const weights = Object.fromEntries(
    signals.map((signal, index) => [
      signal.ticker,
      Math.round((rawScores[index] / total) * 100),
    ]),
  ) as Record<Ticker, number>;

  const tickers = Object.keys(weights) as Ticker[];
  const sum = tickers.reduce((acc, ticker) => acc + weights[ticker], 0);

  if (sum !== 100) {
    const strongest = signals.reduce((best, current) => (current.score > best.score ? current : best));
    weights[strongest.ticker] += 100 - sum;
  }

  return weights;
}

function buildWorkflow(signals: MarketSignal[], macro: MarketPayload["macro"]) {
  const top = signals[0];
  const bottom = signals.at(-1)!;

  return [
    {
      stage: "ingest",
      title: "Market feeds synchronized",
      detail: `Loaded HK ETF charts, BTC at $${Math.round(macro.bitcoinUsd).toLocaleString()}, ETH at $${Math.round(macro.ethereumUsd).toLocaleString()}, and sentiment at ${macro.fearGreedValue} (${macro.fearGreedLabel}).`,
      timeLabel: "Now",
    },
    {
      stage: "model",
      title: "Scoring engine recalculated rankings",
      detail: "Momentum, benchmark alpha, drawdown, Sharpe estimate, and linked crypto beta were combined into a live ranking score.",
      timeLabel: "Now",
    },
    {
      stage: "review",
      title: `Top conviction: ${top.ticker}`,
      detail: `${top.title} Confidence ${top.confidence}%. ${top.drivers[0]}.`,
      timeLabel: "Now",
    },
    {
      stage: "rebalance",
      title: `Lowest conviction: ${bottom.ticker}`,
      detail: `${bottom.title} Risk score ${bottom.riskScore}. Proposed action: ${bottom.action}.`,
      timeLabel: "Now",
    },
  ] satisfies WorkflowEvent[];
}

async function buildLivePayload(): Promise<MarketPayload> {
  const tickers = Object.keys(ETF_CONFIG) as Ticker[];
  const [results, benchmarkResult, crypto, global, fearGreed] = await Promise.all([
    Promise.all(tickers.map((ticker) => fetchYahooChart(ticker))),
    fetchYahooChart(BENCHMARK.ticker),
    fetchCoinGeckoSimple(),
    fetchCoinGeckoGlobal(),
    fetchFearGreed(),
  ]);

  const benchmarkSeries = toDailySeries(
    benchmarkResult.timestamp!,
    benchmarkResult.indicators!.quote![0].close!,
    benchmarkResult.indicators!.quote![0].volume ?? [],
  );
  const benchmarkYtd = normalizeSeries(benchmarkSeries.map((point) => point.close)).at(-1) ?? 0;

  const macro = {
    bitcoinUsd: Number((crypto.bitcoin?.usd ?? marketData.macro.bitcoinUsd).toFixed(2)),
    bitcoin24hChange: Number(
      (crypto.bitcoin?.usd_24h_change ?? marketData.macro.bitcoin24hChange).toFixed(2),
    ),
    ethereumUsd: Number((crypto.ethereum?.usd ?? marketData.macro.ethereumUsd).toFixed(2)),
    ethereum24hChange: Number(
      (crypto.ethereum?.usd_24h_change ?? marketData.macro.ethereum24hChange).toFixed(2),
    ),
    totalMarketCapChange24h: Number(
      (
        global.data?.market_cap_change_percentage_24h_usd ??
        marketData.macro.totalMarketCapChange24h
      ).toFixed(2),
    ),
    fearGreedValue: Number(
      fearGreed.data?.[0]?.value ?? marketData.macro.fearGreedValue,
    ),
    fearGreedLabel:
      fearGreed.data?.[0]?.value_classification ?? marketData.macro.fearGreedLabel,
    sources: [
      "Yahoo Finance ETF charts",
      "CoinGecko spot market data",
      "Alternative.me Fear & Greed Index",
    ],
  } satisfies MarketPayload["macro"];

  const etfs = Object.fromEntries(
    tickers.map((ticker, index) => {
      const config = ETF_CONFIG[ticker];
      const result = results[index];
      const series = toDailySeries(
        result.timestamp!,
        result.indicators!.quote![0].close!,
        result.indicators!.quote![0].volume ?? [],
      );
      const closes = series.map((point) => point.close);
      const last = closes.at(-1) ?? 0;
      const previous =
        closes.at(-2) ?? result.meta?.previousClose ?? result.meta?.chartPreviousClose ?? last;
      const ytd = normalizeSeries(closes).at(-1) ?? 0;
      const volumeWindow = series.slice(-30);
      const volumeAvg =
        volumeWindow.reduce((sum, point) => sum + point.volume, 0) /
        Math.max(volumeWindow.length, 1);

      return [
        ticker,
        {
          ticker,
          name: config.name,
          short: config.short,
          color: config.color,
          price: Number(last.toFixed(3)),
          currency: "HKD" as const,
          day_change_pct: previous
            ? Number((((last - previous) / previous) * 100).toFixed(2))
            : 0,
          day_change_abs: Number((last - previous).toFixed(3)),
          ytd_return_pct: Number(ytd.toFixed(2)),
          sharpe_ratio: Number(calcSharpe(closes).toFixed(2)),
          max_drawdown_pct: Number(calcMaxDrawdown(closes).toFixed(2)),
          volume_avg: Number(volumeAvg.toFixed(0)),
          history: {
            dates: series.map((point) => point.date),
            normalized: normalizeSeries(closes),
          },
        },
      ];
    }),
  ) as MarketPayload["etfs"];

  const etfList = Object.values(etfs);
  const bestPerformer = etfList.reduce((best, current) =>
    current.ytd_return_pct > best.ytd_return_pct ? current : best,
  );
  const worstPerformer = etfList.reduce((worst, current) =>
    current.ytd_return_pct < worst.ytd_return_pct ? current : worst,
  );
  const avgYtd =
    etfList.reduce((sum, item) => sum + item.ytd_return_pct, 0) /
    Math.max(etfList.length, 1);

  const signals = tickers
    .map((ticker) => {
      const item = etfs[ticker];
      const linkedMove =
        ETF_CONFIG[ticker].linkedAsset === "bitcoin"
          ? macro.bitcoin24hChange
          : ETF_CONFIG[ticker].linkedAsset === "ethereum"
            ? macro.ethereum24hChange
            : macro.totalMarketCapChange24h;

      return buildSignal({
        ticker,
        short: item.short,
        ytd: item.ytd_return_pct,
        dayChange: item.day_change_pct,
        sharpe: item.sharpe_ratio,
        drawdown: item.max_drawdown_pct,
        benchmarkYtd,
        linkedMove,
        marketMove: macro.totalMarketCapChange24h,
        fearGreedValue: macro.fearGreedValue,
      });
    })
    .sort((left, right) => right.score - left.score);

  const weights = buildWeights(signals);
  const workflow = buildWorkflow(signals, macro);

  return {
    etfs,
    portfolio: {
      avg_ytd_return_pct: Number(avgYtd.toFixed(2)),
      best_performer: {
        ticker: bestPerformer.ticker,
        name: bestPerformer.short,
        return_pct: bestPerformer.ytd_return_pct,
      },
      worst_performer: {
        ticker: worstPerformer.ticker,
        name: worstPerformer.short,
        return_pct: worstPerformer.ytd_return_pct,
      },
      updated_at: new Date().toISOString(),
    },
    benchmark: {
      ticker: BENCHMARK.ticker,
      name: BENCHMARK.name,
      ytd_return_pct: Number(benchmarkYtd.toFixed(2)),
      history: {
        dates: benchmarkSeries.map((point) => point.date),
        normalized: normalizeSeries(benchmarkSeries.map((point) => point.close)),
      },
    },
    macro,
    signals,
    weights,
    workflow,
    as_of: new Date().toISOString(),
  };
}

export async function GET() {
  try {
    const livePayload = await buildLivePayload();

    return NextResponse.json(livePayload, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch {
    return NextResponse.json(marketData, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "X-Data-Fallback": "snapshot",
      },
    });
  }
}
