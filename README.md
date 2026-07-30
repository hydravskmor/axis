# aXis — site institucional

Site de apresentação da aXis, marca de ferragens e insumos para marcenaria.
Vitrine técnica de produtos com filtro por categoria e lista de orçamento que
sai por WhatsApp ou e-mail. **Não é loja**: não há preço, carrinho nem cadastro.

HTML, CSS e JavaScript puros — sem build, sem dependência. Abrir `index.html`
no navegador já funciona. Mesma stack da hydrastore.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Página. Inclui a biblioteca de desenhos técnicos em `<defs>` (`gl-*` produtos, `ico-*` interface). |
| `styles.css` | Design system: paleta, tipografia, componentes, responsivo. |
| `script.js` | Vitrine, filtro, lista de orçamento, menu mobile, scrollspy. **Contém o `CONFIG` com os dados de contato.** |
| `catalog.js` | Os 36 produtos. Editar aqui reflete direto na página. |
| `check.py` | Conferência do site. Sem dependências. |
| `assets/` | Foto da embalagem, favicon e ícone de app. |

## Antes de publicar

1. **Dados de contato** — em `script.js`, no topo:

   ```js
   var CONFIG = {
     whatsapp: "5541999999999",   // DDI+DDD+número, só dígitos
     email: "comercial@axisferragens.com.br",
     phone: "(41) 99999-9999",
     city: "Curitiba — PR",
   };
   ```

   Enquanto o WhatsApp estiver no formato inválido, o console avisa. Telefone,
   e-mail e cidade aparecem no rodapé, no bloco de orçamento e no botão
   flutuante a partir daí — não há texto de contato fixo no HTML.

2. **Conferir** — `python3 check.py --browser`
   (sem `--browser` roda só a checagem estática, sem precisar de Chrome)

## Editar o catálogo

Cada produto em `catalog.js`:

```js
{
  "name": "Dobradiça Caneco 35 mm Curva Soft-Close Clip-On",
  "code": "AX-DOB-101",
  "summary": "…",
  "specs": [{ "label": "Ângulo de abertura", "value": "110°" }],
  "application": "…",
  "tag": "Soft-close",
  "art": "hinge"          // id do desenho: <g id="gl-hinge"> no index.html
}
```

O campo `art` aponta para um dos desenhos técnicos declarados no `<defs>` do
`index.html`. Para um produto novo sem desenho próprio, reaproveite o da
família (`hinge`, `slide`, `screw`, `handle-bow`, `jig`, `drawer`…) ou
acrescente um `<g id="gl-novo">` no mesmo `viewBox="0 0 200 140"`, sem
`stroke-width` — a espessura vem do CSS, para o mesmo desenho servir de ícone
de 52 px e de prancha de 300 px. `check.py` acusa `art` sem desenho
correspondente.

## Identidade

```
dourado    #B88A32   principal · #D2AD5B claro · #80601F escuro
grafite    #171717   #252525
branco     #F7F5F0   quente · #FFFFFF
kraft      #B9976B   #D3BA96 · #806745
```

Montserrat nos títulos, Inter nos textos. Dourado com parcimônia: botão
principal, ícone, filete, detalhe. Diagonais a 135° repetem o ângulo do X.

Contraste seguido no CSS: `#B88A32` sobre fundo claro dá 3,1:1 — só texto
grande e decoração; para texto pequeno em fundo claro use `#80601F` (5,8:1).
Sobre grafite o dourado principal dá 5,8:1 e vale para qualquer tamanho.

## Fotografia

As pranchas de produto são desenho técnico, não foto. Quando houver
fotografia de estúdio, o caminho é trocar o `<svg>` do `.card__media` por
`<img>` no `cardHTML()` de `script.js` e acrescentar o campo `photo` aos itens
de `catalog.js`. Enquanto isso o desenho evita imagem genérica de banco.

## Publicar

Site estático: sobe em GitHub Pages, Netlify, Vercel ou qualquer hospedagem.
O `.nojekyll` está aqui para o GitHub Pages não processar os arquivos.
