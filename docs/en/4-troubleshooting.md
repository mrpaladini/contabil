[Português](../pt/4-solucao-de-problemas.md) | [Español](../es/4-solucion-de-problemas.md) | **English**

# 4. Troubleshooting

## On the Ubuntu server

| Symptom | Likely cause | What to do |
|---|---|---|
| `permission denied while trying to connect to the Docker daemon socket` | Your session does not have the `docker` group yet | Leave with `exit` and log in again over SSH. `id` should list `docker` |
| `Cannot connect to the Docker daemon` | The service is stopped | `sudo systemctl enable --now docker` and `sudo systemctl status docker` |
| `Unable to locate package docker-ce` | The repository was not added | Repeat steps 2.2 and 2.3 and run `sudo apt update` |
| `Could not get lock /var/lib/dpkg/lock-frontend` | Ubuntu is updating itself | Wait a few minutes and try again |
| `no space left on device` | Disk full | Repeat step 1.5. To free up space: `docker builder prune -f` |
| The build stops with no clear message or shows `Killed` | Not enough memory | Check with `free -h`. Use a server with 8 GB |
| `failed to read dockerfile` | Terminal in the wrong folder | `cd ~/contabil` |
| `port is already allocated` | Port 3100 is in use | Use `-p 3101:3100` and open port 3101 |
| `The container name "/analise" is already in use` | The previous test still exists | `docker rm -f analise` |
| The browser does not open `http://SERVER_IP:3100` | Network or cloud firewall, or stopped container | Test on the server with `curl http://localhost:3100/api/health`. If it responds, open port 3100 on the network |
| The page does not open and `curl` also fails | The application did not start | `docker logs analise` |
| `denied: requested access to the resource is denied` on push | Not logged in, or wrong username in the image | Run `docker login` and check the name used in `-t` |
| `invalid reference format` | Uppercase letters in the image name, or `YOUR_USER` was not replaced | Use only lowercase letters, with no spaces |
| `toomanyrequests` when downloading images | Docker Hub download limit | Run `docker login` and try again |
| `Chart.yaml file is missing` in Helm | Docker did not find the folder | Run from `~/contabil` |
| `parse` or `YAML` error in Helm | Spaces changed in `values.yaml` | Compare with the original: `git diff chart/analise-balanco/values.yaml` |

## Server behind a proxy

Replace `http://PROXY:PORT` with your company's proxy address. There are three settings, because each program reads its own.

**1. For `apt`:**

```bash
sudo tee /etc/apt/apt.conf.d/95proxy > /dev/null <<'EOF'
Acquire::http::Proxy "http://PROXY:PORT";
Acquire::https::Proxy "http://PROXY:PORT";
EOF
```

**2. For `curl` and `git`**, in the current session:

```bash
export http_proxy=http://PROXY:PORT https_proxy=http://PROXY:PORT no_proxy=localhost,127.0.0.1
```

In the commands with `sudo curl`, use `sudo -E curl`, so that `sudo` keeps these variables.

**3. For Docker**, after step 2. The first file is for downloading and pushing images; the second, for `docker build`.
If either one already exists, edit it instead of replacing it.

```bash
sudo tee /etc/docker/daemon.json > /dev/null <<'EOF'
{
  "proxies": {
    "http-proxy": "http://PROXY:PORT",
    "https-proxy": "http://PROXY:PORT",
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
      "httpProxy": "http://PROXY:PORT",
      "httpsProxy": "http://PROXY:PORT",
      "noProxy": "localhost,127.0.0.1"
    }
  }
}
EOF
```

If certificate errors appear, the proxy inspects the traffic. Ask the network team to allow the addresses of Docker, GitHub, npm and Playwright.

## During the import

| Symptom | Likely cause | What to do |
|---|---|---|
| **Import Framework** does not appear | User without the administrator role | Ask the PCAI administrator for access |
| The chart version already exists | The same `version` was sent before | Increase `version` in `Chart.yaml` and generate another package |
| Error status, or it never reaches **Ready** | Often the image was not downloaded (`ImagePullBackOff`) | Check `image.repository` and `image.tag`, and whether the tag opens on Docker Hub in a private window |
| Correct image, but it does not download | PCAI has no internet access or Docker Hub limited the downloads | Talk to the administrator. The image can be kept in an internal registry; change `image.repository` |
| Pod stuck in `Pending` | Disk not created, or not enough CPU and memory | Ask the administrator for a storage class and set it in `persistence.storageClass` |
| `exec format error` | Image built for another architecture | Repeat step 4 with `--platform linux/amd64` |

If the administrator has `kubectl`, these commands show the exact cause:

```bash
kubectl get pods,pvc -n analise-balanco
```

```bash
kubectl describe pod -n analise-balanco -l app.kubernetes.io/name=analise-balanco
```

```bash
kubectl logs -n analise-balanco -l app.kubernetes.io/name=analise-balanco
```

## With the model

Open `https://analise-balanco.<domain>/api/llm/status?testar=true` and read the `erro` field.

| Symptom | Likely cause | What to do |
|---|---|---|
| `url` is `null` | `llm.baseUrl` is empty | Fill it in under **Configure** |
| HTTP 401 or 403 | Wrong or expired token, or no permission | Ask for another token and change `llm.apiKey` |
| HTTP 404 | Wrong URL or model name | Check `llm.baseUrl` and `llm.model` |
| Certificate error (`unable to verify the first certificate`) | The pod does not trust the endpoint's certificate | Set `tls.caConfigMap`. For a quick test, `tls.verify: false` |
| Could not reach the LLM | Wrong URL, or PCAI cannot reach the address | Check the URL and ask the administrator to check the network |
| Timeout | Model off, starting or slow | Try again. If it continues, increase `llm.timeoutSeconds` |

## In the analyses

| Symptom | Likely cause | What to do |
|---|---|---|
| No text could be read from this PDF | Poor scan or password-protected PDF | Upload a sharper version with no password |
| No financial data could be identified | The PDF has no balance sheet, income statement or cash flow | Upload the complete financial statements |
| The LLM response was cut off by the token limit | Small context window | Increase `llm.maxTokens` and check `llm.contextTokens` |
| Wrong numbers | The model or the OCR misread values | Check against the PDF, try a digital file instead of a scanned one or use a larger model |
| Very slow analyses | Model reasoning is on | Keep `llm.thinking: "false"`. With Ollama, use `llm.reasoningEffort: "none"` |
| The analyses disappeared | `persistence.enabled` is off, or the application was removed | Keep `persistence.enabled: true` |

## Image in a private repository

You need `kubectl` and a Docker Hub access token with read permission.

1. Create the credential in the application's namespace. The namespace must exist.

```bash
kubectl create secret docker-registry dockerhub -n analise-balanco --docker-server=https://index.docker.io/v1/ --docker-username=YOUR_USER --docker-password=DOCKER_HUB_TOKEN
```

2. Set it in the chart values:

```yaml
imagePullSecrets:
  - name: dockerhub
```

---

Back to the [start](../../README.en.md).
