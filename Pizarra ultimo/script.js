// ====================================================================
// 1. SELECTORES GLOBALES Y DATOS (PERSISTENCIA)
// ====================================================================

// Selectores para Login (asumiendo que LogIn.html usa estos IDs)
const input_email = document.querySelector("#email");
const input_password = document.querySelector("#password");
const error_message = document.querySelector("#error_message");
const submit_button = document.querySelector("#button");
const loginForm = document.querySelector("#loginForm");

// Selectores para Tablero
const boardRow = document.querySelector(".row.g-3"); 
const addColumnBtnWrapper = document.querySelector(".add-column-wrapper"); 
const boardView = document.querySelector(".board-view");
const listView = document.querySelector(".list-view");
const pendingListContainer = document.querySelector("#pending-list-container");
const viewButtons = document.querySelectorAll(".view-btn");

// Selectores para Sidebar
const mediaPilaBtn = document.querySelector("#mediaPilaBtn");
const mediaPilaMenu = document.querySelector("#mediaPilaMenu");

// USUARIO HARDCODEADO
const user = [
    {
        nombre: "Grupo 5",
        apellido: "Fairies",
        correo: "grupo5@gmail.com",
        password: "pizarraTime",
        token: "2312FHSDHFIBG12",
    }
];

// DATOS PERSISTENTES (Cargados desde Local Storage)
let tasks = JSON.parse(localStorage.getItem("kanban_tasks")) || [];
let columnsData = JSON.parse(localStorage.getItem("kanban_columns")) || {};

// DRAG & DROP: Ahora usaremos el ID de la tarea
let draggedTaskId = null; 

// ====================================================================
// 2. PERSISTENCIA Y RENDERIZADO
// ====================================================================

function saveTasks() {
    localStorage.setItem("kanban_tasks", JSON.stringify(tasks));
}

function saveColumns() {
    localStorage.setItem("kanban_columns", JSON.stringify(columnsData));
}

function renderAll() {
    renderKanbanBoard();
    renderPendingList();
}

/**
 * Inicializa SÓLO la columna "To Do List" si no existen datos previos.
 */
function initializeDefaultColumns() {
    if (Object.keys(columnsData).length === 0) {
        columnsData = {
            "To Do List": { title: "To Do List", isPendingList: true }
        };
        saveColumns();
    }
}

function renderKanbanBoard() {
    if (!boardRow) return;

    // 1. Limpiar columnas dinámicas existentes
    document.querySelectorAll(".dynamic-col").forEach(col => col.remove());

    // 2. Re-dibujar columnas dinámicas
    Object.values(columnsData).forEach(colData => {
        const colElement = createColumnElement(colData.title, colData.isPendingList, false);
        // Añadir listeners de Drag/Drop a los contenedores de tareas después de la creación
        const taskContainer = colElement.querySelector('.task-container');
        if (taskContainer) {
            taskContainer.addEventListener('dragover', handleDragOver);
            taskContainer.addEventListener('drop', handleDrop);
        }
    });

    // 3. Dibujar tareas
    tasks.forEach(task => {
        const container = document.querySelector(`.task-container[data-column="${task.column}"]`);
        if (container) {
            container.appendChild(createCardElement(task));
        }
    });
}

/**
 * Renderiza la vista de lista, mostrando solo las tareas de columnas marcadas como Pendientes.
 */
function renderPendingList() {
    if (!pendingListContainer) return;
    pendingListContainer.innerHTML = "";

    const pendingColumns = Object.values(columnsData)
        .filter(c => c.isPendingList)
        .map(c => c.title);

    const pendingTasks = tasks.filter(t => pendingColumns.includes(t.column));

    if (!pendingTasks.length) {
        pendingListContainer.innerHTML = "<p class='text-muted'>No hay tareas en listas marcadas como pendientes.</p>";
        return;
    }

    pendingTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "list-item d-flex justify-content-between align-items-center p-3 mb-2 shadow rounded-3";
        
        const urgencyClass = task.urgency === 'Urgente' ? 'bg-danger' : 'bg-info';
        const urgencyText = task.urgency === 'Urgente' ? 'Urgente' : 'No Urgente';

        item.innerHTML = `
            <div class="list-details">
                <div class="list-title fw-bold">${task.title} <small class="text-muted">(${task.column})</small></div>
                <small>${task.description || ''}</small>
            </div>
            <span class="badge ${urgencyClass}">${urgencyText}</span>
        `;
        pendingListContainer.appendChild(item);
    });
}


