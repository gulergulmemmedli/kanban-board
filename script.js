const STORAGE_KEY = "kanban-tasks";

const monthNames = [
  "Yan", "Fev", "Mar", "Apr", "May", "İyun",
  "İyul", "Avq", "Sen", "Okt", "Noy", "Dek"
];

const columns = ["pending", "progress", "done"];

const priorityLabels = {
  low: "Aşağı",
  medium: "Orta",
  high: "Yüksək"
};

let tasks = loadTasks();
let editingId = null;

const searchInput = document.getElementById("searchInput");
const priorityFilter = document.getElementById("priorityFilter");
const overlay = document.getElementById("overlay");
const taskForm = document.getElementById("taskForm");
const titleInput = document.getElementById("titleInput");
const descInput = document.getElementById("descInput");
const priorityInput = document.getElementById("priorityInput");
const titleError = document.getElementById("titleError");
const modalTitle = document.getElementById("modalTitle");

function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function formatDate(timestamp) {
  const d = new Date(timestamp);
  return `${monthNames[d.getMonth()]} ${d.getDate()}`;
}

function isDuplicateTitle(title, excludeId) {
  const normalized = title.trim().toLowerCase();
  return tasks.some(
    (t) => t.id !== excludeId && t.title.trim().toLowerCase() === normalized
  );
}

function createTaskCard(task) {
  const card = document.createElement("div");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.id = task.id;

  const badge = document.createElement("span");
  badge.className = `task-card__badge badge--${task.priority}`;
  badge.textContent = priorityLabels[task.priority].toUpperCase();

  const title = document.createElement("h3");
  title.className = "task-card__title";
  title.textContent = task.title;

  card.appendChild(badge);
  card.appendChild(title);

  if (task.description) {
    const desc = document.createElement("p");
    desc.className = "task-card__desc";
    desc.textContent = task.description;
    card.appendChild(desc);
  }

  const footer = document.createElement("div");
  footer.className = "task-card__footer";

  const date = document.createElement("span");
  date.className = "task-card__date";
  date.textContent = `🕒 ${formatDate(task.createdAt)}`;

  const actions = document.createElement("div");
  actions.className = "task-card__actions";

  const editBtn = document.createElement("button");
  editBtn.className = "icon-btn";
  editBtn.type = "button";
  editBtn.textContent = "✏️";
  editBtn.addEventListener("click", () => openModal("edit", task));

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "icon-btn icon-btn--danger";
  deleteBtn.type = "button";
  deleteBtn.textContent = "🗑️";
  deleteBtn.addEventListener("click", () => handleDelete(task.id));

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  footer.appendChild(date);
  footer.appendChild(actions);
  card.appendChild(footer);

  card.addEventListener("dragstart", () => {
    card.classList.add("dragging");
    dragState.taskId = task.id;
  });

  card.addEventListener("dragend", () => {
    card.classList.remove("dragging");
    dragState.taskId = null;
  });

  return card;
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  const priority = priorityFilter.value;

  const visible = tasks.filter((t) => {
    const matchesQuery = !query || t.title.toLowerCase().includes(query);
    const matchesPriority = priority === "all" || t.priority === priority;
    return matchesQuery && matchesPriority;
  });

  columns.forEach((status) => {
    const list = document.getElementById(`list-${status}`);
    const count = document.getElementById(`count-${status}`);
    list.innerHTML = "";

    const columnTasks = visible.filter((t) => t.status === status);
    count.textContent = columnTasks.length;

    if (columnTasks.length === 0) {
      const empty = document.createElement("div");
      empty.className = "task-list__empty";
      empty.textContent = "Burada tapşırıq yoxdur";
      list.appendChild(empty);
      return;
    }

    columnTasks.forEach((task) => list.appendChild(createTaskCard(task)));
  });
}

function openModal(mode, task) {
  editingId = mode === "edit" ? task.id : null;
  modalTitle.textContent = mode === "edit" ? "Tapşırığı Redaktə Et" : "Yeni Tapşırıq";
  titleInput.value = mode === "edit" ? task.title : "";
  descInput.value = mode === "edit" ? task.description : "";
  priorityInput.value = mode === "edit" ? task.priority : "low";
  titleError.textContent = "";
  overlay.classList.add("open");
  titleInput.focus();
}

function closeModal() {
  overlay.classList.remove("open");
  taskForm.reset();
  editingId = null;
}

function handleSubmit(e) {
  e.preventDefault();
  const title = titleInput.value.trim();

  if (!title) {
    titleError.textContent = "Başlıq boş ola bilməz.";
    return;
  }

  if (isDuplicateTitle(title, editingId)) {
    titleError.textContent = "Bu başlıqla tapşırıq artıq mövcuddur.";
    return;
  }

  if (editingId) {
    const task = tasks.find((t) => t.id === editingId);
    task.title = title;
    task.description = descInput.value.trim();
    task.priority = priorityInput.value;
  } else {
    tasks.push({
      id: crypto.randomUUID(),
      title,
      description: descInput.value.trim(),
      priority: priorityInput.value,
      status: "pending",
      createdAt: Date.now()
    });
  }

  saveTasks();
  render();
  closeModal();
}

function handleDelete(id) {
  const confirmed = confirm("Bu tapşırığı silmək istədiyinizdən əminsiniz?");
  if (!confirmed) return;
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

const dragState = { taskId: null };

function setupDropZones() {
  columns.forEach((status) => {
    const list = document.getElementById(`list-${status}`);

    list.addEventListener("dragover", (e) => {
      e.preventDefault();
      list.classList.add("drag-over");
    });

    list.addEventListener("dragleave", () => {
      list.classList.remove("drag-over");
    });

    list.addEventListener("drop", (e) => {
      e.preventDefault();
      list.classList.remove("drag-over");
      const id = dragState.taskId;
      if (!id) return;
      const task = tasks.find((t) => t.id === id);
      if (task && task.status !== status) {
        task.status = status;
        saveTasks();
        render();
      }
    });
  });
}

document.getElementById("openModalBtn").addEventListener("click", () => openModal("create"));
document.getElementById("cancelBtn").addEventListener("click", closeModal);
overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closeModal();
});
taskForm.addEventListener("submit", handleSubmit);
searchInput.addEventListener("input", render);
priorityFilter.addEventListener("change", render);

setupDropZones();
render();