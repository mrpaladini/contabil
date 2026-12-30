[Português](README.md) | **Español** | [English](README.en.md)

# Análisis de Balances con IA en HPE Private Cloud AI (PCAI)

Aplicación de demostración que lee estados financieros en PDF, calcula los indicadores, escribe un informe y responde
preguntas sobre la empresa, con un LLM alojado en PCAI. Todo corre en **un único contenedor**: pantallas, API, base de datos SQLite,
lectura de PDF escaneados (OCR) y exportación en PDF.

Este repositorio también es un **workshop**: lo lleva desde un Ubuntu Server 24.04 recién instalado hasta la aplicación corriendo en PCAI.

```
Ubuntu 24.04  →  Docker  →  imagen  →  Docker Hub  →  paquete Helm (.tgz)  →  Import Framework de PCAI  →  Configure
```

![Informe generado por la aplicación](docs/es/imagenes/informe.png)

## Por dónde empezar

| Documento | Para qué |
|---|---|
| [1. Procedimiento completo](docs/es/1-procedimiento.md) | Paso a paso, del servidor vacío a la aplicación abierta en PCAI. **Empiece aquí.** |
| [2. Cómo se hicieron la imagen y el chart](docs/es/2-como-se-hizo-el-chart.md) | Explica cada archivo, para que adapte otra aplicación a PCAI |
| [3. Referencia y guion de la demo](docs/es/3-referencia.md) | Valores del chart, pantallas y preguntas para presentar |
| [4. Solución de problemas](docs/es/4-solucion-de-problemas.md) | Síntomas, causas probables y correcciones |

¿Solo quiere ver la aplicación funcionando? Importe [`pacote-pronto/analise-balanco-0.3.0.tgz`](pacote-pronto/) a partir de la
[etapa 7 del procedimiento](docs/es/1-procedimiento.md#etapa-7-importar-en-pcai). Usa la imagen pública ya publicada.

## Qué hay en el repositorio

```
src/                     código de la aplicación (Next.js y TypeScript)
prisma/                  estructura de la base de datos
Dockerfile               receta de la imagen
chart/analise-balanco/   chart de Helm, usado para generar el paquete
pacote-pronto/           paquete Helm de ejemplo, ya generado
exemplos/                balance de una empresa ficticia, para probar
docs/                    documentación en portugués (pt), español (es) e inglés (en)
```

## Avisos

- Es una **demostración**: no tiene inicio de sesión, y quien tenga la URL ve los análisis. Téngalo en cuenta antes de enviar balances reales.
- La IA puede equivocarse. Verifique los números con el documento original antes de tomar cualquier decisión.
- Nunca guarde el token del LLM en el repositorio. Se informa en PCAI, en **Configure**.
