# Alcanza

Alcanza es una aplicación web progresiva en español para organizar tus finanzas personales. Reúne tus pagos pendientes, movimientos y metas de ahorro para que puedas ver cuánto tienes disponible y anticipar cómo cambiará tu saldo.

## Funciones

- **Pagos:** organiza vencimientos, pagos recurrentes y compras en cuotas.
- **Gastos e ingresos:** registra movimientos y revisa tus gastos por categoría, día, semana o mes.
- **Metas de ahorro:** define un monto y una fecha, registra aportes y consulta tu avance.
- **Proyección:** consulta el saldo estimado después de cada movimiento y simula un gasto nuevo.
- **Libreta y respaldos:** guarda notas y exporta o importa una copia de tus datos en formato JSON desde Ajustes.

## Ejecutar en local

Clona el repositorio y ejecuta un servidor HTTP desde la raíz del proyecto. Con Python 3 puedes usar estos comandos:

```bash
git clone https://github.com/Juanknoos/alcanza.git
cd alcanza
python -m http.server 8000
```

Abre [http://localhost:8000](http://localhost:8000) en tu navegador.

## Código del proyecto

Alcanza usa HTML, CSS y JavaScript. La interfaz está en [`index.html`](index.html), los estilos en [`css/`](css/) y la lógica de la aplicación en [`js/`](js/). El [manifiesto web](manifest.webmanifest) y el [service worker](sw.js) forman parte de la configuración de la PWA.
