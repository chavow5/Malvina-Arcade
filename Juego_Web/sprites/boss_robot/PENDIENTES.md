# Robot villano — pendientes para pedir cuando vuelva la cuota de imágenes

La cuota de generación de imágenes se agotó el 2026-12-09 (~21:00) y se renueva a las ~00:30 del 2026-12-10.

## Rehacer (quedaron flojas)
1. **Caminar B** (`villano_walk2.png`): quedó casi igual a idle. Pedir el paso contrario bien marcado: otra pierna adelante, talón de atrás levantado, brazo del cucurucho adelante y puño atrás.
2. **Caminar A** (`villano_walk1.png`): paso muy leve. Pedir paso más largo, torso más inclinado y brazos que se muevan.
3. **Salto** (`villano_jump.png`): parecido al ataque. Pedir que el cuerpo suba más y las rodillas se doblen más hacia el pecho.
4. **Golpeado** (`villano_hurt.png`): se nota poco. Pedir cabeza y torso bien echados atrás, brazo del cucurucho abierto y llama más chica.

## Poses nuevas
5. **Derrota**: caído o chispeando, visor apagándose (hoy el jefe desaparece de golpe).
6. **Intro / risa malvada**: para cuando Analía entra a la arena.
7. **Caminar C y D** (opcional): 4 pasos en vez de 2, caminata más fluida.

## Otros
8. **Bola de fuego** ilustrada (2 o 3 cuadros de animación). Hoy se dibuja por código.

## Prioridad
Primero 1, 2 y 5. El resto mejora el detalle.

## Cómo se integra cada sprite
- Referencia de estilo/personaje: `referencia_villano_base.jpg` (en esta carpeta).
- Cada pose se pide en 864x1152, fondo verde #00FF00, mirando a la IZQUIERDA, mismo personaje y escala.
- Para sacarle el fondo y alinearla (720x760, pies en y=730, cuerpo centrado en x=360) usar `herramientas/process_frames.py`:
  `python process_frames.py idle=<idle.jpg> walk1=<...> walk2=<...> attack=<...> jump=<...> hurt=<...>`
  (el nombre `idle` es obligatorio porque define la escala; el resultado se guarda como `villano_<nombre>.png`).
- Una pose nueva (derrota, intro) además requiere sumarla a `BOSS_ROBOT_POSE_NAMES` y a la lógica de pose en `logica.js`.
