# 🚀 Crypto Trading Bot (Machine Learning & AI Assisted)

![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)
![License](https://img.shields.io/badge/license-MIT-blue)
![Status](https://img.shields.io/badge/status-active-success)
![AI Powered](https://img.shields.io/badge/AI-LLM%20Powered-purple)

An automated cryptocurrency trading bot framework that leverages **Machine Learning** to detect market signals and integrates **LLM (Large Language Model)** for qualitative reasoning behind trading decisions.

Built for traders and developers who want to execute **adaptive, data-driven trading strategies automatically**.

---

## ✨ Features

### 📊 Automated Market Scanner
- Background worker that continuously monitors price movements  
- Calculates key indicators (RSI, etc.) across multiple crypto pairs  

### 🧠 Dual Machine Learning Engine
Choose your predictive model:
- Random Forest Classifier  
- Logistic Regression  

### 🤖 AI / LLM Sentiment Analysis
- Integration with generative AI (e.g., Gemini API)  
- Explains the reasoning behind BUY / SELL signals  

### 🖥 Real-Time Dashboard
- Interactive UI  
- Displays:
  - Bot status  
  - Active positions  
  - Wallet balance  
  - Trading history  

### 🧪 Paper Trading Mode
- Risk-free simulation  
- Test strategy before using real capital  

### ☁️ Cloud Sync + Local Fallback
- Firebase Firestore integration  
- Multi-device access  
- Optional local storage (`db.json`) for air-gapped usage  

---

## 📸 Preview

> *(Add your dashboard screenshot or GIF here)*  
```md
![Dashboard Preview](./docs/preview.png)
```

---

## 🛠 Installation

### Requirements
- Node.js v18+  
- API Key (optional, for LLM features like Gemini)  

### Setup

```bash
# Clone repository
git clone https://github.com/username/crypto-trading-bot-ai.git

# Navigate to project
cd crypto-trading-bot-ai

# Install dependencies
npm install

# Run the bot
npm run dev
```

---

## ⚙️ Configuration

Create a `.env` file:

```env
API_KEY=your_api_key_here
USE_LLM=true
MODEL_TYPE=random_forest
```

Available options:
- `MODEL_TYPE`: `random_forest` | `logistic_regression`
- `USE_LLM`: `true` | `false`

---

## 📈 How It Works

1. Market data is collected in real-time  
2. Technical indicators are calculated  
3. ML model predicts market direction  
4. LLM analyzes and explains the signal  
5. Bot executes trade (or simulates in paper mode)  

---

## 🧩 Tech Stack

- Node.js  
- Machine Learning (Scikit / JS ML libs)  
- Firebase Firestore  
- LLM API (Gemini / others)  

---

## 🤝 Contributing

Contributions are welcome!

```bash
# Fork repo
# Create new branch
git checkout -b feature/your-feature

# Commit changes
git commit -m "Add new feature"

# Push
git push origin feature/your-feature
```

---

## 📄 License

This project is licensed under the MIT License.

---

## ⭐ Support

If you find this project useful:
- Give it a ⭐ on GitHub  
- Share with other developers  

---

## 👨‍💻 Author

Built with passion for AI, trading, and automation.