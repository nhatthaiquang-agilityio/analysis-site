const STORAGE_KEYS = {
  tasks: "daymark.tasks.v1",
  notes: "daymark.notes.v1",
};

const starterTasks = [
  { id: "task-1", title: "Review the project proposal", category: "Work", due: "10:00 AM", done: false, day: "today" },
  { id: "task-2", title: "Pick up a few things for dinner", category: "Personal", due: "12:30 PM", done: false, day: "today" },
  { id: "task-3", title: "Take a proper lunch break", category: "Wellbeing", due: "1:00 PM", done: false, day: "today" },
  { id: "task-4", title: "Send the updated timeline to Maya", category: "Work", due: "3:00 PM", done: false, day: "today" },
  { id: "task-5", title: "Water the plants", category: "Personal", due: "Tomorrow", done: false, day: "upcoming" },
  { id: "task-6", title: "Book a dentist appointment", category: "Personal", due: "Friday", done: false, day: "upcoming" },
];

const starterNotes = [
  { id: "note-1", title: "Weekend ideas", body: "That little bookstore on Hawthorne, then a slow coffee somewhere sunny.", time: "Yesterday" },
  { id: "note-2", title: "A thought to keep", body: "Make the useful thing easy, and the distracting thing a little harder.", time: "Monday" },
  { id: "note-3", title: "Gift list", body: "A good cookbook, the ceramic mug from the market, wildflowers.", time: "Jun 12" },
];

function readStored(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    if (!value) return fallback;
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch (error) {
    console.error(`Unable to read ${key} from local storage.`, error);
    return fallback;
  }
}

let tasks = readStored(STORAGE_KEYS.tasks, starterTasks);
let notes = readStored(STORAGE_KEYS.notes, starterNotes);
let currentView = "today";
let showCompleted = false;
let toastTimer;

const elements = {
  taskList: document.querySelector("#task-list"),
  completedToggle: document.querySelector("#completed-toggle"),
  completedLabel: document.querySelector("#completed-label"),
  completedCount: document.querySelector("#completed-count"),
  taskCount: document.querySelector("#task-count"),
  tasksEmpty: document.querySelector("#tasks-empty"),
  notesList: document.querySelector("#notes-list"),
  notesEmpty: document.querySelector("#notes-empty"),
  taskForm: document.querySelector("#task-form"),
  taskInput: document.querySelector("#task-input"),
  noteForm: document.querySelector("#note-form"),
  noteTitle: document.querySelector("#note-title"),
  noteBody: document.querySelector("#note-body"),
  searchInput: document.querySelector("#search-input"),
  toast: document.querySelector("#toast"),
};

function saveState() {
  localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function setDate() {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  document.querySelector("#page-title").innerHTML = `${greeting}, Nhat <span class="wave" aria-hidden="true">✳</span>`;
  document.querySelector("#date-label").textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  }).format(now).toUpperCase();
}

