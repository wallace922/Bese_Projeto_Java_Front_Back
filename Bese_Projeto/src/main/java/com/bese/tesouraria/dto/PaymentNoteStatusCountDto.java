package com.bese.tesouraria.dto;

/**
 * Resposta do endpoint GET /API/Np/count?status=... — contagem de Notas de
 * Pagamento por status (ex.: A_PAGAR para o badge do menu/dashboard).
 *
 * @param status status consultado (nome do enum StatusPaymentNote)
 * @param total  quantidade exata de notas com aquele status (COUNT no banco)
 */
public record PaymentNoteStatusCountDto(String status, long total) {
}
