@echo off
title JobShield AI - Fake Job & Internship Scam Detector
echo ==========================================================
echo   JobShield AI - Installing Dependencies & Starting...
echo ==========================================================
call npm run setup
start http://localhost:5173
call npm start
pause
