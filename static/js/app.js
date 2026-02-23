// Task Timeline Planner - Frontend JavaScript

const API_BASE = '';
let tasks = [];
let selectedTaskId = null;
let zoomLevel = 1;
let viewStartDate = null;
let viewEndDate = null;

const PHASE_COLORS = [
    '#4A90E2', '#7ED321', '#F5A623', '#9B59B6', '#E74C3C', '#3498DB', '#1ABC9C', '#E91E63',
    '#00BCD4', '#FF5722', '#795548', '#607D8B', '#8BC34A', '#FFEB3B', '#FF9800', '#673AB7'
];

const PRIORITY_COLORS = { 'High': '#ef4444', 'Medium': '#f59e0b', 'Low': '#22c55e' };

// ============================================
// Initialization
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    restoreSidebarState();
});

async function initializeApp() {
    await loadTasks();
    calculateViewRange();
    renderTimeline();
    setupScrollSync();
    // 默认滚动到 Today
    setTimeout(scrollToToday, 100);
}

function calculateViewRange() {
    const today = new Date();
    if (tasks.length === 0) {
        viewStartDate = new Date(today);
        viewStartDate.setDate(today.getDate() - 7);
        viewEndDate = new Date(today);
        viewEndDate.setDate(today.getDate() + 30);
        return;
    }
    let minDate = null, maxDate = null;
    tasks.forEach(task => {
        task.phases?.forEach(phase => {
            const start = new Date(phase.start_date);
            const end = new Date(phase.end_date);
            if (!minDate || start < minDate) minDate = new Date(start);
            if (!maxDate || end > maxDate) maxDate = new Date(end);
        });
    });
    if (minDate && maxDate) {
        viewStartDate = new Date(minDate);
        viewStartDate.setDate(viewStartDate.getDate() - 7);
        viewEndDate = new Date(maxDate);
        viewEndDate.setDate(viewEndDate.getDate() + 7);
        // 确保 today 在范围内
        if (today < viewStartDate) viewStartDate = new Date(today.getTime() - 7*24*60*60*1000);
        if (today > viewEndDate) viewEndDate = new Date(today.getTime() + 7*24*60*60*1000);
    } else {
        viewStartDate = new Date(today);
        viewStartDate.setDate(today.getDate() - 7);
        viewEndDate = new Date(today);
        viewEndDate.setDate(today.getDate() + 30);
    }
}

function setupScrollSync() {
    const scrollContainer = document.getElementById('timelineScrollContainer');
    const headerScroll = document.getElementById('timelineHeaderScroll');
    const taskLabels = document.getElementById('taskLabels');
    if (scrollContainer) {
        scrollContainer.addEventListener('scroll', () => {
            if (headerScroll) headerScroll.scrollLeft = scrollContainer.scrollLeft;
            if (taskLabels) taskLabels.scrollTop = scrollContainer.scrollTop;
        });
    }
}

function calculateTaskProgress(phases) {
    if (!phases || phases.length === 0) return 0;
    const total = phases.reduce((sum, p) => sum + (p.progress || 0), 0);
    return Math.round(total / phases.length);
}

function assignPhaseRows(phases) {
    if (!phases || phases.length === 0) return [];
    const sorted = phases.map((p, idx) => ({
        ...p, originalIndex: idx,
        startTime: new Date(p.start_date).getTime() + (p.start_time === 'PM' ? 12*3600000 : 0),
        endTime: new Date(p.end_date).getTime() + (p.end_time === 'PM' ? 24*3600000 : 12*3600000)
    })).sort((a, b) => a.startTime - b.startTime);
    
    const rows = [];
    sorted.forEach(phase => {
        let assignedRow = 0;
        for (let i = 0; i < rows.length; i++) {
            if (phase.startTime >= rows[i]) { assignedRow = i; rows[i] = phase.endTime; break; }
            assignedRow = i + 1;
        }
        if (assignedRow >= rows.length) rows.push(phase.endTime);
        else rows[assignedRow] = phase.endTime;
        phase.row = assignedRow;
    });
    sorted.forEach(p => p.maxRows = rows.length);
    return sorted;
}

