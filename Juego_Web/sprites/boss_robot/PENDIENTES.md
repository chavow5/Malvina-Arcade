# Robot villano — pendientes de sprites

## Estado actual (2026-12-10)
- **Bloqueo temporal del generador de imágenes:** ya no es límite de cuota (429), pero `gemini-nano-banana-3` devolvió `HTTP 503 UNAVAILABLE (No capacity available on the server)` tanto en lote como en un pedido individual.
- **Ya resuelto sin regenerar imágenes:**
  - `villano_attack.png` reescalado a `1.22×` para igualar el ancho del casco con `villano_idle.png` (antes se achicaba ~19% al atacar).
  - Todos los sprites re-procesados en lienzo uniforme **`860×760`** (pies en `y=730`, centro del torso en `x=460`) sin recortes.
  - Animación de golpe/electrocución con **2 cuadros alternados** (`villano_hurt.png` y `villano_hurt2.png`).
  - Curva suave de lanzamiento y recuperación en el ataque (`Math.sin`) y marcha pesada con balanceo alternado + aplastamiento por pisada.
  - Secuencia de **derrota con colapso, humo y chispas** (`defeatTimer`, 95 frames) ya programada en `logica.js` (usa `hurt`/`hurt2` tumbándose y está lista para mostrar `villano_defeat.png` apenas se agregue `'defeat'` a `BOSS_ROBOT_POSE_NAMES`).
  - `villano_jump.png` ya tiene propulsores en las botas, delantal flameando y buena altura (no hace falta rehacerlo salvo que quieras rodillas aún más flexionadas).

## Pendientes para generar cuando vuelva el servidor (`503`)
1. **Caminar A** (`villano_walk1.png`) — *prioridad*: redibujar cuerpo completo con zancada larga hacia la izquierda, pierna trasera extendida en punta, torso inclinado y brazos cruzados (cucurucho abajo/atrás, puño adelante).
2. **Caminar B** (`villano_walk2.png`) — *prioridad*: zancada opuesta bien marcada (la otra pierna adelante y la de atrás impulsando, cucurucho alto/adelante, puño atrás).
3. **Derrota** (`villano_defeat.png`) — *prioridad*: arrodillado/desplomado en el suelo, visor rajado con ojos `X X` apagándose, humo grueso y el cucurucho caído y apagado adelante.
4. **Intro / risa malvada** (`villano_intro.png`) — *opcional*: para cuando Analía entra a la arena.
5. **Golpeado con mayor retroceso** (`villano_hurt.png`) — *opcional*: ya se anima alternando `hurt`/`hurt2`, pero se puede exagerar el torso echado hacia atrás.

## Cómo integrar un sprite nuevo
- Referencia del personaje: `referencia_villano_base.jpg` (en esta carpeta).
- Pedir la pose en 3:4 (`864×1152`), fondo verde sólido `#00FF00`, mirando a la **IZQUIERDA**, contorno negro grueso cerrando toda la silueta (incluida la llama).
- Sacar fondo verde y alinear (`860×760`, ancla `x=460, y=730`) con `herramientas/process_frames.py`:
  `python herramientas/process_frames.py idle=<idle.jpg> walk1=<...> walk2=<...> attack@1.22=<...> defeat=<...>`
  (si alguna pose sale más chica o grande en cámara, agregar `@factor` para igualar el ancho del casco con `idle`).
- Para sumar `defeat`, además agregar `'defeat'` a `BOSS_ROBOT_POSE_NAMES` en `Juego_Web/logica.js`.
