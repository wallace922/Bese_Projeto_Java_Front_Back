package com.bese.tesouraria.dto;

import com.bese.tesouraria.entity.AuditLog;
import com.bese.tesouraria.enun.AuditAction;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class AuditLogDto {

    private Long id;
    private AuditAction action;
    private String entity;
    private Long entityId;
    private String description;
    private Long userId;
    private String userName;

    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "dd/MM/yyyy HH:mm:ss")
    private LocalDateTime createdAt;

    public AuditLogDto() {}

    public AuditLogDto(AuditLog log) {
        this.id = log.getId();
        this.action = log.getAction();
        this.entity = log.getEntity();
        this.entityId = log.getEntityId();
        this.description = log.getDescription();
        this.userId = log.getUserId();
        this.userName = log.getUserName();
        this.createdAt = log.getCreatedAt();
    }
}
