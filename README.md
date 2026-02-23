# Task Timeline Planner - Web Version

A beautiful, responsive web interface for Task Timeline Planner that works on Mac, iPad, and iPhone.

## Features

- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **SQLite Database**: All data stored locally on your Mac
- **Real-time Updates**: Changes sync immediately
- **Import/Export**: Compatible with the desktop app JSON format
- **Beautiful UI**: Modern, clean interface with smooth animations

## Quick Start

### 1. Start the Server

```bash
cd /Users/chuxuanfu/task-timeline-planner/web
./start_server.sh
```

Or manually:

```bash
cd /Users/chuxuanfu/task-timeline-planner/web
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 app.py
```

### 2. Access from Your Devices

After starting the server, you'll see the access URLs:

- **Mac (local)**: http://localhost:5050
- **iPhone/iPad**: http://YOUR_MAC_IP:5050

To find your Mac's IP address, the server will display it, or run:
```bash
ipconfig getifaddr en0
```

### 3. Add to Home Screen (iOS)

On your iPhone/iPad:
1. Open Safari and go to http://YOUR_MAC_IP:5050
2. Tap the Share button
3. Select "Add to Home Screen"
4. The app will work like a native app!

## Usage Guide

### Creating a Task

1. Click the "+ Add Task" button
2. Enter task name and description
3. Set priority and urgency levels
4. Add phases with start/end dates
5. Choose colors for each phase
6. Click "Save Task"

### Timeline Navigation

- **Zoom**: Use the +/- buttons to zoom in/out
- **Today**: Click "Today" button to jump to current date
- **Scroll**: Drag to scroll through the timeline

### Import Existing Data

If you have data from the desktop app:

1. Click "Import" button
2. Select your JSON file
3. Data will be imported into the database

### Export Data

1. Click "Export" button
2. A JSON file will be downloaded
3. Compatible with the desktop app

## Technical Details

### Database Location
```
/Users/chuxuanfu/task-timeline-planner/web/data/tasks.db
```

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/tasks | Get all tasks |
| POST | /api/tasks | Create new task |
| PUT | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |
| POST | /api/import | Import JSON data |
| GET | /api/export | Export all data |

### Keeping the Server Running

To run the server in the background:

```bash
nohup python3 app.py > server.log 2>&1 &
```

To stop the background server:
```bash
pkill -f "python3 app.py"
```

### Auto-start on Login (Optional)

Create a LaunchAgent to start the server automatically:

```bash
cat > ~/Library/LaunchAgents/com.timeline.web.plist << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.timeline.web</string>
    <key>ProgramArguments</key>
    <array>
        <string>/Users/chuxuanfu/task-timeline-planner/web/venv/bin/python3</string>
        <string>/Users/chuxuanfu/task-timeline-planner/web/app.py</string>
    </array>
    <key>WorkingDirectory</key>
    <string>/Users/chuxuanfu/task-timeline-planner/web</string>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
</dict>
</plist>
PLIST

launchctl load ~/Library/LaunchAgents/com.timeline.web.plist
```

## Troubleshooting

### Cannot Access from iPhone/iPad

1. Make sure devices are on the same WiFi network
2. Check your Mac's firewall settings
3. Verify the IP address is correct

### Server Won't Start

1. Check if port 5000 is already in use:
   ```bash
   lsof -i :5050
   ```
2. Kill any existing process and restart

### Data Not Saving

1. Check write permissions in the web/data directory
2. Verify SQLite is working correctly

## Screenshots

The web interface features:
- Clean, minimalist design
- Responsive timeline view
- Smooth animations
- Touch-friendly controls for mobile

Enjoy planning your tasks!
