# Imperio Ganadero — auditoría y plan de economía

Estado: documento de diseño. No modifica partidas ni precios del juego.

## Principios aprobados
- La progresión gratuita debe ser viable; comprar rubíes acelera o amplía opciones, pero no debe ser obligatorio.
- Los rubíes gratuitos se obtienen mediante misiones, logros y eventos con límites, controles antiabuso y recompensas transparentes.
- Las competencias tendrán temporadas, clasificación y premios por posición, además de una recompensa moderada por participar.
- Los ingresos de compras reales deben financiar operación y mejoras sin convertir el juego en pay-to-win.
- No activar pagos reales hasta completar autenticación, saldo autoritativo en servidor, ledger e idempotencia.

## Precios observados en la versión actual
| Artículo | Precio actual |
|---|---:|
| Vaca criolla | 500 monedas |
| Toro de trabajo | 900 monedas |
| Becerro | 250 monedas |
| Alimento normal | 40 monedas / 10 raciones |
| Alimento premium | 2,000 rubíes / 100 raciones |
| Semental de selección | 250,000 rubíes |
| Corral de selección | 100,000 rubíes |
| Planta de alimentos | 25,000 rubíes |
| Clínica veterinaria | 20,000 rubíes |
| Mejoras planta | base 12,000 rubíes por tramo de 20%, multiplicada por nivel |
| Mejoras clínica | base 10,000 rubíes por tramo de 20%, multiplicada por nivel |

## Conversión interna existente
- 100 rubíes -> 10,000 monedas
- 500 rubíes -> 55,000 monedas
- 1,000 rubíes -> 120,000 monedas
- 5,000 rubíes -> 650,000 monedas
- 10,000 rubíes -> 1,400,000 monedas

La conversión es progresivamente más favorable para paquetes grandes. No modificarla hasta simular efectos sobre producción, ventas, mercado y costos.

## Hallazgos técnicos que bloquean recompensas y pagos seguros
1. La tienda, las compras de rubíes, conversión, venta de animales y premios de competencias se ejecutan en JavaScript del navegador.
2. El saldo `premium` y el resto de `igSave` se guardan en `localStorage`; un usuario puede manipularlos desde las herramientas del navegador.
3. El endpoint actual `PUT /api/save` acepta el estado completo enviado por el cliente, incluidos monedas y rubíes. No debe ser autoridad para saldos ni compras.
4. La pantalla de entrada actual solo pide un nombre; no inicia una sesión autenticada real.
5. `tournaments` y `missions` son estructuras locales; no existe clasificación competitiva global validada por servidor.
6. En el arranque del cliente existen dos bonificaciones de prueba de 1,000,000 y 50,000,000 de monedas y rubíes, condicionadas a flags dentro del guardado. Deben retirarse del código de producción mediante una migración controlada, sin quitar saldos ya acreditados ni tocar partidas existentes.
7. No hay rutas de pago ni webhook de Mercado Pago en el servidor actual.

## Diseño propuesto
### Rubíes gratuitos
- Misiones diarias con un presupuesto de emisión bajo y un conjunto rotativo de objetivos.
- Objetivos semanales con recompensa superior, una sola vez por semana.
- Logros únicos, marcados como reclamados en servidor.
- Eventos por temporada con presupuesto fijo de premios y premio de participación pequeño.
- Límites por cuenta, fecha/temporada y objetivo; validación de acciones en servidor; registros de auditoría.
- No recompensar acciones repetibles sin límite ni contar acciones generadas por automatización.

### Competencias
- Temporadas de duración definida y reglas publicadas.
- Clasificación calculada por servidor a partir de resultados verificables.
- Premios escalonados para los primeros lugares y premio menor por completar participación válida.
- Desempates deterministas, protección contra múltiples reclamaciones y revisión de actividad anómala.
- No vender posiciones ni permitir que comprar rubíes compre victorias.

### Compras reales
- Paquetes en MXN solo después de medir el valor y ritmo de obtención de rubíes.
- Mercado Pago Checkout Pro con preferencia creada en servidor.
- Confirmación por webhook verificado y consulta del pago a Mercado Pago; nunca confiar en el retorno del navegador.
- Tabla de órdenes/transacciones con identificador externo único e idempotencia.
- Acreditación transaccional en base de datos y recibo/historial.
- Credenciales exclusivamente en variables secretas de Render; primero Sandbox, después producción.

## Orden de implementación
1. Respaldar y auditar los guardados y definir una migración que no altere saldos existentes.
2. Incorporar identidad autenticada y vincular cada partida a una cuenta.
3. Separar el estado visual de la economía autoritativa; mover operaciones de monedas/rubíes al servidor.
4. Crear ledger de movimientos y endpoints de misiones/logros con límites.
5. Implementar temporadas y clasificación competitiva verificable.
6. Implementar pagos Mercado Pago en Sandbox, pruebas de webhook, reintentos e idempotencia.
7. Balancear cantidades y paquetes con telemetría de pruebas; activar producción solo tras validación.

## Regla de seguridad
Hasta completar los pasos anteriores, no desplegar recompensas de rubíes, clasificación global ni compras reales en producción. No editar ni reiniciar `igSave` de los jugadores como parte de esta fase.
