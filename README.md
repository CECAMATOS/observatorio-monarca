# Observatorio Monarca del Bosque de Niebla · CECA Matos

[Cuaderno de campo · Beta 3.3](https://cecamatos.github.io/observatorio-monarca/cuaderno.html?v=33) · 14 de diciembre de 2026

Esta versión está destinada a prácticas y calibración. Cada instalación guarda sus datos y fotografías en el navegador del equipo. Sin cuentas ni sincronización central. Los ejemplos del catálogo son ficticios. La incorporación a la serie científica queda pendiente de la validación del protocolo y las pruebas en los dispositivos de campo.

## Antes de salir a campo

1. Conserva un ZIP completo fuera del dispositivo. Si actualizas desde la beta 3.2, cierra las demás pestañas y abre el cuaderno en el mismo navegador y perfil. La primera apertura copia las sesiones locales a IndexedDB y conserva el acceso a las fotos anteriores. Comprueba los folios y las evidencias antes de continuar.
2. Con conexión, espera a que se muestre «Lista sin conexión». Comprueba que puedes volver a abrir la app en modo avión. Evita el modo privado.
3. Inicia una jornada y guarda los datos de apertura. Elige una visita breve o completa. Los puntos del jardín y del bosque se documentan por separado. La reserva queda fuera de los índices del panel de hospederas.
4. Al terminar, abre **Respaldos** y elige **Exportar ZIP completo**. Revisa el conteo de archivos en `estado_evidencias.txt`. El JSON y el Excel de prácticas se entregan sin los archivos de imagen. Guarda el ZIP y los originales externos en un lugar protegido.
5. La restauración reemplaza las sesiones del navegador. Para probar un ZIP, usa un perfil separado. Si aparece una alerta de guardado, usa **Rescatar copia ZIP** antes de recargar o cerrar.

## Mantenimiento

GitHub Pages sirve `docs/`. La carpeta `public/` contiene los mismos archivos para alojamientos estáticos HTTPS. El cuaderno se ejecuta directamente en el navegador. El emblema está en los PNG de 192 y 512 píxeles. El archivo `instituciones.png` contiene los créditos institucionales. Al cambiar estos recursos en `docs/`, ejecuta `python build_icons.py` para sincronizar las copias. Actualiza también la versión de caché en el cuaderno y el servicio sin conexión al publicar cambios.

El esquema de respaldo es `1.0-beta.2` y el diccionario es `1.0`. El campo `method_version` de cada jornada identifica su propio método. Los catálogos, respaldos y observaciones de campo pertenecen al equipo de monitoreo y deben mantenerse fuera del repositorio.

## Pruebas locales

Con Python y Playwright instalados, ejecuta `python -m playwright install chromium` y `python -m unittest test_cuaderno`. Puedes indicar un ejecutable local con `CHROMIUM_PATH`. Las pruebas automatizadas usan perfiles temporales y un servidor local. Verifican la consulta inicial, la reapertura sin red, el conflicto entre pestañas, los tiempos y conteos de puntos fijos y la separación de la reserva.