// ============================================
// API Functions
// ============================================
async function loadTasks() {
    try {
        const response = await fetch(`${API_BASE}/api/tasks`);
        tasks = await response.json();
        tasks.forEach(task => { task.overall_progress = calculateTaskProgress(task.phases); });
        renderTaskList();
    } catch (error) {
        console.error('Failed to load tasks:', error);
        showToast('Failed to load tasks', 'error');
    }
}

async function saveTask(taskData) {
    try {
        taskData.overall_progress = calculateTaskProgress(taskData.phases);
        const isNew = !taskData.task_id;
        const url = isNew ? `${API_BASE}/api/tasks` : `${API_BASE}/api/tasks/${taskData.task_id}`;
        const response = await fetch(url, {
            method: isNew ? 'POST' : 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(taskData)
        });
        if (response.ok) {
            showToast(isNew ? 'Task created!' : 'Task updated!', 'success');
            await loadTasks();
            calculateViewRange();
            renderTimeline();
            closeTaskModal();
        }
    } catch (error) {
        showToast('Failed to save task', 'error');
    }
}

async function deleteTask(taskId) {
    if (!confirm('Delete this task?')) return;
    try {
        await fetch(`${API_BASE}/api/tasks/${taskId}`, { method: 'DELETE' });
        showToast('Task deleted', 'success');
        selectedTaskId = null;
        await loadTasks();
        calculateViewRange();
        renderTimeline();
        closeTaskModal();
    } catch (error) {
        showToast('Failed to delete task', 'error');
    }
}

// ============================================
// Event Listeners
// ============================================
function setupEventListeners() {
    // Sidebar toggle
    document.getElementById('collapseSidebar')?.addEventListener('click', collapseSidebar);
    document.getElementById('expandSidebar')?.addEventListener('click', expandSidebar);
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarOverlay')?.addEventListener('click', toggleSidebar);
    
    // Zoom & Navigation
    document.getElementById('zoomIn')?.addEventListener('click', () => setZoom(zoomLevel + 0.25));
    document.getElementById('zoomOut')?.addEventListener('click', () => setZoom(zoomLevel - 0.25));
    document.getElementById('todayBtn')?.addEventListener('click', scrollToToday);
    
    // Task Modal
    document.getElementById('addTaskBtn')?.addEventListener('click', () => openTaskModal());
    document.getElementById('closeModal')?.addEventListener('click', closeTaskModal);
    document.getElementById('cancelBtn')?.addEventListener('click', closeTaskModal);
    document.getElementById('saveTaskBtn')?.addEventListener('click', handleSaveTask);
    document.getElementById('deleteTaskBtn')?.addEventListener('click', () => deleteTask(selectedTaskId));
    document.getElementById('addPhaseBtn')?.addEventListener('click', addPhaseToForm);
    
    // Filters
    document.getElementById('filterPriority')?.addEventListener('change', renderTaskList);
    document.getElementById('searchInput')?.addEventListener('input', renderTaskList);
    
    // Import/Export
    document.getElementById('importBtn')?.addEventListener('click', () => document.getElementById('importModal').classList.add('active'));
    document.getElementById('exportBtn')?.addEventListener('click', exportData);
    document.getElementById('confirmImportBtn')?.addEventListener('click', handleImport);
    
    // Modal backdrop click
    document.getElementById('taskModal')?.addEventListener('click', (e) => { if (e.target.id === 'taskModal') closeTaskModal(); });
    
    // Keyboard
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { closeTaskModal(); closeImportModal(); }
        if ((e.metaKey || e.ctrlKey) && e.key === 'n') { e.preventDefault(); openTaskModal(); }
    });
}

// ============================================
// Sidebar Functions
// ============================================
function collapseSidebar() {
    document.getElementById('sidebar').classList.add('collapsed');
    localStorage.setItem('sidebarCollapsed', 'true');
}

function expandSidebar() {
    document.getElementById('sidebar').classList.remove('collapsed');
    localStorage.setItem('sidebarCollapsed', 'false');
}

function restoreSidebarState() {
    if (localStorage.getItem('sidebarCollapsed') === 'true') {
        document.getElementById('sidebar').classList.add('collapsed');
    }
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('active');
}

