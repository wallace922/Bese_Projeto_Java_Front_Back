package com.bese.tesouraria.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.bese.tesouraria.entity.PaymentNote;
import com.bese.tesouraria.entity.PaymentNoteItem;
import com.bese.tesouraria.enun.StatusPaymentNote;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentNoteRepository extends JpaRepository<PaymentNote, Long>{

    @Query("SELECT p FROM PaymentNote p WHERE p.numeroNp = :numero AND YEAR(p.dataLiquidacao) = :ano")
    Optional<PaymentNote> findByNumeroNpForYear(
            @Param("numero") Integer numero,
            @Param("ano") Integer ano
    );

    @Query("SELECT COUNT(p) > 0 FROM PaymentNote p WHERE p.numeroNp = :numero AND YEAR(p.dataLiquidacao) = :ano")
    boolean existsByNumeroNpAndYear(@Param("numero") Integer numero, @Param("ano") Integer ano);

    Page<PaymentNote> findAllByOrderByIdDesc(Pageable pageable);

    /** Contagem direta no banco (COUNT) — não carrega entidades. Usada pelo badge de notas A_PAGAR. */
    long countByStatus(StatusPaymentNote status);

    boolean existsByEmpresaId(Long empresaId);

    @Query("SELECT COUNT(p) > 0 FROM PaymentNote p JOIN p.items i WHERE i.empresaBeneficiaria.id = :empresaId")
    boolean existsByEmpresaBeneficiariaId(@Param("empresaId") Long empresaId);

    // ── Impacto de exclusão (dry-run) — queries explícitas, sem derived names ──

    @Query("SELECT COUNT(p) FROM PaymentNote p WHERE p.empresa.id = :empresaId")
    long countByEmpresaId(@Param("empresaId") Long empresaId);

    @Query("SELECT p FROM PaymentNote p WHERE p.empresa.id = :empresaId ORDER BY p.id DESC")
    List<PaymentNote> findAllByEmpresaId(@Param("empresaId") Long empresaId);

    @Query("SELECT COUNT(i) FROM PaymentNoteItem i WHERE i.empresaBeneficiaria.id = :empresaId")
    long countItensBeneficiariaByEmpresaId(@Param("empresaId") Long empresaId);

    @Query("SELECT i FROM PaymentNoteItem i JOIN FETCH i.paymentNote WHERE i.empresaBeneficiaria.id = :empresaId ORDER BY i.id DESC")
    List<PaymentNoteItem> findItensBeneficiariaByEmpresaId(@Param("empresaId") Long empresaId);

    @Query("SELECT COUNT(i) FROM PaymentNoteItem i WHERE i.paymentNote.id = :npId")
    long countItensByPaymentNoteId(@Param("npId") Long npId);

    @Query("SELECT COUNT(t) FROM Tax t WHERE t.paymentNoteItem.paymentNote.id = :npId")
    long countTaxesByPaymentNoteId(@Param("npId") Long npId);
}