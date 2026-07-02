# Gerador De QRCode

Gerador de QR Code personalizado em Vite e TypeScript.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Docker

```bash
docker build -t gerador-de-qrcode .
docker run --rm -p 8080:80 gerador-de-qrcode
```

No EasyPanel, use o repositório GitHub como fonte. O Dockerfile constrói o app e serve os arquivos estáticos com Nginx na porta `80`.

