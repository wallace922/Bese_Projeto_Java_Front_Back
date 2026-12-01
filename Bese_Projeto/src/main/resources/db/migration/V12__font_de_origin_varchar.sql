-- ============================================================
-- V12: Fonte de Origem (empenho.font_de_origin) passa de BIGINT
-- para VARCHAR(11) — passa a aceitar texto (ex.: "100.01"),
-- sem valor mínimo e com no máximo 11 caracteres.
--
-- O MySQL converte os valores BIGINT existentes para texto
-- automaticamente no MODIFY (123 -> '123'), sem perda.
-- ============================================================

ALTER TABLE `empenho` MODIFY COLUMN `font_de_origin` VARCHAR(11) NULL;
