package com.bese.tesouraria.dto;

import java.util.List;

/**
 * Dry-run de exclusão (GET /API/{entidade}/{id}/impacto): lista as
 * dependências de uma entidade ANTES de apagá-la, para o front exibir em um
 * diálogo de confirmação. Não altera nada no banco.
 *
 * @param entidade    EMPENHO | EMPRESA | NOTA_PAGAMENTO | PLANEJAMENTO_FINANCEIRO
 * @param id          id da entidade consultada
 * @param rotulo      rótulo legível (ex.: "Empenho 123/2025", "NP 100/2025")
 * @param dependencias o que depende da entidade (tipo, descrição, quantidade e exemplos)
 */
public record DeleteImpactDto(
        String entidade,
        Long id,
        String rotulo,
        List<Dependencia> dependencias
) {
    public record Dependencia(
            String tipo,
            String descricao,
            long quantidade,
            List<String> exemplos
    ) {
    }
}
