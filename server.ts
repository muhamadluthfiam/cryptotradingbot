import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import ccxt from "ccxt";
import { RSI, EMA, VolumeProfile } from "technicalindicators";
import { RandomForestClassifier } from "ml-random-forest";
import LogisticRegression from "ml-logistic-regression";
import { Matrix } from "ml-matrix";
import { promisify } from "util";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc, collection, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy, limit } from "firebase/firestore";

let aiClient: any = null;
try {
  aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} catch (e: any) {
  console.log("Failed to initialize GoogleGenAI", e.message);
}

// --- Firebase Setup ---
const firebaseConfig = {
  apiKey: "AIzaSyDERYmGCdP9RgBt0AFhwLKvP_5dPiY36Yk",
  authDomain: "cryptotradingbot-e7171.firebaseapp.com",
  projectId: "cryptotradingbot-e7171",
  storageBucket: "cryptotradingbot-e7171.firebasestorage.app",
  messagingSenderId: "1018150302940",
  appId: "1:1018150302940:web:e44168e93d066035d5f019",
  measurementId: "G-LK33WWG983"
};
const firebaseApp = initializeApp(firebaseConfig);
const firestoreDb = getFirestore(firebaseApp);

let firestoreEnabled = false;

// Test Firestore Connection
async function testFirestore() {
  try {
    const testDocRef = doc(firestoreDb, 'system', 'status');
    const testDoc = await getDoc(testDocRef);
    if (!testDoc.exists()) {
      await setDoc(testDocRef, { status: "initialized", timestamp: Date.now() });
    }
    firestoreEnabled = true;
    console.log("Firebase Firestore connected successfully.");
  } catch (error: any) {
    console.error("Firestore connection failed (falling back to JSON):", error.message);
  }
}
testFirestore();

// --- JSON Database Setup (Fallback) ---
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const DB_FILE = path.join(dataDir, 'database.json');
let dbMemory = {
  state: { balance: 1000, paperBalance: 1000 },
  positions: [] as any[],
  trades: [] as any[],
  _posIdCounter: 1
};

const saveDb = () => {
  fs.writeFileSync(DB_FILE, JSON.stringify(dbMemory, null, 2), "utf-8");
};

async function initDb() {
  if (fs.existsSync(DB_FILE)) {
    try {
      dbMemory = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
    } catch (e) {
      console.error("Failed to parse DB_FILE, rebuilding...");
      saveDb();
    }
  } else {
    saveDb();
  }
}

// Emulate simple DB methods
const dbRun = async (sql: string, params: any[] = []): Promise<void> => {
  if (sql.startsWith('INSERT INTO trades')) {
    const trade = {
      id: params[0], timestamp: params[1], symbol: params[2], side: params[3], price: params[4], amount: params[5], type: params[6], pnl: params[7]
    };
    dbMemory.trades.push(trade);
    saveDb();
    if (firestoreEnabled) {
      try { await setDoc(doc(firestoreDb, "trades", trade.id), trade); } catch(e) {}
    }
  } else if (sql.startsWith('UPDATE state')) {
    dbMemory.state.balance = params[0];
    dbMemory.state.paperBalance = params[1];
    saveDb();
    if (firestoreEnabled) {
      try { await setDoc(doc(firestoreDb, "state", "main"), dbMemory.state); } catch(e) {}
    }
  } else if (sql.startsWith('INSERT INTO positions')) {
    const pos = {
      id: dbMemory._posIdCounter++,
      symbol: params[0], side: params[1], entryPrice: params[2], amount: params[3], stopLoss: params[4], takeProfit: params[5], timestamp: params[6]
    };
    dbMemory.positions.push(pos);
    saveDb();
    if (firestoreEnabled) {
      try { await setDoc(doc(firestoreDb, "positions", String(pos.id)), pos); } catch(e) {}
    }
  } else if (sql.startsWith('DELETE FROM positions')) {
    dbMemory.positions = dbMemory.positions.filter(p => p.id !== params[0]);
    saveDb();
    if (firestoreEnabled) {
      try { await deleteDoc(doc(firestoreDb, "positions", String(params[0]))); } catch(e) {}
    }
  }
};

