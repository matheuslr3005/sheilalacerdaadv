# Sheila Lacerda — Advocacia (site + identidade visual)

Site institucional estático (HTML + CSS + JS, sem build) para Sheila Lacerda, advogada de Direito
Previdenciário e do Trabalho, com **3 propostas de identidade visual** aplicadas ao site inteiro.

## Rodar localmente

```bash
python3 -m http.server 8000     # ou: npx serve .
# abra http://localhost:8000
```

## Páginas

| Arquivo | O que é |
|---|---|
| `index.html` | Site principal (hero, áreas, triagem interativa, como funciona, sobre, FAQ, contato) |
| `identidade.html` | Apresentação das 3 opções de logotipo (paleta, tipografia, aplicações, downloads) |
| `privacidade.html` | Política de Privacidade (modelo LGPD, revisar antes de publicar) |

Para ver o site com cada identidade: `index.html?marca=a`, `?marca=b` ou `?marca=c`
(também há o botão flutuante "Identidade" no canto inferior esquerdo).

## O que preencher antes de publicar — `assets/js/config.js`

- `whatsapp` — já preenchido: (51) 99398-2630.
- `oab` — registro profissional (exigência da OAB): hoje "OAB nº 118.084"; falta incluir a UF (ex.: "OAB/RS nº 118.084").
- `marca` — travada na identidade A (Arco); o seletor de identidades fica oculto. `"b"`/`"c"` ainda funcionam; `""` reabre o seletor.
- `instagram`, `email`, `cidade` — opcionais; só aparecem se preenchidos.

Também ajustar quando houver domínio: `og:image` e `canonical` (URL absoluta), `sitemap.xml`,
`robots.txt` e o JSON-LD em `index.html` (telefone/endereço).

## Logotipos

`assets/logos/` traz, para cada opção (`a`, `b`, `c`): `horizontal`, `horizontal-reverse`
(fundo escuro), `mark`, `mark-reverse` e `favicon` — todos em SVG com o texto convertido em curvas.
`assets/js/logos.js` (gerado) contém as versões inline que trocam de cor via variáveis CSS.

Para regenerar: `pip install fonttools` e `FONT_DIR=<pasta com .woff> python3 tools/build_logos.py`
(fontes listadas no topo do script; vêm do pacote `@fontsource`).

## Conformidade OAB (Provimento 205/2021)

Conteúdo exclusivamente informativo: sem preços, sem promessa de resultado, sem captação indevida.
Depoimentos de clientes **não** foram incluídos de propósito; só adicionar com autorização e revisão
das regras do Conselho. Revise os textos com a advogada antes de publicar.

## Deploy (Vercel)

Site estático — basta importar o repositório na Vercel (sem build command). `vercel.json` já define
cabeçalhos de segurança e cache de fontes.
