# roadmap-part2.md — Service Expansion編（Part 2・将来 / 未着手）

`docs/roadmap.md`（Race Agent Development編・Part 1）で **単体 Race Agent** が完成し、評価・改善サイクルが回る状態になった後に着手する。

Part 1 完了時点の Phase Gate を通過するまで、本ファイルの内容には着手しない。Phase 番号は Part 1 完了時にあらためて確定し、着手直前に Phase umbrella Plan を作成する（`documentation.mdc` の対話型進行プロトコルに従う）。

North Star（`docs/north-star.md`）の Vision・Design Principles（Conversation First / Persona First / On Demand Agent / Human in the Loop）はこの Part 2 にもそのまま適用される。

---

## 前提

- Part 1 で完成した Race Agent を、最初の Persona（例: Data Agent）としてそのまま流用する
- 以下は削除ではなく「後回し」。実装順序・粒度は着手時にあらためて Plan 化する

---

## Phase 候補一覧

| 旧 Phase | テーマ              | サービス機能                  | 主 docs           |
| -------- | ------------------- | ----------------------------- | ----------------- |
| 3        | Persona Design      | Persona Agent（複数化）       | `personas.md`     |
| 7        | Multi-Agent         | AI 討論・反論                 | `architecture.md` |
| 9        | Agent Orchestration | Supervisor・Editor・Consensus | `architecture.md` |
| 10       | Frontend            | チャット UI                   | `requirements.md` |
| 11       | Optimization        | キャッシュ・速度改善          | `decisions.md`    |
| 12       | Production          | 本番運用                      | `architecture.md` |
| 13       | Polish              | UX 改善・完成                 | `north-star.md`   |

---

## Persona Design — Persona Agent（複数化）

**Phase Gate 例:** Persona を分ける評価軸は何か？

**注記:** Evaluation は Part 1 で確立した仕組みを流用する

| Step | 学習テーマ     | 成果物                                               | Learning Gate 例                               |
| ---- | -------------- | ---------------------------------------------------- | ---------------------------------------------- |
| P2.1 | Persona モデル | `personas.md`、Persona = Personality + Prompt + Tool | 4 要素の責務分担は？                           |
| P2.2 | 初版 Persona   | Race Agent を Data Agent として位置付ける            | 最初の Persona を Data にした理由は？          |
| P2.3 | Persona 切替   | リクエストで Persona を選ぶ機構                      | Prompt / Tool の差分はどこで切り替えるか？     |
| P2.4 | 2 体目         | Longshot Agent 等、出力差分の確認                    | 同じレースで結論が変わることをどう確認するか？ |

---

## Multi-Agent — AI 討論・反論

**Phase Gate 例:** 1 Agent 構成との差は？いつ On Demand で追加起動するか？

**設計原則:** North Star の On Demand Agent — 初回から全 Agent は動かさない

| Step | 学習テーマ     | 成果物                                             | Learning Gate 例              |
| ---- | -------------- | -------------------------------------------------- | ----------------------------- |
| M.1  | On Demand 契約 | 「別 Persona を呼ぶ」API / 内部フロー              | いつ追加 Agent を起動するか？ |
| M.2  | 質問・依頼     | ユーザー指示で 2 体目参加（例:「穴党にも聞いて」） | 会話履歴は誰が共有するか？    |
| M.3  | 反論・比較     | 反論生成、並列出力の比較表示（API レベル）         | 反論と合意の境界は？          |

---

## Agent Orchestration — Supervisor・Editor・Consensus

**Phase Gate 例:** 人手介入点はどこか？

| Step | 学習テーマ | 成果物                                     | Learning Gate 例                   |
| ---- | ---------- | ------------------------------------------ | ---------------------------------- |
| O.1  | Supervisor | ルーティング（どの Agent / Tool を呼ぶか） | Supervisor の判断材料は？          |
| O.2  | Editor     | 要約 Agent、議論の圧縮                     | 要約で失われてはいけない情報は？   |
| O.3  | Consensus  | 合議・最終レビューフロー                   | Human in the Loop はどこで入るか？ |

---

## Frontend — チャット UI

**Phase Gate 例:** Persona 選択 UX は North Star と一致しているか？

| Step | 学習テーマ    | 成果物                                     | Learning Gate 例                   |
| ---- | ------------- | ------------------------------------------ | ---------------------------------- |
| F.1  | Frontend 基盤 | React + Tailwind + shadcn（`apps/web` 等） | Backend 単体からの移行方針は？     |
| F.2  | Persona 選択  | Persona 一覧・選択 UI                      | Conversation First の最小導線は？  |
| F.3  | チャット UI   | メッセージ送受信、履歴表示、API 連携       | API のどのエンドポイントと繋ぐか？ |

---

## Optimization — キャッシュ・速度改善

**Phase Gate 例:** 何をキャッシュし、何をキャッシュしないか？

| Step  | 学習テーマ | 成果物                    | Learning Gate 例                 |
| ----- | ---------- | ------------------------- | -------------------------------- |
| Opt.1 | キャッシュ | Tool / RAG 結果キャッシュ | 鮮度とコストのトレードオフは？   |
| Opt.2 | 並列・制限 | 同時 Agent 数、レート制限 | On Demand とコスト抑制の両立は？ |

---

## Production — 本番運用

**Phase Gate 例:** 本番で監視する最小指標は？

| Step   | 学習テーマ | 成果物                               | Learning Gate 例     |
| ------ | ---------- | ------------------------------------ | -------------------- |
| Prod.1 | デプロイ   | 本番相当の構成（環境変数、DB）       | ローカルとの差分は？ |
| Prod.2 | 監視・ログ | ヘルス、エラーログ、LLM 呼び出しログ | 障害時に何を見るか？ |

---

## Polish — UX 改善・サービス完成

**Phase Gate 例:** North Star の UX が一通り触れるか？

| Step  | 学習テーマ | 成果物                                 | Learning Gate 例                         |
| ----- | ---------- | -------------------------------------- | ---------------------------------------- |
| Pol.1 | UX 改善    | エッジケース、エラー表示、ローディング | Human in the Loop が損なわれていないか？ |
| Pol.2 | 整合確認   | `north-star.md` とのギャップ洗い出し   | 未実装の North Star 要素は何か？         |

---

詳細な方針転換理由は `docs/decisions.md` ADR-0013 を参照。
