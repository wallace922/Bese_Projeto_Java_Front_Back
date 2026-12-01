package com.bese.tesouraria.service;

import com.bese.tesouraria.dto.AuditLogDto;
import com.bese.tesouraria.entity.AuditLog;
import com.bese.tesouraria.entity.User;
import com.bese.tesouraria.enun.AuditAction;
import com.bese.tesouraria.repository.AuditLogRepository;
import com.bese.tesouraria.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

/**
 * Log de auditoria persistente (tabela audit_log).
 *
 * <p>Os services de negócio chamam {@link #registrar} após cada criação,
 * atualização ou exclusão de item. Cada entrada guarda SEMPRE o id e o nome
 * do usuário autenticado ({@code user_id}/{@code user_name}): o id vem do
 * subject do JWT ({@link Audit#currentUserId()}) e o nome vem do
 * {@code details} da autenticação (preenchido pelo SecurityFilter a partir
 * do banco); se o nome não estiver no contexto, cai no lookup pelo id.
 *
 * <p>Falha ao logar NUNCA quebra a operação de negócio — é engolida e
 * registrada no log da aplicação (SLF4J).
 */
@Service
public class AuditLogService {

    private static final Logger log = LoggerFactory.getLogger(AuditLogService.class);

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditLogService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    /**
     * Registra uma entrada de auditoria para a ação realizada.
     *
     * @param action      CREATE, UPDATE ou DELETE
     * @param entity      rótulo da entidade (ex.: EMPENHO, NOTA_PAGAMENTO, USUARIO)
     * @param entityId    id do registro afetado (pode ser null)
     * @param description descrição legível do item (sem CPF/CNPJ)
     */
    public void registrar(AuditAction action, String entity, Long entityId, String description) {
        try {
            Long userId = Audit.currentUserId();
            String userName = Audit.currentUserName();
            if (userName == null && userId != null) {
                // Fallback: garante o nome mesmo se o contexto não o tiver.
                userName = userRepository.findById(userId).map(User::getName).orElse(null);
            }
            auditLogRepository.save(new AuditLog(action, entity, entityId, description, userId, userName));
        } catch (RuntimeException e) {
            log.error("Falha ao registrar log de auditoria (operação segue normal): action={} entity={} entityId={}",
                    action, entity, entityId, e);
        }
    }

    /** Consulta paginada do log, mais recentes primeiro (somente ADMIN). */
    public Page<AuditLogDto> findAll(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return auditLogRepository.findAllByOrderByIdDesc(pageable).map(AuditLogDto::new);
    }
}