const dbGet = async (sql: string, params: any[] = []): Promise<any> => {
  if (sql.startsWith('SELECT balance')) return dbMemory.state;
  return null;
};

const dbAll = async (sql: string, params: any[] = []): Promise<any[]> => {
  if (sql.startsWith('SELECT * FROM positions ORDER BY id DESC LIMIT 1')) {
    return dbMemory.positions.length > 0 ? [dbMemory.positions[dbMemory.positions.length - 1]] : [];
  } else if (sql.startsWith('SELECT * FROM positions')) {
    return dbMemory.positions;
  } else if (sql.startsWith('SELECT * FROM trades')) {
    return dbMemory.trades.slice(-50).reverse();
  }
  return [];
};


// --- Types ---
interface Position {
  id?: number;
  symbol: string;
  side: "long" | "short";
  entryPrice: number;
  amount: number;
  stopLoss: number;
  takeProfit: number;
  timestamp: number;
}

interface TradeLog {
  timestamp: number;
  symbol: string;
  side: "buy" | "sell";
  price: number;
  amount: number;
  type: "entry" | "exit";
  pnl?: number;
}

interface MarketData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  rsi?: number;
  ema20?: number;
  ema50?: number;
}

interface TrackingWallet {
  id: string;
  name: string;
  address: string;
  balanceUSDT: number;
}

let trackingWallets: TrackingWallet[] = [
  { id: "1", name: "Main Trading", address: "0xMainWalletPaper...", balanceUSDT: 1000 },
  { id: "2", name: "Risky Assets", address: "0xRiskyFund...", balanceUSDT: 45 },
  { id: "3", name: "Vault", address: "0xVault...", balanceUSDT: 5000 },
];

// --- Trading Engine State ---
let balance = 1000; // Simulated modal (Rp 1jt / $65 approx, using $ for ease)
let paperBalance = 1000;
let activePositions: Position[] = [];
let tradeHistory: TradeLog[] = [];
let botStatus: "idle" | "running" | "paused" = "idle";
let currentRecommendation: { signal: string; reason: string } = { signal: "neutral", reason: "Sistem baru dimulai..." };
let scannerResults: any[] = [];
let isScanning = false;
let config = {
  mode: "paper" as "paper" | "live",
  symbol: "BTC/USDT",
  timeframe: "1h",
  riskPerTrade: 0.01, // 1%
  rewardRiskRatio: 2,
  maxTradesPerDay: 5,
  liveApiKey: "",
  liveSecret: "",
  aiEngine: "random_forest" as "random_forest" | "logistic_regression",
  llmProvider: "gemini" as "gemini" | "openai" | "claude",
};

// --- Storage Path ---
const LOG_FILE = path.join(dataDir, "trading_logs.csv");
const CONFIG_FILE = path.join(dataDir, "bot_config.json");

// Load saved config
if (fs.existsSync(CONFIG_FILE)) {
  try {
    const savedConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
    config = { ...config, ...savedConfig };
    console.log("Loaded configurations from bot_config.json");
  } catch (err) {
    console.error("Failed to load config file:", err);
  }
}

let lastLlmRunTime = 0;
let lastLlmProvider = config.llmProvider;

