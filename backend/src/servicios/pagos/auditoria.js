export async function auditarDevolucion(db, actorId, accion, pago, resultado) {
    await db.query(
        `INSERT INTO auditoria_financiera (actor_id, accion, codigo, resultado, monto, moneda, modo)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [actorId, accion, pago.codigo, resultado, pago.monto, pago.moneda, pago.modo_proc]
    );
}
