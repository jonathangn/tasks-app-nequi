// Identificador único de entidades.
export type Id = string;

// Estructura de una categoría.
export interface Category {
  id: Id;
  name: string;
  color: string;
  createdAt: Date;
}

// Estructura de una tarea.
export interface Task {
  id: Id;
  title: string;
  done: boolean;
  categoryId: Id | null; // null = "Sin categoría"
  createdAt: Date;
  updatedAt: Date;
}

// Filtro de tareas por categoría.
export type CategoryFilter = 'all' | 'none' | Id;

// Colores disponibles para las categorías.
export const CATEGORY_COLORS = [
  '#DA0081', // eugenia
  '#931CD9', // ultraviolet
  '#25569A', // blue-bussines
  '#0464C9', // delfina-tarjeta
  '#027A48', // success700
  '#C23A0D', // naranja
  '#4D336D', // medianoche
  '#26A2AC', // cadet-blue
] as const;

// Generación de ID único para una entidad.
export function newId(): Id {
  return crypto.randomUUID();
}
