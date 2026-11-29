# Video explicativo del Portal CITAC

Archivo: [`video-explicativo.mp4`](./video-explicativo.mp4) · 52 s · 1280×720 · español · sin audio, con captions.

Está hecho con capturas reales del portal corriendo en local (modo `DEV_LOGIN=1`), no con animaciones genéricas.

## Guion / capítulos

| Tiempo | Pantalla | Texto en pantalla |
|---|---|---|
| 0:00–0:04 | Portada | Portal CITAC — Plataforma B2B Argentina–China |
| 0:04–0:08 | Landing | Landing pública y selector de idioma ES / ZH-CN |
| 0:08–0:12 | Panel | Panel según rol: administrador, participante AR/CN y viewer |
| 0:12–0:16 | Misiones | Misiones: publicar, invitar y confirmar participantes |
| 0:16–0:20 | Agenda | Agenda por día en hora local de China (UTC+8) |
| 0:20–0:24 | Empresas | Directorio de empresas y productos con ownership por participante chino |
| 0:24–0:28 | Contactos | Interacciones B2B con resumen, tipo y follow-up |
| 0:28–0:32 | Directivas | Directivas bilingües para la operación de la misión |
| 0:32–0:36 | Anuncios | Anuncios publicados en español y chino |
| 0:36–0:40 | Reuniones | Videoconferencias Jitsi con sala única y token temporal |
| 0:40–0:44 | Chat | Chat por canales de misión, empresa, sector y DM |
| 0:44–0:48 | Admin | Administración: métricas, usuarios, webhooks y API REST v1 |
| 0:48–0:52 | Cierre | Una sola plataforma para conectar Argentina y China — Acceso local: `/login` → «Entrar como …» |

## Cómo se generó

1. Se capturaron 11 pantallas reales con Playwright desde `http://localhost:3000`.
2. Se compusieron 13 slides con PIL (capturas + banda de caption + portada/cierre).
3. Se codificó con ffmpeg a H.264, 30 fps, 1280×720 y `faststart`.

No incluye voz en off: el generador de video con audio no tenía API key disponible, así que se priorizó un screencast real con captions legibles y precisas.
