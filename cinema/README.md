# Cine Aurora

Site de cinema em 3D: a pessoa vê a sala, aponta para uma poltrona, "senta" nela para
conferir a vista da tela e reserva. Filmes, nomes e desenhos são inventados.

## Ver o site

- **Sem servidor:** abra `index.html`. Funciona em modo demonstração (a reserva fica só no aparelho).
- **Com servidor (reservas compartilhadas):** `node server.js` e abra http://localhost:3000.
  Para abrir de outro aparelho na mesma rede Wi-Fi: `HOST=0.0.0.0 node server.js`.

## Mudar coisas

| O que | Onde |
| --- | --- |
| Filmes, horários, preços, fileiras | `js/catalog.js` |
| Cores e letras | `css/style.css` (topo) |
| Sala, cortina, poltronas | `js/scene.js` |
| Animações da tela e som | `js/film.js` |

## Limites

- Não há pagamento nem login.
- Parte das poltronas aparece ocupada de propósito, para demonstração
  (`demoOccupied` em `js/catalog.js`). Apague antes de usar de verdade.
- O servidor grava as reservas em `data/bookings.json` (fora do GitHub).
  O GitHub Pages não roda o servidor.

Testes: `node --test test/*.test.js`

`vendor/three.min.js` é a biblioteca [three.js](https://threejs.org) (licença MIT).
A fonte é Bodoni Moda (SIL Open Font License).
