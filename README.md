# Mi Garaje

Aplicación Android offline para llevar el mantenimiento y odómetro de tus vehículos (**Moto**, **Ibiza**, **Trailblazer**, **Optra** y los que añadas a futuro), con respaldo y restauración en archivo `.json` para mudarte de teléfono sin perder datos.

## Funciones principales

- **Odómetro por vehículo:** Actualización rápida en un toque desde la pantalla principal.
- **Botón `+ Agregar`:** Registra cambios de aceite, cauchos, frenos, filtros, correas, bujías, batería o cualquier repuesto.
- **Odómetro histórico o actual:** Al agregar un cambio, puedes dejar el odómetro actual o escribir un kilometraje anterior (o uno mayor y actualizar el vehículo al mismo tiempo).
- **Recordatorios automáticos:** Calcula cuántos kilómetros faltan (o si ya está vencido) según el intervalo configurado.
- **Respaldo 100% local:** Exporta toda tu base de datos en un archivo `.json` (compartible por WhatsApp, Drive o Archivos) y restáurala en otro teléfono.

## Cómo compilar el APK con GitHub Actions

Este proyecto compila el `.apk` automáticamente en la nube de GitHub sin necesidad de tener Android Studio instalado en Windows:

1. Crea un repositorio nuevo en GitHub (por ejemplo `mi-garaje`).
2. Sube este proyecto a la rama `main`:
   ```bash
   git remote add origin https://github.com/TU_USUARIO/mi-garaje.git
   git push -u origin main
   ```
3. Entra a tu repositorio en GitHub → pestaña **Actions** → **Compilar APK (Mi Garaje)**.
4. Cuando termine (toma ~2-3 minutos), baja el artefacto `mi-garaje-v1.X` y extrae el archivo `.apk` para instalarlo en tu Android.

### Firma fija opcional (para actualizar encima sin desinstalar)

Sin secretos configurados, GitHub Actions genera un APK firmado en modo `debug` que funciona de inmediato desde el primer push. Si más adelante quieres compilar en modo `release` con una firma fija propia, configura en GitHub **Settings → Secrets and variables → Actions**:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` (opcional, por defecto `migaraje`)
