import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from "../hooks/useTasks";
import { useLogout } from "../hooks/useAuth";

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [newTitle, setNewTitle] = useState("");

  const { data: tasks = [], isLoading } = useTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const logout = useLogout();

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (newTitle.trim()) {
      createTask.mutate(
        { title: newTitle.trim() },
        { onSuccess: () => setNewTitle("") },
      );
    }
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Welcome, {user?.name}</h1>
        <button
          onClick={() =>
            logout.mutate(undefined, { onSuccess: () => navigate("/login") })
          }
          disabled={logout.isPending}
          className="btn-logout"
        >
          {logout.isPending ? "Logging out..." : "Logout"}
        </button>
      </header>

      <form className="add-task-form" onSubmit={handleAddTask}>
        <input
          type="text"
          placeholder="Add a new task..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <button type="submit" disabled={createTask.isPending}>
          {createTask.isPending ? "Adding..." : "Add"}
        </button>
      </form>

      {isLoading ? (
        <p>Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <p className="empty-state">No tasks yet. Add one above!</p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li
              key={task.id}
              className={`task-item ${task.completed ? "completed" : ""}`}
            >
              <label>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() =>
                    updateTask.mutate({
                      id: task.id,
                      completed: !task.completed,
                    })
                  }
                />
                <span>{task.title}</span>
              </label>
              <button
                className="btn-delete"
                onClick={() => deleteTask.mutate(task.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
