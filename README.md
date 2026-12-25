# plan-diario

App de ejercicios diarios en casa: https://rubenbc.github.io/plan-diario/

- `index.html`, `estilos.css`, `app.js`: la app. `data.js`: referencia del gimnasio. `art.js`: dibujos.
- Los datos están en Supabase (proyecto Gastos), tabla `plan_datos`. Claves: `ej/<id>` (ejercicios), `dia/<fecha>`, `test/<fecha>`, `libres`, `config`, `settings`.
- Las fotos están en el almacén privado `ejercicios`.
- Al publicar: subir `?v=N` en `index.html` y `sw.js`, `APP_VERSION` en `app.js` y el nombre de la caché en `sw.js`.
