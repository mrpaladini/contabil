**Português** | [Español](../es/1-procedimiento.md) | [English](../en/1-procedure.md)

# 1. Procedimento completo: do Ubuntu 24.04 ao PCAI

Você começa com um Ubuntu Server 24.04 recém-instalado e termina com a aplicação rodando no seu PCAI, com a **sua** imagem e o **seu** pacote Helm.

| Etapa | Onde | Resultado |
|---|---|---|
| [1. Preparar o servidor](#etapa-1-preparar-o-servidor) | Servidor Ubuntu | Sistema atualizado e com espaço em disco |
| [2. Instalar o Docker](#etapa-2-instalar-o-docker) | Servidor Ubuntu | `docker` funcionando sem `sudo` |
| [3. Baixar o projeto](#etapa-3-baixar-o-projeto) | Servidor Ubuntu | Pasta `contabil` |
| [4. Criar e testar a imagem](#etapa-4-criar-e-testar-a-imagem) | Servidor Ubuntu | Aplicação aberta no navegador |
| [5. Publicar a imagem](#etapa-5-publicar-a-imagem-no-docker-hub) | Docker Hub | Imagem que o PCAI consegue baixar |
| [6. Gerar o pacote Helm](#etapa-6-gerar-o-pacote-helm) | Servidor Ubuntu | Arquivo `analise-balanco-0.5.0.tgz` |
| [7. Importar no PCAI](#etapa-7-importar-no-pcai) | PCAI | Aplicação instalada |
| [8. Configurar o modelo](#etapa-8-configurar-o-modelo) | PCAI | LLM respondendo |
| [9. Gerar a primeira análise](#etapa-9-gerar-a-primeira-análise) | PCAI | Relatório pronto |
| [10. Mudar depois](#etapa-10-mudar-a-configuração-ou-a-versão) | PCAI | Outro modelo ou nova versão |

**Três termos para começar**

- **Imagem**: a aplicação empacotada com tudo de que precisa para rodar. Um **container** é a imagem em execução.
- **Chart Helm**: os arquivos que dizem ao Kubernetes, a base do PCAI, como rodar essa imagem.
- **Pacote Helm**: o chart compactado em um `.tgz`. É esse arquivo que se envia ao PCAI.

**O que você precisa ter**

| Item | Observação |
|---|---|
| Servidor com Ubuntu Server 24.04 | Físico ou virtual, x86 de 64 bits. Sugestão: 4 CPUs, 8 GB de memória e 40 GB livres em disco |
| Usuário com `sudo` no servidor | O usuário criado na instalação do Ubuntu já tem |
| Saída do servidor para a internet | Para baixar pacotes do Ubuntu, do Docker, do GitHub e do npm |
| Conta no [Docker Hub](https://hub.docker.com/) | Gratuita. Anote o nome de usuário |
| Um computador com navegador | Para abrir a aplicação e o PCAI |
| Usuário **administrador** no PCAI | Só administradores importam frameworks |
| URL e token do LLM | Só na etapa 8. Peça a quem administra os modelos no seu PCAI |

**Como ler os comandos**

- Rode um bloco de cada vez, no terminal do servidor, e espere terminar antes do próximo.
- Troque `SEU_USUARIO` pelo seu usuário do Docker Hub, em letras minúsculas.
- Troque `USUARIO` pelo seu usuário do Ubuntu e `IP_DO_SERVIDOR` pelo endereço do servidor.

---

## Etapa 1: preparar o servidor

**1.1. Descubra o endereço do servidor.** Entre pelo console, com o usuário criado na instalação, e rode:

```bash
hostname -I
```

O primeiro endereço é o `IP_DO_SERVIDOR`.

**1.2. Ative o acesso remoto.** Pule este passo se você marcou **Install OpenSSH server** na instalação do Ubuntu.

```bash
sudo apt update
sudo apt install -y openssh-server
sudo systemctl enable --now ssh
```

Agora conecte-se a partir do seu computador, pelo PowerShell (Windows) ou pelo terminal (Linux e macOS). Assim fica fácil copiar e colar os comandos:

```
ssh USUARIO@IP_DO_SERVIDOR
```

**1.3. Confira o sistema.**

```bash
grep PRETTY_NAME /etc/os-release
dpkg --print-architecture
```

O esperado é `Ubuntu 24.04` e `amd64`.

**1.4. Atualize o sistema e instale o básico.**

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y git curl ca-certificates nano
```

Se aparecer uma tela perguntando quais serviços reiniciar, tecle `Enter` para aceitar. Depois, reinicie o servidor e conecte-se de novo:

```bash
sudo reboot
```

**1.5. Confira o espaço em disco.**

```bash
df -h /
```

A coluna **Avail** deve mostrar pelo menos 25 GB. O instalador do Ubuntu costuma usar só parte do disco. Se faltar espaço, veja quanto está sem uso, na coluna **VFree**:

```bash
sudo vgs
```

Se houver espaço em **VFree**, este comando o entrega ao sistema, sem apagar nada:

```bash
sudo lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
```

> Se `sudo vgs` não mostrar nada, o seu disco não usa LVM. Nesse caso, aumente o disco ou use outro servidor.

**1.6. Confira a internet.**

```bash
curl -sI https://download.docker.com | head -1
curl -sI https://github.com | head -1
```

As duas respostas devem trazer `200`. Se a sua empresa usa proxy, veja [Servidor atrás de proxy](4-solucao-de-problemas.md#servidor-atrás-de-proxy) antes de continuar.

## Etapa 2: instalar o Docker

Estes passos seguem a [documentação oficial do Docker](https://docs.docker.com/engine/install/ubuntu/). Eles instalam o Docker Engine e a linha de comando (Docker CLI), sem interface gráfica.

**2.1. Remova pacotes que podem conflitar.** Em um servidor novo, o comando não encontra nada para remover.

```bash
sudo apt remove -y $(dpkg --get-selections docker.io docker-compose docker-compose-v2 docker-doc docker-buildx podman-docker containerd runc 2>/dev/null | cut -f1)
```

**2.2. Adicione a chave do repositório do Docker.**

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

**2.3. Adicione o repositório.** Copie o bloco inteiro, até a linha `EOF`.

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

**2.4. Instale o Docker.**

```bash
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

**2.5. Faça o Docker iniciar junto com o servidor.**

```bash
sudo systemctl enable --now docker
```

**2.6. Use o Docker sem `sudo`.**

```bash
sudo usermod -aG docker $USER
```

Saia com `exit` e conecte-se de novo por SSH: a permissão só vale a partir do próximo acesso.

> Quem está no grupo `docker` tem, na prática, poder de administrador no servidor. Inclua só pessoas de confiança.

**2.7. Teste.**

```bash
docker version
docker run --rm hello-world
```

O primeiro comando deve mostrar as seções **Client** e **Server**. O segundo deve mostrar `Hello from Docker!`.

## Etapa 3: baixar o projeto

```bash
cd ~
git clone https://github.com/mrpaladini/contabil.git
cd contabil
```

Todos os próximos comandos partem desta pasta, `~/contabil`. Se você se desconectar, volte a ela com `cd ~/contabil`.

Não é preciso instalar Node.js nem Helm: os dois rodam dentro de containers.

## Etapa 4: criar e testar a imagem

**4.1. Crie a imagem.** O ponto no final faz parte do comando.

```bash
docker build --platform linux/amd64 -t SEU_USUARIO/analise-balanco:1.3.0 .
```

- `-t` dá nome e versão à imagem: `usuário/nome:versão`. A versão é chamada de **tag**.
- `--platform linux/amd64` garante uma imagem para servidores x86, como os do PCAI.

A primeira vez costuma levar de 10 a 30 minutos, conforme o servidor e a internet, porque baixa o Node.js, o Chromium (para exportar PDF) e o OCR. Confira o resultado:

```bash
docker images SEU_USUARIO/analise-balanco
```

**4.2. Rode a aplicação no servidor.**

```bash
docker run -d --name analise -p 3100:3100 -v analise-dados:/data SEU_USUARIO/analise-balanco:1.3.0
```

- `-d` deixa o container rodando em segundo plano.
- `-p 3100:3100` publica a porta 3100 do servidor.
- `-v analise-dados:/data` guarda o banco e os PDFs fora do container.

**4.3. Confira.** Espere uns 10 segundos e rode:

```bash
curl http://localhost:3100/api/health
```

A resposta deve ser `{"status":"ok"}`. No seu computador, abra `http://IP_DO_SERVIDOR:3100` e clique em **Nova Análise**:

![Tela de nova análise](imagens/nova-analise.png)

As bandeiras trocam o idioma. Ainda não dá para gerar análises, porque nenhum LLM foi informado.

> O Docker publica a porta mesmo com o firewall `ufw` ativo. Qualquer pessoa na mesma rede consegue abrir a aplicação enquanto o container estiver rodando.

**4.4. Opcional: teste com o LLM.** Só funciona se o servidor alcançar a URL do LLM pela rede. O primeiro comando pede o token sem mostrá-lo na tela nem gravá-lo no histórico.

```bash
read -rsp "Token: " LLM_API_KEY && export LLM_API_KEY
```

```bash
docker rm -f analise
docker run -d --name analise -p 3100:3100 -v analise-dados:/data -e LLM_BASE_URL=https://URL-DO-LLM/v1 -e LLM_API_KEY SEU_USUARIO/analise-balanco:1.3.0
```

Abra `http://IP_DO_SERVIDOR:3100/api/llm/status?testar=true`. A resposta deve ter `"ok":true`.

**4.5. Encerre o teste.**

```bash
docker rm -f analise
```

## Etapa 5: publicar a imagem no Docker Hub

O PCAI não enxerga o seu servidor. Ele baixa a imagem de um registro, que aqui é o Docker Hub.

**5.1. Entre na sua conta.**

```bash
docker login
```

O terminal mostra um código e um endereço. Abra esse endereço no navegador do seu computador, digite o código e confirme. Depois, o terminal mostra `Login Succeeded`.

**5.2. Envie a imagem.**

```bash
docker push SEU_USUARIO/analise-balanco:1.3.0
```

São cerca de 600 MB. O repositório `analise-balanco` é criado na sua conta no primeiro envio.

**5.3. Confira.** Abra `https://hub.docker.com/r/SEU_USUARIO/analise-balanco/tags` em uma janela anônima.
Se a tag `1.3.0` aparecer, a imagem é pública e o PCAI consegue baixá-la sem senha.

**5.4. Saia da conta.** O Docker guarda a credencial no servidor. Se outras pessoas usam a máquina, remova-a:

```bash
docker logout
```

> Se o seu repositório for privado, veja [Imagem em repositório privado](4-solucao-de-problemas.md#imagem-em-repositório-privado).

## Etapa 6: gerar o pacote Helm

**6.1. Aponte o chart para a sua imagem.**

```bash
sed -i 's|docker.io/marciopaladini/|docker.io/SEU_USUARIO/|' chart/analise-balanco/values.yaml
grep -A2 '^image:' chart/analise-balanco/values.yaml
```

O resultado deve trazer o seu usuário:

```yaml
image:
  repository: docker.io/SEU_USUARIO/analise-balanco
  tag: "1.3.0"
```

Se preferir editar à mão, use `nano chart/analise-balanco/values.yaml`. Mantenha os espaços do início das linhas: em YAML, eles fazem parte da estrutura.

Deixe `llm.baseUrl` e `llm.apiKey` **vazios**. O token não deve ficar dentro do pacote, que pode ser copiado por outras pessoas.
O modelo é configurado no PCAI, depois da importação.

**6.2. Valide o chart.** O Helm roda em um container, com o seu usuário, para que os arquivos gerados sejam seus.

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 lint analise-balanco
```

O resultado esperado é `1 chart(s) linted, 0 chart(s) failed`. O aviso `icon is recommended` pode ser ignorado.

**6.3. Confira o que será instalado.** Este comando preenche os arquivos do Kubernetes sem instalar nada e mostra qual imagem será usada:

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 template analise-balanco analise-balanco | grep image:
```

**6.4. Gere o pacote.**

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/chart:/chart" -w /chart alpine/helm:3.19.0 package analise-balanco
ls -l chart/*.tgz
```

O arquivo `analise-balanco-0.5.0.tgz` aparece dentro da pasta `chart`.

**6.5. Copie o pacote para o seu computador.** O envio ao PCAI é feito pelo navegador. Rode este comando **no seu computador**, e não no servidor:

```
scp USUARIO@IP_DO_SERVIDOR:contabil/chart/analise-balanco-0.5.0.tgz .
```

O arquivo fica na pasta em que o seu terminal está aberto.

## Etapa 7: importar no PCAI

Entre no PCAI (HPE AI Essentials) como **administrador**.

1. No menu à esquerda, abra **Tools & Frameworks**.
2. No canto superior direito, clique em **Import Framework**.
3. Preencha o assistente de importação, tela por tela:

| Tela | Campo | O que preencher |
|---|---|---|
| **Framework Details** | Framework Name | `analise-balanco` |
| | Version | `0.5.0` |
| | Description | `Análise de balanços com IA` |
| | Category | A que preferir, como **Data Science**. É a seção onde a aplicação vai aparecer |
| | Framework Icon | Qualquer imagem pequena, como um PNG |
| **Framework Chart** | Helm Chart | **Upload New Chart** |
| | Arquivo | `analise-balanco-0.5.0.tgz`, copiado na etapa 6 |
| | Namespace | `analise-balanco` |
| | Release Name | `analise-balanco` |
| | Wait e Debug | Marque os dois: o PCAI espera a aplicação ficar pronta e detalha eventuais erros |
| **Framework Values** | Helm Values (YAML) | Não mude nada. O modelo é configurado na etapa 8 |
| **Review** | | Confira tudo e clique em **Submit** |

Não troque `${DOMAIN_NAME}`: o PCAI substitui esse texto pelo domínio do ambiente.

4. Em **Tools & Frameworks**, procure o bloco **analise-balanco**, com a etiqueta **Imported**. Espere o status **Ready**. A primeira vez demora mais, porque o PCAI baixa a imagem.
5. Clique em **Open**. O endereço é `https://analise-balanco.<domínio do seu PCAI>`.

> Os nomes das telas seguem a [documentação da HPE](https://docs.ezmeral.hpe.com/unified-analytics/15/ManageClusters/importing-applications.html)
> e podem variar um pouco conforme a versão do PCAI.

## Etapa 8: configurar o modelo

**8.1. Tenha em mãos a URL e o token.** Peça-os a quem administra os modelos no seu PCAI ou pegue-os no HPE MLIS, na página do deployment do modelo.
O modelo precisa ter API compatível com a da OpenAI (`/v1/chat/completions`). Prefira um com janela de contexto de 128 mil tokens ou mais, para ler demonstrações longas.

**8.2. Configure.** Em **Tools & Frameworks**, clique nos três pontos do bloco **analise-balanco** e em **Configure**. Preencha estes campos da seção `llm` e mantenha os demais:

```yaml
llm:
  baseUrl: "https://URL-DO-LLM/v1"
  apiKey: "TOKEN"
  model: ""
```

- `model` vazio faz a aplicação usar o primeiro modelo que o endpoint listar. Se houver mais de um, escreva o nome exato.
- Se o modelo for servido por **Ollama**, preencha também `reasoningEffort: "none"` e `contextTokens` com a janela de contexto, por exemplo `131072`.

Confirme em **Configure** e espere a aplicação voltar ao status **Ready**.

**8.3. Teste.** Abra `https://analise-balanco.<domínio do seu PCAI>/api/llm/status?testar=true`:

| Resposta | Significado |
|---|---|
| `"ok":true` | O modelo respondeu. Tudo pronto |
| `"ok":false` | O campo `erro` diz o motivo. Veja a [solução de problemas](4-solucao-de-problemas.md#no-modelo) |

## Etapa 9: gerar a primeira análise

O repositório traz o balanço de uma empresa **fictícia**, para você testar sem usar dados reais.

1. Baixe [`cafe-serra-azul-2025.pdf`](../../exemplos/cafe-serra-azul-2025.pdf) para o seu computador, com o botão de download do GitHub.
2. Na aplicação, clique em **Nova Análise**, escolha o arquivo e clique em **Gerar Análise**. Leva de 1 a 3 minutos, conforme o modelo.
3. Confira alguns números de 2025 na tabela **Indicadores por Exercício**:

| Indicador | Valor esperado |
|---|---|
| Receita Líquida | 78,0 mi |
| Lucro Líquido | 5,0 mi |
| Patrimônio Líquido | 30,0 mi |
| Liquidez Corrente | 1,65 |

4. No fim da página, pergunte ao assistente: `Por que o caixa caiu em 2025?`
5. Troque a bandeira. O relatório é traduzido na primeira vez e fica guardado.
6. Clique em **Baixar PDF**.
7. Para apagar análises, marque-as na tela principal, clique em **Excluir selecionadas** e confirme. Os relatórios e os PDFs enviados são apagados para todos, sem volta.

O [roteiro da demo](3-referencia.md#roteiro-sugerido-para-a-apresentação) traz mais perguntas.

## Etapa 10: mudar a configuração ou a versão

### Trocar a URL, o token ou o modelo

Repita a [etapa 8](#etapa-8-configurar-o-modelo). Não é preciso gerar imagem nem pacote, e as análises já feitas são mantidas.

### Publicar uma mudança no código

1. Altere os arquivos em `src/`. Atualize também o número em `src/lib/versao.ts`.
2. Repita as etapas 4 e 5 com uma **tag nova**, como `1.3.1`. Se a tag se repetir, o PCAI pode continuar usando a imagem antiga.
3. No PCAI, abra **Configure**, troque `image.tag` para `1.3.1` e confirme.

### Publicar uma mudança no chart

1. Altere os arquivos em `chart/analise-balanco/`.
2. Em `chart/analise-balanco/Chart.yaml`, aumente `version`, por exemplo para `0.5.1`. O PCAI não aceita a mesma versão duas vezes.
3. Repita a etapa 6 para gerar o novo pacote.
4. No PCAI, abra os três pontos do bloco, escolha **Update**, envie o novo `.tgz` com **Upload** e clique em **Upgrade**.

A atualização não pode ser desfeita. Antes dela, copie os valores que aparecem em **Configure**, para conferir depois se foram mantidos. Confira também o `image.tag`: se ele continuar com a tag antiga, a aplicação continua na versão antiga. A versão em uso aparece no rodapé da aplicação.

### Remover a aplicação

Nos três pontos do bloco, escolha **Delete**. Isso apaga também o disco com o banco e os PDFs enviados. Baixe antes os relatórios que quiser guardar.

### Limpar o servidor Ubuntu

Depois do workshop, estes comandos apagam o container de teste, os dados dele e a imagem criada:

```bash
docker rm -f analise
docker volume rm analise-dados
docker rmi SEU_USUARIO/analise-balanco:1.3.0
docker builder prune -f
```

---

## Lista de conferência

- [ ] `docker run --rm hello-world` funciona sem `sudo`
- [ ] A aplicação abriu em `http://IP_DO_SERVIDOR:3100`
- [ ] A tag aparece no Docker Hub em uma janela anônima
- [ ] `values.yaml` traz o meu usuário em `image.repository`
- [ ] `llm.apiKey` está vazio no arquivo
- [ ] `helm lint` terminou com `0 chart(s) failed`
- [ ] O bloco **analise-balanco** está **Ready** no PCAI
- [ ] `/api/llm/status?testar=true` respondeu `"ok":true`
- [ ] A análise do Café Serra Azul trouxe os valores esperados

Próximo documento: [2. Como a imagem e o chart foram feitos](2-como-o-chart-foi-feito.md).
