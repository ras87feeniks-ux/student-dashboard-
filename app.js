/**
 * AuraStudy - Core Workspace Application Logic
 */

class AppController {
    constructor() {
        this.courses = [];
        this.events = [];
        this.notes = [];
        this.activeNoteId = null;

        this.init();
    }

    init() {
        this.initTheme();
        this.initRouting();
        this.initGreeting();
        
        // Load Data
        this.loadCourses();
        this.loadEvents();
        this.loadNotes();

        // Bind Global Hooks for Timer & Kanban to update
        window.appState = {
            courses: this.courses,
            notes: this.notes,
            events: this.events
        };
        window.updateDashboardStats = () => this.updateDashboardStats();

        // Init Components
        this.initCourseManager();
        this.initGPACalculator();
        this.initNotesManager();
        this.initScheduleManager();
        this.initModals();

        // Initial Stats Render
        this.updateDashboardStats();
    }

    // --- Theme Switcher Logic ---
    initTheme() {
        const themeBtn = document.getElementById('themeToggle');
        const savedTheme = localStorage.getItem('aurastudy_theme') || 'dark';
        
        document.documentElement.setAttribute('data-theme', savedTheme);
        themeBtn.querySelector('span').innerText = savedTheme === 'dark' ? 'Dark Mode' : 'Light Mode';

        themeBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('aurastudy_theme', newTheme);
            themeBtn.querySelector('span').innerText = newTheme === 'dark' ? 'Dark Mode' : 'Light Mode';
        });
    }

    // --- Tab Switching Routing ---
    initRouting() {
        const navItems = document.querySelectorAll('.nav-item');
        const panels = document.querySelectorAll('.tab-panel');

        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const tabId = item.dataset.tab;
                
                navItems.forEach(n => n.classList.remove('active'));
                panels.forEach(p => p.classList.remove('active'));

                item.classList.add('active');
                document.getElementById(tabId).classList.add('active');
                
                // Trigger chart updates on tab switch so they scale properly
                if (tabId === 'dashboard' && window.dashboardCharts) {
                    window.dashboardCharts.focusChart.resize();
                    window.dashboardCharts.gradeChart.resize();
                }

                // If switching to focus, refresh timer canvas
                if (tabId === 'focus' && window.focusTimer) {
                    window.focusTimer.renderCanvas();
                }
            });
        });
    }

    // --- Header Welcome Greeting ---
    initGreeting() {
        const greetingEl = document.getElementById('welcomeGreeting');
        const dateEl = document.getElementById('currentLocalDateString');
        
        const now = new Date();
        const hour = now.getHours();
        let greet = 'Hello, Scholar!';
        
        if (hour < 12) greet = 'Good morning, Scholar!';
        else if (hour < 18) greet = 'Good afternoon, Scholar!';
        else greet = 'Good evening, Scholar!';

        greetingEl.innerText = greet;

        // Clean locale date formatting
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.innerText = now.toLocaleDateString(undefined, options);
    }

    // --- Data Local Storage Managers ---
    loadCourses() {
        const saved = localStorage.getItem('aurastudy_courses');
        if (saved) {
            this.courses = JSON.parse(saved);
        } else {
            // Default Seeded Courses
            this.courses = [
                { id: 'c-1', code: 'CS-301', name: 'Algorithms & Complexity', instructor: 'Dr. Alan Turing', grade: 92, target: 95, credits: 4, color: 'indigo' },
                { id: 'c-2', code: 'CS-302', name: 'Database Management Systems', instructor: 'Dr. Edgar Codd', grade: 88, target: 90, credits: 3, color: 'teal' },
                { id: 'c-3', code: 'CS-304', name: 'Software Engineering', instructor: 'Margaret Hamilton', grade: 85, target: 90, credits: 3, color: 'coral' },
                { id: 'c-4', code: 'MATH-201', name: 'Multivariable Calculus', instructor: 'Dr. Emmy Noether', grade: 78, target: 85, credits: 4, color: 'amber' }
            ];
            this.saveCourses();
        }
    }

    saveCourses() {
        localStorage.setItem('aurastudy_courses', JSON.stringify(this.courses));
        if (window.appState) window.appState.courses = this.courses;
        this.updateDashboardStats();
    }

    loadEvents() {
        const saved = localStorage.getItem('aurastudy_events');
        if (saved) {
            this.events = JSON.parse(saved);
        } else {
            // Default Seeded Schedule
            this.events = [
                { id: 'ev-1', title: 'CS-301 Lecture', time: '09:00', type: 'primary', desc: 'Room 402 / Graph Algorithms' },
                { id: 'ev-2', title: 'Software Engineering Sync', time: '11:30', type: 'success', desc: 'Library Study Room B / Sprint 2 review' },
                { id: 'ev-3', title: 'Database Midterm Quiz', time: '14:00', type: 'warning', desc: 'Main Campus Hall / 1 Hour limit' }
            ];
            this.saveEvents();
        }
    }

    saveEvents() {
        localStorage.setItem('aurastudy_events', JSON.stringify(this.events));
        if (window.appState) window.appState.events = this.events;
    }

    loadNotes() {
        const saved = localStorage.getItem('aurastudy_notes');
        if (saved) {
            this.notes = JSON.parse(saved);
        } else {
            // Default Seeded Notes
            this.notes = [
                {
                    id: 'n-1',
                    title: 'CS-301: Graph Traversals Overview',
                    body: `# Graph Traversals: BFS vs DFS\n\n## Breadth-First Search (BFS)\n- **Data Structure**: Queue (FIFO)\n- **Use Case**: Shortest path in unweighted graphs.\n- **Complexity**: O(V + E)\n\n## Depth-First Search (DFS)\n- **Data Structure**: Stack / Recursion\n- **Use Case**: Topological sort, cycle detection.\n- **Complexity**: O(V + E)\n\n*Important*: Study Dijkstra's algorithm next week!`,
                    updated: new Date().toISOString()
                },
                {
                    id: 'n-2',
                    title: 'Calculus Review: Double Integrals',
                    body: `# Multivariable Calculus - Integration\n\nDouble integrals over rectangular regions:\n$$\\iint_R f(x,y)\\,dA = \\int_a^b \\int_c^d f(x,y)\\,dy\\,dx$$\n\n## Notes on Fubini's Theorem\nIf the function is continuous, the order of integration does not affect the final value.`,
                    updated: new Date(Date.now() - 86400000).toISOString()
                }
            ];
            this.saveNotes();
        }
    }

    saveNotes() {
        localStorage.setItem('aurastudy_notes', JSON.stringify(this.notes));
        if (window.appState) window.appState.notes = this.notes;
    }

    // --- Stats Dashboard calculations ---
    updateDashboardStats() {
        // 1. GPA Calculation
        const totalCredits = this.courses.reduce((sum, c) => sum + Number(c.credits), 0);
        let gpaPoints = 0;
        
        this.courses.forEach(c => {
            const percentage = c.grade;
            let val = 0.0;
            if (percentage >= 90) val = 4.0;
            else if (percentage >= 80) val = 3.0;
            else if (percentage >= 70) val = 2.0;
            else if (percentage >= 60) val = 1.0;
            else val = 0.0;
            
            gpaPoints += (val * Number(c.credits));
        });

        const calculatedGPA = totalCredits > 0 ? (gpaPoints / totalCredits).toFixed(2) : '0.00';
        document.getElementById('statGPA').innerText = calculatedGPA;

        // 2. Kanban Tasks Done
        const tasks = window.kanbanBoard ? window.kanbanBoard.tasks : [];
        const completedTasks = tasks.filter(t => t.status === 'completed').length;
        document.getElementById('statTasks').innerText = `${completedTasks}/${tasks.length}`;

        // 3. Pomodoro Focus Hours
        const focusMinutes = window.focusTimer ? window.focusTimer.totalMinutesFocused : 0;
        document.getElementById('statHours').innerText = `${(focusMinutes / 60).toFixed(1)}h`;

        // Update active displays in header and overview tab
        const streak = window.focusTimer ? (window.focusTimer.completedToday > 0 ? 6 : 5) : 5;
        document.getElementById('streakCount').innerText = `${streak} Day Streak`;
        document.getElementById('statStreak').innerText = `${streak} Days`;
        
        // Update Chart values if they change
        if (window.dashboardCharts) {
            const gradesData = this.courses.map(c => (c.grade / 25).toFixed(2)); // mock scale to fit 4.0 GPA
            if (gradesData.length > 0) {
                window.dashboardCharts.updateGradeDataset(gradesData);
            }
        }
    }

    // --- Enrolled Course Layout Controls ---
    initCourseManager() {
        this.renderCoursesList();

        document.getElementById('btnAddNewCourse').addEventListener('click', () => {
            document.getElementById('modalAddCourse').classList.add('active');
        });

        document.getElementById('formAddCourse').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCreateCourse();
        });
    }

    renderCoursesList() {
        const grid = document.getElementById('courseListGrid');
        grid.innerHTML = '';

        this.courses.forEach(c => {
            const card = document.createElement('div');
            card.className = 'course-card';
            card.innerHTML = `
                <div class="course-card-bg-accent" style="background-color: var(--${c.color});"></div>
                <div class="course-meta">
                    <span class="course-code">${c.code}</span>
                    <button class="course-options-btn" data-id="${c.id}" title="Remove Course">
                        <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                    </button>
                </div>
                <div>
                    <h3 class="course-title">${c.name}</h3>
                    <div class="course-instructor">
                        <i data-lucide="user" style="width: 14px; height: 14px;"></i> ${c.instructor}
                    </div>
                </div>
                <div class="course-progress-container">
                    <div class="course-progress-header">
                        <span>Current Grade</span>
                        <span class="course-grade" style="color: var(--${c.color});">${c.grade}%</span>
                    </div>
                    <div class="course-progress-track">
                        <div class="course-progress-bar" style="width: ${c.grade}%; background: var(--${c.color});"></div>
                    </div>
                </div>
            `;

            grid.appendChild(card);
            
            // Delete Listener
            card.querySelector('.course-options-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(`Are you sure you want to remove ${c.code} and delete all its associated tasks?`)) {
                    this.deleteCourse(c.id, c.code);
                }
            });
        });

        lucide.createIcons();
    }

    handleCreateCourse() {
        const code = document.getElementById('courseCode').value;
        const name = document.getElementById('courseName').value;
        const instructor = document.getElementById('courseInstructor').value;
        const grade = Number(document.getElementById('courseGrade').value);
        const target = Number(document.getElementById('courseTarget').value);
        const credits = Number(document.getElementById('courseCredits').value);
        const color = document.getElementById('courseColor').value;

        const newCourse = {
            id: 'c-' + Date.now(),
            code, name, instructor, grade, target, credits, color
        };

        this.courses.push(newCourse);
        this.saveCourses();
        this.renderCoursesList();
        
        // Re-render other dynamic drop-downs and components
        this.initGPACalculator();
        if (window.kanbanBoard) {
            window.kanbanBoard.renderTasks();
        }

        // Close modal
        document.getElementById('formAddCourse').reset();
        document.getElementById('modalAddCourse').classList.remove('active');
    }

    deleteCourse(id, code) {
        this.courses = this.courses.filter(c => c.id !== id);
        this.saveCourses();
        this.renderCoursesList();
        
        // Cascade delete tasks associated to this course
        if (window.kanbanBoard) {
            window.kanbanBoard.tasks = window.kanbanBoard.tasks.filter(t => t.courseId !== code);
            window.kanbanBoard.saveTasks();
            window.kanbanBoard.renderTasks();
        }
        
        this.initGPACalculator();
    }

    // --- Interactive GPA Projection Projections ---
    initGPACalculator() {
        const tableBody = document.getElementById('gpaCalcTableBody');
        tableBody.innerHTML = '';

        if (this.courses.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Enroll in courses to build GPA forecasts.</td></tr>';
            document.getElementById('forecastGPADisplay').innerText = '0.00';
            return;
        }

        this.courses.forEach(c => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${c.code}</strong><div style="font-size:0.75rem; color:var(--text-secondary);">${c.name}</div></td>
                <td>${c.credits} Credits</td>
                <td>${c.target}%</td>
                <td>${c.grade}%</td>
                <td>
                    <select class="forecast-select" data-credits="${c.credits}" style="background-color: var(--bg-primary); border: 1px solid var(--border-color); padding: 6px 10px; border-radius: 6px;">
                        <option value="4.0" ${c.grade >= 90 ? 'selected' : ''}>A (4.0)</option>
                        <option value="3.7" ${c.grade >= 87 && c.grade < 90 ? 'selected' : ''}>A- (3.7)</option>
                        <option value="3.3" ${c.grade >= 83 && c.grade < 87 ? 'selected' : ''}>B+ (3.3)</option>
                        <option value="3.0" ${c.grade >= 80 && c.grade < 83 ? 'selected' : ''}>B (3.0)</option>
                        <option value="2.7" ${c.grade >= 77 && c.grade < 80 ? 'selected' : ''}>B- (2.7)</option>
                        <option value="2.3" ${c.grade >= 73 && c.grade < 77 ? 'selected' : ''}>C+ (2.3)</option>
                        <option value="2.0" ${c.grade >= 70 && c.grade < 73 ? 'selected' : ''}>C (2.0)</option>
                        <option value="1.0" ${c.grade >= 60 && c.grade < 70 ? 'selected' : ''}>D (1.0)</option>
                        <option value="0.0" ${c.grade < 60 ? 'selected' : ''}>F (0.0)</option>
                    </select>
                </td>
            `;
            tableBody.appendChild(tr);
        });

        // Event listener for dropdown tweaks
        document.querySelectorAll('.forecast-select').forEach(sel => {
            sel.addEventListener('change', () => this.calculateGPAForecast());
        });

        this.calculateGPAForecast();
    }

    calculateGPAForecast() {
        let totalCredits = 0;
        let weightedPoints = 0;

        document.querySelectorAll('.forecast-select').forEach(sel => {
            const credits = Number(sel.dataset.credits);
            const val = parseFloat(sel.value);
            
            totalCredits += credits;
            weightedPoints += (val * credits);
        });

        const gpaResult = totalCredits > 0 ? (weightedPoints / totalCredits).toFixed(2) : '0.00';
        
        // Add subtle scale animation to forecast widget
        const display = document.getElementById('forecastGPADisplay');
        display.innerText = gpaResult;
        display.style.transform = 'scale(1.15)';
        display.style.transition = 'transform 0.15s ease';
        setTimeout(() => display.style.transform = 'scale(1)', 150);
    }

    // --- Notes & Study Journal Manager ---
    initNotesManager() {
        this.renderNotesList();

        // New Note
        document.getElementById('btnCreateNewNote').addEventListener('click', () => {
            const newNote = {
                id: 'n-' + Date.now(),
                title: 'New Study Note',
                body: '',
                updated: new Date().toISOString()
            };
            this.notes.unshift(newNote);
            this.saveNotes();
            this.renderNotesList();
            this.loadNoteInEditor(newNote.id);
        });

        // Search Filter
        document.getElementById('notesSearchInput').addEventListener('input', (e) => {
            this.renderNotesList(e.target.value);
        });

        // Auto Save Inputs
        const titleInput = document.getElementById('noteTitleEditor');
        const bodyInput = document.getElementById('noteBodyEditor');

        const autosave = () => {
            if (!this.activeNoteId) return;
            const note = this.notes.find(n => n.id === this.activeNoteId);
            if (note) {
                note.title = titleInput.value;
                note.body = bodyInput.value;
                note.updated = new Date().toISOString();
                this.saveNotes();
                
                // Refresh item text in left list sidebar
                const listItem = document.querySelector(`.note-item[data-id="${note.id}"]`);
                if (listItem) {
                    listItem.querySelector('.note-item-title').innerText = note.title || 'Untitled Note';
                    listItem.querySelector('.note-item-preview').innerText = note.body.substring(0, 30) || 'Start typing...';
                }
            }
        };

        titleInput.addEventListener('input', autosave);
        bodyInput.addEventListener('input', autosave);

        // Delete Note
        document.getElementById('btnDeleteNote').addEventListener('click', () => {
            if (!this.activeNoteId) return;
            if (confirm('Are you sure you want to delete this note permanently?')) {
                this.notes = this.notes.filter(n => n.id !== this.activeNoteId);
                this.saveNotes();
                this.renderNotesList();
                
                if (this.notes.length > 0) {
                    this.loadNoteInEditor(this.notes[0].id);
                } else {
                    this.clearEditor();
                }
            }
        });

        // Templates Modal Triggers
        document.getElementById('btnLoadTemplate').addEventListener('click', () => {
            document.getElementById('modalNoteTemplate').classList.add('active');
        });

        document.querySelectorAll('[data-template]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget.dataset.template;
                this.loadNoteTemplate(target);
                document.getElementById('modalNoteTemplate').classList.remove('active');
            });
        });

        // Default Load First Note
        if (this.notes.length > 0) {
            this.loadNoteInEditor(this.notes[0].id);
        }
    }

    renderNotesList(searchQuery = '') {
        const container = document.getElementById('notesListContainer');
        container.innerHTML = '';

        const query = searchQuery.toLowerCase();
        const filtered = this.notes.filter(n => 
            n.title.toLowerCase().includes(query) || 
            n.body.toLowerCase().includes(query)
        );

        filtered.forEach(n => {
            const div = document.createElement('div');
            div.className = `note-item ${n.id === this.activeNoteId ? 'active' : ''}`;
            div.dataset.id = n.id;
            
            const localDate = new Date(n.updated).toLocaleDateString(undefined, {
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            div.innerHTML = `
                <div class="note-item-title">${n.title || 'Untitled Note'}</div>
                <div class="note-item-preview">${n.body.substring(0, 30) || 'Start typing...'}</div>
                <div class="note-item-date">${localDate}</div>
            `;

            div.addEventListener('click', () => this.loadNoteInEditor(n.id));
            container.appendChild(div);
        });
    }

    loadNoteInEditor(id) {
        this.activeNoteId = id;
        
        // Highlight in List
        document.querySelectorAll('.note-item').forEach(el => {
            el.classList.toggle('active', el.dataset.id === id);
        });

        const note = this.notes.find(n => n.id === id);
        if (note) {
            document.getElementById('noteTitleEditor').value = note.title;
            document.getElementById('noteBodyEditor').value = note.body;
        }
    }

    clearEditor() {
        this.activeNoteId = null;
        document.getElementById('noteTitleEditor').value = '';
        document.getElementById('noteBodyEditor').value = '';
    }

    loadNoteTemplate(templateName) {
        if (!this.activeNoteId) return;

        const templates = {
            lecture: `# Lecture Notes - (Topic Name)\n\n**Date**: ${new Date().toLocaleDateString()}\n**Course**: Course Code\n**Speaker**: Professor Name\n\n---\n\n## Main Lecture Concepts\n1. Concept A: Key formulas, notes, equations.\n2. Concept B: Explanation.\n\n## Review Questions\n- Question 1?\n- Question 2?\n\n## Next Steps / Actions\n- [ ] Complete textbook problems.`,
            study: `# Study Guide - Exam preparation\n\n## Core Key Definitions\n- **Vocabulary 1**: Term details.\n- **Vocabulary 2**: Term details.\n\n## Critical Equations & Logic\n1. Formula 1\n2. Axiom 2\n\n## Quick Q&A Flashcard Mode\n- Q: ...\n- A: ...`,
            project: `# Project Plan Outline\n\n## Objectives & Milestones\n1. Phase 1 - Scoping\n2. Phase 2 - Analysis\n3. Phase 3 - Execution\n\n## Primary Resources\n- Web URLs, Books.\n\n## Open Tasks List\n- [ ] Review documentation.`
        };

        const editor = document.getElementById('noteBodyEditor');
        editor.value = templates[templateName] || '';
        
        // Trigger autosave update
        const titleInput = document.getElementById('noteTitleEditor');
        const note = this.notes.find(n => n.id === this.activeNoteId);
        if (note) {
            note.body = editor.value;
            note.updated = new Date().toISOString();
            this.saveNotes();
            this.renderNotesList();
        }
    }

    // --- Schedule Calendar Manager ---
    initScheduleManager() {
        this.renderSchedule();

        document.getElementById('btnAddSchedule').addEventListener('click', () => {
            document.getElementById('modalAddEvent').classList.add('active');
        });

        document.getElementById('formAddEvent').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCreateEvent();
        });
    }

    renderSchedule() {
        const container = document.getElementById('scheduleTimeline');
        container.innerHTML = '';

        if (this.events.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:var(--text-muted); font-size:0.85rem; padding: 24px 0;">No events listed for today.</p>';
            return;
        }

        // Sort events chronologically by time
        const sorted = [...this.events].sort((a,b) => a.time.localeCompare(b.time));

        sorted.forEach(ev => {
            const item = document.createElement('div');
            item.className = 'timeline-item';
            
            // Marker dynamic Lucide Icon based on category
            let icon = 'calendar';
            if (ev.type === 'primary') icon = 'book-open';
            else if (ev.type === 'success') icon = 'timer';
            else if (ev.type === 'warning') icon = 'award';
            else if (ev.type === 'danger') icon = 'bell';

            item.innerHTML = `
                <div class="timeline-marker ${ev.type}">
                    <i data-lucide="${icon}" style="width:16px; height:16px; color: var(--${ev.type === 'primary' ? 'primary' : ev.type})"></i>
                </div>
                <div class="timeline-content">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <span class="timeline-time">${ev.time}</span>
                        <button class="delete-event-btn" data-id="${ev.id}" style="color:var(--text-muted); cursor:pointer;" title="Delete Event">
                            <i data-lucide="x" style="width:14px; height:14px;"></i>
                        </button>
                    </div>
                    <h4 class="timeline-title">${ev.title}</h4>
                    <p class="timeline-desc">${ev.desc}</p>
                </div>
            `;

            container.appendChild(item);

            // Delete listener
            item.querySelector('.delete-event-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteEvent(ev.id);
            });
        });

        lucide.createIcons();
    }

    handleCreateEvent() {
        const title = document.getElementById('eventTitle').value;
        const desc = document.getElementById('eventDesc').value;
        const time = document.getElementById('eventTime').value;
        const type = document.getElementById('eventType').value;

        const newEvent = {
            id: 'ev-' + Date.now(),
            title, desc, time, type
        };

        this.events.push(newEvent);
        this.saveEvents();
        this.renderSchedule();

        // Close modal
        document.getElementById('formAddEvent').reset();
        document.getElementById('modalAddEvent').classList.remove('active');
    }

    deleteEvent(id) {
        this.events = this.events.filter(ev => ev.id !== id);
        this.saveEvents();
        this.renderSchedule();
    }

    // --- Modal Portal Overlay Closes ---
    initModals() {
        document.querySelectorAll('[data-close-modal]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modalId = e.currentTarget.dataset.closeModal;
                document.getElementById(modalId).classList.remove('active');
            });
        });

        // Close when clicking modal backdrop overlay directly
        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    overlay.classList.remove('active');
                }
            });
        });
    }
}

// Start core app on page load
window.addEventListener('DOMContentLoaded', () => {
    window.appController = new AppController();
});
