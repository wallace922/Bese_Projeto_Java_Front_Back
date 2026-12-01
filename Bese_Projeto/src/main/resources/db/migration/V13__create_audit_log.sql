-- ============================================================
-- V13: Log de auditoria (audit_log).
--
-- Um registro por criação/atualização/exclusão de item, gravado
-- pela aplicação (service/AuditLogService) dentro da mesma transação
-- da operação. Sempre guarda user_id + user_name do usuário
-- autenticado (sem FK para `user`: não trava DELETE de usuário).
--
-- created_at é DATETIME(6): o Connector/J reporta DATETIME e
-- TIMESTAMP com o mesmo código JDBC, então o ddl-auto=validate
-- segue passando com o mapeamento LocalDateTime do Hibernate 6.
-- ============================================================

CREATE TABLE audit_log (
    id BIGINT NOT NULL AUTO_INCREMENT,
    action VARCHAR(20) NOT NULL,
    entity VARCHAR(50) NOT NULL,
    entity_id BIGINT NULL,
    description VARCHAR(1000) NULL,
    user_id BIGINT NULL,
    user_name VARCHAR(100) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX idx_audit_log_created_at ON audit_log (created_at);
CREATE INDEX idx_audit_log_entity ON audit_log (entity, entity_id);