// ====================================================================
// 3. LÓGICA DE COLUMNAS
// ====================================================================

function createColumnElement(title, isPending, skipInsert) {
    const col = document.createElement("div");
    col.className = "col-12 col-md-4 dynamic-col"; 
    col.dataset.columnTitle = title;
    
    const pendingText = isPending ? ' (Pendiente)' : '';
    const toggleText = isPending ? 'Quitar de Pendientes' : 'Marcar como Pendiente';

    col.innerHTML = `
        <div class="column shadow rounded-4 p-4" style="width: 260px;">
            <div class="column-header purple d-flex justify-content-between align-items-center rounded-3 px-3 py-2">
                <span class="column-title-text">${title} ${pendingText}</span>
                <div class="dropdown">
                    <button class="btn btn-sm btn-light rounded-circle" data-bs-toggle="dropdown">
                        <i class="bi bi-three-dots"></i>
                    </button>
                    <ul class="dropdown-menu">
                        <li><a class="dropdown-item add-task-btn" href="#" data-column-target="${title}">Añadir Tarea</a></li>
                        <li><a class="dropdown-item edit-column-btn" href="#">Editar Columna</a></li>
                        <li><a class="dropdown-item toggle-pending-btn" href="#" data-column-name="${title}">
                            ${toggleText}
                        </a></li>
                        <li><a class="dropdown-item text-danger delete-column-btn" href="#">Eliminar Columna</a></li>
                    </ul>
                </div>
            </div>
            <div class="task-container" data-column="${title}"></div>
        </div>
    `;

    if (!skipInsert && boardRow && addColumnBtnWrapper) {
        boardRow.insertBefore(col, addColumnBtnWrapper);
    }
    
    return col; 
}


function addColumnHandler() {
    const columnTitle = prompt("Nombre de Columna");
    if (!columnTitle || columnsData[columnTitle]) {
        alert("Nombre inválido o columna ya existente.");
        return;
    }
    
    let pendingInput = prompt("¿Desea agregar esta columna a la Lista de Pendientes? Escriba 'si' o 'no'.").toLowerCase().trim();
    let isPending = pendingInput === 'si';

    columnsData[columnTitle] = { title: columnTitle, isPendingList: isPending };
    saveColumns();

    renderAll(); // Mejor re-renderizar todo para asegurar listeners y DOM correctos
}


// ====================================================================
// 4. LÓGICA DE TARJETAS (CRUD y Urgencia)
// ====================================================================

function createCardElement(task) {
    const card = document.createElement("div");
    card.className = "task-card mb-4 shadow rounded-4 p-3 card-purple position-relative";
    card.dataset.taskId = task.id; 
    card.draggable = true; // Habilita el arrastre

    // Mensajes de Urgencia
    const urgencyClass = task.urgency === 'Urgente' ? 'urgent' : 'not-urgent';
    const urgencyText = task.urgency === 'Urgente' ? 'Urgente' : 'No Urgente';

    card.innerHTML = `
        <button class="btn btn-sm urgency-toggle-btn ${urgencyClass}" 
                style="position: absolute; top: 8px; right: 8px; z-index: 10;"
                data-task-id="${task.id}">
            ${urgencyText}
        </button>

        <div class="card-title fw-bold mb-1">${task.title}</div>
        
        <div class="card-sub mb-2">${task.description || "" }</div>
        
        <div class="date-box d-flex justify-content-between mb-3">
            <small class="d-flex align-items-center date-text">
                <i class="bi bi-calendar3 me-1"></i> ${task.dateStart || ""}
            </small>
            <small class="d-flex align-items-center date-text">
                <i class="bi bi-calendar3 me-1"></i> ${task.dateEnd || ""}
            </small>
        </div>
        
        <div class="task-actions d-flex justify-content-end gap-2" style="margin-top: 5px;">
            <i class="bi bi-pencil-square edit-btn" style="cursor:pointer;" title="Editar"></i>
            <i class="bi bi-trash-fill delete-btn text-danger" style="cursor:pointer;" title="Eliminar"></i>
        </div>
    `;
    
    activateCardButtons(card);
    activateDragDrop(card); // CLAVE: Añadir listeners de Drag and Drop
    return card;
}

