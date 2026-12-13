# Firebase — configuração que não mora no código

## Storage

As imagens do app (avatar, foto de avaliação, capa de lista) são enviadas pelo
próprio aparelho para o Firebase Storage, usando a credencial que já existe do
login. O backend nunca vê o binário: recebe só a URL final.

Para publicar as regras:

```bash
firebase deploy --only storage
```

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

O plano gratuito (Spark) dá 5 GB de armazenamento e 1 GB/dia de download. Uma
foto já reduzida pesa ~250 KB, então 5 GB são cerca de 20 mil fotos. Acima
disso o Blaze cobra por uso.
