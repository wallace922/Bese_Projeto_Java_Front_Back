package com.bese.tesouraria.service;

import com.bese.tesouraria.dto.DeleteImpactDto;
import com.bese.tesouraria.entity.Empresa;
import com.bese.tesouraria.entity.PaymentNote;
import com.bese.tesouraria.entity.PaymentNoteItem;
import com.bese.tesouraria.enun.AuditAction;
import com.bese.tesouraria.exception.BusinessRuleException;
import com.bese.tesouraria.exception.EntityNotFoundException;
import com.bese.tesouraria.repository.EmpresaRepository;
import com.bese.tesouraria.repository.PaymentNoteRepository;
import com.bese.tesouraria.security.CryptoService;
import jakarta.persistence.EntityExistsException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class EmpresaService {

    private final EmpresaRepository empresaRepository;
    private final PaymentNoteRepository paymentNoteRepository;
    private final CryptoService crypto;
    private final AuditLogService auditLog;

    public EmpresaService(EmpresaRepository empresaRepository, PaymentNoteRepository paymentNoteRepository,
            CryptoService crypto, AuditLogService auditLog) {
        this.empresaRepository = empresaRepository;
        this.paymentNoteRepository = paymentNoteRepository;
        this.crypto = crypto;
        this.auditLog = auditLog;
    }

    public Page<Empresa> findAll(int page, int size){
        Pageable pageable = PageRequest.of(page, size);
        return empresaRepository.findAllByOrderByIdDesc(pageable);
    }

    public Empresa save(Empresa empresa){
        if(empresa == null || empresa.getCnpj() == null || !empresa.isValidCnpj(empresa.getCnpj())){
             throw new BusinessRuleException("CNPJ inválido ou não fornecido.");
        }
        String digits = CryptoService.digits(empresa.getCnpj());
        String hash = crypto.hmacHex(digits);
        if (existsAny(empresa.getCnpj(), digits, hash)) {
            throw new EntityExistsException("CNPJ já cadastrado.");
        }
        empresa.setCnpjHash(hash);
        empresa.setCreatedBy(Audit.currentUserId());
        empresa.setUpdatedBy(Audit.currentUserId());
        Empresa saved = empresaRepository.save(empresa);
        // Sem CNPJ na descrição: a coluna é cifrada (CnpjConverter) — só nome + id.
        auditLog.registrar(AuditAction.CREATE, "EMPRESA", saved.getId(),
                "Empresa '" + saved.getNome() + "' cadastrada");
        return saved;
    }

    public Empresa update(Empresa empresa, Long pathId){
        if(empresa == null || empresa.getCnpj() == null || !empresa.isValidCnpj(empresa.getCnpj())){
             throw new BusinessRuleException("CNPJ inválido ou não fornecido.");
        }
        String digits = CryptoService.digits(empresa.getCnpj());
        if (!existsAny(empresa.getCnpj(), digits, crypto.hmacHex(digits))) {
            throw new EntityNotFoundException("CNPJ não cadastrado.");
        }

        Long resolvedId = findyByCnpjId(empresa.getCnpj());
        Audit.requireIdMatch(resolvedId, pathId, "a Empresa");
        empresa.setId(resolvedId);
        empresa.setCnpjHash(crypto.hmacHex(CryptoService.digits(empresa.getCnpj())));
        empresa.setUpdatedBy(Audit.currentUserId());
        Empresa saved = empresaRepository.save(empresa);
        auditLog.registrar(AuditAction.UPDATE, "EMPRESA", saved.getId(),
                "Empresa '" + saved.getNome() + "' atualizada");
        return saved;
    }

    public Long findyByCnpjId(String cnpj){
        return findyByCnpj(cnpj).getId();
    }

    // Busca por índice cego (HMAC); com fallback para linha legada em claro,
    // que é migrada (cifrada + hash) no primeiro uso.
    @Transactional
    public Empresa findyByCnpj(String cnpj){
        String digits = CryptoService.digits(cnpj);
        String hash = digits == null ? null : crypto.hmacHex(digits);
        if (hash != null) {
            var hit = empresaRepository.findByCnpjHash(hash);
            if (hit.isPresent()) {
                return hit.get();
            }
        }
        Empresa legacy = empresaRepository.findByCnpjLegacy(cnpj)
                .or(() -> digits == null ? java.util.Optional.empty() : empresaRepository.findByCnpjLegacy(digits))
                .orElseThrow(() -> new EntityNotFoundException("Empresa com este CNPJ não encontrada."));
        if (hash != null) {
            legacy.setCnpjHash(hash);
            return empresaRepository.save(legacy);
        }
        return legacy;
    }

    // Existe por hash OU em linha legada (clara, com ou sem formatação).
    private boolean existsAny(String cnpj, String digits, String hash) {
        if (hash != null && empresaRepository.existsByCnpjHash(hash)) {
            return true;
        }
        if (cnpj != null && empresaRepository.findByCnpjLegacy(cnpj).isPresent()) {
            return true;
        }
        return digits != null && empresaRepository.findByCnpjLegacy(digits).isPresent();
    }

    public Empresa findById(Long id){
        return empresaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Empresa não encontrada: ID " + id));
    }

    /**
     * Dry-run de exclusão da empresa (conservador): lista NPs em que ela é
     * tomadora e itens de NP em que é beneficiária. A exclusão continua
     * bloqueada (400) se houver qualquer referência — não há cascata para Empresa.
     */
    public DeleteImpactDto impacto(Long id) {
        Empresa empresa = empresaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Empresa não encontrada: ID " + id));

        long qtdNotas = paymentNoteRepository.countByEmpresaId(id);
        List<String> exemplosNotas = paymentNoteRepository.findAllByEmpresaId(id).stream()
                .limit(5)
                .map(EmpresaService::rotuloNota)
                .toList();
        long qtdItens = paymentNoteRepository.countItensBeneficiariaByEmpresaId(id);
        List<String> exemplosItens = paymentNoteRepository.findItensBeneficiariaByEmpresaId(id).stream()
                .limit(5)
                .map(EmpresaService::rotuloItem)
                .toList();

        List<DeleteImpactDto.Dependencia> dependencias = new ArrayList<>();
        if (qtdNotas > 0) {
            dependencias.add(new DeleteImpactDto.Dependencia(
                    "NOTAS_PAGAMENTO",
                    "Notas de Pagamento desta empresa (tomadora) — exclusão bloqueada",
                    qtdNotas, exemplosNotas));
        }
        if (qtdItens > 0) {
            dependencias.add(new DeleteImpactDto.Dependencia(
                    "ITENS_BENEFICIARIA",
                    "Itens de Notas de Pagamento com esta empresa como beneficiária — exclusão bloqueada",
                    qtdItens, exemplosItens));
        }
        return new DeleteImpactDto("EMPRESA", id, empresa.getNome() + " (" + empresa.getCnpj() + ")", dependencias);
    }

    private static String rotuloNota(PaymentNote np) {
        String ano = np.getDataLiquidacao() != null ? String.valueOf(np.getDataLiquidacao().getYear()) : "—";
        return "NP " + np.getNumeroNp() + "/" + ano;
    }

    private static String rotuloItem(PaymentNoteItem item) {
        PaymentNote np = item.getPaymentNote();
        String ano = np != null && np.getDataLiquidacao() != null ? String.valueOf(np.getDataLiquidacao().getYear()) : "—";
        return "Item " + item.getId() + " da NP " + (np != null ? np.getNumeroNp() : "—") + "/" + ano;
    }

    @Transactional
    public void delete(Long id){
        Empresa alvo = empresaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Empresa não encontrada: ID " + id));

        if (paymentNoteRepository.existsByEmpresaId(id)) {
            throw new BusinessRuleException("Empresa não pode ser excluída: possui Nota(s) de Pagamento associada(s).");
        }
        if (paymentNoteRepository.existsByEmpresaBeneficiariaId(id)) {
            throw new BusinessRuleException("Empresa não pode ser excluída: é beneficiária de Nota(s) de Pagamento.");
        }

        empresaRepository.deleteById(id);
        auditLog.registrar(AuditAction.DELETE, "EMPRESA", id,
                "Empresa '" + alvo.getNome() + "' excluída");
    }
}