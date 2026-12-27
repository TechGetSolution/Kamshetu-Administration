#!/bin/bash
# KaamSetu Admin Panel setup (Linux/Mac)
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "[ERROR] Node.js nahi mila: https://nodejs.org"; exit 1; }
npm install || { echo "[ERROR] npm install fail hua."; exit 1; }
echo "Admin Panel: http://localhost:5174 (admin@kaamsetu.in / admin123) | Band: Ctrl+C"
npm start