function categoryClass(category) {
  return `tag-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function filteredTasks(list, search) {
  return list.filter((task) => {
    const viewMatches = currentView === "all"
      || currentView === "completed"
      || (currentView === "upcoming" ? task.day === "upcoming" : task.day === "today");
    const searchMatches = !search || `${task.title} ${task.category}`.toLowerCase().includes(search);
    return viewMatches && searchMatches;
  });
}

function renderTask(task) {
  const dueClass = task.due === "Tomorrow" || task.due === "Friday" ? " is-soon" : "";
  return `<div class="task-row${task.done ? " is-done" : ""}" data-task-id="${escapeHTML(task.id)}">
    <button class="task-check" type="button" data-action="toggle" aria-label="${task.done ? "Mark incomplete" : "Mark complete"}: ${escapeHTML(task.title)}">
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2.2 6.1 2.3 2.2 5.2-5"/></svg>
    </button>
    <div class="task-copy">
      <span class="task-title">${escapeHTML(task.title)}</span>
      <div class="task-meta"><span class="task-tag ${categoryClass(task.category)}">${escapeHTML(task.category)}</span><span class="task-due${dueClass}">${escapeHTML(task.due)}</span></div>
    </div>
    <button class="delete-task" type="button" data-action="delete" aria-label="Delete task: ${escapeHTML(task.title)}">×</button>
  </div>`;
}

function renderTasks() {
  const search = elements.searchInput.value.trim().toLowerCase();
  const visibleTasks = filteredTasks(tasks.filter((task) => !task.done), search);
  const completedTasks = filteredTasks(tasks.filter((task) => task.done), search);
  const list = currentView === "completed" ? completedTasks : visibleTasks;
  elements.taskList.innerHTML = list.map(renderTask).join("");
  elements.taskCount.textContent = String(list.length);
  elements.tasksEmpty.hidden = list.length > 0;
  elements.completedToggle.hidden = currentView === "completed";
  elements.completedCount.textContent = String(completedTasks.length);
  elements.completedLabel.textContent = showCompleted ? "Hide completed" : "Show completed";
  document.querySelector("#completed-toggle .completed-chevron").textContent = showCompleted ? "⌃" : "⌄";
  const completedList = document.querySelector("#completed-list");
  if (completedList) completedList.remove();
  if (showCompleted && completedTasks.length && currentView !== "completed") {
    const completedContainer = document.createElement("div");
    completedContainer.id = "completed-list";
    completedContainer.className = "completed-list";
    completedContainer.innerHTML = completedTasks.map(renderTask).join("");
    elements.taskList.after(completedContainer);
  }
  updateOverview();
}

function renderNotes() {
  const search = elements.searchInput.value.trim().toLowerCase();
  const filteredNotes = notes.filter((note) => !search || `${note.title} ${note.body}`.toLowerCase().includes(search));
  const visibleNotes = currentView === "notes" ? filteredNotes : filteredNotes.slice(0, 3);
  elements.notesList.innerHTML = visibleNotes.map((note) => `<article class="note-card" data-note-id="${escapeHTML(note.id)}">
    <button class="delete-note" type="button" data-action="delete-note" aria-label="Delete note: ${escapeHTML(note.title)}">×</button>
    <h3>${escapeHTML(note.title)}</h3><p>${escapeHTML(note.body)}</p><span class="note-time">${escapeHTML(note.time)}</span>
  </article>`).join("");
  elements.notesEmpty.hidden = filteredNotes.length > 0;
  document.querySelector("#notes-count").textContent = String(notes.length);
  document.querySelector("#view-notes-button")?.remove();
  document.querySelector(".view-notes-button").hidden = currentView === "notes";
}

function updateOverview() {
  const todayTasks = tasks.filter((task) => task.day === "today");
  const done = todayTasks.filter((task) => task.done).length;
  const total = todayTasks.length;
  const percentage = total ? Math.round((done / total) * 100) : 0;
  document.querySelector("#today-count").textContent = String(todayTasks.filter((task) => !task.done).length);
  document.querySelector("#focus-complete").textContent = String(done);
  document.querySelector("#focus-total").textContent = String(total);
  document.querySelector("#focus-percent").textContent = `${percentage}%`;
  document.querySelector("#focus-progress").style.width = `${percentage}%`;
  document.querySelector("#focus-message").textContent = percentage === 100 && total
    ? "Beautifully done. Take a breath."
    : done ? "A lovely bit of momentum" : "You're just getting started";
}

function render() {
  const titles = {
    today: ["Today's tasks", "A few things on your mind", "Today", "A fresh day is a fresh start. Let's make it count."],
    upcoming: ["Coming up", "A little look ahead", "Upcoming", "Make space for what's around the corner."],
    all: ["All tasks", "Everything on your list", "All tasks", "One step at a time. You've got this."],
    completed: ["Completed tasks", "Look at all you've done", "Completed", "Progress is worth pausing to notice."],
    notes: ["Your notes", "Little thoughts, saved here", "My notes", "A quiet place to keep your thoughts."],
  };
  const [heading, subtitle, breadcrumb, welcome] = titles[currentView];
  document.querySelector("#tasks-heading").textContent = heading;
  document.querySelector("#tasks-subtitle").textContent = subtitle;
  document.querySelector("#breadcrumb-view").textContent = breadcrumb;
  document.querySelector("#page-subtitle").textContent = welcome;
  document.querySelector(".content-grid").classList.toggle("notes-view", currentView === "notes");
  document.querySelectorAll(".nav-item[data-view]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === currentView);
  });
  document.querySelector("#task-form").hidden = currentView === "completed" || currentView === "notes";
  document.querySelector("#sort-button").hidden = currentView === "notes";
  renderTasks();
  renderNotes();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove("is-visible"), 2300);
}

document.querySelectorAll(".nav-item[data-view], .view-notes-button").forEach((button) => {
  button.addEventListener("click", () => {
    currentView = button.dataset.view;
    showCompleted = false;
    render();
  });
});

elements.taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = elements.taskInput.value.trim();
  if (!title) {
    elements.taskInput.focus();
    return;
  }
  tasks.unshift({
    id: `task-${Date.now()}`,
    title,
    category: "Personal",
    due: "Today",
    done: false,
    day: currentView === "upcoming" ? "upcoming" : "today",
  });
  saveState();
  elements.taskInput.value = "";
  render();
  showToast("Task added to your list");
});

document.querySelector("#focus-button").addEventListener("click", () => {
  currentView = "today";
  render();
  elements.taskInput.focus();
  document.querySelector("#task-form").scrollIntoView({ behavior: "smooth", block: "center" });
});

document.querySelector(".tasks-panel").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const taskRow = button.closest("[data-task-id]");
  const task = tasks.find((item) => item.id === taskRow.dataset.taskId);
  if (!task) return;
  if (button.dataset.action === "toggle") task.done = !task.done;
  if (button.dataset.action === "delete") tasks = tasks.filter((item) => item.id !== task.id);
  saveState();
  render();
});

elements.completedToggle.addEventListener("click", () => {
  showCompleted = !showCompleted;
  renderTasks();
});

document.querySelector("#add-note-button").addEventListener("click", () => {
  elements.noteForm.hidden = !elements.noteForm.hidden;
  if (!elements.noteForm.hidden) elements.noteTitle.focus();
});

document.querySelector("#cancel-note").addEventListener("click", () => {
  elements.noteForm.reset();
  elements.noteForm.hidden = true;
});

elements.noteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = elements.noteTitle.value.trim();
  const body = elements.noteBody.value.trim();
  if (!title || !body) return;
  notes.unshift({ id: `note-${Date.now()}`, title, body, time: "Just now" });
  saveState();
  elements.noteForm.reset();
  elements.noteForm.hidden = true;
  renderNotes();
  showToast("Note saved");
});

document.querySelector(".notes-panel").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action='delete-note']");
  if (!button) return;
  const noteId = button.closest("[data-note-id]").dataset.noteId;
  notes = notes.filter((note) => note.id !== noteId);
  saveState();
  renderNotes();
  showToast("Note deleted");
});

elements.searchInput.addEventListener("input", () => {
  renderTasks();
  renderNotes();
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    elements.searchInput.focus();
  }
  if (event.key === "Escape" && document.activeElement === elements.searchInput) {
    elements.searchInput.value = "";
    elements.searchInput.blur();
    renderTasks();
    renderNotes();
  }
});

setDate();
render();
