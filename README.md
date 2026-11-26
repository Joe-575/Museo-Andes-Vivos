# Andes Vivos
Museo virtual de los volcanes y sismos del Ecuador (Semiótica, Proyecto 2, EPN).

## Correr
    npm install
    npm run dev          # abre la URL; usa #sala1 al final para saltar de sala

## Publicar
1. Sube el repo a GitHub (rama `main`).
2. Settings → Pages → Source: **GitHub Actions**.
3. Cada `git push` despliega solo.

## Voces
Pon los audios en `public/audio/<id>.mp3` (los ids están en `src/data/guion.json`, ej. `u1`, `s1_2`).
Si un audio no existe, se usa la voz del navegador con la pronunciación del campo `habla`.

## Estructura
- `src/data/guion.json`: textos, subtítulos, pronunciación y signos por sala.
- `src/rooms/`: una sala por archivo (`export default function(ctx)`).
- `src/core/`: controles, audio, interfaz, bitácora y efectos.
