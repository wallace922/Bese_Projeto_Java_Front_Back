package com.bese.tesouraria.entity;

import com.bese.tesouraria.enun.AuditAction;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Entrada do log de auditoria.
 *
 * <p>Um registro por operação de criação, atualização ou exclusão de item
 * (Empenho, Empresa, Planejamento Financeiro, Nota de Pagamento, Vínculo,
 * Regra de Imposto, Usuário). Guarda SEMPRE o id e o nome do usuário
 * autenticado que executou a ação ({@code user_id}/{@code user_name}) —
 * sem FK para {@code user}, para não travar a exclusão de usuários.
 *
 * <p>Imutável após a escrita: nenhuma regra de negócio altera ou apaga logs.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "audit_log")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "action", nullable = false, length = 20)
    private AuditAction action;

    /** Rótulo da entidade afetada (ex.: EMPENHO, NOTA_PAGAMENTO, USUARIO). */
    @Column(name = "entity", nullable = false, length = 50)
    private String entity;

    @Column(name = "entity_id")
    private Long entityId;

    /** Descrição legível do item afetado (sem dados sensíveis como CPF/CNPJ). */
    @Column(name = "description", length = 1000)
    private String description;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "user_name", length = 100)
    private String userName;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public AuditLog(AuditAction action, String entity, Long entityId, String description,
            Long userId, String userName) {
        this.action = action;
        this.entity = entity;
        this.entityId = entityId;
        this.description = description;
        this.userId = userId;
        this.userName = userName;
    }

    @PrePersist
    private void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
