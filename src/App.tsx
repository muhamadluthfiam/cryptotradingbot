import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import {
  Play,
  Pause,
  AlertTriangle,
  History,
  LayoutDashboard,
  Settings,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function App() {
  const [marketData, setMarketData] = useState<any[]>([]);
  const [status, setStatus] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [scannerData, setScannerData] = useState<{status: string, data: any[]}>({ status: 'ready', data: [] });

  const fetchData = async () => {
    try {
      const [resStatus, resMarket, resScanner] = await Promise.all([
        fetch("/api/status").catch(() => null),
        fetch("/api/market").catch(() => null),
        fetch("/api/scanner").catch(() => null)
      ]);
      
      if (resStatus && resStatus.ok) {
        try {
          const statusData = await resStatus.json();
          setStatus(statusData);
        } catch (e) {}
      }
      
      if (resMarket && resMarket.ok) {
        try {
          const marketData = await resMarket.json();
          setMarketData(marketData);
        } catch (e) {}
      }
      
      if (resScanner && resScanner.ok) {
        try {
          const scannerRes = await resScanner.json();
          setScannerData(scannerRes);
        } catch (e) {}
      }
    } catch (err) {
      // suppress generic fetch errors
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const toggleBot = async () => {
    try {
      const res = await fetch("/api/toggle", { method: "POST" });
      const data = await res.json();
      toast.success(`Bot ${data.status === "running" ? "Started" : "Stopped"}`);
    } catch(err) {
      toast.error("Gagal menghubungkan ke server.");
    }
  };

  const updateConfig = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const formData = new FormData(e.currentTarget);
      const body = Object.fromEntries(formData.entries());
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      toast.success("Settings updated");
    } catch(err) {
      toast.error("Gagal menyimpan konfigurasi.");
    }
  };

  if (!status) return <div className="flex h-screen items-center justify-center font-mono bg-[#050608] text-emerald-500">INITIALIZING AI AGENT v1.0...</div>;

  return (
    <div className="min-h-screen bg-[#050608] text-[#e0e2e5] font-sans selection:bg-emerald-500/30 selection:text-emerald-100 relative overflow-hidden">
      {/* Background Glows */}
      <div className="glow-blue" />
      <div className="glow-emerald" />

      <Toaster position="top-right" theme="dark" />
      
      {/* Header */}
      <header className="border-b border-white/10 bg-black/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 bg-gradient-to-tr from-emerald-400 to-cyan-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(52,211,153,0.4)]">
              <div className="w-4 h-4 border-2 border-white rounded-sm rotate-45" />
            </div>
            <div className="flex items-baseline gap-3">
              <h1 className="font-bold text-xl tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">AI AGENT v1.0</h1>
              <Badge variant="outline" className="border-emerald-500/30 text-[10px] text-emerald-400 font-mono tracking-widest bg-emerald-500/10">
                {status.config.mode === 'paper' ? 'PAPER TRADING' : 'LIVE TRADING'} ACTIVE
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Wallet Balance</p>
              <p className="text-lg font-mono font-bold">Rp {(status.balance * 15000).toLocaleString('id-ID')} <span className="text-xs text-emerald-500 font-normal">IDR</span></p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-white/10">
              <div className={`w-2 h-2 rounded-full ${status.botStatus === 'running' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              <span className="text-[10px] font-medium text-gray-300 uppercase tracking-wider">
                Agent {status.botStatus}
              </span>
            </div>
            <Button 
              variant={status.botStatus === 'running' ? "destructive" : "default"}
              size="sm"
              onClick={toggleBot}
              className={`gap-2 shadow-lg transition-all ${status.botStatus !== 'running' ? 'bg-emerald-500 hover:bg-emerald-600 text-black' : ''}`}
            >
              {status.botStatus === 'running' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span className="font-bold text-xs uppercase tracking-wider">{status.botStatus === 'running' ? "Stop" : "Activate"}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 relative z-10">
        <Tabs defaultValue="dashboard" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <TabsList className="bg-white/5 border border-white/10 p-1 rounded-xl backdrop-blur-sm self-start">
              <TabsTrigger value="dashboard" className="rounded-lg gap-2 px-6 data-[state=active]:bg-emerald-500 data-[state=active]:text-black">
                <LayoutDashboard className="w-4 h-4" />
                DASHBOARD
              </TabsTrigger>
              <TabsTrigger value="history" className="rounded-lg gap-2 px-6 data-[state=active]:bg-emerald-500 data-[state=active]:text-black">
                <History className="w-4 h-4" />
                HISTORY
              </TabsTrigger>
              <TabsTrigger value="wallets" className="rounded-lg gap-2 px-6 data-[state=active]:bg-emerald-500 data-[state=active]:text-black">
                <Wallet className="w-4 h-4" />
                WALLETS & PORTFOLIO
              </TabsTrigger>
              <TabsTrigger value="scanner" className="rounded-lg gap-2 px-6 data-[state=active]:bg-emerald-500 data-[state=active]:text-black">
                <AlertTriangle className="w-4 h-4" />
                MARKET RADAR
              </TabsTrigger>
              <TabsTrigger value="settings" className="rounded-lg gap-2 px-6 data-[state=active]:bg-emerald-500 data-[state=active]:text-black">
                <Settings className="w-4 h-4" />
                CONFIG
              </TabsTrigger>
            </TabsList>
            
            <div className="flex items-center gap-4 text-[10px] font-mono text-gray-400 bg-white/5 px-4 py-2 rounded-lg border border-white/10">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span> RANDOM FOREST</span>
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span> LAT: 42ms</span>
            </div>
          </div>

          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Market Metadata */}
              <div className="lg:col-span-3 space-y-6">
                <Card className="bg-gradient-to-br from-emerald-500/10 to-blue-500/10 border-white/20 backdrop-blur-xl rounded-2xl border-2">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em]">AI Recommendation</CardDescription>
                    <CardTitle className={`text-3xl font-black italic tracking-tighter ${
                      status.currentRecommendation.signal.includes('BUY') ? 'text-emerald-400' : 
                      status.currentRecommendation.signal.includes('SELL') ? 'text-orange-500' : 'text-blue-400'
                    }`}>
                      {status.currentRecommendation.signal}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-[11px] leading-relaxed text-gray-300 font-medium">
                      {status.currentRecommendation.reason}
                    </p>
                    <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                       <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Real-time Analysis</span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 border-white/10 backdrop-blur-md rounded-2xl">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-center mb-1">
                      <CardDescription className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Market Focus</CardDescription>
                      <Badge variant="secondary" className="text-[10px] bg-white/10 text-gray-300 font-mono border-none">{status.config.symbol}</Badge>
                    </div>
                    <CardTitle className="text-3xl font-bold font-mono tracking-tighter text-white">
                      ${marketData.length > 0 ? marketData[marketData.length-1].close.toLocaleString() : '---'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-1 text-emerald-500 text-xs font-mono font-bold">
                      <TrendingUp className="w-3 h-3" />
                      <span>+1.24% (24h)</span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 border-white/10 backdrop-blur-md rounded-2xl">
                  <CardHeader className="pb-4 border-b border-white/5">
                    <CardTitle className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Technical Indicators</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-6">
                    <div>
                      <div className="flex justify-between text-[11px] mb-2">
                        <span className="text-gray-400 uppercase tracking-wider font-bold">RSI (14)</span>
                        <span className="text-emerald-400 font-mono">58.2 (Neutral)</span>
                      </div>
                      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-emerald-500" 
                          initial={{ width: 0 }}
                          animate={{ width: '58.2%' }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-2">
                        <span className="text-gray-400 uppercase tracking-wider font-bold">EMA Cross</span>
                        <span className="text-blue-400 font-mono">BULLISH</span>
                      </div>
                      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <motion.div className="h-full bg-blue-500 w-3/4" />
                      </div>
                    </div>
                    <div className="pt-2">
                      <p className="text-[10px] text-gray-500 italic leading-relaxed">
                        Volume is 15% above 24h average. Volatility profile remains low. Trading probability: High.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Middle & Right: Signals & Chart */}
              <div className="lg:col-span-9 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* AI SIGNAL CARD - Highlighted */}
                  <div className="bg-gradient-to-b from-emerald-500/20 to-transparent rounded-3xl p-1 border border-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.1)] relative group h-full">
                    <div className="bg-[#0a0c10] rounded-[calc(1.5rem-4px)] p-8 flex flex-col items-center text-center h-full justify-center">
                      <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-[0.3em] mb-4">Current AI Signal</span>
                      <h2 className="text-5xl font-black italic tracking-tighter text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                        {status.positions.length > 0 ? status.positions[0].side.toUpperCase() + ' ENTRY' : 'WAITING...'}
                      </h2>
                      <div className="mt-8 flex gap-8 items-center">
                        <div className="text-center">
                          <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest mb-1">Confidence</p>
                          <p className="text-2xl font-mono font-black text-emerald-400">84.2%</p>
                        </div>
                        <div className="w-px h-8 bg-white/10"></div>
                        <div className="text-center">
                          <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest mb-1">Prediction</p>
                          <p className="text-2xl font-mono font-black text-white">UPWARD</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Active Trade / Positions details */}
                  <Card className="bg-white/5 border-white/10 backdrop-blur-md rounded-3xl overflow-hidden flex flex-col h-full">
                     <CardHeader className="bg-white/5 py-4">
                        <CardTitle className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Risk Management</CardTitle>
                     </CardHeader>
                     <CardContent className="pt-6 space-y-6 flex-1">
                        <div>
                          <div className="flex justify-between text-[10px] uppercase text-gray-400 font-bold mb-2">
                             <span>Risk Per Trade</span>
                             <span className="text-white">{(status.config.riskPerTrade * 100).toFixed(1)}%</span>
                          </div>
                          <div className="h-1 bg-red-500/20 rounded-full">
                             <div className="h-full bg-red-500 w-[10%]" />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                           <div className="bg-black/40 p-4 rounded-xl border border-white/5">
                             <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1">Stop Loss</p>
                             <p className="text-sm font-mono font-bold text-red-400">-1.5%</p>
                           </div>
                           <div className="bg-black/40 p-4 rounded-xl border border-white/5">
                             <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1">Take Profit</p>
                             <p className="text-sm font-mono font-bold text-emerald-400">+3.0%</p>
                           </div>
                        </div>

                        <div className="p-4 bg-orange-500/10 rounded-xl border border-orange-500/20 flex gap-3">
                           <AlertTriangle className="w-5 h-5 text-orange-500 shrink-0" />
                           <p className="text-[10px] text-orange-400 leading-relaxed font-medium italic">
                             Pasar Bitcoin sedang volatil. Bot dibatasi untuk 5 entry per hari untuk mencegah overfitting.
                           </p>
                        </div>
                     </CardContent>
                  </Card>
                </div>

                {/* Main Large Chart */}
                <Card className="bg-white/5 border-white/10 rounded-3xl overflow-hidden backdrop-blur-md">
                   <CardHeader className="border-b border-white/5 bg-white/5 py-4">
                      <div className="flex items-center justify-between">
                         <CardTitle className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Live Execution Chart</CardTitle>
                         {status.isTraining && <Badge className="animate-pulse bg-emerald-500/20 text-emerald-400 border-none text-[8px] font-mono tracking-widest">RETRAINING MODEL...</Badge>}
                      </div>
                   </CardHeader>
                   <CardContent className="h-[350px] p-6">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={marketData}>
                          <defs>
                            <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="timestamp" hide />
                          <YAxis hide domain={['auto', 'auto']} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0a0c10', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '10px' }}
                            labelFormatter={(t) => new Date(t).toLocaleTimeString()}
                          />
                          <Area type="monotone" dataKey="close" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorClose)" />
                        </AreaChart>
                      </ResponsiveContainer>
                   </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history">
            <Card className="bg-white/5 border-white/10 rounded-3xl overflow-hidden backdrop-blur-md">
                <CardHeader className="bg-white/5">
                    <CardTitle className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Validation & Performance Log</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-white/5 border-b border-white/10">
                            <TableRow className="border-none hover:bg-transparent">
                                <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Timestamp</TableHead>
                                <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Operation</TableHead>
                                <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Side</TableHead>
                                <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Price</TableHead>
                                <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500 text-right">Result</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {status.history.map((h: any, i: number) => (
                                <TableRow key={i} className="hover:bg-white/5 border-b border-white/5 transition-colors">
                                    <TableCell className="text-[11px] font-mono text-gray-400">{new Date(h.timestamp).toLocaleTimeString()}</TableCell>
                                    <TableCell><Badge variant="outline" className="text-[9px] uppercase border-white/10 bg-white/5">{h.type}</Badge></TableCell>
                                    <TableCell><span className={`text-[11px] font-bold uppercase ${h.side === 'buy' ? 'text-emerald-400' : 'text-blue-400'}`}>{h.side}</span></TableCell>
                                    <TableCell className="font-mono text-[11px] text-white font-bold">${h.price.toLocaleString()}</TableCell>
                                    <TableCell className="text-right">
                                        {h.pnl !== undefined ? (
                                            <span className={`text-[11px] font-mono font-black ${h.pnl >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                                {h.pnl >= 0 ? '+' : ''}{h.pnl.toFixed(2)} USD
                                            </span>
                                        ) : <span className="text-gray-600 font-mono text-[11px]">ACTIVE</span>}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {status.history.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-32 text-center text-xs text-gray-500 italic">No historical logs available yet.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="wallets">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-8">
                    <Card className="bg-white/5 border-white/10 rounded-3xl overflow-hidden backdrop-blur-md h-full">
                        <CardHeader className="bg-white/5 border-b border-white/10">
                            <CardTitle className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Multi-Wallet Monitoring</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader className="bg-white/5 border-b border-white/10">
                                    <TableRow className="border-none hover:bg-transparent">
                                        <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Wallet Name</TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Address / ID</TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Balance (USDT)</TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500 text-right">Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {status.trackingWallets?.map((w: any) => {
                                        const needsTopUp = w.balanceUSDT < 50;
                                        return (
                                            <TableRow key={w.id} className="hover:bg-white/5 border-b border-white/5 transition-colors">
                                                <TableCell className="text-[12px] font-bold text-white uppercase tracking-wider">{w.name}</TableCell>
                                                <TableCell className="font-mono text-[10px] text-gray-400">{w.address}</TableCell>
                                                <TableCell className="font-mono text-[12px] text-emerald-400 font-bold">${w.balanceUSDT.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits:2})}</TableCell>
                                                <TableCell className="text-right">
                                                    {needsTopUp ? (
                                                        <Badge variant="destructive" className="bg-red-500/20 text-red-400 border-red-500/30 text-[9px] uppercase hover:bg-red-500/30">Needs Top-Up</Badge>
                                                    ) : (
                                                        <Badge variant="default" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[9px] uppercase hover:bg-emerald-500/30">Healthy</Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
                
                <div className="md:col-span-4 space-y-6">
                    <Card className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-white/20 backdrop-blur-xl rounded-2xl border-2">
                        <CardHeader className="pb-2">
                            <CardDescription className="text-[10px] font-black text-purple-400 uppercase tracking-[0.3em]">Total Portfolio Value</CardDescription>
                            <CardTitle className="text-4xl font-black tracking-tighter text-white">
                                ${status.trackingWallets?.reduce((acc: number, w: any) => acc + w.balanceUSDT, 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex justify-between items-center mt-2 p-3 bg-black/40 rounded-xl border border-white/5 text-[11px] font-mono">
                                <span className="text-gray-400 uppercase tracking-widest font-bold">IDR Est.</span>
                                <span className="text-emerald-400 font-bold tracking-widest">
                                    Rp {(status.trackingWallets?.reduce((acc: number, w: any) => acc + w.balanceUSDT, 0) * 15000).toLocaleString('id-ID')}
                                </span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-white/5 border-white/10 rounded-2xl backdrop-blur-md">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-orange-500" />
                                Action Required
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {status.trackingWallets?.filter((w: any) => w.balanceUSDT < 50).length > 0 ? (
                                <div className="space-y-3">
                                    <p className="text-[11px] text-gray-300 leading-relaxed font-medium">Beberapa wallet memiliki saldo di bawah batas minimum (50 USDT). Harap segera isi ulang untuk menghindari gagal eksekusi order.</p>
                                    {status.trackingWallets?.filter((w: any) => w.balanceUSDT < 50).map((w: any) => (
                                        <div key={w.id} className="p-2 border border-red-500/20 bg-red-500/10 rounded-xl text-[10px] text-red-400 font-mono font-bold flex justify-between items-center">
                                            <span>{w.name}</span>
                                            <span>${w.balanceUSDT.toFixed(2)} / $50.00</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-[11px] text-gray-400 italic">Semua wallet dalam kondisi prima. Likuiditas mencukupi untuk trading.</p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
          </TabsContent>

          <TabsContent value="scanner">
            <Card className="bg-white/5 border-white/10 rounded-3xl overflow-hidden backdrop-blur-md">
                <CardHeader className="bg-white/5 border-b border-white/10 flex flex-row items-center justify-between py-4">
                    <div>
                        <CardTitle className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Market Radar & AI Screening</CardTitle>
                        <CardDescription className="text-xs text-gray-500 mt-1">Real-time analysis of Top Trending Pairs by Volume & Volatility.</CardDescription>
                    </div>
                    <Button 
                        variant="default" 
                        size="sm" 
                        disabled={scannerData.status === 'scanning'}
                        onClick={async () => {
                            setScannerData(prev => ({...prev, status: 'scanning'}));
                            try {
                                await fetch("/api/scanner/force");
                            } catch(e) {}
                        }}
                        className="bg-purple-500 hover:bg-purple-600 text-white font-bold text-xs"
                    >
                        {scannerData.status === 'scanning' ? "SCANNING MARKET..." : "FORCE RESCAN"}
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    {scannerData.status === 'scanning' && scannerData.data.length === 0 ? (
                         <div className="h-64 flex flex-col items-center justify-center gap-4 text-gray-500">
                             <div className="w-8 h-8 rounded-full border-2 border-t-purple-500 border-r-purple-500 border-b-transparent border-l-transparent animate-spin" />
                             <span className="text-xs font-mono font-bold uppercase tracking-widest animate-pulse">Menyaring Data Binance...</span>
                         </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-white/5 border-b border-white/10">
                                <TableRow className="border-none hover:bg-transparent">
                                    <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Asset</TableHead>
                                    <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Price & 24h</TableHead>
                                    <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Tech Score</TableHead>
                                    <TableHead className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Recommendation</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {scannerData.data.map((h: any, i: number) => (
                                    <TableRow key={i} className="hover:bg-white/5 border-b border-white/5 transition-colors">
                                        <TableCell>
                                            <span className="text-[12px] font-black font-mono text-white">{h.symbol}</span>
                                            <div className="text-[9px] text-gray-500 font-mono mt-0.5">Vol: ${(h.volume / 1000000).toFixed(1)}M</div>
                                        </TableCell>
                                        <TableCell>
                                            <span className="text-[12px] font-mono text-gray-300">${h.price < 1 ? h.price.toFixed(4) : h.price.toLocaleString()}</span>
                                            <div className={`text-[10px] font-bold font-mono mt-0.5 ${h.change24h >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                                {h.change24h >= 0 ? '+' : ''}{h.change24h.toFixed(2)}%
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className={`font-mono text-[10px] ${h.score >= 7 ? 'text-emerald-400 border-emerald-500/30' : h.score <= 3 ? 'text-red-400 border-red-500/30' : 'text-blue-400 border-blue-500/30'}`}>
                                                    {h.score}/10
                                                </Badge>
                                                <span className="text-[9px] text-gray-500 lowercase pr-4">rsi: {h.rsi.toFixed(0)}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1 items-start">
                                                <Badge variant="default" className={`text-[9px] uppercase font-bold ${
                                                    h.recommendation === 'POTENSI' ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' : 
                                                    h.recommendation.includes('FOMO') ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' : 
                                                    'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'
                                                }`}>
                                                    {h.recommendation}
                                                </Badge>
                                                <span className="text-[10px] text-gray-400 max-w-[200px] leading-tight mt-1">{h.reason}</span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card className="bg-white/5 border-white/10 rounded-3xl overflow-hidden backdrop-blur-md">
                    <CardHeader className="bg-white/5">
                        <CardTitle className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Deployment Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-8">
                        <form onSubmit={updateConfig} className="space-y-6">
                            <div className="space-y-3">
                                <Label htmlFor="symbol" className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.1em]">Target Symbol</Label>
                                <Input name="symbol" defaultValue={status.config.symbol} className="bg-black/50 border-white/10 font-mono text-xs focus:ring-emerald-500" />
                            </div>
                            <div className="space-y-3">
                                <Label htmlFor="risk" className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.1em]">Risk Per Trade (%)</Label>
                                <Input name="riskPerTrade" type="number" step="0.001" defaultValue={status.config.riskPerTrade} className="bg-black/50 border-white/10 font-mono text-xs focus:ring-emerald-500" />
                            </div>
                            <div className="space-y-3">
                                <Label htmlFor="mode" className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.1em]">Trading Execution Engine</Label>
                                <select 
                                    name="mode" 
                                    className="w-full flex h-10 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                                    defaultValue={status.config.mode}
                                >
                                    <option value="paper">PAPER TRADING (Sandbox)</option>
                                    <option value="live">LIVE TRADING (Real Funds)</option>
                                </select>
                            </div>
                            <div className="space-y-3">
                                <Label htmlFor="aiEngine" className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.1em]">Signal Machine Learning</Label>
                                <select 
                                    name="aiEngine" 
                                    className="w-full flex h-10 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                                    defaultValue={status.config.aiEngine}
                                >
                                    <option value="random_forest">RANDOM FOREST (Default)</option>
                                    <option value="logistic_regression">LOGISTIC REGRESSION</option>
                                </select>
                            </div>
                            <div className="space-y-3">
                                <Label htmlFor="llmProvider" className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.1em]">LLM Analysis Engine</Label>
                                <select 
                                    name="llmProvider" 
                                    className="w-full flex h-10 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                                    defaultValue={status.config.llmProvider}
                                >
                                    <option value="gemini">Google Gemini 3 (Connected)</option>
                                    <option value="openai">OpenAI ChatGPT (Simulation)</option>
                                    <option value="claude">Anthropic Claude Opus (Simulation)</option>
                                </select>
                            </div>
                            <Button type="submit" className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold h-12 rounded-xl shadow-lg shadow-emerald-500/20">
                              DEPLOY CONFIGURATION
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card className="bg-red-500/5 border-red-500/20 rounded-3xl overflow-hidden relative group">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(239,68,68,0.1),transparent)]" />
                    <CardHeader className="relative">
                        <CardTitle className="text-red-500 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em]">
                            <AlertTriangle className="w-5 h-5 shadow-red-500/50" />
                            Safety Protocol v1.4
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="relative space-y-6 pt-4">
                        <p className="text-xs leading-relaxed text-gray-400 font-medium">
                          Sistem ini menggunakan validasi ketat. Live trading membutuhkan verifikasi API Key di file <code className="bg-black/50 px-1.5 py-0.5 rounded text-red-400">.env</code>. Pastikan anda sudah melakukan paper trading selama 7 hari berturut-turut.
                        </p>
                        <div className="grid grid-cols-1 gap-3">
                            <div className="flex items-center gap-3 p-4 bg-black/40 rounded-2xl border border-white/5">
                                <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Global Drawdown Limit: 5.0%</span>
                            </div>
                            <div className="flex items-center gap-3 p-4 bg-black/40 rounded-2xl border border-white/5">
                                <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Max Concurrent Trades: 1</span>
                            </div>
                        </div>
                        <Button variant="ghost" className="w-full text-red-400 hover:bg-red-500/10 hover:text-red-300 text-[10px] font-bold uppercase tracking-[0.2em]">
                          View Risk Whitepaper
                        </Button>
                    </CardContent>
                </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <footer className="h-12 bg-black border-t border-white/5 flex items-center px-8 font-mono z-50 fixed bottom-0 w-full backdrop-blur-md">
        <div className="flex items-center gap-6 text-[10px] text-gray-500">
          <span className="flex items-center gap-1.5 uppercase font-bold tracking-widest"><span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span> ML: {status.config.aiEngine.replace("_", " ")}</span>
          <span className="flex items-center gap-1.5 uppercase font-bold tracking-widest"><span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span> LLM: {status.config.llmProvider}</span>
          <span className="flex items-center gap-1.5 uppercase font-bold tracking-widest">
            <span className={`w-1.5 h-1.5 rounded-full ${status.lastTrainTime ? 'bg-emerald-400' : 'bg-gray-400'}`}></span> 
            Last Retrain: {status.lastTrainTime ? new Date(status.lastTrainTime).toLocaleTimeString() : 'N/A'}
          </span>
          <span className="flex items-center gap-1.5 uppercase font-bold tracking-widest"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Log: trading_logs.csv</span>
        </div>
        <div className="ml-auto flex items-center gap-6">
           <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Uptime: 04:22:15</span>
           <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-bold">System: Ready</span>
        </div>
      </footer>
      <div className="h-12 w-full" /> {/* Footer spacer */}
    </div>
  );
}