function addTaskHandler(columnTitle) {
    const title = prompt("Título de Tarea");
    if (!title) return;

    const description = prompt("Descripción de Tarea");
    const dateStart = prompt("Fecha de Inicio");
    const dateEnd = prompt("Fecha de Finalización");
    
    let urgencyInput = prompt("¿Es esta tarea URGENTE? Escriba 'si' o 'no'.").toLowerCase().trim();
    let urgency = urgencyInput === 'si' ? 'Urgente' : 'No Urgente';


    const newTask = {
        id: Date.now(),
        title: title,
        description: description,
        dateStart: dateStart,
        dateEnd: dateEnd,
        urgency: urgency,
        column: columnTitle 
    };

    tasks.push(newTask);
    saveTasks();
    renderAll(); 
}

function activateCardButtons(card) {
    const taskId = parseInt(card.dataset.taskId);
    
    // Para eliminar la tarea
    card.querySelector(".delete-btn").addEventListener("click", () => {
        if (confirm("¿Eliminar esta tarea?")) {
            tasks = tasks.filter(t => t.id !== taskId);
            saveTasks();
            renderAll();
        }
    });

    // Para editar la tarea
    card.querySelector(".edit-btn").addEventListener("click", () => {
        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;
        const task = tasks[taskIndex];

        const newTitle = prompt("Nuevo título:", task.title);
        if (!newTitle) return;

        const newDesc = prompt("Nueva descripción:", task.description);
        const newStart = prompt("Nueva fecha de inicio:", task.dateStart);
        const newEnd = prompt("Nueva fecha de fin:", task.dateEnd);
        
        const currentUrgency = task.urgency;
        const urgencyChoice = prompt(`La urgencia actual es: ${currentUrgency}. ¿Desea cambiarla? Escriba 'si' o 'no'.`).toLowerCase().trim();
        
        let newUrgency = currentUrgency;
        if (urgencyChoice === 'si') {
            newUrgency = currentUrgency === 'Urgente' ? 'No Urgente' : 'Urgente';
        }

        // Actualizar datos en el array
        tasks[taskIndex].title = newTitle;
        tasks[taskIndex].description = newDesc || "";
        tasks[taskIndex].dateStart = newStart || "";
        tasks[taskIndex].dateEnd = newEnd || "";
        tasks[taskIndex].urgency = newUrgency;
        
        saveTasks();
        renderAll();
    });
}


// ====================================================================
// 6. LÓGICA DE DRAG & DROP
// ====================================================================

function activateDragDrop(card) {
    // 1. Cuando se empieza a arrastrar
    card.addEventListener("dragstart", (e) => {
        draggedTaskId = e.target.dataset.taskId;
        // Transfiere el ID de la tarea
        e.dataTransfer.setData("text/plain", draggedTaskId); 
        // Ocultar la tarjeta original mientras se arrastra
        setTimeout(() => e.target.classList.add('dragging'), 0);
    });
    
    // 2. Cuando se termina de arrastrar
    card.addEventListener("dragend", (e) => {
        e.target.classList.remove('dragging');
        draggedTaskId = null;
    });
}

