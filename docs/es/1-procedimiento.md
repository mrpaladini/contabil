[Português](../pt/1-procedimento.md) | **Español** | [English](../en/1-procedure.md)

# 1. Procedimiento completo: de Ubuntu 24.04 a PCAI

Usted empieza con un Ubuntu Server 24.04 recién instalado y termina con la aplicación corriendo en su PCAI, con **su** imagen y **su** paquete Helm.

| Etapa | Dónde | Resultado |
|---|---|---|
| [1. Preparar el servidor](#etapa-1-preparar-el-servidor) | Servidor Ubuntu | Sistema actualizado y con espacio en disco |
| [2. Instalar Docker](#etapa-2-instalar-docker) | Servidor Ubuntu | `docker` funcionando sin `sudo` |
| [3. Descargar el proyecto](#etapa-3-descargar-el-proyecto) | Servidor Ubuntu | Carpeta `contabil` |
| [4. Crear y probar la imagen](#etapa-4-crear-y-probar-la-imagen) | Servidor Ubuntu | Aplicación abierta en el navegador |
| [5. Publicar la imagen](#etapa-5-publicar-la-imagen-en-docker-hub) | Docker Hub | Imagen que PCAI puede descargar |
| [6. Generar el paquete Helm](#etapa-6-generar-el-paquete-helm) | Servidor Ubuntu | Archivo `analise-balanco-0.5.0.tgz` |
| [7. Importar en PCAI](#etapa-7-importar-en-pcai) | PCAI | Aplicación instalada |
| [8. Configurar el modelo](#etapa-8-configurar-el-modelo) | PCAI | LLM respondiendo |
| [9. Generar el primer análisis](#etapa-9-generar-el-primer-análisis) | PCAI | Informe listo |
| [10. Cambiar después](#etapa-10-cambiar-la-configuración-o-la-versión) | PCAI | Otro modelo o nueva versión |

**Tres términos para empezar**

- **Imagen**: la aplicación empaquetada con todo lo que necesita para correr. Un **contenedor** es la imagen en ejecución.
- **Chart de Helm**: los archivos que le dicen a Kubernetes, la base de PCAI, cómo correr esa imagen.
- **Paquete Helm**: el chart comprimido en un `.tgz`. Ese es el archivo que se envía a PCAI.

**Lo que necesita tener**

| Ítem | Observación |
|---|---|
| Servidor con Ubuntu Server 24.04 | Físico o virtual, x86 de 64 bits. Sugerencia: 4 CPU, 8 GB de memoria y 40 GB libres en disco |
| Usuario con `sudo` en el servidor | El usuario creado al instalar Ubuntu ya lo tiene |
| Salida del servidor a internet | Para descargar paquetes de Ubuntu, Docker, GitHub y npm |
| Cuenta en [Docker Hub](https://hub.docker.com/) | Gratuita. Anote el nombre de usuario |
| Una computadora con navegador | Para abrir la aplicación y PCAI |
| Usuario **administrador** en PCAI | Solo los administradores importan frameworks |
| URL y token del LLM | Solo en la etapa 8. Pídalos a quien administra los modelos en su PCAI |

**Cómo leer los comandos**

- Ejecute un bloque a la vez, en la terminal del servidor, y espere a que termine antes del siguiente.
- Reemplace `SU_USUARIO` por su usuario de Docker Hub, en minúsculas.
- Reemplace `USUARIO` por su usuario de Ubuntu e `IP_DEL_SERVIDOR` por la dirección del servidor.

---

## Etapa 1: preparar el servidor

**1.1. Averigüe la dirección del servidor.** Entre por la consola, con el usuario creado en la instalación, y ejecute:

```bash
hostname -I
```

La primera dirección es la `IP_DEL_SERVIDOR`.

**1.2. Active el acceso remoto.** Omita este paso si marcó **Install OpenSSH server** al instalar Ubuntu.

```bash
sudo apt update
sudo apt install -y openssh-server
sudo systemctl enable --now ssh
```

Ahora conéctese desde su computadora, por PowerShell (Windows) o por la terminal (Linux y macOS). Así es fácil copiar y pegar los comandos:

```
ssh USUARIO@IP_DEL_SERVIDOR
```

**1.3. Verifique el sistema.**

```bash
grep PRETTY_NAME /etc/os-release
dpkg --print-architecture
```

Lo esperado es `Ubuntu 24.04` y `amd64`.

**1.4. Actualice el sistema e instale lo básico.**

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y git curl ca-certificates nano
```

Si aparece una pantalla que pregunta qué servicios reiniciar, presione `Enter` para aceptar. Después, reinicie el servidor y conéctese de nuevo:

```bash
sudo reboot
```

**1.5. Verifique el espacio en disco.**

```bash
df -h /
```

La columna **Avail** debe mostrar al menos 25 GB. El instalador de Ubuntu suele usar solo una parte del disco. Si falta espacio, vea cuánto queda sin uso, en la columna **VFree**:

```bash
sudo vgs
```

Si hay espacio en **VFree**, este comando se lo entrega al sistema, sin borrar nada:

```bash
sudo lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
```

> Si `sudo vgs` no muestra nada, su disco no usa LVM. En ese caso, amplíe el disco o use otro servidor.

**1.6. Verifique la conexión a internet.**

```bash
curl -sI https://download.docker.com | head -1
curl -sI https://github.com | head -1
```

Las dos respuestas deben traer `200`. Si su empresa usa proxy, vea [Servidor detrás de un proxy](4-solucion-de-problemas.md#servidor-detrás-de-un-proxy) antes de continuar.

## Etapa 2: instalar Docker

Estos pasos siguen la [documentación oficial de Docker](https://docs.docker.com/engine/install/ubuntu/). Instalan Docker Engine y la línea de comandos (Docker CLI), sin interfaz gráfica.

**2.1. Elimine paquetes que puedan entrar en conflicto.** En un servidor nuevo, el comando no encuentra nada que eliminar.

```bash
sudo apt remove -y $(dpkg --get-selections docker.io docker-compose docker-compose-v2 docker-doc docker-buildx podman-docker containerd runc 2>/dev/null | cut -f1)
```

**2.2. Agregue la clave del repositorio de Docker.**

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

**2.3. Agregue el repositorio.** Copie el bloque completo, hasta la línea `EOF`.

```bash
sudo tee /etc/apt/sources.list.d/docker.sources > /dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
```

**2.4. Instale Docker.**

```bash
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

**2.5. Haga que Docker inicie junto con el servidor.**

```bash
sudo systemctl enable --now docker
```

**2.6. Use Docker sin `sudo`.**

```bash
sudo usermod -aG docker $USER
```

Salga con `exit` y conéctese de nuevo por SSH: el permiso solo vale a partir del próximo acceso.

> Quien está en el grupo `docker` tiene, en la práctica, poder de administrador en el servidor. Incluya solo a personas de confianza.

**2.7. Pruebe.**

```bash
docker version
docker run --rm hello-world
```

El primer comando debe mostrar las secciones **Client** y **Server**. El segundo debe mostrar `Hello from Docker!`.

## Etapa 3: descargar el proyecto

```bash
cd ~
git clone https://github.com/mrpaladini/contabil.git
cd contabil
```

Todos los próximos comandos parten de esta carpeta, `~/contabil`. Si se desconecta, vuelva a ella con `cd ~/contabil`.

No hace falta instalar Node.js ni Helm: ambos corren dentro de contenedores.

## Etapa 4: crear y probar la imagen

**4.1. Cree la imagen.** El punto al final forma parte del comando.

```bash
docker build --platform linux/amd64 -t SU_USUARIO/analise-balanco:1.3.0 .
```

- `-t` da nombre y versión a la imagen: `usuario/nombre:versión`. La versión se llama **tag**.
- `--platform linux/amd64` garantiza una imagen para servidores x86, como los de PCAI.

La primera vez suele tardar de 10 a 30 minutos, según el servidor y la conexión, porque descarga Node.js, Chromium (para exportar PDF) y el OCR. Verifique el resultado:

```bash
docker images SU_USUARIO/analise-balanco
```

**4.2. Ejecute la aplicación en el servidor.**

```bash
docker run -d --name analise -p 3100:3100 -v analise-dados:/data SU_USUARIO/analise-balanco:1.3.0
```

- `-d` deja el contenedor corriendo en segundo plano.
- `-p 3100:3100` publica el puerto 3100 del servidor.
- `-v analise-dados:/data` guarda la base de datos y los PDF fuera del contenedor.

**4.3. Verifique.** Espere unos 10 segundos y ejecute:

```bash
curl http://localhost:3100/api/health
```

La respuesta debe ser `{"status":"ok"}`. En su computadora, abra `http://IP_DEL_SERVIDOR:3100`, elija la bandera de España y haga clic en **Nuevo Análisis**:

![Pantalla de nuevo análisis](imagenes/nuevo-analisis.png)

Las banderas cambian el idioma. Todavía no se pueden generar análisis, porque no se informó ningún LLM.

> Docker publica el puerto aunque el firewall `ufw` esté activo. Cualquier persona en la misma red puede abrir la aplicación mientras el contenedor esté corriendo.

**4.4. Opcional: pruebe con el LLM.** Solo funciona si el servidor alcanza la URL del LLM por la red. El primer comando pide el token sin mostrarlo en pantalla ni guardarlo en el historial.

```bash
read -rsp "Token: " LLM_API_KEY && export LLM_API_KEY
```

```bash
docker rm -f analise
docker run -d --name analise -p 3100:3100 -v analise-dados:/data -e LLM_BASE_URL=https://URL-DEL-LLM/v1 -e LLM_API_KEY SU_USUARIO/analise-balanco:1.3.0
```

Abra `http://IP_DEL_SERVIDOR:3100/api/llm/status?testar=true`. La respuesta debe tener `"ok":true`.

**4.5. Termine la prueba.**

```bash
docker rm -f analise
```

## Etapa 5: publicar la imagen en Docker Hub

PCAI no ve su servidor. Descarga la imagen de un registro, que aquí es Docker Hub.

**5.1. Inicie sesión en su cuenta.**

```bash
docker login
```

La terminal muestra un código y una dirección. Abra esa dirección en el navegador de su computadora, escriba el código y confirme. Después, la terminal muestra `Login Succeeded`.

**5.2. Envíe la imagen.**

```bash
docker push SU_USUARIO/analise-balanco:1.3.0
```

Son cerca de 600 MB. El repositorio `analise-balanco` se crea en su cuenta con el primer envío.

**5.3. Verifique.** Abra `https://hub.docker.com/r/SU_USUARIO/analise-balanco/tags` en una ventana de incógnito.
Si aparece la tag `1.3.0`, la imagen es pública y PCAI puede descargarla sin contraseña.

**5.4. Cierre la sesión.** Docker guarda la credencial en el servidor. Si otras personas usan la máquina, elimínela:

```bash
docker logout
```

> Si su repositorio es privado, vea [Imagen en un repositorio privado](4-solucion-de-problemas.md#imagen-en-un-repositorio-privado).

## Etapa 6: generar el paquete Helm

**6.1. Apunte el chart a su imagen.**

```bash
sed -i 's|docker.io/marciopaladini/|docker.io/SU_USUARIO/|' chart/analise-balanco/values.yaml
grep -A2 '^image:' chart/analise-balanco/values.yaml
```

El resultado debe traer su usuario:

```yaml
image:
  repository: docker.io/SU_USUARIO/analise-balanco
  tag: "1.3.0"
```

Si prefiere editar a mano, use `nano chart/analise-balanco/values.yaml`. Mantenga los espacios al inicio de las líneas: en YAML, forman parte de la estructura.

Deje `llm.baseUrl` y `llm.apiKey` **vacíos**. El token no debe quedar dentro del paquete, que otras personas pueden copiar.
El modelo se configura en PCAI, después de la importación.

**6.2. Valide el chart.** Helm corre en un contenedor, con su usuario, para que los archivos generados sean suyos.

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 lint analise-balanco
```

El resultado esperado es `1 chart(s) linted, 0 chart(s) failed`. El aviso `icon is recommended` puede ignorarse.

**6.3. Verifique lo que se instalará.** Este comando completa los archivos de Kubernetes sin instalar nada y muestra qué imagen se usará:

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 template analise-balanco analise-balanco | grep image:
```

**6.4. Genere el paquete.**

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 package analise-balanco
ls -l chart/*.tgz
```

El archivo `analise-balanco-0.5.0.tgz` aparece dentro de la carpeta `chart`.

**6.5. Copie el paquete a su computadora.** El envío a PCAI se hace por el navegador. Ejecute este comando **en su computadora**, no en el servidor:

```
scp USUARIO@IP_DEL_SERVIDOR:contabil/chart/analise-balanco-0.5.0.tgz .
```

El archivo queda en la carpeta en la que está abierta su terminal.

## Etapa 7: importar en PCAI

Entre en PCAI (HPE AI Essentials) como **administrador**.

1. En el menú de la izquierda, abra **Tools & Frameworks**.
2. En la esquina superior derecha, haga clic en **Import Framework**.
3. Complete el asistente de importación, pantalla por pantalla:

| Pantalla | Campo | Qué completar |
|---|---|---|
| **Framework Details** | Framework Name | `analise-balanco` |
| | Version | `0.5.0` |
| | Description | `Análisis de balances con IA` |
| | Category | La que prefiera, como **Data Science**. Es la sección donde aparecerá la aplicación |
| | Framework Icon | Cualquier imagen pequeña, como un PNG |
| **Framework Chart** | Helm Chart | **Upload New Chart** |
| | Archivo | `analise-balanco-0.5.0.tgz`, copiado en la etapa 6 |
| | Namespace | `analise-balanco` |
| | Release Name | `analise-balanco` |
| | Wait y Debug | Marque los dos: PCAI espera a que la aplicación esté lista y detalla los errores |
| **Framework Values** | Helm Values (YAML) | No cambie nada. El modelo se configura en la etapa 8 |
| **Review** | | Verifique todo y haga clic en **Submit** |

No reemplace `${DOMAIN_NAME}`: PCAI sustituye ese texto por el dominio del entorno.

4. En **Tools & Frameworks**, busque el bloque **analise-balanco**, con la etiqueta **Imported**. Espere el estado **Ready**. La primera vez tarda más, porque PCAI descarga la imagen.
5. Haga clic en **Open**. La dirección es `https://analise-balanco.<dominio de su PCAI>`.

> Los nombres de las pantallas siguen la [documentación de HPE](https://docs.ezmeral.hpe.com/unified-analytics/15/ManageClusters/importing-applications.html)
> y pueden variar un poco según la versión de PCAI.

## Etapa 8: configurar el modelo

**8.1. Tenga a mano la URL y el token.** Pídalos a quien administra los modelos en su PCAI o tómelos de HPE MLIS, en la página del deployment del modelo.
El modelo debe tener una API compatible con la de OpenAI (`/v1/chat/completions`). Prefiera uno con ventana de contexto de 128 mil tokens o más, para leer estados financieros largos.

**8.2. Configure.** En **Tools & Frameworks**, haga clic en los tres puntos del bloque **analise-balanco** y en **Configure**. Complete estos campos de la sección `llm` y mantenga los demás:

```yaml
llm:
  baseUrl: "https://URL-DEL-LLM/v1"
  apiKey: "TOKEN"
  model: ""
```

- Con `model` vacío, la aplicación usa el primer modelo que liste el endpoint. Si hay más de uno, escriba el nombre exacto.
- Si el modelo se sirve con **Ollama**, complete también `reasoningEffort: "none"` y `contextTokens` con la ventana de contexto, por ejemplo `131072`.

Confirme en **Configure** y espere a que la aplicación vuelva al estado **Ready**.

**8.3. Pruebe.** Abra `https://analise-balanco.<dominio de su PCAI>/api/llm/status?testar=true`:

| Respuesta | Significado |
|---|---|
| `"ok":true` | El modelo respondió. Todo listo |
| `"ok":false` | El campo `erro` dice el motivo. Vea la [solución de problemas](4-solucion-de-problemas.md#en-el-modelo) |

## Etapa 9: generar el primer análisis

El repositorio trae el balance de una empresa **ficticia**, en portugués, para que pruebe sin usar datos reales.

1. Descargue [`cafe-serra-azul-2025.pdf`](../../exemplos/cafe-serra-azul-2025.pdf) a su computadora, con el botón de descarga de GitHub.
2. En la aplicación, haga clic en **Nuevo Análisis**, elija el archivo y haga clic en **Generar Análisis**. Tarda de 1 a 3 minutos, según el modelo.
3. Verifique algunos números de 2025 en la tabla **Indicadores por Ejercicio**:

| Indicador | Valor esperado |
|---|---|
| Ingresos Netos | 78,0 millones |
| Utilidad Neta | 5,0 millones |
| Patrimonio Neto | 30,0 millones |
| Liquidez Corriente | 1,65 |

4. Al final de la página, pregunte al asistente: `¿Por qué bajó la caja en 2025?`
5. Cambie la bandera. El informe se traduce la primera vez y queda guardado.
6. Haga clic en **Descargar PDF**.
7. Para borrar análisis, márquelos en la pantalla principal, haga clic en **Eliminar seleccionados** y confirme. Los informes y los PDF enviados se borran para todos, sin vuelta atrás.

El [guion de la demo](3-referencia.md#guion-sugerido-para-la-presentación) trae más preguntas.

## Etapa 10: cambiar la configuración o la versión

### Cambiar la URL, el token o el modelo

Repita la [etapa 8](#etapa-8-configurar-el-modelo). No hace falta generar imagen ni paquete, y los análisis ya hechos se conservan.

### Publicar un cambio en el código

1. Modifique los archivos en `src/`. Actualice también el número en `src/lib/versao.ts`.
2. Repita las etapas 4 y 5 con una **tag nueva**, como `1.3.1`. Si la tag se repite, PCAI puede seguir usando la imagen anterior.
3. En PCAI, abra **Configure**, cambie `image.tag` a `1.3.1` y confirme.

### Publicar un cambio en el chart

1. Modifique los archivos en `chart/analise-balanco/`.
2. En `chart/analise-balanco/Chart.yaml`, aumente `version`, por ejemplo a `0.5.1`. PCAI no acepta la misma versión dos veces.
3. Repita la etapa 6 para generar el nuevo paquete.
4. En PCAI, abra los tres puntos del bloque, elija **Update**, envíe el nuevo `.tgz` con **Upload** y haga clic en **Upgrade**.

La actualización no se puede deshacer. Antes de hacerla, copie los valores que aparecen en **Configure**, para verificar después si se mantuvieron. Verifique también `image.tag`: si conserva la tag antigua, la aplicación sigue en la versión antigua. La versión en uso aparece al pie de la aplicación.

### Eliminar la aplicación

En los tres puntos del bloque, elija **Delete**. Esto borra también el disco con la base de datos y los PDF enviados. Descargue antes los informes que quiera guardar.

### Limpiar el servidor Ubuntu

Después del workshop, estos comandos borran el contenedor de prueba, sus datos y la imagen creada:

```bash
docker rm -f analise
docker volume rm analise-dados
docker rmi SU_USUARIO/analise-balanco:1.3.0
docker builder prune -f
```

---

## Lista de verificación

- [ ] `docker run --rm hello-world` funciona sin `sudo`
- [ ] La aplicación se abrió en `http://IP_DEL_SERVIDOR:3100`
- [ ] La tag aparece en Docker Hub en una ventana de incógnito
- [ ] `values.yaml` trae mi usuario en `image.repository`
- [ ] `llm.apiKey` está vacío en el archivo
- [ ] `helm lint` terminó con `0 chart(s) failed`
- [ ] El bloque **analise-balanco** está **Ready** en PCAI
- [ ] `/api/llm/status?testar=true` respondió `"ok":true`
- [ ] El análisis de Café Serra Azul trajo los valores esperados

Próximo documento: [2. Cómo se hicieron la imagen y el chart](2-como-se-hizo-el-chart.md).
