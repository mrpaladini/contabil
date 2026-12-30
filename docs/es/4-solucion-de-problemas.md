[Português](../pt/4-solucao-de-problemas.md) | **Español** | [English](../en/4-troubleshooting.md)

# 4. Solución de problemas

## En el servidor Ubuntu

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| `permission denied while trying to connect to the Docker daemon socket` | Su sesión todavía no tiene el grupo `docker` | Salga con `exit` y entre de nuevo por SSH. `id` debe listar `docker` |
| `Cannot connect to the Docker daemon` | El servicio está detenido | `sudo systemctl enable --now docker` y `sudo systemctl status docker` |
| `Unable to locate package docker-ce` | No se agregó el repositorio | Repita los pasos 2.2 y 2.3 y ejecute `sudo apt update` |
| `Could not get lock /var/lib/dpkg/lock-frontend` | Ubuntu se está actualizando solo | Espere unos minutos e intente de nuevo |
| `no space left on device` | Disco lleno | Repita el paso 1.5. Para liberar espacio: `docker builder prune -f` |
| El build se detiene sin un mensaje claro o muestra `Killed` | Falta de memoria | Verifique con `free -h`. Use un servidor con 8 GB |
| `failed to read dockerfile` | Terminal en la carpeta equivocada | `cd ~/contabil` |
| `port is already allocated` | El puerto 3100 está en uso | Use `-p 3101:3100` y abra el puerto 3101 |
| `The container name "/analise" is already in use` | La prueba anterior todavía existe | `docker rm -f analise` |
| El navegador no abre `http://IP_DEL_SERVIDOR:3100` | Firewall de la red o de la nube, o contenedor detenido | Pruebe en el servidor con `curl http://localhost:3100/api/health`. Si responde, habilite el puerto 3100 en la red |
| La página no abre y `curl` también falla | La aplicación no inició | `docker logs analise` |
| `denied: requested access to the resource is denied` en el push | Sin sesión iniciada, o nombre de usuario equivocado en la imagen | Ejecute `docker login` y verifique el nombre usado en `-t` |
| `invalid reference format` | Mayúsculas en el nombre de la imagen, o no se reemplazó `SU_USUARIO` | Use solo minúsculas, sin espacios |
| `toomanyrequests` al descargar imágenes | Límite de descargas de Docker Hub | Ejecute `docker login` e intente de nuevo |
| `Chart.yaml file is missing` en Helm | Docker no encontró la carpeta | Ejecute desde `~/contabil` |
| Error de `parse` o `YAML` en Helm | Se cambiaron espacios en `values.yaml` | Compare con el original: `git diff chart/analise-balanco/values.yaml` |

## Servidor detrás de un proxy

Reemplace `http://PROXY:PUERTO` por la dirección del proxy de su empresa. Son tres configuraciones, porque cada programa lee la suya.

**1. Para `apt`:**

```bash
sudo tee /etc/apt/apt.conf.d/95proxy > /dev/null <<'EOF'
Acquire::http::Proxy "http://PROXY:PUERTO";
Acquire::https::Proxy "http://PROXY:PUERTO";
EOF
```

**2. Para `curl` y `git`**, en la sesión actual:

```bash
export http_proxy=http://PROXY:PUERTO https_proxy=http://PROXY:PUERTO no_proxy=localhost,127.0.0.1
```

En los comandos con `sudo curl`, use `sudo -E curl`, para que `sudo` mantenga esas variables.

**3. Para Docker**, después de la etapa 2. El primer archivo sirve para descargar y enviar imágenes; el segundo, para `docker build`.
Si alguno de los dos ya existe, edítelo en lugar de reemplazarlo.

```bash
sudo tee /etc/docker/daemon.json > /dev/null <<'EOF'
{
  "proxies": {
    "http-proxy": "http://PROXY:PUERTO",
    "https-proxy": "http://PROXY:PUERTO",
    "no-proxy": "localhost,127.0.0.1"
  }
}
EOF
sudo systemctl restart docker
```

