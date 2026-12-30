[Português](../pt/1-procedimento.md) | [Español](../es/1-procedimiento.md) | **English**

# 1. Complete procedure: from Ubuntu 24.04 to PCAI

You start with a freshly installed Ubuntu Server 24.04 and end with the application running on your PCAI, with **your** image and **your** Helm package.

| Step | Where | Result |
|---|---|---|
| [1. Prepare the server](#step-1-prepare-the-server) | Ubuntu server | System updated, with enough disk space |
| [2. Install Docker](#step-2-install-docker) | Ubuntu server | `docker` working without `sudo` |
| [3. Download the project](#step-3-download-the-project) | Ubuntu server | `contabil` folder |
| [4. Build and test the image](#step-4-build-and-test-the-image) | Ubuntu server | Application open in the browser |
| [5. Publish the image](#step-5-publish-the-image-to-docker-hub) | Docker Hub | Image that PCAI can download |
| [6. Generate the Helm package](#step-6-generate-the-helm-package) | Ubuntu server | `analise-balanco-0.5.0.tgz` file |
| [7. Import into PCAI](#step-7-import-into-pcai) | PCAI | Application installed |
| [8. Configure the model](#step-8-configure-the-model) | PCAI | LLM responding |
| [9. Generate the first analysis](#step-9-generate-the-first-analysis) | PCAI | Report ready |
| [10. Change it later](#step-10-change-the-configuration-or-the-version) | PCAI | Another model or new version |

**Three terms to begin with**

- **Image**: the application packaged with everything it needs to run. A **container** is a running image.
- **Helm chart**: the files that tell Kubernetes, the foundation of PCAI, how to run that image.
- **Helm package**: the chart compressed into a `.tgz`. This is the file you send to PCAI.

**What you need**

| Item | Notes |
|---|---|
| Server with Ubuntu Server 24.04 | Physical or virtual, 64-bit x86. Suggested: 4 CPUs, 8 GB of memory and 40 GB of free disk space |
| User with `sudo` on the server | The user created during the Ubuntu installation already has it |
| Internet access from the server | To download packages from Ubuntu, Docker, GitHub and npm |
| [Docker Hub](https://hub.docker.com/) account | Free. Write down the username |
| A computer with a browser | To open the application and PCAI |
| **Administrator** user on PCAI | Only administrators can import frameworks |
| LLM URL and token | Only in step 8. Ask whoever manages the models on your PCAI |

**How to read the commands**

- Run one block at a time, in the server terminal, and wait for it to finish before the next one.
- Replace `YOUR_USER` with your Docker Hub username, in lowercase.
- Replace `USERNAME` with your Ubuntu user and `SERVER_IP` with the server address.

---

## Step 1: prepare the server

**1.1. Find the server address.** Log in at the console, with the user created during installation, and run:

```bash
hostname -I
```

The first address is the `SERVER_IP`.

**1.2. Enable remote access.** Skip this if you selected **Install OpenSSH server** when installing Ubuntu.

```bash
sudo apt update
sudo apt install -y openssh-server
sudo systemctl enable --now ssh
```

Now connect from your computer, using PowerShell (Windows) or the terminal (Linux and macOS). This makes it easy to copy and paste the commands:

```
ssh USERNAME@SERVER_IP
```

**1.3. Check the system.**

```bash
grep PRETTY_NAME /etc/os-release
dpkg --print-architecture
```

You should see `Ubuntu 24.04` and `amd64`.

**1.4. Update the system and install the basics.**

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y git curl ca-certificates nano
```

If a screen asks which services to restart, press `Enter` to accept. Then restart the server and connect again:

```bash
sudo reboot
```

**1.5. Check the disk space.**

```bash
df -h /
```

The **Avail** column should show at least 25 GB. The Ubuntu installer often uses only part of the disk. If you are short of space, see how much is unused in the **VFree** column:

```bash
sudo vgs
```

If there is space in **VFree**, this command gives it to the system without erasing anything:

```bash
sudo lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
```

> If `sudo vgs` shows nothing, your disk does not use LVM. In that case, enlarge the disk or use another server.

**1.6. Check the internet connection.**

```bash
curl -sI https://download.docker.com | head -1
curl -sI https://github.com | head -1
```

Both responses should contain `200`. If your company uses a proxy, see [Server behind a proxy](4-troubleshooting.md#server-behind-a-proxy) before you continue.

## Step 2: install Docker

These steps follow the [official Docker documentation](https://docs.docker.com/engine/install/ubuntu/). They install Docker Engine and the command line (Docker CLI), with no graphical interface.

**2.1. Remove packages that may conflict.** On a new server, the command finds nothing to remove.

```bash
sudo apt remove -y $(dpkg --get-selections docker.io docker-compose docker-compose-v2 docker-doc docker-buildx podman-docker containerd runc 2>/dev/null | cut -f1)
```

**2.2. Add the Docker repository key.**

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

**2.3. Add the repository.** Copy the whole block, down to the `EOF` line.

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

**2.4. Install Docker.**

```bash
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

**2.5. Make Docker start with the server.**

```bash
sudo systemctl enable --now docker
```

**2.6. Use Docker without `sudo`.**

```bash
sudo usermod -aG docker $USER
```

Leave with `exit` and connect again over SSH: the permission only applies from the next login.

> Anyone in the `docker` group effectively has administrator power on the server. Add only people you trust.

**2.7. Test.**

```bash
docker version
docker run --rm hello-world
```

The first command should show the **Client** and **Server** sections. The second should show `Hello from Docker!`.

## Step 3: download the project

```bash
cd ~
git clone https://github.com/mrpaladini/contabil.git
cd contabil
```

All the following commands start from this folder, `~/contabil`. If you get disconnected, return to it with `cd ~/contabil`.

You don't need to install Node.js or Helm: both run inside containers.

## Step 4: build and test the image

**4.1. Build the image.** The dot at the end is part of the command.

```bash
docker build --platform linux/amd64 -t YOUR_USER/analise-balanco:1.3.0 .
```

- `-t` gives the image a name and version: `user/name:version`. The version is called a **tag**.
- `--platform linux/amd64` ensures an image for x86 servers, like the ones in PCAI.

The first time usually takes 10 to 30 minutes, depending on the server and the connection, because it downloads Node.js, Chromium (to export PDFs) and the OCR. Check the result:

```bash
docker images YOUR_USER/analise-balanco
```

**4.2. Run the application on the server.**

```bash
docker run -d --name analise -p 3100:3100 -v analise-dados:/data YOUR_USER/analise-balanco:1.3.0
```

- `-d` keeps the container running in the background.
- `-p 3100:3100` publishes port 3100 of the server.
- `-v analise-dados:/data` keeps the database and the PDFs outside the container.

**4.3. Check.** Wait about 10 seconds and run:

```bash
curl http://localhost:3100/api/health
```

The response should be `{"status":"ok"}`. On your computer, open `http://SERVER_IP:3100`, choose the English flag and click **New Analysis**:

![New analysis screen](images/new-analysis.png)

The flags change the language. You can't generate analyses yet, because no LLM has been set.

> Docker publishes the port even when the `ufw` firewall is active. Anyone on the same network can open the application while the container is running.

**4.4. Optional: test with the LLM.** This only works if the server can reach the LLM URL over the network. The first command asks for the token without showing it on screen or saving it in the history.

```bash
read -rsp "Token: " LLM_API_KEY && export LLM_API_KEY
```

```bash
docker rm -f analise
docker run -d --name analise -p 3100:3100 -v analise-dados:/data -e LLM_BASE_URL=https://LLM-URL/v1 -e LLM_API_KEY YOUR_USER/analise-balanco:1.3.0
```

Open `http://SERVER_IP:3100/api/llm/status?testar=true`. The response should contain `"ok":true`.

**4.5. End the test.**

```bash
docker rm -f analise
```

## Step 5: publish the image to Docker Hub

PCAI cannot see your server. It downloads the image from a registry, which here is Docker Hub.

**5.1. Log in to your account.**

```bash
docker login
```

The terminal shows a code and an address. Open that address in the browser on your computer, enter the code and confirm. The terminal then shows `Login Succeeded`.

**5.2. Push the image.**

```bash
docker push YOUR_USER/analise-balanco:1.3.0
```

It is about 600 MB. The `analise-balanco` repository is created in your account on the first push.

**5.3. Check.** Open `https://hub.docker.com/r/YOUR_USER/analise-balanco/tags` in a private window.
If the `1.3.0` tag appears, the image is public and PCAI can download it without a password.

**5.4. Log out.** Docker stores the credential on the server. If other people use the machine, remove it:

```bash
docker logout
```

> If your repository is private, see [Image in a private repository](4-troubleshooting.md#image-in-a-private-repository).

## Step 6: generate the Helm package

**6.1. Point the chart to your image.**

```bash
sed -i 's|docker.io/marciopaladini/|docker.io/YOUR_USER/|' chart/analise-balanco/values.yaml
grep -A2 '^image:' chart/analise-balanco/values.yaml
```

The result should contain your username:

```yaml
image:
  repository: docker.io/YOUR_USER/analise-balanco
  tag: "1.3.0"
```

If you prefer to edit by hand, use `nano chart/analise-balanco/values.yaml`. Keep the spaces at the start of the lines: in YAML, they are part of the structure.

Leave `llm.baseUrl` and `llm.apiKey` **empty**. The token must not be stored in the package, which other people may copy.
The model is configured in PCAI, after the import.

**6.2. Validate the chart.** Helm runs in a container, as your user, so that the generated files belong to you.

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 lint analise-balanco
```

The expected result is `1 chart(s) linted, 0 chart(s) failed`. You can ignore the `icon is recommended` notice.

**6.3. Check what will be installed.** This command fills in the Kubernetes files without installing anything and shows which image will be used:

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 template analise-balanco analise-balanco | grep image:
```

**6.4. Generate the package.**

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 package analise-balanco
ls -l chart/*.tgz
```

The `analise-balanco-0.5.0.tgz` file appears inside the `chart` folder.

**6.5. Copy the package to your computer.** You upload it to PCAI through the browser. Run this command **on your computer**, not on the server:

```
scp USERNAME@SERVER_IP:contabil/chart/analise-balanco-0.5.0.tgz .
```

The file is saved in the folder where your terminal is open.

## Step 7: import into PCAI

Log in to PCAI (HPE AI Essentials) as an **administrator**.

1. In the left menu, open **Tools & Frameworks**.
2. In the top right corner, click **Import Framework**.
3. Fill in the import wizard, screen by screen:

| Screen | Field | What to enter |
|---|---|---|
| **Framework Details** | Framework Name | `analise-balanco` |
| | Version | `0.5.0` |
| | Description | `Financial statement analysis with AI` |
| | Category | Any you prefer, such as **Data Science**. It is the section where the application will appear |
| | Framework Icon | Any small image, such as a PNG |
| **Framework Chart** | Helm Chart | **Upload New Chart** |
| | File | `analise-balanco-0.5.0.tgz`, copied in step 6 |
| | Namespace | `analise-balanco` |
| | Release Name | `analise-balanco` |
| | Wait and Debug | Select both: PCAI waits for the application to be ready and gives details of any errors |
| **Framework Values** | Helm Values (YAML) | Change nothing. The model is configured in step 8 |
| **Review** | | Check everything and click **Submit** |

Do not replace `${DOMAIN_NAME}`: PCAI substitutes that text with the environment's domain.

4. In **Tools & Frameworks**, find the **analise-balanco** tile, labeled **Imported**. Wait for the **Ready** status. The first time takes longer, because PCAI downloads the image.
5. Click **Open**. The address is `https://analise-balanco.<your PCAI domain>`.

> The screen names follow the [HPE documentation](https://docs.ezmeral.hpe.com/unified-analytics/15/ManageClusters/importing-applications.html)
> and may vary slightly depending on the PCAI version.

## Step 8: configure the model

**8.1. Have the URL and token at hand.** Ask whoever manages the models on your PCAI, or get them from HPE MLIS, on the model's deployment page.
The model needs an API compatible with OpenAI's (`/v1/chat/completions`). Prefer one with a context window of 128 thousand tokens or more, to read long financial statements.

**8.2. Configure.** In **Tools & Frameworks**, click the three dots on the **analise-balanco** tile and then **Configure**. Fill in these fields of the `llm` section and keep the others:

```yaml
llm:
  baseUrl: "https://LLM-URL/v1"
  apiKey: "TOKEN"
  model: ""
```

- With `model` empty, the application uses the first model the endpoint lists. If there is more than one, enter the exact name.
- If the model is served by **Ollama**, also set `reasoningEffort: "none"` and `contextTokens` to the context window, for example `131072`.

Confirm with **Configure** and wait for the application to return to the **Ready** status.

**8.3. Test.** Open `https://analise-balanco.<your PCAI domain>/api/llm/status?testar=true`:

| Response | Meaning |
|---|---|
| `"ok":true` | The model responded. All set |
| `"ok":false` | The `erro` field gives the reason. See [troubleshooting](4-troubleshooting.md#with-the-model) |

## Step 9: generate the first analysis

The repository includes the financial statements of a **fictional** company, in Portuguese, so you can test without real data.

1. Download [`cafe-serra-azul-2025.pdf`](../../exemplos/cafe-serra-azul-2025.pdf) to your computer, using GitHub's download button.
2. In the application, click **New Analysis**, choose the file and click **Generate Analysis**. It takes 1 to 3 minutes, depending on the model.
3. Check some 2025 figures in the **Indicators by Fiscal Year** table:

| Indicator | Expected value |
|---|---|
| Net Revenue | 78.0 million |
| Net Income | 5.0 million |
| Shareholders' Equity | 30.0 million |
| Current Ratio | 1.65 |

4. At the end of the page, ask the assistant: `Why did cash fall in 2025?`
5. Change the flag. The report is translated the first time and then stored.
6. Click **Download PDF**.
7. To remove analyses, select them on the main screen, click **Delete selected** and confirm. The reports and the uploaded PDFs are deleted for everyone, permanently.

The [demo script](3-reference.md#suggested-script-for-the-presentation) has more questions.

## Step 10: change the configuration or the version

### Change the URL, token or model

Repeat [step 8](#step-8-configure-the-model). You don't need to build an image or a package, and existing analyses are kept.

### Publish a code change

1. Change the files in `src/`. Also update the number in `src/lib/versao.ts`.
2. Repeat steps 4 and 5 with a **new tag**, such as `1.3.1`. If the tag is reused, PCAI may keep using the old image.
3. In PCAI, open **Configure**, change `image.tag` to `1.3.1` and confirm.

### Publish a chart change

1. Change the files in `chart/analise-balanco/`.
2. In `chart/analise-balanco/Chart.yaml`, increase `version`, for example to `0.5.1`. PCAI does not accept the same version twice.
3. Repeat step 6 to generate the new package.
4. In PCAI, open the three dots on the tile, choose **Update**, send the new `.tgz` with **Upload** and click **Upgrade**.

The upgrade cannot be undone. Before it, copy the values shown in **Configure**, so you can check afterwards that they were kept. Also check `image.tag`: if it still has the old tag, the application stays on the old version. The version in use is shown in the application footer.

### Remove the application

In the three dots on the tile, choose **Delete**. This also erases the disk with the database and the uploaded PDFs. First download any reports you want to keep.

### Clean up the Ubuntu server

After the workshop, these commands erase the test container, its data and the image you built:

```bash
docker rm -f analise
docker volume rm analise-dados
docker rmi YOUR_USER/analise-balanco:1.3.0
docker builder prune -f
```

---

## Checklist

- [ ] `docker run --rm hello-world` works without `sudo`
- [ ] The application opened at `http://SERVER_IP:3100`
- [ ] The tag appears on Docker Hub in a private window
- [ ] `values.yaml` has my username in `image.repository`
- [ ] `llm.apiKey` is empty in the file
- [ ] `helm lint` ended with `0 chart(s) failed`
- [ ] The **analise-balanco** tile is **Ready** in PCAI
- [ ] `/api/llm/status?testar=true` answered `"ok":true`
- [ ] The Café Serra Azul analysis showed the expected values

Next document: [2. How the image and the chart were built](2-how-the-chart-was-built.md).
