-- Вариант 6: невыполненные задачи категории «Проект», кроме низкого приоритета
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON t.category_id = c.id
WHERE c.name = 'Проект' AND t.completed = false AND t.priority <> 'low'
ORDER BY t.id;