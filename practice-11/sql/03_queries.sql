-- Q1: все задачи с названием категории, сортировка по id
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON t.category_id = c.id
ORDER BY t.id;

-- Q2: незавершённые задачи высокого приоритета в категории 2
SELECT t.id, t.title, t.completed, t.priority, t.category_id
FROM public.tasks t
WHERE t.completed = false AND t.priority = 'high' AND t.category_id = 2
ORDER BY t.id;

-- Q3: поиск ПРОВЕР без учёта регистра
SELECT t.id, t.title, t.completed, t.priority, t.category_id
FROM public.tasks t
WHERE t.title ILIKE '%ПРОВЕР%'
ORDER BY t.id;

-- Q4: число задач в каждой категории, включая пустые
SELECT c.id AS category_id, c.name AS category_name, count(t.id) AS task_count
FROM public.categories c
LEFT JOIN public.tasks t ON c.id = t.category_id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5: число выполненных и невыполненных задач по категориям
SELECT c.id AS category_id, c.name AS category_name,
       count(t.id) FILTER (WHERE t.completed = true) AS completed_count,
       count(t.id) FILTER (WHERE t.completed = false) AS active_count
FROM public.categories c
LEFT JOIN public.tasks t ON c.id = t.category_id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6: категории с 4 и более задачами
SELECT c.id AS category_id, c.name AS category_name, count(t.id) AS task_count
FROM public.categories c
JOIN public.tasks t ON c.id = t.category_id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7: задача id 4 с именами полей API
SELECT t.id, t.title, t.completed, t.priority, t.category_id AS "categoryId"
FROM public.tasks t
WHERE t.id = 4;