function handleDragOver(e) {
    // Permite que se pueda soltar un elemento en esta zona
    e.preventDefault();
}

function handleDrop(e) {
    e.preventDefault();
    
    // El elemento donde se soltó (el task-container de la nueva columna)
    const targetContainer = e.currentTarget;
    const targetColumnTitle = targetContainer.dataset.column; 

    if (!draggedTaskId) return;
    
    const draggedId = parseInt(draggedTaskId);

    // 1. Actualizar el modelo de datos (tasks array)
    const taskIndex = tasks.findIndex(t => t.id === draggedId);
    if (taskIndex !== -1) {
        // Mover la tarea a la nueva columna
        tasks[taskIndex].column = targetColumnTitle;
        saveTasks();
    }

    // 2. Actualizar el DOM: Se llama a renderAll para recrear el tablero correctamente
    renderAll();
}


// ====================================================================
// 7. MANEJO DE EVENTOS (Delegación y Vistas)
// ====================================================================

// Login Handler 
// (Se mantiene la lógica de login fuera del DOMContentLoaded para que sea global)
if (submit_button) {
    submit_button.addEventListener("click", (event) => {
        event.preventDefault();

        const email = input_email.value;
        const password = input_password.value;
        const userFound = user.find(u => u.correo === email && u.password === password);

        if (userFound) {
            localStorage.setItem("grupo_5_user", userFound.token);
            window.location.href = "tableros.html";
        } else {
            if (error_message) {
                error_message.textContent = "Usuario o contraseña incorrectos";
                setTimeout(() => error_message.textContent = "", 3000);
            }
        }
    });
}

// Eventos que se ejecutan al cargar la página (Logout, Inicialización de Tablero)
window.addEventListener("DOMContentLoaded", () => {
    
    // Logout Handler
    const logoutBtn = document.querySelector("#logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            if(confirm("Seguro que quieres salir?")){
                localStorage.removeItem("grupo_5_user");
                window.location.href = "LogIn.html"; // Redirigir al login
            }
        });
    }

    // Inicialización del Tablero y Renderizado (solo si estamos en tableros.html)
    if (boardRow) {
        initializeDefaultColumns();
        renderAll();
    }
    
    // Toggle de Menú Media Pila
    if (mediaPilaBtn && mediaPilaMenu) {
        mediaPilaBtn.addEventListener("click", () => {
            mediaPilaBtn.classList.toggle("open");
            mediaPilaMenu.style.display = mediaPilaMenu.style.display === 'none' ? 'block' : 'none';
        });
    }

    // Lógica para cambiar entre vistas Tablero/Lista
    viewButtons.forEach(btn => {
        btn.addEventListener("click", e => {
            const view = e.currentTarget.dataset.view;

            boardView.style.display = view === "board" ? "block" : "none";
            listView.style.display = view === "list" ? "block" : "none";

            viewButtons.forEach(b => b.classList.remove("active"));
            e.currentTarget.classList.add("active");

            // Recargar datos en la vista seleccionada
            if (view === "list") renderPendingList();
            // No es necesario recargar el tablero aquí, ya se hace en renderAll()
        });
    });
    
    // Asegurar que la vista inicial sea el Tablero y que esté activo
    if (boardView && listView) {
        const defaultBoardBtn = document.querySelector('.sidebar-btn[data-view="board"]');
        boardView.style.display = 'block';
        listView.style.display = 'none';
        if (defaultBoardBtn) {
            viewButtons.forEach(btn => btn.classList.remove('active'));
            defaultBoardBtn.classList.add('active');
        }
    }
});


