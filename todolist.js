// datetime, localStorage, add/edit/delete, filters, sort, export/import

const timeEl = document.getElementById('time');
const dateEl = document.getElementById('date');
const dayEl = document.getElementById('day');

const taskInput = document.getElementById('taskInput');
const taskDate = document.getElementById('taskDate');
const taskTime = document.getElementById('taskTime');
const taskPriority = document.getElementById('taskPriority');
const addBtn = document.getElementById('addTaskButton');
const taskListEl = document.getElementById('taskList');

let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let sortAsc = true;

function updateDateTime() {
    const now = new Date();
    timeEl.textContent = now.toLocaleTimeString();
    dateEl.textContent = now.toLocaleDateString();
    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    dayEl.textContent = days[now.getDay()];
}
setInterval(updateDateTime, 1000);
updateDateTime();

function save() { localStorage.setItem('tasks', JSON.stringify(tasks)); }

function addTask() {
    const text = taskInput.value.trim();
    if (!text) return;
    const date = taskDate.value || '';
    const time = taskTime.value || '';
    const priority = taskPriority.value || '';
    const id = Date.now().toString();
    tasks.push({ id, text, date, time, priority, completed:false });
    save(); render();
    taskInput.value = ''; taskDate.value=''; taskTime.value=''; taskPriority.value='';
}
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });

function formatDateDisplay(d) {
    if (!d) return '';
    try {
        const dt = new Date(d);
        if (isNaN(dt)) return d;
        return dt.toLocaleDateString();
    } catch { return d; }
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
}

function render() {
    taskListEl.innerHTML = '';
    const todayStr = new Date().toISOString().slice(0,10);
    let list = tasks.slice();

    // filter
    list = list.filter(t => {
        if (currentFilter === 'all') return true;
        if (currentFilter === 'active') return !t.completed;
        if (currentFilter === 'completed') return t.completed;
        if (currentFilter === 'today') return t.date === todayStr;
        return true;
    });

    // sort by date/time
    list.sort((a,b) => {
        if (!a.date && !b.date) return 0;
        if (!a.date) return sortAsc ? 1 : -1;
        if (!b.date) return sortAsc ? -1 : 1;
        const ad = a.date + (a.time||'');
        const bd = b.date + (b.time||'');
        return sortAsc ? ad.localeCompare(bd) : bd.localeCompare(ad);
    });

    list.forEach(task => {
        const li = document.createElement('li');
        li.className = 'task-item' + (task.completed ? ' completed' : '');
        const completedClass = task.completed ? 'completed' : '';

        li.innerHTML = `
            <button class="toggleComplete ${completedClass}" title="Toggle complete">${task.completed ? '✓' : ''}</button>
            <div class="task-body">
                <div class="task-row">
                    <div class="task-text">${escapeHtml(task.text)}</div>
                    <div class="badges">
                        ${task.priority ? `<span class="priority ${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>` : ''}
                        ${task.date || task.time ? `<span class="datetime">${task.date ? formatDateDisplay(task.date) : ''}${task.time ? ' '+task.time : ''}</span>` : ''}
                    </div>
                </div>
                <div class="task-controls">
                    <button class="editBtn">Edit</button>
                    <button class="delBtn">Delete</button>
                </div>
            </div>
        `;
        // events
        li.querySelector('.toggleComplete').addEventListener('click', () => {
            task.completed = !task.completed; save(); render();
        });
        li.querySelector('.delBtn').addEventListener('click', () => {
            if (!confirm('Delete this task?')) return;
            tasks = tasks.filter(t => t.id !== task.id); save(); render();
        });
        li.querySelector('.editBtn').addEventListener('click', () => editTask(task.id));
        taskListEl.appendChild(li);
    });
}

// edit using simple prompts (keeps code small)
function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newText = prompt('Edit task text:', task.text);
    if (newText === null) return;
    task.text = newText.trim() || task.text;
    const newDate = prompt('Edit date (YYYY-MM-DD) or leave empty:', task.date || '');
    if (newDate !== null) task.date = newDate.trim();
    const newTime = prompt('Edit time (HH:MM) or leave empty:', task.time || '');
    if (newTime !== null) task.time = newTime.trim();
    const newPriority = prompt('Priority (high, medium, low) or empty:', task.priority || '');
    if (newPriority !== null) {
        const p = newPriority.toLowerCase().trim();
        task.priority = ['high','medium','low'].includes(p) ? p : '';
    }
    save(); render();
}

// filters UI
document.querySelectorAll('.filterBtn').forEach(btn => {
    btn.addEventListener('click', () => {
        currentFilter = btn.dataset.filter;
        document.querySelectorAll('.filterBtn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        render();
    });
});
document.querySelector('.filterBtn[data-filter="all"]').classList.add('active');

// sorting
const sortBtn = document.getElementById('sortBtn');
sortBtn.addEventListener('click', () => {
    sortAsc = !sortAsc;
    sortBtn.textContent = sortAsc ? 'Sort by Date ↑' : 'Sort by Date ↓';
    render();
});

// export
document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'todos.json'; a.click();
    URL.revokeObjectURL(url);
});

// import
const importFile = document.getElementById('importFile');
document.getElementById('importBtn').addEventListener('click', () => importFile.click());
importFile.addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const imported = JSON.parse(reader.result);
            if (!Array.isArray(imported)) { alert('Invalid file'); return; }
            imported.forEach(t => {
                // normalize and avoid id collisions
                t.id = Date.now().toString() + Math.random().toString(36).slice(2,8);
                t.text = t.text || '';
                t.date = t.date || '';
                t.time = t.time || '';
                t.priority = t.priority || '';
                t.completed = !!t.completed;
                tasks.push(t);
            });
            save(); render(); alert('Import successful');
        } catch (err) { alert('Import failed: ' + err.message); }
    };
    reader.readAsText(f);
    importFile.value = '';
});

// clear all
document.getElementById('clearAllBtn').addEventListener('click', () => {
    if (!confirm('Clear all tasks?')) return;
    tasks = []; save(); render();
});

// initial render
render();