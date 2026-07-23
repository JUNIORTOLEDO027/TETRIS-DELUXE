# 🟦 TETRIS DELUXE — Edición Cyberpunk

Juego de Tetris responsive, construido con **HTML, CSS, Bootstrap 5 (CDN) y JavaScript puro**, organizado en 3 archivos separados (`index.html`, `style.css`, `script.js`) para facilitar la edición en VS Code. Sin frameworks, sin build step, sin dependencias vía npm.

![Estado](https://img.shields.io/badge/estado-jugable-39ff8a) ![Stack](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JS%20puro-00f0ff) ![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3)

---

## 🎮 Descripción del juego

**TETRIS DELUXE** reproduce la mecánica clásica de Tetris: piezas de 4 bloques (`I`, `O`, `T`, `S`, `Z`, `J`, `L`) caen desde la parte superior de un tablero de 10×20, se pueden mover y rotar mientras caen, y se apilan al tocar el fondo o otras piezas. Al completar una fila horizontal completa, esta se elimina y suma puntos.

### Estilo visual
- Tema oscuro **cyberpunk**: fondo casi negro, grid sutil tipo "matriz", tipografía `Orbitron` (display) + `Share Tech Mono` (datos).
- Colores neón de alto contraste (cian, magenta, lima, amarillo, naranja, violeta) con efecto *glow* (`text-shadow` / `shadow-blur`) sobre texto y piezas.
- Paneles con bordes luminosos y HUD lateral con estadísticas en tiempo real.
- **4 paletas de color** intercambiables en caliente (Clásica, Sunset, Ocean, Mono).
- Totalmente **responsive**: en escritorio se ve el layout de 3 columnas (estadísticas / tablero / siguiente pieza); en móvil se apila verticalmente y aparecen controles táctiles on-screen.

### Comportamiento desktop / móvil
| Plataforma | Interacción |
|---|---|
| Escritorio | Teclado (flechas, Z/X, espacio, P) + mouse (arrastrar = mover, clic = rotar) |
| Móvil / táctil | Botones on-screen (◀ ▶ ▼, CCW/CW para rotar, DROP para caída instantánea) + arrastre táctil directo sobre el tablero |

---

## 🧩 Detalles técnicos

- **Lógica de piezas**: cada tetrominó se define como un set de coordenadas relativas (`SHAPES`). La rotación se calcula matemáticamente rotando cada celda 90° alrededor de un centro de pivote (con *wall kicks* simples para evitar bloqueos contra los bordes).
- **Colisiones**: `collides(piece, dx, dy)` valida límites del tablero (`COLS`/`ROWS`) y celdas ya ocupadas en la grilla antes de mover o rotar.
- **Líneas completas**: `clearLines()` recorre la grilla de abajo hacia arriba; si una fila está 100% llena, se elimina y se inserta una fila vacía arriba, sumando puntaje según la cantidad de líneas limpiadas simultáneamente (Tetris = 4 líneas = mayor bonus).
- **Puntaje**: aumenta por líneas completadas (con multiplicador según dificultad y nivel), y también con pequeños bonos por *soft drop* y *hard drop*.
- **Temporizador**: cuenta regresiva de 3 minutos (`03:00`) visible en el HUD; al llegar a 0 termina la partida automáticamente.
- **Dificultad ajustable**: modifica la velocidad de caída (`dropMs`) y el multiplicador de puntaje (Fácil, Normal, Difícil, Insano). También se puede limitar el set de piezas a solo `I/O/T` con un switch.
- **Controles de teclado**: flechas para mover/bajar, `Z`/`X` para rotar, `Espacio` para caída instantánea (*hard drop*), `P` para pausa.
- **Controles táctiles**: botones on-screen equivalentes a cada acción de teclado, más gestos de arrastre horizontal sobre el propio tablero.
- **Controles de mouse**: mantener clic y arrastrar lateralmente mueve la pieza; un clic simple (sin arrastre) la rota.
- Todo el render se hace sobre `<canvas>` en 2D, recalculando el tamaño de celda de forma responsive (`resizeCanvas`) en cada cambio de tamaño de ventana.

---

## 🤖 Uso de IA en este proyecto

Este proyecto fue estructurado con ayuda de un asistente de IA (Claude, de Anthropic) a partir de un *prompt* detallado que especificaba: stack (HTML + Bootstrap 5 CDN + JS puro), mecánica de Tetris, estética cyberpunk de alto contraste, soporte de controles múltiples (teclado, táctil, mouse), sistema de puntaje/temporizador/dificultad, y estructura de archivos publicable en GitHub Pages y Vercel.

La IA se usó para:
- Generar la estructura general del HTML/CSS/JS en un único archivo.
- Diseñar el sistema visual (paleta de tokens de color, tipografías, efectos *neon glow*).
- Definir los nombres de funciones y la arquitectura del HUD (`spawnPiece`, `collides`, `tryRotate`, `clearLines`, `restartDropTimer`, etc.).
- Redactar esta documentación (README).

---

## 📁 Estructura del proyecto

```
tetris-deluxe/
├── index.html          # Estructura del juego (HTML), enlaza style.css y script.js
├── style.css            # Todos los estilos: tema cyberpunk, paneles, HUD, responsive
├── script.js            # Toda la lógica del juego: piezas, colisiones, puntaje, controles
├── assets/              # (reservado para imágenes/sonidos futuros)
├── README.md            # Este documento
├── .gitignore
└── vercel.json           # Configuración mínima para despliegue estático en Vercel
```

No requiere `.env`, API Keys, ni dependencias de `npm` para funcionar: es un sitio 100% estático. `index.html` carga `style.css` y `script.js` mediante rutas relativas, así que los 3 archivos deben mantenerse en la misma carpeta.

---

## 🚀 Cómo ejecutarlo localmente

Simplemente abre `index.html` en tu navegador, o usa un servidor local (ej. con la extensión **Live Server** de VS Code) para evitar restricciones de `file://` en algunos navegadores.

---

## 📤 Publicar en GitHub

1. Crea un repositorio público en GitHub, por ejemplo `tetris-deluxe`.
2. Sube todos los archivos de esta carpeta (`index.html`, `README.md`, `assets/`, etc.) a la rama principal (`main`).

```bash
git init
git add .
git commit -m "TETRIS DELUXE: primer commit"
git branch -M main
git remote add origin https://github.com/tu-usuario/tetris-deluxe.git
git push -u origin main
```

## 🌐 Publicar en GitHub Pages

1. En el repositorio, entra a **Settings → Pages**.
2. En **Source**, selecciona la rama `main` y la carpeta raíz `/ (root)`.
3. Guarda los cambios y espera unos minutos.
4. Verifica el juego en:
   `https://tu-usuario.github.io/tetris-deluxe`

## ▲ Publicar en Vercel

1. Entra a [vercel.com](https://vercel.com) e importa el repositorio `tetris-deluxe` desde GitHub.
2. Selecciona **Other / Static** como framework preset (no requiere build command).
3. Despliega.
4. Verifica el juego en:
   `https://tetris-deluxe.vercel.app` (la URL exacta la asigna Vercel)

---

## 🔐 Nota sobre variables de entorno

Este proyecto **no requiere `.env` ni API Keys**: todo el juego corre en el navegador con JavaScript puro y no realiza llamadas `fetch` a servicios externos. Otros proyectos del curso que sí consuman APIs (por ejemplo IA generativa) sí necesitarán un archivo `.env` para guardar sus credenciales de forma segura — este no es el caso aquí.

---

## 🔗 URLs del proyecto

- Repositorio GitHub: `https://github.com/tu-usuario/tetris-deluxe`
- GitHub Pages: `https://tu-usuario.github.io/tetris-deluxe`
- Vercel: `https://tetris-deluxe.vercel.app`
