-- 项目类型从中文标签迁移为字典 novel_types 的 value
-- 用法：psql "$DATABASE_URL" -f scripts/migrate-project-type-to-dict-value.sql
-- 幂等：仅处理仍为中文的行，重复执行无副作用

-- 1. 备份原值（已存在则跳过）
CREATE TABLE IF NOT EXISTS projects_type_backup AS
SELECT id, type, now() AS backed_up_at FROM projects;

-- 2. 迁移：label -> value，只动还能匹配到字典的中文值
UPDATE projects p
SET type = d.value,
    updated_at = now()
FROM dict_items d
WHERE d.category_code = 'novel_types'
  AND d.label = p.type
  AND p.type ~ '[一-龥]';

-- 3. 校验：仍无法匹配字典的行（迁移前为中文，或值已下线）
SELECT p.id, p.name, p.type
FROM projects p
WHERE NOT EXISTS (
  SELECT 1 FROM dict_items d
  WHERE d.category_code = 'novel_types' AND d.value = p.type
);
