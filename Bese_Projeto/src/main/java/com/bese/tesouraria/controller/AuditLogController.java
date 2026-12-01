package com.bese.tesouraria.controller;

import com.bese.tesouraria.dto.AuditLogDto;
import com.bese.tesouraria.dto.PageDto;
import com.bese.tesouraria.service.AuditLogService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Consulta do log de auditoria (tabela audit_log).
 * Exclusivo de ADMIN — o log registra ações de todos os usuários.
 */
@RestController
@RequestMapping("/API/AuditLog")
public class AuditLogController {

    private final AuditLogService auditLogService;

    public AuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PageDto<AuditLogDto>> findAll(
            @PageableDefault(size = 20) Pageable pageable) {
        Page<AuditLogDto> logs = auditLogService.findAll(pageable.getPageNumber(), pageable.getPageSize());
        return ResponseEntity.ok(PageDto.of(logs));
    }
}
