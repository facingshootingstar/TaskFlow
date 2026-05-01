// TaskFlow — Kanban Board Application
const STORAGE_KEY = 'taskflow_board';

let board = {
    columns: [
        { id: 'backlog', title: '📋 Backlog', tasks: [
            { id: 't1', title: 'Research user requirements', desc: 'Interview 5 stakeholders', priority: 'medium', label: 'docs', created: Date.now() },
            { id: 't2', title: 'Design system audit', desc: 'Review color palette and typography', priority: 'low', label: 'design', created: Date.now() },
        ]},
        { id: 'todo', title: '📌 To Do', tasks: [
            { id: 't3', title: 'Setup CI/CD pipeline', desc: 'GitHub Actions + Docker', priority: 'high', label: 'devops', created: Date.now() },
            { id: 't4', title: 'Implement auth flow', desc: 'JWT + refresh tokens', priority: 'urgent', label: 'feature', created: Date.now() },
        ]},
        { id: 'progress', title: '🔄 In Progress', tasks: [
            { id: 't5', title: 'Build dashboard UI', desc: 'Charts, tables, filters', priority: 'high', label: 'feature', created: Date.now() },
        ]},
        { id: 'review', title: '👀 Review', tasks: [
            { id: 't6', title: 'Fix pagination bug', desc: 'Off-by-one error on last page', priority: 'medium', label: 'bug', created: Date.now() },
        ]},
        { id: 'done', title: '✅ Done', tasks: [
            { id: 't7', title: 'Project scaffolding', desc: 'Next.js + TypeScript setup', priority: 'low', label: 'devops', created: Date.now() },
        ]},
    ],
};

let editingTask = null;
let activeColumnId = null;
let draggedTask = null;
let dragSourceColumn = null;

// ═══ Render ═══
function render() {
    const boardEl = document.getElementById('board');
    boardEl.innerHTML = board.columns.map(col => `
        <div class="column" data-col="${col.id}">
            <div class="column-header">
                <span class="column-title">
                    ${col.title}
                    <span class="column-count">${col.tasks.length}</span>
                </span>
                <div class="column-actions">
                    <button class="column-btn" onclick="openAddTask('${col.id}')" title="Add task">+</button>
                    <button class="column-btn" onclick="deleteColumn('${col.id}')" title="Delete column">×</button>
                </div>
            </div>
            <div class="column-body" data-col="${col.id}"
                 ondragover="onDragOver(event)" ondrop="onDrop(event, '${col.id}')"
                 ondragleave="onDragLeave(event)">
                ${col.tasks.map(task => renderTask(task, col.id)).join('')}
            </div>
        </div>
    `).join('');
    save();
}

function renderTask(task, colId) {
    return `
        <div class="task-card" draggable="true"
             ondragstart="onDragStart(event, '${task.id}', '${colId}')"
             ondragend="onDragEnd(event)"
             ondblclick="openEditTask('${task.id}', '${colId}')">
            <button class="task-delete" onclick="deleteTask('${task.id}', '${colId}')">✕</button>
            <div class="task-card-title">${task.title}</div>
            ${task.desc ? `<div class="task-card-desc">${task.desc}</div>` : ''}
            <div class="task-card-footer">
                <div class="task-card-meta">
                    <span class="priority-dot priority-${task.priority}"></span>
                    ${task.label ? `<span class="label-tag label-${task.label}">${task.label}</span>` : ''}
                </div>
            </div>
        </div>
    `;
}

// ═══ Drag & Drop ═══
function onDragStart(e, taskId, colId) {
    draggedTask = taskId;
    dragSourceColumn = colId;
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function onDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
}

function onDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
}

function onDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
}

function onDrop(e, targetColId) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');

    if (!draggedTask) return;

    const sourceCol = board.columns.find(c => c.id === dragSourceColumn);
    const targetCol = board.columns.find(c => c.id === targetColId);
    if (!sourceCol || !targetCol) return;

    const taskIdx = sourceCol.tasks.findIndex(t => t.id === draggedTask);
    if (taskIdx === -1) return;

    const [task] = sourceCol.tasks.splice(taskIdx, 1);
    targetCol.tasks.push(task);

    draggedTask = null;
    dragSourceColumn = null;
    render();
}

// ═══ Task CRUD ═══
function openAddTask(colId) {
    activeColumnId = colId;
    editingTask = null;
    document.getElementById('modal-title').textContent = 'Add Task';
    document.getElementById('modal-submit').textContent = 'Add Task';
    document.getElementById('task-title').value = '';
    document.getElementById('task-desc').value = '';
    document.getElementById('task-priority').value = 'medium';
    document.getElementById('task-label').value = '';
    document.getElementById('task-modal').classList.add('visible');
    document.getElementById('task-title').focus();
}

function openEditTask(taskId, colId) {
    const col = board.columns.find(c => c.id === colId);
    const task = col?.tasks.find(t => t.id === taskId);
    if (!task) return;

    activeColumnId = colId;
    editingTask = taskId;
    document.getElementById('modal-title').textContent = 'Edit Task';
    document.getElementById('modal-submit').textContent = 'Save';
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.desc || '';
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-label').value = task.label || '';
    document.getElementById('task-modal').classList.add('visible');
}

function submitTask() {
    const title = document.getElementById('task-title').value.trim();
    if (!title) return;

    const taskData = {
        title,
        desc: document.getElementById('task-desc').value.trim(),
        priority: document.getElementById('task-priority').value,
        label: document.getElementById('task-label').value,
    };

    const col = board.columns.find(c => c.id === activeColumnId);
    if (!col) return;

    if (editingTask) {
        const task = col.tasks.find(t => t.id === editingTask);
        if (task) Object.assign(task, taskData);
    } else {
        col.tasks.push({ id: 't' + Date.now(), ...taskData, created: Date.now() });
    }

    closeModal();
    render();
}

function deleteTask(taskId, colId) {
    const col = board.columns.find(c => c.id === colId);
    if (!col) return;
    col.tasks = col.tasks.filter(t => t.id !== taskId);
    render();
}

function closeModal(e) {
    if (e && e.target !== e.currentTarget) return;
    document.getElementById('task-modal').classList.remove('visible');
}

// ═══ Column Management ═══
function addColumn() {
    const title = prompt('Column title:');
    if (!title) return;
    board.columns.push({ id: 'col' + Date.now(), title, tasks: [] });
    render();
}

function deleteColumn(colId) {
    const col = board.columns.find(c => c.id === colId);
    if (!col) return;
    if (col.tasks.length && !confirm(`Delete "${col.title}" with ${col.tasks.length} tasks?`)) return;
    board.columns = board.columns.filter(c => c.id !== colId);
    render();
}

// ═══ Persistence ═══
function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
}

function load() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try { board = JSON.parse(saved); } catch {}
    }
}

function clearAll() {
    if (!confirm('Clear entire board? This cannot be undone.')) return;
    localStorage.removeItem(STORAGE_KEY);
    board.columns.forEach(c => c.tasks = []);
    render();
}

function exportBoard() {
    const json = JSON.stringify(board, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'taskflow-board.json';
    a.click();
}

// ═══ Keyboard ═══
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Enter' && document.getElementById('task-modal').classList.contains('visible')) {
        if (document.activeElement.tagName !== 'TEXTAREA') submitTask();
    }
});

// ═══ Init ═══
load();
render();
