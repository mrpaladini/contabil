[Português](../pt/2-como-o-chart-foi-feito.md) | **Español** | [English](../en/2-how-the-chart-was-built.md)

# 2. Cómo se hicieron la imagen y el chart

Este documento explica las decisiones detrás de la imagen y del chart, para que usted adapte **otra** aplicación a PCAI.
Para solo instalar la aplicación, basta el [procedimiento](1-procedimiento.md).

## El camino de un análisis

```
navegador
   │  https://analise-balanco.<dominio>
   ▼
gateway Istio de PCAI          ya existe en PCAI
   │
   ▼
VirtualService                 templates/ezua/virtualService.yaml
   │
   ▼
Service                        templates/service.yaml
   │
   ▼
Pod con el contenedor          templates/deployment.yaml
   │   1. extrae el texto del PDF (con OCR en las páginas escaneadas)
   │   2. el LLM transcribe los valores; el código convierte las unidades
   │   3. el código calcula los indicadores, sin IA
   │   4. el LLM escribe el informe con los indicadores listos
   ▼
LLM en PCAI                    URL y token tomados de values.yaml y del Secret
```

Los cálculos quedan en el código porque los modelos de lenguaje se equivocan en las cuentas. En la traducción del informe, los números tampoco pasan por el modelo.

## Paso 1: preparar la aplicación

| Requisito | Cómo quedó en la aplicación |
|---|---|
| Configuración por variables de entorno | `src/lib/llm.ts` lee `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` y otras |
| API de LLM según el estándar de OpenAI | Usa `/v1/chat/completions` y `/v1/models` |
| Dirección para que Kubernetes sepa si está viva | `GET /api/health` |
| Forma de probar el LLM sin ver el token | `GET /api/llm/status?testar=true` |
| Escribir solo en carpetas conocidas | La base de datos y los PDF quedan en `/data` |

## Paso 2: el Dockerfile

El [Dockerfile](../../Dockerfile) tiene cuatro etapas. Solo la última se convierte en la imagen final; las demás sirven para compilar.

| Fragmento | Motivo |
|---|---|
| Etapa `deps` | Instala las bibliotecas. Solo se rehace cuando cambian `package-lock.json` o la base de datos |
| Etapa `prod` | Quita las bibliotecas que solo se usan para compilar |
| Etapa `build` | Compila la aplicación |
| `poppler-utils` y `tesseract-ocr-por` | Extraen el texto del PDF y leen páginas escaneadas en portugués |
| `playwright ... install --only-shell chromium` | Navegador sin interfaz, usado para exportar el informe en PDF |
| `chown 1000:1000 /data` | El usuario sin privilegios necesita escribir la base de datos |
| `USER 1000` | El contenedor no corre como root |
| `CMD` con `migrate deploy` | Crea o actualiza las tablas antes de iniciar |

El [.dockerignore](../../.dockerignore) ignora todo, menos los archivos listados. Así ningún `.env`, base de datos o PDF entra en la imagen por error.

## Paso 3: la estructura del chart

```
chart/analise-balanco/
  Chart.yaml                  nombre y versiones
  values.yaml                 todo lo que el usuario puede cambiar
  .helmignore                 archivos que no entran en el paquete
  templates/
    _helpers.tpl              nombres y etiquetas usados por los demás archivos
    deployment.yaml           corre el contenedor
    service.yaml              dirección interna
    secret.yaml               guarda el token del LLM
    pvc.yaml                  disco permanente
    NOTES.txt                 mensaje después de la instalación
    ezua/virtualService.yaml  dirección externa en PCAI
```

Helm combina los `templates` con `values.yaml`. Por ejemplo, `{{ .Values.image.tag }}` en un template se convierte en el valor
de `image.tag`. Por eso se puede configurar el LLM en PCAI sin generar otro paquete.

### Chart.yaml

- `version` es la versión del **chart**. Auméntela con cada cambio en el chart.
- `appVersion` es la versión de la **aplicación**. Se usa como tag de la imagen cuando `image.tag` está vacío.

### values.yaml

Además de lo habitual en cualquier chart, está la sección que usa PCAI:

```yaml
ezua:
  domainName: "${DOMAIN_NAME}"
  autoHelm: false
  virtualService:
    endpoint: "analise-balanco.${DOMAIN_NAME}"
    istioGateway: "istio-system/ezaf-gateway"
    timeout: 3600s
```

PCAI reemplaza `${DOMAIN_NAME}` por el dominio del entorno y usa `endpoint` como dirección de la aplicación.

### deployment.yaml

- **Una réplica**, con `strategy: Recreate`: la base de datos es un archivo SQLite y no puede tener dos pods escribiendo al mismo tiempo.
- **Etiquetas `hpe-ezua/type` y `hpe-ezua/app`** en el Deployment y en los pods: con ellas, PCAI sigue el estado de la aplicación. Sin ellas, el estado puede quedar en **Unknown**.
- **`checksum/llm`**: cambia cuando cambia el token, lo que hace que el pod reinicie con el token nuevo.
- **Seguridad**: sin root, sin privilegios adicionales y con el sistema de archivos de solo lectura. Solo `/data`, `/tmp` y la caché de la aplicación aceptan escritura.
- **`readinessProbe` y `livenessProbe`** llaman a `/api/health`. La primera habilita el tráfico; la segunda reinicia el contenedor bloqueado. Ninguna depende del LLM, así que la aplicación queda **Ready** incluso antes de configurar el modelo.

### secret.yaml

Guarda `llm.apiKey` en un Secret, en lugar de dejarla a la vista en el Deployment. Quien abra **Configure** en PCAI todavía verá el valor
ingresado. Para evitarlo, cree el Secret por fuera, con la clave `LLM_API_KEY`, e indique su nombre en `llm.existingSecret`.

### pvc.yaml

Pide a PCAI un disco de 5 Gi, montado en `/data`. Es lo que conserva los análisis cuando el pod reinicia, incluso después de un **Configure**.

### ezua/virtualService.yaml

Publica la aplicación en el gateway de PCAI. Sin él, la aplicación corre, pero no tiene dirección externa.
El `timeout` es alto (3600 s) porque generar un análisis es una única solicitud, que dura hasta que el LLM termina.

## Paso 4: validar

| Comando | Qué verifica |
|---|---|
| `helm lint` | Estructura y sintaxis del chart |
| `helm template` | Resultado final, sin instalar |
| `helm package` | Genera el `.tgz` |

La [etapa 6 del procedimiento](1-procedimiento.md#etapa-6-generar-el-paquete-helm) muestra los comandos completos.

## Adaptar a otra aplicación

1. Copie `chart/analise-balanco` con el nombre de la nueva aplicación.
2. Reemplace `analise-balanco` por el nuevo nombre en `Chart.yaml`, `values.yaml` y en **todos** los templates, incluido `_helpers.tpl`.
3. Ajuste `image.repository`, `image.tag` y el puerto: `containerPort` en `deployment.yaml` y `service.port` en `values.yaml`.
4. Ajuste las variables de entorno en `deployment.yaml` a las que lee su aplicación.
5. Apunte las dos probes a una dirección que su aplicación responda.
6. Mantenga las etiquetas `hpe-ezua` y `ezua/virtualService.yaml`.
7. Revise `resources`: esta aplicación usa hasta 2 CPU y 2 Gi, por el OCR y la exportación en PDF.
8. Ejecute `helm lint` y `helm template` antes de generar el paquete.

Próximo documento: [3. Referencia y guion de la demo](3-referencia.md).
