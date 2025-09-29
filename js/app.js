// DOM Elements
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskPriority = document.getElementById('task-priority');
const taskDueDate = document.getElementById('task-due-date');
const taskCategory = document.getElementById('task-category');
const taskList = document.getElementById('task-list');
const taskCount = document.getElementById('task-count');
const clearCompletedBtn = document.getElementById('clear-completed');
const filterButtons = document.querySelectorAll('.filter-btn');
const themeToggle = document.getElementById('theme-toggle');
const html = document.documentElement;

// State
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';

// Set minimum date to today
const today = new Date().toISOString().split('T')[0];
document.getElementById('task-due-date').min = today;

// Toggle theme
function toggleTheme() {
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    // Update the theme
    html.setAttribute('data-theme', newTheme);
    
    // Save preference to localStorage
    localStorage.setItem('theme', newTheme);
    
    // Show notification
    showNotification(`Switched to ${newTheme} mode`, 'info');
}

// Load theme preference from localStorage
function loadThemePreference() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    html.setAttribute('data-theme', savedTheme);
}

// Format date to a readable format
function formatDate(dateString) {
    if (!dateString) return '';
    
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Check if a date is today
function isToday(dateString) {
    if (!dateString) return false;
    
    const today = new Date().toISOString().split('T')[0];
    return dateString === today;
}

// Check if a date is overdue
function isOverdue(dateString) {
    if (!dateString) return false;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dueDate = new Date(dateString);
    dueDate.setHours(0, 0, 0, 0);
    
    return dueDate < today;
}

// Initialize the app
function init() {
    // Load theme preference
    loadThemePreference();
    
    // Load tasks from localStorage
    loadTasks();
    
    // Render tasks
    renderTasks();
    
    // Update task count
    updateTaskCount();
    
    // Set up event listeners
    setupEventListeners();
}

// Set up event listeners
function setupEventListeners() {
    // Add new task
    taskForm.addEventListener('submit', addTask);
    
    // Clear completed tasks
    clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    
    // Filter tasks
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            button.classList.add('active');
            // Set current filter
            currentFilter = button.dataset.filter;
            // Render tasks with the new filter
            renderTasks();
        });
    });
    
    // Theme toggle
    themeToggle.addEventListener('click', toggleTheme);
}

// Add a new task
function addTask(e) {
    e.preventDefault();
    
    const taskText = taskInput.value.trim();
    const priority = taskPriority.value;
    const dueDate = taskDueDate.value;
    const category = taskCategory.value.trim();
    
    if (taskText === '') return;
    
    const newTask = {
        id: Date.now().toString(),
        text: taskText,
        priority: priority || 'medium',
        dueDate: dueDate || null,
        category: category || null,
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: null
    };
    
    tasks.unshift(newTask);
    saveTasks();
    renderTasks();
    updateTaskCount();
    
    // Reset the form
    taskInput.value = '';
    taskDueDate.value = '';
    taskCategory.value = '';
    taskPriority.value = 'medium';
    taskInput.focus();
    
    // Show success message
    showNotification('Task added successfully!', 'success');
}

// Render tasks based on the current filter
function renderTasks() {
    // Clear the task list
    taskList.innerHTML = '';
    
    // Filter tasks based on the current filter
    let filteredTasks = [];
    
    switch (currentFilter) {
        case 'pending':
            filteredTasks = tasks.filter(task => !task.completed);
            break;
        case 'completed':
            filteredTasks = tasks.filter(task => task.completed);
            break;
        default:
            filteredTasks = [...tasks];
    }
    
    if (filteredTasks.length === 0) {
        const emptyMessage = document.createElement('li');
        emptyMessage.className = 'empty-message';
        emptyMessage.textContent = currentFilter === 'all' 
            ? 'No tasks yet. Add a task to get started!' 
            : `No ${currentFilter} tasks.`;
        taskList.appendChild(emptyMessage);
        return;
    }
    
    // Render each task
    filteredTasks.forEach(task => {
        const taskItem = createTaskElement(task);
        taskList.appendChild(taskItem);
    });
    
    // Update task count
    updateTaskCount();
}

