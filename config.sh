#!/bin/bash
# Server Configuration
# ====================
# Change this port if it conflicts with another app

export APP_NAME="task-timeline-planner"
export PORT=5050

# Port allocation guide for your local apps:
# ------------------------------------------
# 5050 - Task Timeline Planner
# 5051 - (your next app)
# 5052 - (another app)
# ...
# 
# Common ports to AVOID:
# 5000 - macOS AirPlay Receiver
# 3000 - Often used by React/Node dev servers
# 8000 - Often used by Django/Python
# 8080 - Often used by various web servers
