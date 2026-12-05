# Ramo: aprovacao

Agente: vigia · Caderno: `cadernos/aprovacao.md`

**Gatilho:** "roda a fila", "tem ajuste?", "vigia", peça ou lote entregue para aprovar.

**Ler antes (só isto):** nada além do caderno.

## Passos
1. **Entregar no app.** Cada peça pronta vai para Aprovações com mídias em ordem, legenda de cada rede, texto alternativo, data, hora e redes do pedido.
2. **Ligar o vigia na mesma hora**, em segundo plano: ele olha o app a cada 1 minuto e acorda quando aparece ajuste, pedido novo, aprovação nova ou a fila zera (script na etapa 4 do projeto).
3. **Ordem ao acordar:** ajustes primeiro, depois aprovados (`ramos/entrega.md`), depois pedidos novos (`ramos/lote.md`). Religar o vigia.
4. **Ajuste:** corrigir só o que a pessoa pediu, no mesmo arquivo da peça, e devolver ao app como versão nova com uma linha do que mudou.
5. **Parar de vigiar** só quando nada espera aprovação nem ajuste e tudo o que foi aprovado já foi entregue.
6. Nunca clicar em aprovar, liberar ou pausar pela pessoa, nem editar o banco do app.

**Depois:** `ramos/entrega.md` para o que foi aprovado.
