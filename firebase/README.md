# Firebase — configuração que não mora no código

## Storage

As imagens do app (avatar, foto de avaliação, capa de lista) são enviadas pelo
próprio aparelho para o Firebase Storage, usando a credencial que já existe do
login. O backend nunca vê o binário: recebe só a URL final.

Para publicar as regras:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only storage --project ID_DO_PROJETO
```

O `firebase.json` da raiz aponta para `firebase/storage.rules`. Se preferir
não usar a linha de comando: Storage › Regras no console, cole o conteúdo do
arquivo e publique.

As regras estão em `storage.rules`. Elas liberam leitura pública (toda imagem
do app já é pública dentro dele) e restringem escrita ao dono da pasta, que é
identificado pelo `uid` no caminho.

### Antes do primeiro envio

1. Ative o Storage no console do Firebase (Build › Storage › Começar).
2. Confirme que `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` está no `.env` — é o
   valor que aparece como `storageBucket` nas configurações do projeto.
3. Publique as regras acima. Sem isso o bucket nasce com o padrão do Firebase,
   que é mais permissivo do que queremos.

### Custo

**Confira o plano antes de ativar.** Pelo que sei, buckets novos do Cloud
Storage for Firebase exigem o plano Blaze (pago por uso), e só algumas
regiões dos EUA têm cota gratuita. Isto muda com o tempo — o console mostra o
que vale hoje. Uma foto já reduzida pesa ~250 KB. Seja qual for o plano,
crie um alerta de orçamento no Google Cloud (Faturamento › Orçamentos e
alertas) para não ser surpreendido.
