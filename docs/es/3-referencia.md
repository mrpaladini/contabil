[Português](../pt/3-referencia.md) | **Español** | [English](../en/3-reference.md)

# 3. Referencia y guion de la demo

## Pantallas

| Pantalla | Dirección | Qué muestra |
|---|---|---|
| Empresas analizadas | `/` | Lista de los análisis ya hechos |
| Nuevo análisis | `/empresas/nova` | Envío de 1 a 10 PDF, de hasta 30 MB cada uno, de la misma empresa |
| Informe | `/empresas/<número>` | Indicadores, gráficos, informe en 7 secciones y asistente |
| Prueba del LLM | `/api/llm/status?testar=true` | Si el modelo responde |

Las banderas en la esquina superior derecha cambian pantallas, informe, asistente y PDF entre portugués, español e inglés.

![Informe](imagenes/informe.png)

## Guion sugerido para la presentación

Use el balance ficticio [`cafe-serra-azul-2025.pdf`](../../exemplos/cafe-serra-azul-2025.pdf).

1. **El documento.** Abra el PDF y muestre que es un balance común, con tablas y notas explicativas.
2. **El análisis.** Envíe el PDF en **Nuevo Análisis**. Mientras se procesa, explique que el texto va solo al LLM de PCAI.
3. **Los números.** Compare un valor de la tabla con el PDF. Los cálculos los hace el código, no la IA.
4. **El informe.** Muestre el veredicto y la sección de endeudamiento.
5. **El asistente.** Pregunte:
   - `¿Por qué bajó la caja en 2025?`
   - `¿Cuánto debe la empresa a los bancos, a corto y a largo plazo?`
   - `¿Cuáles son los principales riesgos citados en las notas?`
   - `¿Cuál será la utilidad de 2027?` (el asistente debe decir que la información no está disponible)
6. **Idiomas.** Cambie la bandera. El informe se traduce sin alterar los números.
7. **PDF.** Haga clic en **Descargar PDF**.

![Asistente de IA](imagenes/asistente.png)

## Límites

- **La IA puede equivocarse.** Verifique los números con el documento original, sobre todo en PDF escaneados: el OCR puede confundir dígitos.
- **Documentos en portugués.** El OCR de la imagen lee portugués. Las pantallas y el informe funcionan en los tres idiomas.
- **Documentos largos.** Si el texto no cabe en la ventana de contexto del modelo, la aplicación mantiene las páginas con los estados financieros y descarta las menos relevantes.
- **Sin inicio de sesión.** Quien tenga la URL ve todos los análisis y puede enviar documentos.
- **No es una recomendación de inversión.**

## Valores del chart

Están en `chart/analise-balanco/values.yaml` y pueden cambiarse en PCAI, en **Configure**.

| Valor | Predeterminado | Para qué sirve |
|---|---|---|
| `llm.baseUrl` | vacío | URL del LLM, con o sin `/v1` |
| `llm.apiKey` | vacío | Token del LLM |
| `llm.model` | vacío | Nombre del modelo. Vacío usa el primero de `/v1/models` |
| `llm.thinking` | `"false"` | `"false"` desactiva el razonamiento de Qwen y similares, para respuestas más rápidas. Vacío no envía el parámetro |
| `llm.reasoningEffort` | vacío | Para modelos servidos con Ollama: `"none"` desactiva el razonamiento |
| `llm.contextTokens` | vacío | Ventana de contexto del modelo. Vacío usa la que informe el endpoint, o 32768 |
| `llm.maxTokens` | `16000` | Límite por respuesta. Nunca supera 1/3 de la ventana de contexto |
| `llm.timeoutSeconds` | `900` | Espera máxima por respuesta del LLM |
| `llm.existingSecret` | vacío | Secret ya existente con la clave `LLM_API_KEY`. Reemplaza a `llm.apiKey` |
| `tls.verify` | `true` | `false` acepta un certificado no confiable. Úselo solo en pruebas |
| `tls.caConfigMap` | vacío | ConfigMap con el certificado raíz de PCAI |
| `tls.caKey` | `ezaf-root-ca.crt` | Nombre del archivo dentro de ese ConfigMap |
| `image.repository` | `docker.io/marciopaladini/analise-balanco` | Imagen, sin la tag |
| `image.tag` | `"1.1.0"` | Versión de la imagen |
| `imagePullSecrets` | `[]` | Credencial para un repositorio privado |
| `persistence.enabled` | `true` | `false` pierde los análisis cada vez que el pod reinicia |
| `persistence.size` | `5Gi` | Tamaño del disco |
| `persistence.storageClass` | vacío | Clase de almacenamiento. Vacío usa la predeterminada |
| `ezua.virtualService.endpoint` | `analise-balanco.${DOMAIN_NAME}` | Dirección de la aplicación |
| `ezua.virtualService.timeout` | `3600s` | Duración máxima de una solicitud |
| `resources` | hasta 2 CPU y 2 Gi | Límites del contenedor |

Próximo documento: [4. Solución de problemas](4-solucion-de-problemas.md).
