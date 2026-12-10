# ingestion.md（public edition）

> [!IMPORTANT]
> この公開版には外部サイトからの取得コードを含めていません。ここで説明する ingestion は、`RaceDataSource` interface の公開向けダミー実装を使った検証フローです。

## 目的

- 取り込み処理（entry/result）のユースケースが、`RaceDataSource` の差し替えで動くことを確認する
- DB 保存までのアプリケーションフローをローカルで検証する
- 公開版の実装制約（取得コード非同梱）を明示する

## 取り込みフロー

1. CLI (`src/ingestion/main.ts`) でモードを選ぶ
   - `entry`: 出馬表取り込み
   - `result`: 結果取り込み
2. `IngestionService` が `RACE_DATA_SOURCE` を介して race 一覧/明細を取得する
3. 取得データをドメインルールで正規化して `IngestionRepository` へ upsert する
4. 実行サマリ（件数・除外件数・エラー）を返す

## 依存境界（Provider パターン）

- 取得元の契約は `src/ingestion/race-data-source.ts` の `RaceDataSource` interface
- 依存注入トークンは `RACE_DATA_SOURCE`
- 公開版のバインディングは `SampleRaceDataSource`

この構成により、データ取得手段の実装詳細を Service/Repository から分離できる。

## 動作確認手順

```bash
pnpm install
docker compose up -d

# DB マイグレーションはプロジェクト運用ルールに従って手動で適用する

pnpm run ingest:result -- --from 2024-05 --to 2024-05
pnpm run ingest:entry
```

期待値（初回実行）:

- `ingest:result`: 取り込み件数が 1 件以上、エラー 0 件
- `ingest:entry`: 取り込み件数が 1 件以上、エラー 0 件

2 回目以降は差分条件のため件数が減る、または 0 件になることがある。

## エラー処理方針

- 取得元が返した個別エラーは `errors` 配列で集約する
- upsert 失敗は race 単位で記録し、実行全体は継続可能な範囲で続行する
- 実行者はサマリの `errorCount` と `errors` を確認し、必要なら再実行する