// Delegación de Eventos (Botones dinámicos y Toggle Urgencia)
document.addEventListener("click", (e) => {
    
    // 1. Añadir Tarea (desde el dropdown)
    const addTaskBtn = e.target.closest(".add-task-btn");
    if (addTaskBtn) {
        e.preventDefault();
        const columnTitle = addTaskBtn.getAttribute('data-column-target');
        addTaskHandler(columnTitle);
        return;
    }
    
    // 2. Añadir Columna (desde el botón principal)
    const addColumnMainBtn = e.target.closest(".add-column-btn");
    if (addColumnMainBtn) {
        addColumnHandler();
        return;
    }
    
    // 3. Toggle Urgencia
    const toggleUrgencyBtn = e.target.closest(".urgency-toggle-btn");
    if (toggleUrgencyBtn) {
        e.preventDefault();
        const taskId = parseInt(toggleUrgencyBtn.getAttribute('data-task-id'));
        const taskIndex = tasks.findIndex(t => t.id === taskId);

        if (taskIndex !== -1) {
            let currentUrgency = tasks[taskIndex].urgency;
            tasks[taskIndex].urgency = currentUrgency === 'Urgente' ? 'No Urgente' : 'Urgente';
            
            saveTasks();
            renderAll();
        }
        return;
    }
    
    // 4. Toggle Columna Pendiente
    const togglePendingBtn = e.target.closest(".toggle-pending-btn");
    if (togglePendingBtn) {
        e.preventDefault();
        const columnTitle = togglePendingBtn.getAttribute('data-column-name');
        
        if (columnsData[columnTitle]) {
            const currentStatus = columnsData[columnTitle].isPendingList;
            columnsData[columnTitle].isPendingList = !currentStatus;
            saveColumns();
            renderAll();
        }
        return;
    }

    // 5. Eliminar Columna
    const deleteColBtn = e.target.closest(".delete-column-btn");
    if (deleteColBtn) {
        e.preventDefault();
        const columnWrapper = deleteColBtn.closest('.col-md-4.dynamic-col');
        const columnTitle = columnWrapper.dataset.columnTitle;

        if(confirm(`¿Estás seguro de que quieres eliminar la columna "${columnTitle}"? Esto eliminará TODAS sus tareas.`)){
            tasks = tasks.filter(t => t.column !== columnTitle);
            delete columnsData[columnTitle];
            saveTasks();
            saveColumns();
            renderAll(); // Re-renderizar todo para actualizar el DOM
        }
        return;
    }
    
    // 6. Editar Columna
    const editColBtn = e.target.closest(".edit-column-btn");
    if (editColBtn) {
        e.preventDefault();
        const columnWrapper = editColBtn.closest('.col-md-4.dynamic-col');
        const oldTitle = columnWrapper.dataset.columnTitle;
        
        const newTitle = prompt("Nuevo nombre para la columna:", oldTitle);
            
        if (newTitle && newTitle !== oldTitle && !columnsData[newTitle]) {
            // 1. Actualizar el nombre de la columna en todas las tareas
            tasks.forEach(t => {
                if (t.column === oldTitle) {
                    t.column = newTitle;
                }
            });

            // 2. Actualizar el objeto columnsData
            columnsData[newTitle] = { ...columnsData[oldTitle], title: newTitle };
            delete columnsData[oldTitle];
                
            saveTasks();
            saveColumns();
            renderAll();
        } else if (newTitle && newTitle !== oldTitle) {
            alert("Ya existe una columna con ese nombre o el nombre no es válido.");
        }
        return;
    }
});


function handleDrop(e) {
    e.preventDefault();
    
    // Obtiene la columna de destino
    const targetContainer = e.currentTarget;
    const targetColumnTitle = targetContainer.dataset.column; 

    if (!draggedTaskId) return;
    
    const draggedId = parseInt(draggedTaskId);

    // 1. Actualizar el modelo de datos (tasks array)
    const taskIndex = tasks.findIndex(t => t.id === draggedId);
    if (taskIndex !== -1) {
        // Mover la tarea a la nueva columna
        tasks[taskIndex].column = targetColumnTitle; // <-- CLAVE: Cambia la columna de la tarea
        saveTasks();
    }

    // 2. Actualizar el DOM:
    renderAll(); // <-- Redibuja todo el tablero para reflejar el cambio
}