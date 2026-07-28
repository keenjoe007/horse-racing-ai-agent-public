# db-design.md

このドキュメントは **ドラフト**。Phase1 の Plan で `requirements.md` と突き合わせて確定する。

## 方針

- DB は PostgreSQL を採用する
- 文書検索に pgvector を利用する
- ドメインデータと RAG 文書データを論理的に分離する

## 初期 ER（ドラフト）

```mermaid
flowchart LR
  races[Races] --> entries[Entries]
  horses[Horses] --> entries
  races --> predictions[Predictions]
  horses --> predictions
  documents[Documents] --> embeddings[Embeddings]
```

## テーブル草案（ドラフト）

### races

- `id` (PK)
- `race_date`
- `track`
- `distance`
- `surface`

### horses

- `id` (PK)
- `name`
- `sex`
- `age`

### entries

- `id` (PK)
- `race_id` (FK -> races.id)
- `horse_id` (FK -> horses.id)
- `gate_number`
- `jockey`

### predictions

- `id` (PK)
- `race_id` (FK -> races.id)
- `horse_id` (FK -> horses.id)
- `model_name`
- `reasoning_json`
- `created_at`

### documents

- `id` (PK)
- `title`
- `content`
- `category`
- `created_at`

### embeddings

- `id` (PK)
- `document_id` (FK -> documents.id)
- `embedding` (vector)
- `content_tsv` (tsvector)

## インデックス方針（ドラフト）

- `embeddings.embedding` に ANN インデックス（HNSW 予定）
- `embeddings.content_tsv` に全文検索インデックス
- `predictions` は `race_id`、`created_at` で検索最適化

## 未決事項

- 最初の最適チャンクサイズ
- Embedding 次元数
- RAG とドメインクエリの重みづけ戦略
