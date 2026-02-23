"""
Task Timeline Planner - Web Server
Flask backend with SQLite database for cross-device access
"""

import os
import json
import uuid
from datetime import datetime
from pathlib import Path
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import sqlite3

DATABASE_PATH = Path(__file__).parent / 'data' / 'tasks.db'
DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = os.urandom(24).hex()

def get_db():
    conn = sqlite3.connect(str(DATABASE_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('''CREATE TABLE IF NOT EXISTS tasks (
        task_id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT DEFAULT '',
        priority TEXT DEFAULT 'Medium', urgency TEXT DEFAULT 'Medium',
        overall_progress INTEGER DEFAULT 0, row_position INTEGER DEFAULT 0,
        created_date TEXT, modified_date TEXT, progress_log TEXT DEFAULT '[]'
    )''')
    
    cursor.execute('''CREATE TABLE IF NOT EXISTS phases (
        phase_id TEXT PRIMARY KEY, task_id TEXT NOT NULL, phase_name TEXT NOT NULL,
        color TEXT DEFAULT '#4A90E2', priority TEXT DEFAULT 'Medium', urgency TEXT DEFAULT 'Medium',
        start_date TEXT NOT NULL, start_time TEXT DEFAULT 'AM', end_date TEXT NOT NULL,
        end_time TEXT DEFAULT 'PM', progress INTEGER DEFAULT 0, deadline TEXT,
        FOREIGN KEY (task_id) REFERENCES tasks(task_id) ON DELETE CASCADE
    )''')
    
    cursor.execute('''CREATE TABLE IF NOT EXISTS checkpoints (
        checkpoint_id TEXT PRIMARY KEY, phase_id TEXT NOT NULL, name TEXT NOT NULL,
        date TEXT NOT NULL, time TEXT DEFAULT 'AM', completed INTEGER DEFAULT 0,
        notes TEXT DEFAULT '', completed_date TEXT,
        FOREIGN KEY (phase_id) REFERENCES phases(phase_id) ON DELETE CASCADE
    )''')
    
    cursor.execute('''CREATE TABLE IF NOT EXISTS reminders (
        reminder_id TEXT PRIMARY KEY, phase_id TEXT NOT NULL, name TEXT NOT NULL,
        date TEXT NOT NULL, time TEXT DEFAULT 'AM', triggered INTEGER DEFAULT 0,
        notes TEXT DEFAULT '', triggered_date TEXT,
        FOREIGN KEY (phase_id) REFERENCES phases(phase_id) ON DELETE CASCADE
    )''')
    
    conn.commit()
    conn.close()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    conn = get_db()
    cursor = conn.cursor()
    tasks = []
    cursor.execute('SELECT * FROM tasks ORDER BY row_position')
    
    for task_row in cursor.fetchall():
        task = dict(task_row)
        task['progress_log'] = json.loads(task['progress_log'] or '[]')
        task['phases'] = []
        
        cursor.execute('SELECT * FROM phases WHERE task_id = ? ORDER BY start_date', (task['task_id'],))
        for phase_row in cursor.fetchall():
            phase = dict(phase_row)
            phase['deadline'] = json.loads(phase['deadline']) if phase['deadline'] else None
            phase['checkpoints'] = []
            phase['reminders'] = []
            
            cursor.execute('SELECT * FROM checkpoints WHERE phase_id = ?', (phase['phase_id'],))
            for cp_row in cursor.fetchall():
                cp = dict(cp_row)
                cp['completed'] = bool(cp['completed'])
                phase['checkpoints'].append(cp)
            
            cursor.execute('SELECT * FROM reminders WHERE phase_id = ?', (phase['phase_id'],))
            for rem_row in cursor.fetchall():
                rem = dict(rem_row)
                rem['triggered'] = bool(rem['triggered'])
                phase['reminders'].append(rem)
            
            task['phases'].append(phase)
        tasks.append(task)
    
    conn.close()
    return jsonify(tasks)

@app.route('/api/tasks', methods=['POST'])
def create_task():
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    
    task_id = data.get('task_id') or f"task_{uuid.uuid4().hex[:8]}"
    now = datetime.now().isoformat()
    
    cursor.execute('SELECT MAX(row_position) FROM tasks')
    max_row = cursor.fetchone()[0]
    row_position = (max_row or -1) + 1
    
    cursor.execute('''INSERT INTO tasks (task_id, name, description, priority, urgency, 
        overall_progress, row_position, created_date, modified_date, progress_log)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        (task_id, data.get('name', 'New Task'), data.get('description', ''),
         data.get('priority', 'Medium'), data.get('urgency', 'Medium'),
         data.get('overall_progress', 0), row_position, now, now, json.dumps([])))
    
    for phase_data in data.get('phases', []):
        phase_id = phase_data.get('phase_id') or f"phase_{uuid.uuid4().hex[:8]}"
        cursor.execute('''INSERT INTO phases (phase_id, task_id, phase_name, color, priority, urgency,
            start_date, start_time, end_date, end_time, progress, deadline)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
            (phase_id, task_id, phase_data.get('phase_name', 'Phase'),
             phase_data.get('color', '#4A90E2'), phase_data.get('priority', 'Medium'),
             phase_data.get('urgency', 'Medium'), phase_data['start_date'],
             phase_data.get('start_time', 'AM'), phase_data['end_date'],
             phase_data.get('end_time', 'PM'), phase_data.get('progress', 0),
             json.dumps(phase_data.get('deadline')) if phase_data.get('deadline') else None))
        
        for cp_data in phase_data.get('checkpoints', []):
            cp_id = cp_data.get('checkpoint_id') or f"cp_{uuid.uuid4().hex[:8]}"
            cursor.execute('''INSERT INTO checkpoints (checkpoint_id, phase_id, name, date, time, completed, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)''',
                (cp_id, phase_id, cp_data['name'], cp_data['date'],
                 cp_data.get('time', 'AM'), 1 if cp_data.get('completed') else 0, cp_data.get('notes', '')))
        
        for rem_data in phase_data.get('reminders', []):
            rem_id = rem_data.get('reminder_id') or f"rem_{uuid.uuid4().hex[:8]}"
            cursor.execute('''INSERT INTO reminders (reminder_id, phase_id, name, date, time, triggered, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)''',
                (rem_id, phase_id, rem_data['name'], rem_data['date'],
                 rem_data.get('time', 'AM'), 1 if rem_data.get('triggered') else 0, rem_data.get('notes', '')))
    
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'task_id': task_id})

