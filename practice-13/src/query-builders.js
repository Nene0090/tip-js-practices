export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null && filters.completed !== undefined) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }

  if (filters.priority !== null && filters.priority !== undefined) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }

  if (filters.categoryId !== null && filters.categoryId !== undefined) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }

  if (filters.q) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  let text = `SELECT ${taskColumns} FROM public.tasks`;
  if (conditions.length > 0) {
    text += ` WHERE ${conditions.join(' AND ')}`;
  }
  text += ' ORDER BY id';

  return { text, values };
}

export function buildUpdateTaskQuery(id, changes) {
  const setClauses = [];
  const values = [];

  if (Object.hasOwn(changes, 'title')) {
    values.push(changes.title);
    setClauses.push(`title = $${values.length}`);
  }
  if (Object.hasOwn(changes, 'completed')) {
    values.push(changes.completed);
    setClauses.push(`completed = $${values.length}`);
  }
  if (Object.hasOwn(changes, 'priority')) {
    values.push(changes.priority);
    setClauses.push(`priority = $${values.length}`);
  }
  if (Object.hasOwn(changes, 'categoryId')) {
    values.push(changes.categoryId);
    setClauses.push(`category_id = $${values.length}`);
  }

  values.push(id);
  const text = `
    UPDATE public.tasks
    SET ${setClauses.join(', ')}
    WHERE id = $${values.length}
    RETURNING ${taskColumns}`;

  return { text, values };
}
