# Migración de economía segura (fase 1)

Esta migración es **aditiva**. No modifica `game_saves`, no acredita ni descuenta saldos y no elimina datos.

Incluye:
- Clave de idempotencia y metadatos en el ledger existente.
- Órdenes de pago Mercado Pago con identificadores externos únicos.
- Reclamaciones de recompensas únicas por cuenta, tipo, código y periodo.
- Temporadas y entradas para clasificaciones.

## Condiciones antes de aplicarla
1. Implementar endpoints autenticados y pruebas automatizadas.
2. Confirmar que el saldo autoritativo se calcula/actualiza en una transacción junto al ledger.
3. Validar webhook de Mercado Pago consultando el pago al proveedor; nunca confiar en el navegador.
4. Probar reintentos, duplicados, pagos rechazados, reembolsos y carreras concurrentes.
5. Aplicar primero en una rama temporal de Neon y luego programar el despliegue.

No se activa ningún pago ni recompensa con este archivo por sí solo.