@app.route('/api/tasks/<task_id>', methods=['PUT'])
def update_task(task_id):
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    now = datetime.now().isoformat()
    
    cursor.execute('''UPDATE tasks SET name = ?, description = ?, priority = ?, urgency = ?,
        overall_progress = ?, row_position = ?, modified_date = ?, progress_log = ? WHERE task_id = ?''',
        (data.get('name'), data.get('description', ''), data.get('priority', 'Medium'),
         data.get('urgency', 'Medium'), data.get('overall_progress', 0),
         data.get('row_position', 0), now, json.dumps(data.get('progress_log', [])), task_id))
    
    cursor.execute('DELETE FROM phases WHERE task_id = ?', (task_id,))
    
    for phase_data in data.get('phases', []):
        phase_id = phase_data.get('phase_id') or f"phase_{uuid.uuid4().hex[:8]}"
        cursor.execute('''INSERT INTO phases (phase_id, task_id, phase_name, color, priority, urgency,
            start_date, start_time, end_date, end_time, progress, deadline)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
            (phase_id, task_id, phase_data.get('phase_name', 'Phase'),
             phase_data.get('color', '#4A90E2'), phase_data.get('priority', 'Medium'),
             phase_data.get('urgency', 'Medium'), phase_data['start_date'],
             phase_data.get('start_time', 'AM'), phase_data['end_date'],
             phase_data.get('end_time', 'PM'), phase_data.get('progress', 0),
             json.dumps(phase_data.get('deadline')) if phase_data.get('deadline') else None))
        
        for cp_data in phase_data.get('checkpoints', []):
            cp_id = cp_data.get('checkpoint_id') or f"cp_{uuid.uuid4().hex[:8]}"
            cursor.execute('''INSERT INTO checkpoints (checkpoint_id, phase_id, name, date, time, completed, notes, completed_date)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
                (cp_id, phase_id, cp_data['name'], cp_data['date'], cp_data.get('time', 'AM'),
                 1 if cp_data.get('completed') else 0, cp_data.get('notes', ''), cp_data.get('completed_date')))
        
        for rem_data in phase_data.get('reminders', []):
            rem_id = rem_data.get('reminder_id') or f"rem_{uuid.uuid4().hex[:8]}"
            cursor.execute('''INSERT INTO reminders (reminder_id, phase_id, name, date, time, triggered, notes, triggered_date)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
                (rem_id, phase_id, rem_data['name'], rem_data['date'], rem_data.get('time', 'AM'),
                 1 if rem_data.get('triggered') else 0, rem_data.get('notes', ''), rem_data.get('triggered_date')))
    
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/tasks/<task_id>', methods=['DELETE'])
def delete_task(task_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM tasks WHERE task_id = ?', (task_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/tasks/<task_id>/progress', methods=['PUT'])
def update_progress(task_id):
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('SELECT progress_log, overall_progress FROM tasks WHERE task_id = ?', (task_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return jsonify({'error': 'Task not found'}), 404
    
    progress_log = json.loads(row['progress_log'] or '[]')
    progress_log.append({
        'timestamp': datetime.now().isoformat(),
        'old_progress': row['overall_progress'],
        'new_progress': data.get('progress', 0),
        'notes': data.get('notes', '')
    })
    
    cursor.execute('UPDATE tasks SET overall_progress = ?, progress_log = ?, modified_date = ? WHERE task_id = ?',
        (data.get('progress', 0), json.dumps(progress_log), datetime.now().isoformat(), task_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/checkpoints/<checkpoint_id>/toggle', methods=['PUT'])
def toggle_checkpoint(checkpoint_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT completed FROM checkpoints WHERE checkpoint_id = ?', (checkpoint_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return jsonify({'error': 'Checkpoint not found'}), 404
    
    new_completed = 0 if row['completed'] else 1
    cursor.execute('UPDATE checkpoints SET completed = ?, completed_date = ? WHERE checkpoint_id = ?',
        (new_completed, datetime.now().isoformat() if new_completed else None, checkpoint_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'completed': bool(new_completed)})

@app.route('/api/import', methods=['POST'])
def import_data():
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM tasks')
    
    for task_data in data.get('tasks', []):
        task_id = task_data.get('task_id') or f"task_{uuid.uuid4().hex[:8]}"
        cursor.execute('''INSERT INTO tasks (task_id, name, description, priority, urgency, 
            overall_progress, row_position, created_date, modified_date, progress_log)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
            (task_id, task_data.get('name', 'Task'), task_data.get('description', ''),
             task_data.get('priority', 'Medium'), task_data.get('urgency', 'Medium'),
             task_data.get('overall_progress', 0), task_data.get('row_position', 0),
             task_data.get('created_date', datetime.now().isoformat()),
             task_data.get('modified_date', datetime.now().isoformat()),
             json.dumps(task_data.get('progress_log', []))))
        
        for phase_data in task_data.get('phases', []):
            phase_id = phase_data.get('phase_id') or f"phase_{uuid.uuid4().hex[:8]}"
            cursor.execute('''INSERT INTO phases (phase_id, task_id, phase_name, color, priority, urgency,
                start_date, start_time, end_date, end_time, progress, deadline)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                (phase_id, task_id, phase_data.get('phase_name', 'Phase'),
                 phase_data.get('color', '#4A90E2'), phase_data.get('priority', 'Medium'),
                 phase_data.get('urgency', 'Medium'), phase_data['start_date'],
                 phase_data.get('start_time', 'AM'), phase_data['end_date'],
                 phase_data.get('end_time', 'PM'), phase_data.get('progress', 0),
                 json.dumps(phase_data.get('deadline')) if phase_data.get('deadline') else None))
            
            for cp in phase_data.get('checkpoints', []):
                cp_id = cp.get('checkpoint_id') or f"cp_{uuid.uuid4().hex[:8]}"
                cursor.execute('INSERT INTO checkpoints VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    (cp_id, phase_id, cp['name'], cp['date'], cp.get('time', 'AM'),
                     1 if cp.get('completed') else 0, cp.get('notes', ''), cp.get('completed_date')))
            
            for rem in phase_data.get('reminders', []):
                rem_id = rem.get('reminder_id') or f"rem_{uuid.uuid4().hex[:8]}"
                cursor.execute('INSERT INTO reminders VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    (rem_id, phase_id, rem['name'], rem['date'], rem.get('time', 'AM'),
                     1 if rem.get('triggered') else 0, rem.get('notes', ''), rem.get('triggered_date')))
    
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'imported': len(data.get('tasks', []))})

@app.route('/api/export', methods=['GET'])
def export_data():
    conn = get_db()
    cursor = conn.cursor()
    data = {'metadata': {'version': '1.0.0', 'exported_date': datetime.now().isoformat()}, 'tasks': []}
    
    cursor.execute('SELECT * FROM tasks ORDER BY row_position')
    for task_row in cursor.fetchall():
        task = dict(task_row)
        task['progress_log'] = json.loads(task['progress_log'] or '[]')
        task['phases'] = []
        
        cursor.execute('SELECT * FROM phases WHERE task_id = ? ORDER BY start_date', (task['task_id'],))
        for phase_row in cursor.fetchall():
            phase = dict(phase_row)
            phase['deadline'] = json.loads(phase['deadline']) if phase['deadline'] else None
            phase['checkpoints'] = []
            phase['reminders'] = []
            
            cursor.execute('SELECT * FROM checkpoints WHERE phase_id = ?', (phase['phase_id'],))
            for cp_row in cursor.fetchall():
                cp = dict(cp_row)
                cp['completed'] = bool(cp['completed'])
                phase['checkpoints'].append(cp)
            
            cursor.execute('SELECT * FROM reminders WHERE phase_id = ?', (phase['phase_id'],))
            for rem_row in cursor.fetchall():
                rem = dict(rem_row)
                rem['triggered'] = bool(rem['triggered'])
                phase['reminders'].append(rem)
            
            del phase['task_id']
            task['phases'].append(phase)
        data['tasks'].append(task)
    
    conn.close()
    return jsonify(data)

if __name__ == '__main__':
    init_db()
    import socket
    hostname = socket.gethostname()
    try:
        local_ip = socket.gethostbyname(hostname)
    except:
        local_ip = '127.0.0.1'
    
    print("\n" + "="*60)
    print("   Task Timeline Planner - Web Server")
    print("="*60)
    print(f"\n   Access from any device:")
    print(f"   - Local:   http://localhost:5050")
    print(f"   - Network: http://{local_ip}:5050")
    print(f"\n   Database: {DATABASE_PATH}")
    print("\n" + "="*60 + "\n")
    
    PORT = int(os.environ.get('PORT', 5050)); app.run(host='0.0.0.0', port=PORT, debug=False)
