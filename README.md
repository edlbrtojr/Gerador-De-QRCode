<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="" />

# Gerador de QR Code

**QR Codes com a cara da sua marca, prontos para imprimir.**<br />
Pix, WiFi, WhatsApp, Instagram, Google Maps ou qualquer link, gerados 100% no seu navegador.

[![Experimente agora](https://img.shields.io/badge/Experimente_agora-0b7a5c?style=for-the-badge&logo=googlechrome&logoColor=white)](https://edlbrtojr.github.io/Gerador-De-QRCode/)

[![CI](https://github.com/edlbrtojr/Gerador-De-QRCode/actions/workflows/ci.yml/badge.svg)](https://github.com/edlbrtojr/Gerador-De-QRCode/actions/workflows/ci.yml)
[![Deploy](https://github.com/edlbrtojr/Gerador-De-QRCode/actions/workflows/pages.yml/badge.svg)](https://github.com/edlbrtojr/Gerador-De-QRCode/actions/workflows/pages.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646cff?logo=vite&logoColor=white)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/escuro.png" />
  <img src="docs/claro.png" alt="Tela do Gerador de QR Code com um QR de Pix na prévia" width="900" />
</picture>

</div>

---

## ✨ O que ele faz

| | |
|---|---|
| 🔒 **Privado de verdade** | Não há servidor: chaves Pix, senhas de WiFi e links nunca saem do seu dispositivo. |
| ⚡ **Prévia em tempo real** | O QR se redesenha enquanto você digita, arrasta um controle ou troca uma cor. |
| 🎯 **Atalhos prontos** | Escolha Pix, WiFi, WhatsApp, Instagram ou Google Maps e preencha campos simples; o formato técnico é montado para você. |
| 🎨 **Paletas e formatos** | Seis paletas prontas, cores livres, 6 estilos de módulo, 7 de canto e forma quadrada ou circular. |
| 🖼️ **Seu logo no centro** | Arraste uma imagem; os atalhos já aplicam o logo do serviço sozinhos. |
| 📦 **PNG, SVG ou copiar** | Baixe em PNG ou SVG (com cantos arredondados, se quiser) ou copie a imagem direto para colar no WhatsApp. |
| 🌗 **Tema claro e escuro** | Segue o sistema e lembra a sua escolha. |

<table>
  <tr>
    <td width="62%"><img src="docs/estilo.png" alt="Aba de estilo com paletas prontas, cores e formatos" /></td>
    <td width="38%"><img src="docs/mobile.png" alt="O app no celular com um QR de WhatsApp" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Paletas, cores e formatos</sub></td>
    <td align="center"><sub>Funciona no celular</sub></td>
  </tr>
</table>

## 🧭 Como funciona

```mermaid
flowchart LR
    subgraph nav["🖥️ Seu navegador"]
        direction LR
        form["📝 Formulário"] --> payload["⚙️ Monta o conteúdo<br/>Pix · WiFi · wa.me · link"]
        payload --> qr["🔳 qr-code-styling<br/>desenha o QR"]
        qr --> preview["👀 Prévia"]
        qr --> file["💾 PNG / SVG"]
    end
```

> [!NOTE]
> O app é só HTML, CSS e JavaScript estáticos. Depois de carregado, funciona até offline.

## 🔎 Os formatos por dentro

<details>
<summary><b>💠 Pix: BR Code "Copia e Cola"</b></summary>
<br />

O QR de Pix segue o padrão **EMV® QRCPS** adotado pelo Banco Central (BR Code). O conteúdo é uma
sequência de campos `ID + tamanho + valor`:

| ID | Campo | Exemplo |
|----|-------|---------|
| `00` | Versão do payload | `01` |
| `26` | Conta do recebedor: GUI `br.gov.bcb.pix`, chave e descrição | `0014br.gov.bcb.pix01...` |
| `52` | Categoria do comerciante | `0000` |
| `53` | Moeda (986 = real) | `986` |
| `54` | Valor, se informado | `25.90` |
| `58` | País | `BR` |
| `59` | Nome do recebedor (até 25 caracteres) | `PADARIA BOA VISTA` |
| `60` | Cidade (até 15 caracteres) | `RECIFE` |
| `62` | Identificador da transação (TXID) | `***` |
| `63` | CRC16-CCITT de todo o resto | `1D3D` |

Nome e cidade são convertidos para maiúsculas sem acento, como o padrão exige. O cálculo do CRC é
testado contra o exemplo oficial do manual do BCB em [`tests/pix.test.ts`](tests/pix.test.ts).

Código: [`src/qr/pix.ts`](src/qr/pix.ts)

</details>

<details>
<summary><b>📶 WiFi: conectar sem digitar a senha</b></summary>
<br />

Câmeras de Android e iPhone reconhecem o formato:

```text
WIFI:S:<rede>;T:<WPA|WEP|nopass>;P:<senha>;H:<true|false>;;
```

Os caracteres `\ ; , : "` são escapados para não quebrar o formato quando aparecem no nome ou
na senha da rede.

Código: [`src/qr/wifi.ts`](src/qr/wifi.ts)

</details>

<details>
<summary><b>💬 WhatsApp, 📸 Instagram e 📍 Google Maps</b></summary>
<br />

- **WhatsApp:** `https://wa.me/<número>?text=<mensagem>`. O número fica só com dígitos (DDI + DDD + telefone).
- **Instagram:** `https://instagram.com/<usuário>`, sem o `@`.
- **Google Maps:** usa o link de compartilhamento do local como está.

</details>

> [!TIP]
> Logo grande ou cores com pouco contraste dificultam a leitura. Antes de imprimir, teste com a
> câmera do celular e, se falhar, suba a **correção de erro** em *Estilo → Opções avançadas*.

## 🚀 Rodando localmente

Requer **Node.js 22.18+**.

```bash
git clone https://github.com/edlbrtojr/Gerador-De-QRCode.git
cd Gerador-De-QRCode
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (por padrão, `http://localhost:5173`).

<details>
<summary><b>📜 Todos os scripts</b></summary>
<br />

| Comando           | O que faz                                          |
| ----------------- | -------------------------------------------------- |
| `npm run dev`     | Servidor de desenvolvimento com recarga automática |
| `npm test`        | Testes dos geradores de Pix e WiFi (`node:test`)   |
| `npm run build`   | Checagem de tipos e build de produção em `dist/`   |
| `npm run preview` | Serve o build de produção localmente               |

</details>

<details>
<summary><b>🐳 Docker e hospedagem</b></summary>
<br />

```bash
docker build -t gerador-de-qrcode .
docker run --rm -p 8080:80 gerador-de-qrcode
```

O `Dockerfile` faz o build com Node e serve os arquivos com Nginx na porta `80`, pronto para
EasyPanel, Coolify ou Railway.

A versão pública roda no **GitHub Pages**, publicada a cada push na `main` por
[`.github/workflows/pages.yml`](.github/workflows/pages.yml). Para servir em subpasta, gere o
build com `npm run build -- --base=/caminho/`.

</details>

<details>
<summary><b>🗂️ Estrutura do projeto</b></summary>
<br />

```text
src/
├── main.ts           ponto de entrada
├── styles.css        tema claro/escuro e layout
├── qr/
│   ├── config.ts     configuração padrão e estilos disponíveis
│   ├── render.ts     desenho, PNG e SVG (qr-code-styling)
│   ├── frameClip.ts  cantos arredondados na imagem exportada
│   ├── pix.ts        BR Code do Pix + CRC16
│   └── wifi.ts       formato WIFI:
└── ui/
    ├── bindings.ts   formulário ↔ QR, atalhos, logo e exportação
    ├── tabs.ts       abas acessíveis por teclado
    ├── theme.ts      alternância claro/escuro
    └── toast.ts      avisos rápidos
tests/                testes com node:test
public/logos/         logos usados pelos atalhos
```

</details>

## 🤝 Contribuindo

Issues e pull requests são bem-vindos. Antes de abrir um PR, rode `npm test` e `npm run build`;
o CI roda os dois.

## 📄 Licença

Código sob [MIT](LICENSE). Feito com [qr-code-styling](https://github.com/kozakdenys/qr-code-styling)
e [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans). Os logos em
`public/logos/` são marcas de seus respectivos donos e aparecem só para identificar cada serviço.