// Create a task element
function createTaskElement(task) {
    const taskItem = document.createElement('li');
    taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
    taskItem.dataset.id = task.id;
    taskItem.dataset.priority = task.priority || 'medium';
    
    // Format due date
    let dueDateHtml = '';
    if (task.dueDate) {
        const isTaskOverdue = isOverdue(task.dueDate) && !task.completed;
        const isTaskDueToday = isToday(task.dueDate) && !task.completed;
        
        const dueDateClasses = [
            'task-due',
            isTaskOverdue ? 'overdue' : '',
            isTaskDueToday ? 'today' : ''
        ].filter(Boolean).join(' ');
        
        dueDateHtml = `
            <span class="${dueDateClasses}">
                <i class="far fa-calendar-alt"></i>
                ${formatDate(task.dueDate)}
                ${isTaskOverdue ? '(Overdue)' : isTaskDueToday ? '(Today)' : ''}
            </span>
        `;
    }
    
    // Category tag
    const categoryHtml = task.category ? `
        <span class="task-category-tag">
            <i class="fas fa-tag"></i>
            ${escapeHtml(task.category)}
        </span>
    ` : '';
    
    // Priority indicator
    const priorityText = task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : 'Medium';
    const priorityClass = `priority-${task.priority || 'medium'}`;
    
    taskItem.innerHTML = `
        <input 
            type="checkbox" 
            class="task-checkbox" 
            ${task.completed ? 'checked' : ''}
        >
        <div class="task-text">
            <span class="task-main-text">${escapeHtml(task.text)}</span>
            <div class="task-meta">
                ${dueDateHtml}
                ${categoryHtml}
                <span class="task-priority-badge ${priorityClass}">
                    <i class="fas fa-flag"></i>
                    ${priorityText}
                </span>
            </div>
        </div>
        <div class="task-actions">
            <button class="edit-btn" title="Edit task">
                <i class="fas fa-edit"></i>
            </button>
            <button class="delete-btn" title="Delete task">
                <i class="fas fa-trash-alt"></i>
            </button>
        </div>
    `;
    
    // Add event listeners to the task item
    const checkbox = taskItem.querySelector('.task-checkbox');
    const editBtn = taskItem.querySelector('.edit-btn');
    const deleteBtn = taskItem.querySelector('.delete-btn');
    const taskText = taskItem.querySelector('.task-text');
    
    // Toggle task completion
    checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));
    
    // Delete task
    deleteBtn.addEventListener('click', () => deleteTask(task.id));
    
    // Edit task
    editBtn.addEventListener('click', () => {
        editTask(task.id);
    });
    
    // Make task text clickable to toggle completion
    taskText.addEventListener('click', () => {
        toggleTaskCompletion(task.id);
    });
    
    return taskItem;
}

// Toggle task completion status
function toggleTaskCompletion(taskId) {
    const taskIndex = tasks.findIndex(task => task.id === taskId);
    if (taskIndex !== -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        tasks[taskIndex].completedAt = tasks[taskIndex].completed ? new Date().toISOString() : null;
        saveTasks();
        renderTasks();
        updateTaskCount();
        
        // Show notification
        const status = tasks[taskIndex].completed ? 'completed' : 'marked as pending';
        showNotification(`Task ${status}!`, 'info');
    }
}

