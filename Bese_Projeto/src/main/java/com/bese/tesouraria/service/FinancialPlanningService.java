package com.bese.tesouraria.service;

import com.bese.tesouraria.dto.DeleteImpactDto;
import com.bese.tesouraria.entity.FinancialPlanning;
import com.bese.tesouraria.entity.PaymentNoteEmpenho;
import com.bese.tesouraria.enun.AuditAction;
import com.bese.tesouraria.exception.BusinessRuleException;
import com.bese.tesouraria.exception.EntityNotFoundException;
import com.bese.tesouraria.repository.FinancialPlanningRepository;
import com.bese.tesouraria.repository.PaymentNoteEmpenhoRepository;
import jakarta.persistence.EntityExistsException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class FinancialPlanningService {

    private final FinancialPlanningRepository planningRepository;
    private final PaymentNoteEmpenhoRepository paymentNoteEmpenhoRepository;
    private final AuditLogService auditLog;

    public FinancialPlanningService(FinancialPlanningRepository planningRepository,
            PaymentNoteEmpenhoRepository paymentNoteEmpenhoRepository,
            AuditLogService auditLog) {
        this.planningRepository = planningRepository;
        this.paymentNoteEmpenhoRepository = paymentNoteEmpenhoRepository;
        this.auditLog = auditLog;
    }

    public Page<FinancialPlanning> findAll(int page, int size){
        Pageable pageable = PageRequest.of(page, size);
        return planningRepository.findAllByOrderByIdDesc(pageable);
    }

    public FinancialPlanning save(FinancialPlanning financialPlanning){
        if (financialPlanning.getData() == null) {
            throw new BusinessRuleException("A data é obrigatória para determinar o ano.");
        }
        
        if(planningRepository.existsByNumeroAndAno(financialPlanning.getNumero(), financialPlanning.getData().getYear())){
            throw new EntityExistsException("Planejamento financeiro já cadastrado para este número e ano.");
        }

        financialPlanning.setCreatedBy(Audit.currentUserId());
        financialPlanning.setUpdatedBy(Audit.currentUserId());
        FinancialPlanning saved = planningRepository.save(financialPlanning);
        auditLog.registrar(AuditAction.CREATE, "PLANEJAMENTO_FINANCEIRO", saved.getId(),
                "Planejamento nº " + saved.getNumero() + " (" + saved.getData() + ")");
        return saved;
    }

    @Transactional
    public FinancialPlanning update(FinancialPlanning planningFromRequest, Long pathId){
        if (planningFromRequest.getNumero() == null || planningFromRequest.getData() == null) {
            throw new BusinessRuleException("Número e data são obrigatórios para a atualização.");
        }
        
        FinancialPlanning planningToUpdate = findByNumeroAndAno(planningFromRequest.getNumero(), planningFromRequest.getData().getYear());
        Audit.requireIdMatch(planningToUpdate.getId(), pathId, "o Planejamento Financeiro");
        
        planningToUpdate.setData(planningFromRequest.getData());
        planningToUpdate.setOrigin(planningFromRequest.getOrigin());
        planningToUpdate.setVinculation(planningFromRequest.getVinculation());
        planningToUpdate.setUpdatedBy(Audit.currentUserId());

        FinancialPlanning saved = planningRepository.save(planningToUpdate);
        auditLog.registrar(AuditAction.UPDATE, "PLANEJAMENTO_FINANCEIRO", saved.getId(),
                "Planejamento nº " + saved.getNumero() + " (" + saved.getData() + ") atualizado");
        return saved;
    }

    public FinancialPlanning findByNumeroAndAno(Integer numero, Integer ano){
        return planningRepository.findByNumeroAndAno(numero, ano)
                .orElseThrow(()-> new EntityNotFoundException(
                "Planejamento financeiro não encontrado: numero=" + numero + ", ano=" + ano) );
    }

    /**
     * Dry-run de exclusão: lista os vínculos que dependem do planejamento.
     * Não altera nada no banco (usado pelo diálogo de confirmação do front).
     */
    public DeleteImpactDto impacto(Long id) {
        FinancialPlanning pf = planningRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Planejamento financeiro não encontrado: ID " + id));

        long qtdVinculos = paymentNoteEmpenhoRepository.countVinculosByFinancialPlanningId(id);
        List<String> exemplos = paymentNoteEmpenhoRepository.findVinculosByFinancialPlanningId(id).stream()
                .limit(5)
                .map(FinancialPlanningService::rotuloVinculo)
                .toList();

        List<DeleteImpactDto.Dependencia> dependencias = new ArrayList<>();
        if (qtdVinculos > 0) {
            dependencias.add(new DeleteImpactDto.Dependencia(
                    "VINCULOS",
                    "Vínculos com Notas de Pagamento — serão removidos em cascata",
                    qtdVinculos, exemplos));
        }
        String data = pf.getData() != null ? pf.getData().toString() : "—";
        return new DeleteImpactDto("PLANEJAMENTO_FINANCEIRO", id,
                "Planejamento nº " + pf.getNumero() + " (" + data + ")", dependencias);
    }

    /** Rótulo legível de um vínculo para a lista de exemplos do impacto. */
    private static String rotuloVinculo(PaymentNoteEmpenho v) {
        if (v.getPaymentNote() == null) return "Vínculo " + v.getId();
        var np = v.getPaymentNote();
        String ano = np.getDataLiquidacao() != null ? String.valueOf(np.getDataLiquidacao().getYear()) : "—";
        return "NP " + np.getNumeroNp() + "/" + ano;
    }

    @Transactional
    public void delete(Long id){
        delete(id, false);
    }

    /**
     * Exclusão segura em transação: sem {@code cascade}, bloqueia (400) se houver
     * vínculos; com {@code cascade=true}, remove os vínculos primeiro (apenas a
     * linha de payment_note_empenho — nunca apaga NP/Empenho/PF) e depois o PF.
     */
    @Transactional
    public void delete(Long id, boolean cascade){
        FinancialPlanning alvo = planningRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Planejamento financeiro não encontrado: ID " + id));

        long qtdVinculos = paymentNoteEmpenhoRepository.countVinculosByFinancialPlanningId(id);
        if (qtdVinculos > 0) {
            if (!cascade) {
                throw new BusinessRuleException("Planejamento financeiro não pode ser excluído: possui "
                        + qtdVinculos + " vinculação(ões) com Nota(s) de Pagamento. Confirme a exclusão em cascata.");
            }
            paymentNoteEmpenhoRepository.deleteVinculosByFinancialPlanningId(id);
        }

        planningRepository.deleteById(id);
        auditLog.registrar(AuditAction.DELETE, "PLANEJAMENTO_FINANCEIRO", id,
                "Planejamento nº " + alvo.getNumero() + " (" + alvo.getData() + ") excluído"
                        + (qtdVinculos > 0 ? " (" + qtdVinculos + " vínculo(s) removido(s) em cascata)" : ""));
    }

}