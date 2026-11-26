# Gerador de QR Code

[![CI](https://github.com/edlbrtojr/Gerador-De-QRCode/actions/workflows/ci.yml/badge.svg)](https://github.com/edlbrtojr/Gerador-De-QRCode/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

Gerador de QR Code personalizado que roda **100% no navegador**. Links, chaves Pix e senhas de
WiFi nunca saem do dispositivo — não há back-end, banco de dados nem rastreamento.

## Recursos

- **Atalhos prontos** para gerar o conteúdo certo sem decorar formatos:
  - **Pix** — monta o payload BR Code (padrão EMV do Banco Central) com chave, valor, nome,
    cidade, TXID e descrição, incluindo o CRC16.
  - **WiFi** — formato `WIFI:` com WPA/WEP/rede aberta e rede oculta; a câmera do celular conecta direto.
  - **WhatsApp** — link `wa.me` com mensagem pré-preenchida.
  - **Instagram** e **Google Maps/Places**.
  - **Modo manual** para qualquer URL ou texto.
- **Personalização visual**: estilo dos módulos, forma dos cantos (finder patterns), cores,
  forma global quadrada ou circular, margem e nível de correção de erro.
- **Logo no centro**, com opção de ocultar os módulos por baixo dele. Cada atalho já aplica o
  logo do serviço automaticamente.
- **Cantos arredondados** no arquivo exportado.
- **Exportação em PNG e SVG**, com pré-visualização em tempo real.

## Como usar

```bash
npm install
npm run dev
```

Abra o endereço exibido no terminal (por padrão, `http://localhost:5173`).

> Depois de personalizar, teste o QR no celular com a câmera nativa e outro leitor. Se não
> ler, aumente a correção de erro ou diminua o logo.

## Scripts

| Comando           | O que faz                                          |
| ----------------- | -------------------------------------------------- |
| `npm run dev`     | Servidor de desenvolvimento com recarga automática |
| `npm test`        | Testes dos geradores de payload (Pix e WiFi)       |
| `npm run build`   | Checagem de tipos e build de produção em `dist/`   |
| `npm run preview` | Serve o build de produção localmente               |

Requer Node.js 22.18 ou superior (os testes usam a execução nativa de TypeScript do Node).

## Docker

```bash
docker build -t gerador-de-qrcode .
docker run --rm -p 8080:80 gerador-de-qrcode
```

O `Dockerfile` faz o build com Node e serve os arquivos estáticos com Nginx na porta `80`.
Funciona direto em plataformas como EasyPanel, Coolify ou Railway apontando para este repositório.
Como o resultado é só HTML/CSS/JS, o conteúdo de `dist/` também pode ir para qualquer hospedagem
estática (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## Estrutura

```
src/
├── main.ts          # ponto de entrada
├── styles.css
├── qr/
│   ├── config.ts    # configuração padrão e opções de estilo
│   ├── render.ts    # renderização e download (qr-code-styling)
│   ├── frameClip.ts # cantos arredondados no PNG/SVG exportado
│   ├── pix.ts       # payload BR Code do Pix + CRC16
│   └── wifi.ts      # payload WIFI:
└── ui/
    └── bindings.ts  # ligação entre formulário e QR
tests/               # testes com node:test
public/logos/        # logos aplicados pelos atalhos
```

## Tecnologias

[Vite](https://vite.dev), TypeScript sem framework e
[qr-code-styling](https://github.com/kozakdenys/qr-code-styling).

## Licença

Código sob [MIT](LICENSE). Os logos em `public/logos/` são marcas de seus respectivos donos e
estão aqui só para identificar cada serviço.
