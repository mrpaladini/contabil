[Português](../pt/2-como-o-chart-foi-feito.md) | [Español](../es/2-como-se-hizo-el-chart.md) | **English**

# 2. How the image and the chart were built

This document explains the decisions behind the image and the chart, so you can adapt **another** application to PCAI.
To just install the application, the [procedure](1-procedure.md) is enough.

## The path of an analysis

```
browser
   │  https://analise-balanco.<domain>
   ▼
PCAI Istio gateway             already exists in PCAI
   │
   ▼
VirtualService                 templates/ezua/virtualService.yaml
   │
   ▼
Service                        templates/service.yaml
   │
   ▼
Pod with the container         templates/deployment.yaml
   │   1. extracts the text from the PDF (with OCR on scanned pages)
   │   2. the LLM transcribes the values; the code converts the units
   │   3. the code calculates the indicators, without AI
   │   4. the LLM writes the report from the finished indicators
   ▼
LLM in PCAI                    URL and token from values.yaml and the Secret
```

The calculations are done in code because language models make arithmetic mistakes. When the report is translated, the numbers don't go through the model either.

## Part 1: prepare the application

| Requirement | How the application meets it |
|---|---|
| Configuration through environment variables | `src/lib/llm.ts` reads `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` and others |
| LLM API following the OpenAI standard | Uses `/v1/chat/completions` and `/v1/models` |
| Address for Kubernetes to know it is alive | `GET /api/health` |
| A way to test the LLM without seeing the token | `GET /api/llm/status?testar=true` |
| Write only to known folders | The database and the PDFs are kept in `/data` |

## Part 2: the Dockerfile

The [Dockerfile](../../Dockerfile) has four stages. Only the last one becomes the final image; the others are used to compile.

| Part | Reason |
|---|---|
| `deps` stage | Installs the libraries. Only redone when `package-lock.json` or the database changes |
| `prod` stage | Removes the libraries used only to compile |
| `build` stage | Compiles the application |
| `poppler-utils` and `tesseract-ocr-por` | Extract the text from the PDF and read scanned pages in Portuguese |
| `playwright ... install --only-shell chromium` | Browser with no interface, used to export the report as PDF |
| `chown 1000:1000 /data` | The unprivileged user needs to write the database |
| `USER 1000` | The container does not run as root |
| `CMD` with `migrate deploy` | Creates or updates the tables before starting |

The [.dockerignore](../../.dockerignore) ignores everything except the listed files. This way no `.env`, database or PDF ends up in the image by mistake.

## Part 3: the chart structure

```
chart/analise-balanco/
  Chart.yaml                  name and versions
  values.yaml                 everything the user can change
  .helmignore                 files left out of the package
  templates/
    _helpers.tpl              names and labels used by the other files
    deployment.yaml           runs the container
    service.yaml              internal address
    secret.yaml               stores the LLM token
    pvc.yaml                  permanent disk
    NOTES.txt                 message after installation
    ezua/virtualService.yaml  external address in PCAI
```

Helm combines the `templates` with `values.yaml`. For example, `{{ .Values.image.tag }}` in a template becomes the value
of `image.tag`. That is why you can configure the LLM in PCAI without generating another package.

### Chart.yaml

- `version` is the **chart** version. Increase it with every chart change.
- `appVersion` is the **application** version. It becomes the image tag when `image.tag` is empty.

### values.yaml

Besides what is common to any chart, there is the section PCAI uses:

```yaml
ezua:
  domainName: "${DOMAIN_NAME}"
  autoHelm: false
  virtualService:
    endpoint: "analise-balanco.${DOMAIN_NAME}"
    istioGateway: "istio-system/ezaf-gateway"
    timeout: 3600s
```

PCAI replaces `${DOMAIN_NAME}` with the environment's domain and uses `endpoint` as the application address.

### deployment.yaml

- **One replica**, with `strategy: Recreate`: the database is an SQLite file and cannot have two pods writing at the same time.
- **`hpe-ezua/type` and `hpe-ezua/app` labels** on the Deployment and the pods: PCAI uses them to track the application status. Without them, the status may stay **Unknown**.
- **`checksum/llm`**: changes when the token changes, which makes the pod restart with the new token.
- **Security**: no root, no extra privileges and a read-only file system. Only `/data`, `/tmp` and the application cache accept writes.
- **`readinessProbe` and `livenessProbe`** call `/api/health`. The first lets traffic in; the second restarts a stuck container. Neither depends on the LLM, so the application becomes **Ready** even before the model is configured.

### secret.yaml

Stores `llm.apiKey` in a Secret, instead of leaving it visible in the Deployment. Anyone who opens **Configure** in PCAI will still see the value
that was entered. To avoid this, create the Secret separately, with the key `LLM_API_KEY`, and put its name in `llm.existingSecret`.

### pvc.yaml

Asks PCAI for a 5 Gi disk, mounted at `/data`. This is what keeps the analyses when the pod restarts, including after a **Configure**.

### ezua/virtualService.yaml

Publishes the application on the PCAI gateway. Without it, the application runs but has no external address.
The `timeout` is high (3600 s) because generating an analysis is a single request, which lasts until the LLM finishes.

## Part 4: validate

| Command | What it checks |
|---|---|
| `helm lint` | Chart structure and syntax |
| `helm template` | Final result, without installing |
| `helm package` | Generates the `.tgz` |

[Step 6 of the procedure](1-procedure.md#step-6-generate-the-helm-package) shows the complete commands.

## Adapt it to another application

1. Copy `chart/analise-balanco` with the name of the new application.
2. Replace `analise-balanco` with the new name in `Chart.yaml`, `values.yaml` and **all** the templates, including `_helpers.tpl`.
3. Adjust `image.repository`, `image.tag` and the port: `containerPort` in `deployment.yaml` and `service.port` in `values.yaml`.
4. Change the environment variables in `deployment.yaml` to the ones your application reads.
5. Point both probes to an address your application responds to.
6. Keep the `hpe-ezua` labels and `ezua/virtualService.yaml`.
7. Review `resources`: this application uses up to 2 CPUs and 2 Gi, because of the OCR and the PDF export.
8. Run `helm lint` and `helm template` before generating the package.

Next document: [3. Reference and demo script](3-reference.md).
