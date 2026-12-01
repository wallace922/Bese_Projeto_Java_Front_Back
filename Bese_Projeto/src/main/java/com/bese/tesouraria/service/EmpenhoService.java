package com.bese.tesouraria.service;

import com.bese.tesouraria.dto.DeleteImpactDto;
import com.bese.tesouraria.entity.Empenho;
import com.bese.tesouraria.entity.PaymentNoteEmpenho;
import com.bese.tesouraria.enun.AuditAction;
import com.bese.tesouraria.exception.BusinessRuleException;
import com.bese.tesouraria.exception.EntityNotFoundException;
import com.bese.tesouraria.repository.EmpenhoRepository;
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
public class EmpenhoService {
	
	private final EmpenhoRepository empRepository;
	private final PaymentNoteEmpenhoRepository paymentNoteEmpenhoRepository;
	private final AuditLogService auditLog;

	public EmpenhoService(EmpenhoRepository empRepository,
			PaymentNoteEmpenhoRepository paymentNoteEmpenhoRepository,
			AuditLogService auditLog) {
		this.empRepository = empRepository;
		this.paymentNoteEmpenhoRepository = paymentNoteEmpenhoRepository;
		this.auditLog = auditLog;
	}
	
	public Page<Empenho> findAll(int page, int size){
        Pageable pageable = PageRequest.of(page, size);
		return empRepository.findAllByOrderByIdDesc(pageable);
	}
	
	public Empenho save(Empenho emp) {
		if(empRepository.existsByNumeroAndAno(emp.getNumero(), emp.getAno())){
			throw new EntityExistsException("Empenho já cadastrado com este número e ano.");
		}
        emp.setCreatedBy(Audit.currentUserId());
        emp.setUpdatedBy(Audit.currentUserId());
        Empenho saved = empRepository.save(emp);
        auditLog.registrar(AuditAction.CREATE, "EMPENHO", saved.getId(),
                "Empenho nº " + saved.getNumero() + "/" + saved.getAno());
        return saved;
	}

    @Transactional
    public Empenho update(Empenho empenhoFromRequest, Long pathId){
        Empenho empenhoToUpdate = findByNumeroAndAno(empenhoFromRequest.getNumero(), empenhoFromRequest.getAno());
        Audit.requireIdMatch(empenhoToUpdate.getId(), pathId, "o Empenho");

        empenhoToUpdate.setInternalPlan(empenhoFromRequest.getInternalPlan());
        empenhoToUpdate.setNature(empenhoFromRequest.getNature());
        empenhoToUpdate.setFontDeOrigin(empenhoFromRequest.getFontDeOrigin());
        empenhoToUpdate.setUpdatedBy(Audit.currentUserId());

		Empenho saved = empRepository.save(empenhoToUpdate);
		auditLog.registrar(AuditAction.UPDATE, "EMPENHO", saved.getId(),
				"Empenho nº " + saved.getNumero() + "/" + saved.getAno()
						+ " — plano interno, natureza e fonte de origem atualizados");
		return saved;
    }

	public Empenho findByNumeroAndAno(Integer numeroEmpenho, Integer ano) {
		return empRepository.findByNumeroAndAno(numeroEmpenho, ano)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Empenho nº " + numeroEmpenho + " não encontrado para o ano " + ano));
	}

	public Long findByIdNumber(Integer numero, Integer ano){
		Empenho empenho = findByNumeroAndAno(numero, ano);
		return empenho.getId();
	}
	
	/**
	 * Dry-run de exclusão: lista os vínculos que dependem do empeho.
	 * Não altera nada no banco (usado pelo diálogo de confirmação do front).
	 */
	public DeleteImpactDto impacto(Long id) {
		Empenho empeho = empRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Empenho não encontrado: ID " + id));

		long qtdVinculos = paymentNoteEmpenhoRepository.countVinculosByEmpenhoId(id);
		List<String> exemplos = paymentNoteEmpenhoRepository.findVinculosByEmpenhoId(id).stream()
				.limit(5)
				.map(EmpenhoService::rotuloVinculo)
				.toList();

		List<DeleteImpactDto.Dependencia> dependencias = new ArrayList<>();
		if (qtdVinculos > 0) {
			dependencias.add(new DeleteImpactDto.Dependencia(
					"VINCULOS",
					"Vínculos com Notas de Pagamento — serão removidos em cascata",
					qtdVinculos, exemplos));
		}
		return new DeleteImpactDto("EMPENHO", id,
				"Empenho " + empeho.getNumero() + "/" + empeho.getAno(), dependencias);
	}

	/** Rótulo legível de um vínculo para a lista de exemplos do impacto. */
	private static String rotuloVinculo(PaymentNoteEmpenho v) {
		if (v.getPaymentNote() == null) return "Vínculo " + v.getId();
		var np = v.getPaymentNote();
		String ano = np.getDataLiquidacao() != null ? String.valueOf(np.getDataLiquidacao().getYear()) : "—";
		return "NP " + np.getNumeroNp() + "/" + ano;
	}

	@Transactional
	public void delete(Long id) {
		delete(id, false);
	}

	/**
	 * Exclusão segura em transação: sem {@code cascade}, bloqueia (400) se houver
	 * vínculos; com {@code cascade=true}, remove os vínculos primeiro (apenas a
	 * linha de payment_note_empenho — nunca apaga NP/Empenho/PF) e depois o empeho.
	 */
	@Transactional
	public void delete(Long id, boolean cascade) {
		Empenho alvo = empRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Empenho não encontrado: ID " + id));

		long qtdVinculos = paymentNoteEmpenhoRepository.countVinculosByEmpenhoId(id);
		if (qtdVinculos > 0) {
			if (!cascade) {
				throw new BusinessRuleException("Empenho não pode ser excluído: possui " + qtdVinculos
						+ " vinculação(ões) com Nota(s) de Pagamento. Confirme a exclusão em cascata.");
			}
			paymentNoteEmpenhoRepository.deleteVinculosByEmpenhoId(id);
		}

		empRepository.deleteById(id);
		auditLog.registrar(AuditAction.DELETE, "EMPENHO", id,
				"Empenho nº " + alvo.getNumero() + "/" + alvo.getAno() + " excluído"
						+ (qtdVinculos > 0 ? " (" + qtdVinculos + " vínculo(s) removido(s) em cascata)" : ""));
	}

}