// Estructura de una tarea.
export interface Task {
  id: string;
  title: string;
  done: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Generación de ID único para una tarea.
export function newId(): string {
  return crypto.randomUUID();
}
