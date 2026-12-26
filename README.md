# DevIA

Editor de código no navegador, com gerenciamento de projetos e um assistente em modo demonstração. Projeto de portfólio (versão 1.0).

## Funcionalidades

- Dashboard com projetos recentes
- Criar, renomear e excluir projetos
- Editor com Monaco, abas, arquivos e pastas
- Salvamento automático no navegador (localStorage)
- Importação e exportação em ZIP (apenas arquivos de texto)
- Tema claro e escuro
- Terminal demonstrativo
- Assistente com respostas fixas (sem IA real)

## Tecnologias

React, Vite, Monaco Editor e JSZip.

## Rodar no seu computador

Precisa do Node.js 20 ou mais recente.

```bash
npm install
npm run dev
```

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie todos os arquivos para a branch `main`, incluindo a pasta `.github`.
2. No repositório, abra **Settings > Pages** e, em **Source**, escolha **GitHub Actions**.
3. Abra a aba **Actions** e acompanhe a publicação. O endereço do site aparece ao final.

## Limitações

- Os dados ficam só neste navegador. Limpar os dados do site apaga os projetos.
- O Monaco é carregado de um CDN. Sem internet, aparece um editor de texto simples.
- O código não é executado.
