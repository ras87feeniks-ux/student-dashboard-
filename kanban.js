/**
 * AuraStudy - Kanban Task & Assignment Manager
 */

class KanbanBoard {
    constructor() {
        this.tasks = [];
        this.loadTasks();
        this.initDOM();
        this.renderTasks();
    }

    loadTasks() {
        const saved = localStorage.getItem('aurastudy_tasks');
        if (saved) {
            this.tasks = JSON.parse(saved);
        } else {
            // Default seeding data for gorgeous view out-of-the-box
            this.tasks = [
                {
                    id: 'task-1',
                    title: 'Algorithms Midterm Preparation',
                    desc: 'Review Dynamic Programming, Greedy Algorithms, and Graph traversals (DFS/BFS). Complete past papers.',
                    courseId: 'CS-301',
                    priority: 'high',
                    dueDate: '2026-06-18',
                    status: 'todo'
                },
                {
                    id: 'task-2',
                    title: 'Software Engineering Project Outline',
                    desc: 'Create system architectural diagrams and outline standard user stories for project proposal.',
                    courseId: 'CS-304',
                    priority: 'medium',
                    dueDate: '2026-06-20',
                    status: 'progress'
                },
                {
                    id: 'task-3',
                    title: 'Database Management Systems Lab 4',
                    desc: 'Write complex SQL joins and stored procedures. Verify performance optimization with indexes.',
                    courseId: 'CS-302',
                    priority: 'low',
                    dueDate: '2026-06-15',
                    status: 'review'
                },
                {
                    id: 'task-4',
                    title: 'Weekly Calculus Homework Set 3',
                    desc: 'Solve integrals using substitution and integration by parts. Check textbook chapters 5 & 6.',
                    courseId: 'MATH-201',
                    priority: 'medium',
                    dueDate: '2026-06-10',
                    status: 'completed'
                }
            ];
            this.saveTasks();
        }
    }

    saveTasks() {
        localStorage.setItem('aurastudy_tasks', JSON.stringify(this.tasks));
        
        // Trigger generic dashboard stats update if loaded
        if (window.updateDashboardStats) {
            window.updateDashboardStats();
        }
    }