async function updateRecommendationWithLLM(signal: string, rsi: number) {
  const provider = config.llmProvider;
  
  if (provider === "gemini" && aiClient) {
    try {
      const response = await aiClient.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Kamu adalah asisten trading kripto profesional. Sinyal ML saat ini: ${signal.toUpperCase()}. RSI: ${rsi.toFixed(1)}. Berikan 1 kalimat alasan trading singkat dan tajam dalam bahasa Indonesia.`
      });
      if (response && response.text) {
        currentRecommendation.reason = response.text;
      }
    } catch(e: any) {
      console.error("Gemini request failed (API Key may be invalid):", e.message);
      currentRecommendation.reason = `[Simulasi Gemini] Sistem AI lokal mendeteksi kondisi ${signal}. (API Key Gemini tidak dikonfigurasi dengan valid)`;
    }
  } else if (provider === "gemini") {
    currentRecommendation.reason = `[Simulasi Gemini] Sistem AI lokal mendeteksi kondisi ${signal}. (Konfigurasi Gemini gagal dimuat)`;
  } else if (provider === "openai") {
    currentRecommendation.reason = `[Simulasi OpenAI / ChatGPT] Sentimen pasar menunjukkan pola ${signal === 'buy' ? 'bullish reversal' : signal === 'sell' ? 'bearish distribusi' : 'sideways'}. (API Key ChatGPT tidak tersedia)`;
  } else if (provider === "claude") {
    currentRecommendation.reason = `[Simulasi Claude Opus] Analisis mikrostruktur pasar mengindikasikan probabilitas ${signal} tinggi karena anomali likuiditas di RSI ${rsi.toFixed(1)}. (API Key Claude tidak tersedia)`;
  }
}
let model: any = null;
let isTraining = false;
let lastTrainTime = 0;

// --- Helpers ---

async function sendTelegramNotification(message: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  try {
    await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
      }),
    });
  } catch (error) {
    console.error("Failed to send Telegram notification:", error);
  }
}

const logToCSV = async (log: TradeLog) => {
  const row = `${new Date(log.timestamp).toISOString()},${log.symbol},${log.side},${log.price},${log.amount},${log.type},${log.pnl || 0}\n`;
  if (!fs.existsSync(LOG_FILE)) {
    fs.writeFileSync(LOG_FILE, "timestamp,symbol,side,price,amount,type,pnl\n");
  }
  fs.appendFileSync(LOG_FILE, row);
  
  // Send Telegram Notification
  let msg = `<b>Crypto Bot Trade Executed</b>\n`;
  msg += `<b>Symbol:</b> ${log.symbol}\n`;
  msg += `<b>Type:</b> ${log.type === 'entry' ? 'ENTRY' : 'EXIT'}\n`;
  msg += `<b>Side:</b> ${log.side.toUpperCase()}\n`;
  msg += `<b>Price:</b> $${log.price.toFixed(2)}\n`;
  msg += `<b>Amount:</b> ${log.amount.toFixed(4)}\n`;
  if (log.type === 'exit') {
    msg += `<b>PnL:</b> $${(log.pnl || 0).toFixed(2)}\n`;
  }
  await sendTelegramNotification(msg);
  
  // Persist to DB
  await dbRun(
    `INSERT INTO trades (id, timestamp, symbol, side, price, amount, type, pnl) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [Math.random().toString(36).substring(7), log.timestamp, log.symbol, log.side, log.price, log.amount, log.type, log.pnl || 0]
  );
  
  // Update Balances
  await dbRun(`UPDATE state SET balance = ?, paperBalance = ? WHERE id = 1`, [balance, paperBalance]);
};

// --- AI Logic ---
async function trainModel(ohlcv: number[][]) {
  console.log("Training AI model...");
  isTraining = true;
  
  try {
    // Format: [timestamp, open, high, low, close, volume]
    const closes = ohlcv.map(d => d[4]);
    const volumes = ohlcv.map(d => d[5]);

    const rsiValues = RSI.calculate({ values: closes, period: 14 });
    
    // Prepare features
    const X: number[][] = [];
    const y: number[] = [];

    // We need enough data for indicators
    const offset = 20; 
    for (let i = offset; i < ohlcv.length - 1; i++) {
      const rsi = rsiValues[i - (ohlcv.length - rsiValues.length)] || 50;
      const priceChange = (closes[i] - closes[i-1]) / closes[i-1];
      const volChange = (volumes[i] - volumes[i-1]) / volumes[i-1];
      
      X.push([rsi, priceChange, volChange]);
      
      // Label: 1 if price goes up next candle, 0 otherwise
      y.push(ohlcv[i + 1][4] > ohlcv[i][4] ? 1 : 0);
    }

    if (config.aiEngine === "logistic_regression") {
      const lr = new LogisticRegression({ numSteps: 1000, learningRate: 5e-3 });
      lr.train(new Matrix(X), Matrix.columnVector(y));
      model = {
        type: "logistic_regression",
        predict: (features: number[][]) => {
           const res = lr.predict(new Matrix(features));
           return res[0];
        }
      };
    } else {
      const options = {
        seed: 42,
        nEstimators: 50,
        maxDepth: 10
      };
      const rf = new RandomForestClassifier(options);
      rf.train(X, y);
      model = {
        type: "random_forest",
        predict: (features: number[][]) => {
           return rf.predict(features)[0];
        }
      };
    }

    lastTrainTime = Date.now();
    console.log(`Model trained at ${new Date(lastTrainTime).toLocaleTimeString()} using ${config.aiEngine}`);
  } catch (err) {
    console.error("Training error:", err);
  } finally {
    isTraining = false;
  }
}

async function getSignal(currentData: MarketData): Promise<"buy" | "sell" | "neutral"> {
  if (!model) return "neutral";
  
  // Simple check for training data quality
  const rsi = currentData.rsi || 50;
  const prediction = model.predict([[rsi, 0, 0]]); // Simplified for signals

  // Combined logic: AI + Technicals
  if (prediction === 1 && rsi < 40) return "buy";
  if (prediction === 0 && rsi > 60) return "sell";
  
  return "neutral";
}

async function runScanner() {
  if (isScanning) return;
  isScanning = true;
  console.log("Running Market Scanner...");
  try {
    const exchange = new ccxt.binance();
    const tickers = await exchange.fetchTickers();
    
    // Filter USDT pairs, > 1M Volume, exclude UP/DOWN leveraged tokens
    const usdtPairs = Object.values(tickers).filter(t => 
      t.symbol && t.symbol.endsWith('/USDT') && 
      !t.symbol.includes('UP/USDT') && 
      !t.symbol.includes('DOWN/USDT') &&
      !t.symbol.includes('BULL/USDT') &&
      !t.symbol.includes('BEAR/USDT') &&
      t.quoteVolume && t.quoteVolume > 1000000 
    );

    // Sort by price change percentage
    usdtPairs.sort((a, b) => (b.percentage || 0) - (a.percentage || 0));
    const topTrending = usdtPairs.slice(0, 10);
    
    const results: any[] = [];
    for (const ticker of topTrending) {
      try {
        const ohlcv = await exchange.fetchOHLCV(ticker.symbol, "1h", undefined, 60);
        if (ohlcv.length < 50) continue;
        
        const closes = ohlcv.map(d => d[4]);
        const rsiValues = RSI.calculate({ values: closes, period: 14 });
        const ema20Values = EMA.calculate({ values: closes, period: 20 });
        const ema50Values = EMA.calculate({ values: closes, period: 50 });

        const rsi = rsiValues[rsiValues.length - 1] || 50;
        const ema20 = ema20Values[ema20Values.length - 1] || closes[closes.length-1];
        const ema50 = ema50Values[ema50Values.length - 1] || closes[closes.length-1];
        
        let score = 5;
        let recommendation = "WATCHLIST";
        let reason = "";

        if (rsi > 70) {
          score -= 3;
          recommendation = "HINDARI (FOMO)";
          reason = `RSI sangat tinggi (${rsi.toFixed(1)} - Overbought). Rawan koreksi tajam.`;
        } else if (rsi < 30) {
          score += 3;
          recommendation = "POTENSI";
          reason = `RSI rendah (${rsi.toFixed(1)} - Oversold). Ada potensi rebound.`;
        } else {
          score += 1;
          recommendation = "WATCHLIST";
          reason = `RSI stabil (${rsi.toFixed(1)}). Tren sedang berkembang.`;
        }

        if (ema20 > ema50) {
          score += 2;
          reason += " Tren jangka pendek bullish (EMA20 > EMA50).";
        } else {
          score -= 1;
          reason += " Tren jangka pendek bearish.";
        }

        score = Math.max(1, Math.min(10, score));

        results.push({
          symbol: ticker.symbol,
          price: ticker.last,
          change24h: ticker.percentage,
          volume: ticker.quoteVolume,
          rsi,
          ema20,
          ema50,
          score,
          recommendation,
          reason
        });
        
        // Anti rate-limit sleep
        await new Promise(r => setTimeout(r, 100));
      } catch (err) {
        console.error(`Scanner error on ${ticker.symbol}:`, err);
      }
    }
    
    scannerResults = results;
    console.log("Market Scanner completed.");
  } catch (error) {
    console.error("Scanner failed:", error);
  } finally {
    isScanning = false;
  }
}

// --- Server Setup ---
async function startServer() {
  await initDb();
  
  // Load state from DB
  const stateRow = await dbGet('SELECT balance, paperBalance FROM state WHERE id = 1');
  if (stateRow) {
    balance = stateRow.balance;
    paperBalance = stateRow.paperBalance;
  }
  
  const posRows = await dbAll('SELECT * FROM positions');
  activePositions = posRows.map(r => ({
    id: r.id,
    symbol: r.symbol,
    side: r.side,
    entryPrice: r.entryPrice,
    amount: r.amount,
    stopLoss: r.stopLoss,
    takeProfit: r.takeProfit,
    timestamp: r.timestamp
  }));
  
  const tradeRows = await dbAll('SELECT * FROM trades ORDER BY timestamp DESC LIMIT 50');
  tradeHistory = tradeRows.map(r => ({ ...r })).reverse();
  
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.get("/api/status", (req, res) => {
    res.json({
      botStatus,
      balance: config.mode === "live" ? balance : trackingWallets.reduce((acc, w) => acc + w.balanceUSDT, 0),
      positions: activePositions,
      history: tradeHistory.slice(-10),
      config,
      isTraining,
      lastTrainTime,
      currentRecommendation,
      trackingWallets
    });
  });

  app.post("/api/config", (req, res) => {
    const oldEngine = config.aiEngine;
    config = { ...config, ...req.body };
    if (oldEngine !== config.aiEngine) {
      model = null; // force retrain on next tick
      lastTrainTime = 0;
    }
    
    // Save to disk
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));

    res.json({ success: true, config });
  });

  app.post("/api/toggle", (req, res) => {
    botStatus = botStatus === "idle" ? "running" : "idle";
    res.json({ status: botStatus });
  });

  app.get("/api/scanner", async (req, res) => {
    if (scannerResults.length === 0 && !isScanning) {
      // Trigger scan in background but return intermediate state
      runScanner();
      res.json({ status: "scanning", data: [] });
    } else {
      res.json({ status: isScanning ? "scanning" : "ready", data: scannerResults });
    }
  });

  app.get("/api/scanner/force", async (req, res) => {
    if (!isScanning) {
      runScanner();
    }
    res.json({ status: "ok" });
  });

  // Fetch real market data
  app.get("/api/market", async (req, res) => {
    try {
      const exchange = new ccxt.binance();
      const ohlcv = await exchange.fetchOHLCV(config.symbol, config.timeframe as any, undefined, 100);
      
      const closes = ohlcv.map(d => d[4]);
      const rsiValues = RSI.calculate({ values: closes, period: 14 });
      
      const formatted = ohlcv.map((d, i) => {
        const rsiIndex = i - (ohlcv.length - rsiValues.length);
        return {
          timestamp: d[0],
          open: d[1],
          high: d[2],
          low: d[3],
          close: d[4],
          volume: d[5],
          rsi: rsiIndex >= 0 ? rsiValues[rsiIndex] : undefined
        };
      });

      // Daily training if needed
      if (!model && !isTraining) {
        trainModel(ohlcv);
      }

      res.json(formatted);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // --- Scanner Cycle ---
  // Run scanner initially and then every 5 minutes
  runScanner();
  setInterval(runScanner, 5 * 60 * 1000);

  // --- Main Tick Cycle ---
  setInterval(async () => {
    if (botStatus !== "running") return;

    try {
      const exchange = new ccxt.binance();
      const ohlcv = await exchange.fetchOHLCV(config.symbol, config.timeframe as any, undefined, 50);
      const last = ohlcv[ohlcv.length - 1];
      const closes = ohlcv.map(d => d[4]);
      const rsiValues = RSI.calculate({ values: closes, period: 14 });
      
      const currentData: MarketData = {
        timestamp: last[0],
        open: last[1],
        high: last[2],
        low: last[3],
        close: last[4],
        volume: last[5],
        rsi: rsiValues[rsiValues.length - 1]
      };

      const signal = await getSignal(currentData);
      
      // Update recommendation text
      if (signal === "buy") {
        currentRecommendation = { 
          signal: "BUY", 
          reason: `AI mendeteksi potensi Bullish. RSI (${currentData.rsi?.toFixed(1)}) berada di area oversold/rebound. Mode: Agresif.` 
        };
      } else if (signal === "sell") {
        currentRecommendation = { 
          signal: "SELL", 
          reason: `AI mendeteksi potensi Bearish/Koreksi. RSI (${currentData.rsi?.toFixed(1)}) berada di area overbought. Waktunya ambil profit atau hindari entry.` 
        };
      } else {
        currentRecommendation = { 
          signal: "HOLD / WAIT", 
          reason: "Pasar sedang konsolidasi atau sinyal tidak cukup kuat. Menunggu konfirmasi volume dan RSI yang lebih ideal." 
        };
      }

      // Check if we should call LLM to enhance the text
      const timeSinceLastLlm = Date.now() - lastLlmRunTime;
      if (timeSinceLastLlm > 60 * 1000 || lastLlmProvider !== config.llmProvider) {
          lastLlmRunTime = Date.now();
          lastLlmProvider = config.llmProvider;
          updateRecommendationWithLLM(signal, currentData.rsi || 50);
      }

      // Auto-Retrain Logic
      const oneDay = 24 * 60 * 60 * 1000;
      const timeElapsed = Date.now() - lastTrainTime;
      const windowStartPrice = ohlcv[0][4];
      const priceShift = Math.abs((currentData.close - windowStartPrice) / windowStartPrice);

      if (!isTraining && (timeElapsed > oneDay || priceShift > 0.05)) {
        console.log(`Auto-retraining triggered! Time: ${timeElapsed > oneDay}, Shift: ${priceShift > 0.05}`);
        const extendedOhlcv = await exchange.fetchOHLCV(config.symbol, config.timeframe as any, undefined, 200);
        trainModel(extendedOhlcv);
      }
      
      // Risk Management check
      if (activePositions.length === 0 && signal !== "neutral") {
        const side = signal === "buy" ? "long" : "short";
        const entryPrice = currentData.close;
        
        // Modal calculation: 1% risk
        const accountValue = config.mode === "live" ? balance : paperBalance;
        const riskAmount = accountValue * config.riskPerTrade;
        
        // Stop loss (simple 2%)
        const slPercent = 0.02;
        const stopLoss = side === "long" ? entryPrice * (1 - slPercent) : entryPrice * (1 + slPercent);
        const takeProfit = side === "long" ? entryPrice * (1 + slPercent * config.rewardRiskRatio) : entryPrice * (1 - slPercent * config.rewardRiskRatio);
        
        // Amount calculation
        const amount = riskAmount / (entryPrice * slPercent);

        console.log(`Executing ${side} signal at ${entryPrice}`);

        const newPos: Position = {
          symbol: config.symbol,
          side,
          entryPrice,
          amount,
          stopLoss,
          takeProfit,
          timestamp: Date.now()
        };

        // Live Execution
        if (config.mode === "live" && config.liveApiKey && config.liveSecret) {
          try {
            const liveExchange = new ccxt.binance({
              apiKey: config.liveApiKey,
              secret: config.liveSecret,
              enableRateLimit: true,
              options: { defaultType: 'future' } // Gunakan futures agar bisa short/long
            });
            await liveExchange.createMarketOrder(config.symbol, side === 'long' ? 'buy' : 'sell', amount);
            console.log(`[LIVE EXECUTION SUCCESS] ${side} ${amount} ${config.symbol}`);
          } catch (liveErr) {
            console.error("[LIVE EXECUTION FAILED]", liveErr);
            currentRecommendation.reason = "Gagal eksekusi Binance (Cek Saldo/API Key): " + (liveErr as Error).message;
            return; // Batalkan entry
          }
        }

        // DB persistence for Positions
        await dbRun(
          `INSERT INTO positions (symbol, side, entryPrice, amount, stopLoss, takeProfit, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [newPos.symbol, newPos.side, newPos.entryPrice, newPos.amount, newPos.stopLoss, newPos.takeProfit, newPos.timestamp]
        );
        // Refresh positions to get ID
        const latestPos = await dbAll('SELECT * FROM positions ORDER BY id DESC LIMIT 1');
        if (latestPos && latestPos.length > 0) newPos.id = latestPos[0].id;

        activePositions.push(newPos);
        const log: TradeLog = {
          timestamp: Date.now(),
          symbol: config.symbol,
          side: side === "long" ? "buy" : "sell",
          price: entryPrice,
          amount,
          type: "entry"
        };
        tradeHistory.push(log);
        logToCSV(log);
      }

      // Position monitoring (SL/TP)
      const keptPositions: Position[] = [];
      for (const pos of activePositions) {
        const price = currentData.close;
        const isLong = pos.side === "long";
        const hitSL = isLong ? price <= pos.stopLoss : price >= pos.stopLoss;
        const hitTP = isLong ? price >= pos.takeProfit : price <= pos.takeProfit;

        if (hitSL || hitTP) {
          // Live Execution Close
          if (config.mode === "live" && config.liveApiKey && config.liveSecret) {
            try {
              const liveExchange = new ccxt.binance({
                apiKey: config.liveApiKey,
                secret: config.liveSecret,
                enableRateLimit: true,
                options: { defaultType: 'future' }
              });
              await liveExchange.createMarketOrder(pos.symbol, isLong ? 'sell' : 'buy', pos.amount);
              console.log(`[LIVE CLOSE SUCCESS] Closed ${pos.side} ${pos.amount} ${pos.symbol}`);
            } catch (liveErr) {
              console.error("[LIVE CLOSE FAILED]", liveErr);
            }
          }

          const pnl = isLong ? (price - pos.entryPrice) * pos.amount : (pos.entryPrice - price) * pos.amount;
          
          if (config.mode === "live") {
            balance += pnl;
          } else {
            paperBalance += pnl;
            const mainWallet = trackingWallets.find(w => w.id === "1");
            if (mainWallet) mainWallet.balanceUSDT += pnl;
          }

          const log: TradeLog = {
            timestamp: Date.now(),
            symbol: pos.symbol,
            side: isLong ? "sell" : "buy",
            price,
            amount: pos.amount,
            type: "exit",
            pnl
          };
          tradeHistory.push(log);
          logToCSV(log); // this updates DB balances and logs
          
          if (pos.id) {
             dbRun('DELETE FROM positions WHERE id = ?', [pos.id]).catch(console.error);
          }
          
          console.log(`Closed position with PnL: ${pnl}`);
        } else {
          keptPositions.push(pos);
        }
      }
      activePositions = keptPositions;

    } catch (err) {
      console.error("Tick error:", err);
    }
  }, 10000); // Check every 10 seconds

  // Global API error handler
  app.use("/api", (err: any, req: any, res: any, next: any) => {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message || "Internal Server Error" });
  });

  // Global API error handler
  app.use("/api", (err: any, req: any, res: any, next: any) => {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message || "Internal Server Error" });
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
