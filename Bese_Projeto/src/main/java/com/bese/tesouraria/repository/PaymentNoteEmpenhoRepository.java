package com.bese.tesouraria.repository;

import com.bese.tesouraria.entity.PaymentNoteEmpenho;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PaymentNoteEmpenhoRepository extends JpaRepository<PaymentNoteEmpenho, Long> {

    Page<PaymentNoteEmpenho> findAllByOrderByIdDesc(Pageable pageable);

    @Query(
        value = """
            SELECT pne FROM PaymentNoteEmpenho pne
            JOIN FETCH pne.paymentNote pn
            JOIN FETCH pn.items i
            JOIN FETCH pne.financialPlanning fp
            WHERE MONTH(pn.datePayment) = :mes
              AND YEAR(pn.datePayment) = :ano
              AND pn.id NOT IN (
                  SELECT DISTINCT pn2.id FROM PaymentNote pn2
                  JOIN pn2.items i2
                  JOIN i2.taxes t2
                  WHERE t2.tipo <> com.bese.tesouraria.enun.OptanteStatus.NAO_OPTANTE
                    AND MONTH(pn2.datePayment) = :mes
                    AND YEAR(pn2.datePayment) = :ano
              )
            """,
        countQuery = """
            SELECT COUNT(pne) FROM PaymentNoteEmpenho pne
            JOIN pne.paymentNote pn
            JOIN pn.items i
            WHERE MONTH(pn.datePayment) = :mes
              AND YEAR(pn.datePayment) = :ano
              AND pn.id NOT IN (
                  SELECT DISTINCT pn2.id FROM PaymentNote pn2
                  JOIN pn2.items i2
                  JOIN i2.taxes t2
                  WHERE t2.tipo <> com.bese.tesouraria.enun.OptanteStatus.NAO_OPTANTE
                    AND MONTH(pn2.datePayment) = :mes
                    AND YEAR(pn2.datePayment) = :ano
              )
            """
    )
    Page<PaymentNoteEmpenho> findByPaymentNoteDatePaymentMonthAndYearAndAllItemsNonOptante(
            @Param("mes") Integer mes,
            @Param("ano") Integer ano,
            Pageable pageable);

    Page<PaymentNoteEmpenho> findByFinancialPlanningIsNull(Pageable pageable);

    boolean existsByPaymentNoteId(Long paymentNoteId);

    boolean existsByEmpenhoId(Long empenhoId);

    boolean existsByFinancialPlanningId(Long financialPlanningId);

    // ── Impacto de exclusão (dry-run + cascata controlada, queries explícitas) ──
    // Vínculo referencia Empenho/NP/PF, mas nunca é dono delas: apagar o vínculo
    // apaga SOMENTE a linha de payment_note_empenho.

    @Query("SELECT COUNT(v) FROM PaymentNoteEmpenho v WHERE v.empenho.id = :id")
    long countVinculosByEmpenhoId(@Param("id") Long id);

    @Query("SELECT COUNT(v) FROM PaymentNoteEmpenho v WHERE v.paymentNote.id = :id")
    long countVinculosByPaymentNoteId(@Param("id") Long id);

    @Query("SELECT COUNT(v) FROM PaymentNoteEmpenho v WHERE v.financialPlanning.id = :id")
    long countVinculosByFinancialPlanningId(@Param("id") Long id);

    @Query("SELECT v FROM PaymentNoteEmpenho v LEFT JOIN FETCH v.paymentNote WHERE v.empenho.id = :id")
    List<PaymentNoteEmpenho> findVinculosByEmpenhoId(@Param("id") Long id);

    @Query("SELECT v FROM PaymentNoteEmpenho v LEFT JOIN FETCH v.empenho LEFT JOIN FETCH v.financialPlanning WHERE v.paymentNote.id = :id")
    List<PaymentNoteEmpenho> findVinculosByPaymentNoteId(@Param("id") Long id);

    @Query("SELECT v FROM PaymentNoteEmpenho v LEFT JOIN FETCH v.paymentNote WHERE v.financialPlanning.id = :id")
    List<PaymentNoteEmpenho> findVinculosByFinancialPlanningId(@Param("id") Long id);

    /** Remove os vínculos que apontam para o empeho (antes de apagar o empeho). */
    @Modifying
    @Query("DELETE FROM PaymentNoteEmpenho v WHERE v.empenho.id = :id")
    int deleteVinculosByEmpenhoId(@Param("id") Long id);

    /** Remove os vínculos que apontam para a NP (antes de apagar a NP). */
    @Modifying
    @Query("DELETE FROM PaymentNoteEmpenho v WHERE v.paymentNote.id = :id")
    int deleteVinculosByPaymentNoteId(@Param("id") Long id);

    /** Remove os vínculos que apontam para o planejamento (antes de apagar o PF). */
    @Modifying
    @Query("DELETE FROM PaymentNoteEmpenho v WHERE v.financialPlanning.id = :id")
    int deleteVinculosByFinancialPlanningId(@Param("id") Long id);
}
