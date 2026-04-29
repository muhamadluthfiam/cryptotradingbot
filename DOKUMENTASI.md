# Dokumentasi AI Crypto Trading Agent 🚀

Sistem agent ini dirancang untuk memantau pasar crypto secara otomatis, memberikan rekomendasi (Buy/Sell/Hold), dan bahkan mengeksekusi trading secara LIVE atau PAPER mode menggunakan `ccxt`.

Terkait pertanyaan Anda:
1. **Di mana ini dideploy?**
2. **Kekurangan sistem saat ini?**
3. **Bagaimana penyempurnaannya?**

Berikut adalah penjelasan dan panduan setup yang disempurnakan.

---

## 🌍 Platform Deployment

Karena sistem ini melibatkan frontend (React) & backend otomatis (Express/Node.js) yang memantau socket/cron setiap 10 detik, disarankan mendeploy pada platform yang mendukung background process Node.js:
- **VPS (Virtual Private Server)**: Paling direkomendasikan (DigitalOcean, Vultr, AWS EC2). Sangat murah dan bebas limitasi eksekusi background.
- **Railway / Render**: Platform PaaS yang sangat mudah. Anda bisa deploy via Docker atau langsung menyambungkan Repo GitHub. (Gunakan plan berbayar paling rendah agar aplikasi tidak di "Sleep").
- **Google Cloud Run**: Bisa digunakan, tetapi pastikan alokasi CPU di-*keep warm* jika Anda memakai bot dengan eksekusi interval, atau Anda bisa menggunakan Scheduler Cloud Run.

---

## 🛠️ Kekurangan Sebelumnya & Penyempurnaan Saat Ini

Sebelumnya sistem ini memiliki beberapa blind spot untuk "Live Trading":

1. **Simulasi Eksekusi (Mock Execution)**: Sebelumnya jika Anda memilih mode LIVE TRADING, sistem hanya menambah/mengurangi uang *virtual*.
   ✅ **Disempurnakan**: Kami telah mengintegrasikan modul *Live Execution* menggunakan `ccxt`. Saat ini, jika Anda menghidupkan bot di mode Live, bot benar-benar akan menembakkan API `createMarketOrder` (berbasis Binance Futures) ke real market dengan keys yang Anda masukkan di web UI-nya.
2. **Setup Server Pusing jika Di-Restart**: Sebelumnya jika server Express mati, maka API Keys dan setup konfigurasi hilang dan kembali ke default.
   ✅ **Disempurnakan**: Kami telah menambahkan **Storage Persistence**. Saat Anda mengatur API keys dan engine AI di menu *Configuration*, sistem akan menyimpannya ke `bot_config.json`. Setiap server restart, keys akan dimuat otomatis.
3. **Peringatan Saldo Live**: Karena bot dirancang bisa melakukan short (sell), Spot tak bisa sembarang *short*.
   ✅ **Disempurnakan**: Mode Eksekusi saat ini menyertakan `defaultType: 'future'`. Pastikan Anda mengaktifkan Binance Futures (USDM) untuk keys tersebut agar eksekusi shorting (jual di puncak tanpa memiliki saldo spot) bisa berhasil tanpa throw Error. 

---

## 🚀 Panduan Setup & Persiapan "Live Trading" 

Ketika Anda ingin menggunakan Live Trading, lakukan hal ini agar sistem berjalan lancar tanpa setup berulang-ulang:

### 1. Buat API Keys & Konfigurasi Exchange Binance
- Buka Binance, masuk ke pengaturan **API Management**.
- Buat API Keys khusus untuk bot.
- Centang (Enable): **"Enable Futures"** (Karena bot ini memakai short/long positioning matrix).
- Biarkan *Withdrawal* Tetap **Disabled** (Jangan centang tarik dana demi keamanan!).
- Ambil **API KEY** & **API SECRET**.

### 2. Isi Detail di Menu Config
- Salin Keys ke dashboard Web bot (Tab Config).
- Pilih mode "LIVE TRADING (Real Funds)".
- Atur simbol misalnya `BTC/USDT`, Risk per Trade, misal 0.05.
- Tekan **Deploy Configuration**. Hal ini secara otomatis mensikronisasikan konfigurasi dan menyimpannya di file fisik VPS Anda secara real-time. Anda tidak perlu setup ulang lagi hari esok.

### 3. API GenAI / LLM (Gemini)
Untuk rekomendasi AI menggunakan Natural Language (bahasa manusia), sistem berjalan dengan "Gemini AI" bawaan.
- Anda dapat menyisipkan `GEMINI_API_KEY=AIzaSy...` di *environment variables* VPS `.env` Anda jika nanti Anda men-deploy ke VPS atau Railway. (Jika dari AI Studio, API ini sudah tersedia otomatis).

### 4. Mulai Trading
- Hidupkan tombol "START ENGINE" di web. 
- Anda bisa terus memantau posisi via UI, Log akan dicatat ke dalam `trading_logs.csv` secara permanen.

> **Disclaimer**: Gunakan `PAPER TRADING` mode 1-2 minggu sebelum live untuk menilai probabilitas AI ML Engine pilihan Anda.