```bash
mkdir -p ~/.docker
tee ~/.docker/config.json > /dev/null <<'EOF'
{
  "proxies": {
    "default": {
      "httpProxy": "http://PROXY:PUERTO",
      "httpsProxy": "http://PROXY:PUERTO",
      "noProxy": "localhost,127.0.0.1"
    }
  }
}
EOF
```

Si aparecen errores de certificado, el proxy inspecciona el tráfico. Pida al equipo de red que habilite las direcciones de Docker, GitHub, npm y Playwright.

## En la importación

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| No aparece **Import Framework** | Usuario sin perfil de administrador | Pida el acceso al administrador de PCAI |
| La versión del chart ya existe | Se envió antes la misma `version` | Aumente `version` en `Chart.yaml` y genere otro paquete |
| Estado con error o que no llega a **Ready** | Muchas veces no se descargó la imagen (`ImagePullBackOff`) | Verifique `image.repository` e `image.tag`, y si la tag abre en Docker Hub en una ventana de incógnito |
| Imagen correcta, pero no se descarga | PCAI no tiene salida a internet o Docker Hub limitó las descargas | Hable con el administrador. La imagen puede estar en un registro interno; cambie `image.repository` |
| Pod detenido en `Pending` | Disco no creado, o falta de CPU y memoria | Pida al administrador una clase de almacenamiento e indíquela en `persistence.storageClass` |
| Error `exec format error` | Imagen creada para otra arquitectura | Repita la etapa 4 con `--platform linux/amd64` |

Si el administrador tiene `kubectl`, estos comandos muestran la causa exacta:

```bash
kubectl get pods,pvc -n analise-balanco
```

```bash
kubectl describe pod -n analise-balanco -l app.kubernetes.io/name=analise-balanco
```

```bash
kubectl logs -n analise-balanco -l app.kubernetes.io/name=analise-balanco
```

## En el modelo

Abra `https://analise-balanco.<dominio>/api/llm/status?testar=true` y lea el campo `erro`.

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| `url` viene `null` | `llm.baseUrl` vacío | Complételo en **Configure** |
| HTTP 401 o 403 | Token equivocado, vencido o sin permiso | Pida otro token y cambie `llm.apiKey` |
| HTTP 404 | URL o nombre del modelo equivocado | Verifique `llm.baseUrl` y `llm.model` |
| Error de certificado (`unable to verify the first certificate`) | El pod no confía en el certificado del endpoint | Indique `tls.caConfigMap`. Para una prueba rápida, `tls.verify: false` |
| No fue posible conectar con el LLM | URL equivocada, o PCAI no alcanza la dirección | Verifique la URL y pida al administrador que revise la red |
| Tiempo agotado | Modelo apagado, iniciando o lento | Intente de nuevo. Si continúa, aumente `llm.timeoutSeconds` |

## En los análisis

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| No fue posible leer texto en este PDF | Escaneo deficiente o PDF con contraseña | Envíe una versión más nítida y sin contraseña |
| No fue posible identificar datos financieros | El PDF no trae balance, estado de resultados ni flujo de caja | Envíe los estados financieros completos |
| La respuesta del LLM fue cortada por el límite de tokens | Ventana de contexto pequeña | Aumente `llm.maxTokens` y verifique `llm.contextTokens` |
| Números equivocados | El modelo o el OCR confundió valores | Compare con el PDF, pruebe un archivo digital en lugar de uno escaneado o use un modelo más grande |
| Análisis muy lentos | Razonamiento del modelo activado | Mantenga `llm.thinking: "false"`. En Ollama, use `llm.reasoningEffort: "none"` |
| Desaparecieron los análisis | `persistence.enabled` desactivado, o se eliminó la aplicación | Mantenga `persistence.enabled: true` |

## Imagen en un repositorio privado

Necesita `kubectl` y un token de acceso de Docker Hub con permiso de lectura.

1. Cree la credencial en el namespace de la aplicación. El namespace debe existir.

```bash
kubectl create secret docker-registry dockerhub -n analise-balanco --docker-server=https://index.docker.io/v1/ --docker-username=SU_USUARIO --docker-password=TOKEN_DE_DOCKER_HUB
```

2. Indíquela en los valores del chart:

```yaml
imagePullSecrets:
  - name: dockerhub
```

---

Volver al [inicio](../../README.es.md).
