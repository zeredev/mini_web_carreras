# Parrilla de participación · Ibérica SimRacing

Webapp estática (HTML + CSS + JS, sin servidor) para llevar la cuenta de carreras disputadas por cada piloto.

## Archivos
- `index.html` – página principal
- `styles.css` – diseño (temática de carreras)
- `app.js` – lógica de la app
- `data.js` – datos iniciales (58 pilotos, 15 carreras, generados desde `participacion_jugadores.csv`, columna Jugador = `last_name`)

## Qué hace
- Clasificación ordenada por carreras (desc.) y luego por orden alfabético, con % de participación y podio destacado.
- **Registrar carrera**: marca los pilotos que corrieron y la fecha; suma 1 carrera a cada uno y 1 al total de la temporada.
- **+1** en cada fila: suma una carrera suelta a un piloto (sin tocar el total de la temporada).
- **Nuevo piloto**: añade pilotos que no estaban.
- **✎ Editar**: corrige nombre, ID, carreras o fechas, o elimina un piloto.
- **Exportar / Importar CSV** en el mismo formato que `participacion_jugadores.csv` (`;`, UTF-8).
- **Restaurar**: vuelve a los datos de `data.js`.

Los cambios se guardan en el `localStorage` del navegador: cada navegador/dispositivo tiene su propia copia. Para compartir el estado, exporta el CSV e impórtalo en el otro equipo.

## Probar en local
Abre `index.html` con doble clic. No necesita servidor.

## Publicar en GitHub Pages (github.io)
1. En GitHub, crea un repositorio nuevo (por ejemplo `participacion-isr`). Para que salga en `https://TU_USUARIO.github.io/` sin ruta, llámalo `TU_USUARIO.github.io`.
2. Sube los 4 archivos (`index.html`, `styles.css`, `app.js`, `data.js`) a la raíz de la rama `main`: botón **Add file → Upload files**, o por terminal:
   ```bash
   git init && git add . && git commit -m "Webapp de participación"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/participacion-isr.git
   git push -u origin main
   ```
3. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`, **Save**.
4. En uno o dos minutos estará en `https://TU_USUARIO.github.io/participacion-isr/`.

## Actualizar los datos iniciales para todos
Lo que añades en la web solo vive en tu navegador. Para que todo el que entre vea los datos nuevos, regenera `data.js` (o pídemelo pasándome el CSV exportado) y vuelve a subirlo al repositorio. Quien ya tenga datos guardados verá los suyos hasta que pulse **Restaurar**.