// ============================================
// UI Functions
// ============================================
function setZoom(level) {
    zoomLevel = Math.max(0.25, Math.min(2, level));
    document.getElementById('zoomLevel').textContent = Math.round(zoomLevel * 100) + '%';
    document.documentElement.style.setProperty('--timeline-slot-width', (80 * zoomLevel) + 'px');
    renderTimeline();
}

function scrollToToday() {
    const scrollContainer = document.getElementById('timelineScrollContainer');
    if (!scrollContainer || !viewStartDate) return;
    const today = new Date();
    const daysDiff = Math.floor((today - viewStartDate) / (1000 * 60 * 60 * 24));
    const scrollPos = daysDiff * 2 * 80 * zoomLevel;
    scrollContainer.scrollLeft = Math.max(0, scrollPos - scrollContainer.clientWidth / 2);
}

// 点击 task 时滚动到对应位置
function scrollToTask(taskId) {
    const taskIndex = tasks.findIndex(t => t.task_id === taskId);
    if (taskIndex === -1) return;
    
    const task = tasks[taskIndex];
    const scrollContainer = document.getElementById('timelineScrollContainer');
    const taskLabels = document.getElementById('taskLabels');
    
    if (!scrollContainer || !task.phases || task.phases.length === 0) return;
    
    // 计算 task 的垂直位置
    const baseRowHeight = 70;
    let verticalPos = 0;
    for (let i = 0; i < taskIndex; i++) {
        const phasesWithRows = assignPhaseRows(tasks[i].phases);
        const maxRows = phasesWithRows.length > 0 ? phasesWithRows[0].maxRows : 1;
        verticalPos += Math.max(baseRowHeight, maxRows * 40 + 30);
    }
    
    // 计算 task 第一个 phase 的水平位置
    const firstPhase = task.phases.reduce((earliest, p) => {
        const d = new Date(p.start_date);
        return !earliest || d < new Date(earliest.start_date) ? p : earliest;
    }, null);
    
    if (firstPhase) {
        const horizontalPos = getTimeOffset(new Date(firstPhase.start_date), firstPhase.start_time);
        scrollContainer.scrollLeft = Math.max(0, horizontalPos - 100);
    }
    
    // 垂直滚动
    scrollContainer.scrollTop = Math.max(0, verticalPos - 50);
    if (taskLabels) taskLabels.scrollTop = scrollContainer.scrollTop;
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ============================================
// Task List Rendering
// ============================================
function renderTaskList() {
    const container = document.getElementById('taskList');
    const filter = document.getElementById('filterPriority')?.value || '';
    const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
    
    let filtered = tasks.filter(task => {
        if (filter && task.priority !== filter) return false;
        if (search && !task.name.toLowerCase().includes(search)) return false;
        return true;
    });
    
    if (filtered.length === 0) {
        container.innerHTML = '<div style="padding:16px;color:var(--text-muted);text-align:center;">No tasks</div>';
        return;
    }
    
    container.innerHTML = filtered.map(task => {
        const color = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS['Medium'];
        const progress = calculateTaskProgress(task.phases);
        return `
            <div class="task-item ${task.task_id === selectedTaskId ? 'selected' : ''}" onclick="selectTask('${task.task_id}')">
                <div class="task-color-dot" style="background:${color}"></div>
                <div class="task-item-info">
                    <div class="task-item-name">${escapeHtml(task.name)}</div>
                    <div class="task-item-meta">${task.priority} · ${task.phases?.length || 0} phases</div>
                </div>
                <div class="task-item-progress">
                    <div class="task-item-progress-bar" style="width:${progress}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

function selectTask(taskId) {
    selectedTaskId = taskId;
    renderTaskList();
    renderTimeline();
    // 滚动到选中的 task
    scrollToTask(taskId);
}

// ============================================
// Timeline Rendering
// ============================================
function renderTimeline() {
    renderTimelineHeader();
    renderTimelineRows();
    setupScrollSync();
}

function renderTimelineHeader() {
    const container = document.getElementById('timelineHeaderDates');
    if (!container) return;
    const days = getDaysArray(viewStartDate, viewEndDate);
    
    container.innerHTML = days.map(date => {
        const isWeekend = date.getDay() === 0 || date.getDay() === 6;
        const isToday = isSameDay(date, new Date());
        const dayClass = isToday ? 'today' : (isWeekend ? 'weekend' : '');
        return `
            <div class="timeline-date-column">
                <div class="timeline-date-header ${dayClass}">${formatDate(date)}</div>
                <div class="timeline-time-slots">
                    <div class="timeline-time-slot">AM</div>
                    <div class="timeline-time-slot">PM</div>
                </div>
            </div>
        `;
    }).join('');
}

function renderTimelineRows() {
    const labelsContainer = document.getElementById('taskLabels');
    const gridContainer = document.getElementById('timelineGrid');
    if (!labelsContainer || !gridContainer) return;
    
    if (tasks.length === 0) {
        labelsContainer.innerHTML = '';
        gridContainer.innerHTML = `
            <div class="empty-state">
                <h3 class="empty-state-title">No tasks yet</h3>
                <p class="empty-state-description">Create your first task</p>
                <button class="btn btn-primary" onclick="openTaskModal()">Create Task</button>
            </div>`;
        return;
    }
    
    const days = getDaysArray(viewStartDate, viewEndDate);
    const gridWidth = days.length * 2 * 80 * zoomLevel;
    const baseRowHeight = 70;
    
    const taskHeights = tasks.map(task => {
        const phasesWithRows = assignPhaseRows(task.phases);
        const maxRows = phasesWithRows.length > 0 ? phasesWithRows[0].maxRows : 1;
        return Math.max(baseRowHeight, maxRows * 40 + 30);
    });
    
    const totalHeight = taskHeights.reduce((a, b) => a + b, 0);
    
    // Labels
    let labelHTML = '';
    tasks.forEach((task, idx) => {
        const color = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS['Medium'];
        const progress = calculateTaskProgress(task.phases);
        labelHTML += `
            <div class="timeline-task-label ${task.task_id === selectedTaskId ? 'selected' : ''}" style="height:${taskHeights[idx]}px" onclick="openTaskModal('${task.task_id}')">
                <div class="task-label-color" style="background:${color}"></div>
                <div class="task-label-info">
                    <div class="task-label-name">${escapeHtml(task.name)}</div>
                    <div class="task-label-progress">${progress}% complete</div>
                </div>
            </div>`;
    });
    labelsContainer.innerHTML = labelHTML;
    
    // Grid
    let gridHTML = `<div class="timeline-grid-bg"></div>`;
    gridHTML += `<div class="timeline-rows" style="width:${gridWidth}px;min-height:${totalHeight}px;position:relative;">`;
    
    // Today marker
    const today = new Date();
    if (today >= viewStartDate && today <= viewEndDate) {
        const todayOffset = getTimeOffset(today, 'AM');
        gridHTML += `<div class="today-marker" style="left:${todayOffset}px;height:${totalHeight}px;"></div>`;
    }
    
    let rowTop = 0;
    tasks.forEach((task, taskIdx) => {
        const height = taskHeights[taskIdx];
        const phasesWithRows = assignPhaseRows(task.phases);
        const maxRows = phasesWithRows.length > 0 ? phasesWithRows[0].maxRows : 1;
        const barHeight = maxRows > 1 ? 32 : 36;
        const barSpacing = maxRows > 1 ? 36 : 0;
        
        gridHTML += `<div style="position:absolute;left:0;right:0;top:${rowTop + height - 1}px;height:1px;background:var(--border-light);"></div>`;
        
        phasesWithRows.forEach(phase => {
            const left = getTimeOffset(new Date(phase.start_date), phase.start_time);
            const right = getTimeOffset(new Date(phase.end_date), phase.end_time);
            const width = Math.max(60, right - left + 80 * zoomLevel);
            
            if (left >= -width && right >= 0) {
                const phaseTop = rowTop + 15 + phase.row * barSpacing;
                gridHTML += `
                    <div class="phase-bar" style="left:${Math.max(0,left)}px;width:${width}px;top:${phaseTop}px;height:${barHeight}px;background:${phase.color};"
                         onclick="openTaskModal('${task.task_id}')" title="${escapeHtml(phase.phase_name)} (${phase.progress}%)">
                        <div class="phase-bar-progress" style="width:${phase.progress}%"></div>
                        <span class="phase-bar-name">${escapeHtml(phase.phase_name)}</span>
                    </div>`;
            }
        });
        rowTop += height;
    });
    
    gridHTML += '</div>';
    gridContainer.innerHTML = gridHTML;
    gridContainer.style.width = gridWidth + 'px';
    gridContainer.style.minHeight = totalHeight + 'px';
}

function getTimeOffset(date, time) {
    const daysDiff = Math.floor((date - viewStartDate) / (1000 * 60 * 60 * 24));
    const slotOffset = time === 'PM' ? 1 : 0;
    return (daysDiff * 2 + slotOffset) * 80 * zoomLevel;
}

// ============================================
// Modal Functions
// ============================================
function openTaskModal(taskId = null) {
    const modal = document.getElementById('taskModal');
    const title = document.getElementById('modalTitle');
    const deleteBtn = document.getElementById('deleteTaskBtn');
    
    if (taskId) {
        const task = tasks.find(t => t.task_id === taskId);
        if (!task) return;
        selectedTaskId = taskId;
        title.textContent = 'Edit Task';
        deleteBtn.style.display = 'block';
        document.getElementById('taskId').value = task.task_id;
        document.getElementById('taskName').value = task.name;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskPriority').value = task.priority;
        renderPhasesForm(task.phases || []);
    } else {
        selectedTaskId = null;
        title.textContent = 'New Task';
        deleteBtn.style.display = 'none';
        document.getElementById('taskForm').reset();
        document.getElementById('taskId').value = '';
        renderPhasesForm([]);
    }
    updateProgressDisplay();
    modal.classList.add('active');
}

function closeTaskModal() {
    document.getElementById('taskModal')?.classList.remove('active');
}

function updateProgressDisplay() {
    const phases = getPhaseDataFromForm();
    const progress = calculateTaskProgress(phases);
    const display = document.getElementById('progressDisplay');
    if (display) display.textContent = progress + '%';
}

function renderPhasesForm(phases) {
    const container = document.getElementById('phasesList');
    if (!container) return;
    
    if (phases.length === 0) {
        container.innerHTML = '<p style="color:var(--text-muted);font-size:0.875rem;text-align:center;padding:16px;">No phases. Click "Add Phase".</p>';
        return;
    }
    
    container.innerHTML = phases.map((phase, idx) => `
        <div class="phase-card" data-phase-index="${idx}">
            <div class="phase-card-header">
                <div class="phase-card-title">
                    <div class="phase-color-indicator" style="background:${phase.color}"></div>
                    Phase ${idx + 1}
                </div>
                <button type="button" class="phase-remove-btn" onclick="removePhase(${idx})">×</button>
            </div>
            <div class="form-group">
                <input type="text" class="form-input phase-name" value="${escapeHtml(phase.phase_name)}" placeholder="Phase name">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">Start</label>
                    <input type="date" class="form-input phase-start-date" value="${phase.start_date}">
                </div>
                <div class="form-group">
                    <label class="form-label">End</label>
                    <input type="date" class="form-input phase-end-date" value="${phase.end_date}">
                </div>
            </div>
            <div class="form-row">
                <select class="form-input form-select phase-start-time">
                    <option value="AM" ${phase.start_time==='AM'?'selected':''}>AM</option>
                    <option value="PM" ${phase.start_time==='PM'?'selected':''}>PM</option>
                </select>
                <select class="form-input form-select phase-end-time">
                    <option value="AM" ${phase.end_time==='AM'?'selected':''}>AM</option>
                    <option value="PM" ${phase.end_time==='PM'?'selected':''}>PM</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Color</label>
                <div class="color-picker-group">
                    ${PHASE_COLORS.map(c => `<div class="color-option ${phase.color===c?'selected':''}" style="background:${c}" onclick="selectPhaseColor(${idx},'${c}')"></div>`).join('')}
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Progress: <span class="phase-progress-val">${phase.progress}%</span></label>
                <input type="range" class="progress-slider phase-progress" min="0" max="100" value="${phase.progress}"
                       oninput="this.parentElement.querySelector('.phase-progress-val').textContent=this.value+'%';updateProgressDisplay()">
            </div>
            <input type="hidden" class="phase-color" value="${phase.color}">
            <input type="hidden" class="phase-id" value="${phase.phase_id||''}">
        </div>
    `).join('');
}

function addPhaseToForm() {
    const phases = getPhaseDataFromForm();
    const today = new Date().toISOString().split('T')[0];
    phases.push({
        phase_name: '', start_date: today, end_date: today,
        start_time: 'AM', end_time: 'PM',
        color: PHASE_COLORS[phases.length % PHASE_COLORS.length],
        progress: 0, checkpoints: [], reminders: []
    });
    renderPhasesForm(phases);
}

function removePhase(idx) {
    const phases = getPhaseDataFromForm();
    phases.splice(idx, 1);
    renderPhasesForm(phases);
    updateProgressDisplay();
}

function selectPhaseColor(idx, color) {
    const card = document.querySelector(`.phase-card[data-phase-index="${idx}"]`);
    if (!card) return;
    card.querySelector('.phase-color').value = color;
    card.querySelector('.phase-color-indicator').style.background = color;
    card.querySelectorAll('.color-option').forEach(o => o.classList.toggle('selected', o.style.background === color));
}

function getPhaseDataFromForm() {
    const phases = [];
    document.querySelectorAll('.phase-card').forEach(card => {
        phases.push({
            phase_id: card.querySelector('.phase-id')?.value || '',
            phase_name: card.querySelector('.phase-name')?.value || '',
            start_date: card.querySelector('.phase-start-date')?.value || '',
            end_date: card.querySelector('.phase-end-date')?.value || '',
            start_time: card.querySelector('.phase-start-time')?.value || 'AM',
            end_time: card.querySelector('.phase-end-time')?.value || 'PM',
            color: card.querySelector('.phase-color')?.value || '#4A90E2',
            progress: parseInt(card.querySelector('.phase-progress')?.value) || 0,
            checkpoints: [], reminders: []
        });
    });
    return phases;
}

function handleSaveTask() {
    const name = document.getElementById('taskName')?.value.trim();
    if (!name) { showToast('Please enter task name', 'error'); return; }
    saveTask({
        task_id: document.getElementById('taskId')?.value || null,
        name,
        description: document.getElementById('taskDescription')?.value || '',
        priority: document.getElementById('taskPriority')?.value || 'Medium',
        urgency: 'Medium',
        phases: getPhaseDataFromForm()
    });
}

// ============================================
// Import/Export
// ============================================
async function handleImport() {
    const file = document.getElementById('importFile')?.files[0];
    if (!file) { showToast('Select a file', 'error'); return; }
    try {
        const data = JSON.parse(await file.text());
        const res = await fetch(`${API_BASE}/api/import`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(data)
        });
        if (res.ok) {
            const r = await res.json();
            showToast(`Imported ${r.imported} tasks`, 'success');
            closeImportModal();
            await loadTasks();
            calculateViewRange();
            renderTimeline();
            setTimeout(scrollToToday, 100);
        }
    } catch(e) { showToast('Import failed', 'error'); }
}

async function exportData() {
    try {
        const res = await fetch(`${API_BASE}/api/export`);
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `timeline_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        showToast('Exported!', 'success');
    } catch(e) { showToast('Export failed', 'error'); }
}

function closeImportModal() {
    document.getElementById('importModal')?.classList.remove('active');
}

// ============================================
// Utilities
// ============================================
function getDaysArray(start, end) {
    const days = [];
    const cur = new Date(start);
    while (cur <= end) { days.push(new Date(cur)); cur.setDate(cur.getDate() + 1); }
    return days;
}

function formatDate(d) {
    const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const w = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    return `${m[d.getMonth()]} ${d.getDate()}<br>${w[d.getDay()]}`;
}

function isSameDay(a, b) {
    return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
}

function escapeHtml(s) {
    return s ? s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') : '';
}