// Edit a task
function editTask(taskId) {
    const taskIndex = tasks.findIndex(task => task.id === taskId);
    if (taskIndex === -1) return;
    
    const task = tasks[taskIndex];
    
    // Create a form for editing
    const form = document.createElement('form');
    form.className = 'edit-task-form';
    
    form.innerHTML = `
        <div class="form-group">
            <label for="edit-task-text">Task</label>
            <input type="text" id="edit-task-text" value="${escapeHtml(task.text)}" required>
        </div>
        <div class="form-group">
            <label for="edit-task-priority">Priority</label>
            <select id="edit-task-priority">
                <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
                <option value="medium" ${!task.priority || task.priority === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
            </select>
        </div>
        <div class="form-group">
            <label for="edit-task-due-date">Due Date (optional)</label>
            <input type="date" id="edit-task-due-date" min="${today}" value="${task.dueDate || ''}">
        </div>
        <div class="form-group">
            <label for="edit-task-category">Category (optional)</label>
            <input type="text" id="edit-task-category" value="${task.category || ''}" placeholder="e.g., Work, Personal">
        </div>
        <div class="form-actions">
            <button type="button" class="btn-cancel">Cancel</button>
            <button type="submit" class="btn-save">Save Changes</button>
        </div>
    `;
    
    // Show the form in a modal
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>Edit Task</h2>
            <div class="modal-body"></div>
        </div>
    `;
    
    const modalBody = modal.querySelector('.modal-body');
    modalBody.appendChild(form);
    
    // Add styles for the modal
    const style = document.createElement('style');
    style.textContent = `
        .modal {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: rgba(0, 0, 0, 0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            backdrop-filter: blur(5px);
        }
        
        .modal-content {
            background-color: var(--card-bg);
            border-radius: 10px;
            padding: 2rem;
            width: 90%;
            max-width: 500px;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
        }
        
        .modal h2 {
            margin-top: 0;
            color: var(--primary-color);
            margin-bottom: 1.5rem;
        }
        
        .form-group {
            margin-bottom: 1.2rem;
        }
        
        .form-group label {
            display: block;
            margin-bottom: 0.5rem;
            font-weight: 500;
            color: var(--text-color);
        }
        
        .form-group input[type="text"],
        .form-group input[type="date"],
        .form-group select {
            width: 100%;
            padding: 0.7rem;
            border: 1px solid var(--border-color);
            border-radius: 6px;
            font-size: 1rem;
            background-color: var(--card-bg);
            color: var(--text-color);
        }
        
        .form-actions {
            display: flex;
            justify-content: flex-end;
            gap: 1rem;
            margin-top: 2rem;
        }
        
        .btn-cancel,
        .btn-save {
            padding: 0.7rem 1.5rem;
            border: none;
            border-radius: 6px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        
        .btn-cancel {
            background-color: var(--border-color);
            color: var(--text-color);
        }
        
        .btn-save {
            background-color: var(--primary-color);
            color: white;
        }
        
        .btn-cancel:hover {
            background-color: #d1d5db;
        }
        
        .btn-save:hover {
            background-color: var(--secondary-color);
            transform: translateY(-1px);
        }
    `;
    document.head.appendChild(style);
    
    // Add the modal to the page
    document.body.appendChild(modal);
    
    // Handle form submission
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const newText = form.querySelector('#edit-task-text').value.trim();
        const newPriority = form.querySelector('#edit-task-priority').value;
        const newDueDate = form.querySelector('#edit-task-due-date').value || null;
        const newCategory = form.querySelector('#edit-task-category').value.trim() || null;
        
        if (newText) {
            tasks[taskIndex].text = newText;
            tasks[taskIndex].priority = newPriority;
            tasks[taskIndex].dueDate = newDueDate;
            tasks[taskIndex].category = newCategory;
            tasks[taskIndex].updatedAt = new Date().toISOString();
            
            saveTasks();
            renderTasks();
            
            // Remove the modal
            document.body.removeChild(modal);
            document.head.removeChild(style);
            
            // Show success message
            showNotification('Task updated successfully!', 'success');
        }
    });
    
    // Handle cancel button
    const cancelBtn = form.querySelector('.btn-cancel');
    cancelBtn.addEventListener('click', () => {
        document.body.removeChild(modal);
        document.head.removeChild(style);
    });
    
    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            document.body.removeChild(modal);
            document.head.removeChild(style);
        }
    });
}

// Delete a task
function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(task => task.id !== taskId);
        saveTasks();
        renderTasks();
        updateTaskCount();
        
        // Show success message
        showNotification('Task deleted!', 'error');
    }
}

// Clear all completed tasks
function clearCompletedTasks() {
    if (confirm('Are you sure you want to clear all completed tasks?')) {
        tasks = tasks.filter(task => !task.completed);
        saveTasks();
        renderTasks();
        updateTaskCount();
        
        // Show success message
        showNotification('Completed tasks cleared!', 'info');
    }
}

// Update the task count
function updateTaskCount() {
    const pendingTasks = tasks.filter(task => !task.completed).length;
    const totalTasks = tasks.length;
    
    if (totalTasks === 0) {
        taskCount.textContent = 'No tasks';
    } else if (pendingTasks === 0) {
        taskCount.textContent = 'All tasks completed!';
    } else {
        taskCount.textContent = `${pendingTasks} of ${totalTasks} task${totalTasks !== 1 ? 's' : ''} left`;
    }
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Load tasks from localStorage
function loadTasks() {
    const savedTasks = localStorage.getItem('tasks');
    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Add to the body
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// Escape HTML to prevent XSS
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Add notification styles
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    .notification {
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 12px 24px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 1000;
        opacity: 0.95;
        transform: translateY(20px);
        transition: all 0.3s ease;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
    
    .notification.success {
        background-color: var(--success-color);
    }
    
    .notification.error {
        background-color: var(--danger-color);
    }
    
    .notification.info {
        background-color: var(--primary-color);
    }
    
    .notification.fade-out {
        opacity: 0;
        transform: translateY(-20px);
    }
    
    @keyframes slideIn {
        from {
            transform: translateY(20px);
            opacity: 0;
        }
        to {
            transform: translateY(0);
            opacity: 0.95;
        }
    }
    
    .notification {
        animation: slideIn 0.3s ease forwards;
    }
`;
document.head.appendChild(notificationStyles);

// Initialize the app when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', init);