    initDOM() {
        // Dropzones hook
        const cardsContainers = document.querySelectorAll('.kanban-cards');
        cardsContainers.forEach(container => {
            container.addEventListener('dragover', (e) => this.onDragOver(e, container));
            container.addEventListener('dragleave', () => this.onDragLeave(container));
            container.addEventListener('drop', (e) => this.onDrop(e, container));
        });

        // Add task triggers
        document.getElementById('btnAddNewTask').addEventListener('click', () => {
            this.openTaskModal();
        });

        document.getElementById('formAddTask').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCreateTask();
        });

        // Filter select
        document.getElementById('taskCourseFilter').addEventListener('change', () => {
            this.renderTasks();
        });
    }

    openTaskModal() {
        // Populate courses drop-down options dynamically
        const courseSelect = document.getElementById('taskCourse');
        courseSelect.innerHTML = '';
        
        const courses = window.appState ? window.appState.courses : [];
        if (courses.length === 0) {
            courseSelect.innerHTML = '<option value="">(Enroll in a Course First)</option>';
        } else {
            courses.forEach(c => {
                courseSelect.innerHTML += `<option value="${c.code}">${c.code} - ${c.name}</option>`;
            });
        }

        // Set tomorrow as default due date
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('taskDueDate').value = tomorrow.toISOString().split('T')[0];

        const overlay = document.getElementById('modalAddTask');
        overlay.classList.add('active');
    }

    handleCreateTask() {
        const title = document.getElementById('taskTitle').value;
        const desc = document.getElementById('taskDesc').value;
        const courseId = document.getElementById('taskCourse').value;
        const priority = document.getElementById('taskPriority').value;
        const dueDate = document.getElementById('taskDueDate').value;

        if (!courseId) {
            alert('Please enroll in a course in the "Courses" tab first before creating tasks.');
            return;
        }

        const newTask = {
            id: 'task-' + Date.now(),
            title,
            desc,
            courseId,
            priority,
            dueDate,
            status: 'todo'
        };

        this.tasks.push(newTask);
        this.saveTasks();
        this.renderTasks();

        // Reset & Close Modal
        document.getElementById('formAddTask').reset();
        document.getElementById('modalAddTask').classList.remove('active');
    }

    deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasks();
        this.renderTasks();
    }

    // --- Drag & Drop Mechanics ---
    onDragStart(e, taskCard, id) {
        e.dataTransfer.setData('text/plain', id);
        taskCard.classList.add('dragging');
    }

    onDragEnd(taskCard) {
        taskCard.classList.remove('dragging');
    }

    onDragOver(e, container) {
        e.preventDefault();
        container.classList.add('drag-over');
    }

    onDragLeave(container) {
        container.classList.remove('drag-over');
    }

    onDrop(e, container) {
        e.preventDefault();
        container.classList.remove('drag-over');
        
        const taskId = e.dataTransfer.getData('text/plain');
        const nextStatus = container.dataset.status;

        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.status = nextStatus;
            this.saveTasks();
            this.renderTasks();
        }
    }

    // --- Renderer ---
    renderTasks() {
        const filterCourse = document.getElementById('taskCourseFilter').value;
        
        // Group selectors
        const containers = {
            todo: document.getElementById('todo-cards'),
            progress: document.getElementById('progress-cards'),
            review: document.getElementById('review-cards'),
            completed: document.getElementById('completed-cards')
        };

        // Clear boards
        Object.values(containers).forEach(c => c.innerHTML = '');

        let counts = { todo: 0, progress: 0, review: 0, completed: 0 };

        this.tasks.forEach(task => {
            // Apply filtering logic
            if (filterCourse !== 'all' && task.courseId !== filterCourse) return;

            const card = document.createElement('div');
            card.className = 'task-card';
            card.draggable = true;
            card.dataset.id = task.id;

            // Compute dates display
            const daysLeft = Math.ceil((new Date(task.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
            let dateText = `${task.dueDate}`;
            if (daysLeft === 0) dateText = 'Due Today';
            else if (daysLeft === 1) dateText = 'Due Tomorrow';
            else if (daysLeft > 1) dateText = `${daysLeft} days left`;
            else if (daysLeft < 0) dateText = `${Math.abs(daysLeft)} days overdue`;

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <span class="task-priority ${task.priority}">${task.priority}</span>
                    <button class="delete-task-btn" style="color: var(--text-muted); cursor: pointer;" title="Delete Task">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                    </button>
                </div>
                <h4 class="task-card-title">${task.title}</h4>
                <p class="task-card-desc">${task.desc}</p>
                <div class="task-card-footer">
                    <span class="task-course">${task.courseId}</span>
                    <span class="task-due-date">
                        <i data-lucide="calendar" style="width: 12px; height: 12px;"></i> ${dateText}
                    </span>
                </div>
            `;

            // Bind Drag events
            card.addEventListener('dragstart', (e) => this.onDragStart(e, card, task.id));
            card.addEventListener('dragend', () => this.onDragEnd(card));

            // Bind Delete event
            card.querySelector('.delete-task-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm('Are you sure you want to delete this task?')) {
                    this.deleteTask(task.id);
                }
            });

            // Put card in container
            if (containers[task.status]) {
                containers[task.status].appendChild(card);
                counts[task.status]++;
            }
        });

        // Set counts
        Object.keys(containers).forEach(key => {
            document.getElementById(`${key}-count`).innerText = counts[key];
        });

        // Re-trigger icon draws
        lucide.createIcons();
    }
}

// Initialise Kanban on window load
window.addEventListener('DOMContentLoaded', () => {
    window.kanbanBoard = new KanbanBoard();
});
