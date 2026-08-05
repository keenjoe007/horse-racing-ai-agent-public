# North Star

## このプロジェクトの最終ゴール

このプロジェクトは単なる「競馬AI」を作ることが目的ではない。

最終的な目標は、

**複数のAIエージェントと対話しながら、ユーザー自身が納得できる意思決定を支援するマルチエージェントサービス**

を開発することである。

競馬はあくまで最初のドメイン（教材）であり、本質は以下を実践的に学び、再利用可能な設計を構築することである。

- LLM
- Agent
- RAG
- Workflow
- Evaluation
- Agent Orchestration

最終的には競馬以外のドメインにも展開できるアーキテクチャを目指す。

---

# Vision

AIが一方的に答えを出すサービスではなく、

ユーザーが複数のAIと対話し、
必要に応じてAI同士の議論・反論・要約を呼び出しながら、
自分自身で納得できる結論へ到達できるサービスを目指す。

AIは答えを押し付ける存在ではない。

異なる視点を提示し、
思考を広げ、
意思決定を支援するパートナーとして振る舞う。

---

# Design Principles

## Conversation First

サービスの中心はチャットである。

画面遷移を増やすのではなく、
会話によって機能を提供する。

## Persona First

各AIはPersonaとして設計する。

Personaは以下によって定義される。

- Personality
- Prompt
- Tool
- Evaluation

Personaは自由に追加・差し替え可能な設計とする。

## On Demand Agent

初回から全Agentを動かさない。

必要になったタイミングでのみ他Agentを起動する。

これにより

- APIコスト削減
- レスポンス速度向上
- UX向上

を実現する。

## Human in the Loop

最終的な意思決定は常にユーザーが行う。

AIは答えを決める存在ではなく、
思考を支援する存在である。

---

# Service Concept

サービスには複数のPersona Agentが存在する。

例

- Data Agent
- Longshot Agent
- Trend Agent
- Bloodline Agent
- Editor Agent

各Agentは

- Personality
- Prompt
- Tool
- Evaluation

を持ち、
それぞれ異なる評価軸・思考プロセスで推論を行う。

同じレースでも異なる結論になることを前提とする。

---

# UX

基本UIはチャット。

ユーザーは最初に相談したいPersonaを選択してチャットを開始する。

例

- Data Agent
- Longshot Agent
- Trend Agent

チャット中は自由に質問できる。

例

- 「なぜその馬？」
- 「11番は？」
- 「買い目は？」
- 「期待値は？」
- 「馬体重が増えたら？」

必要に応じて別Personaをチャットへ参加させられる。

例

- 「穴党にも聞いて」
- 「データ派に反論して」
- 「編集長にまとめてもらう」

会話履歴は維持され、
チャット内でPersonaだけが切り替わる。

ユーザーは複数AIの思考過程を比較しながら
自分自身の買い目を組み立てる。

---

# Multi-Agent Design

基本フロー

```
User
    │
    ▼
Selected Agent
```

必要になったタイミングで

- 他Agentへの質問
- 他Agentによる反論
- 他Agentとの比較
- 要約
- Consensus
- 最終レビュー

を追加生成する。

初回から全Agentは推論しない。

必要なタイミングで必要なAgentだけ起動する。

---

# Learning Goal

このプロジェクトの目的は
「サービスを完成させること」だけではない。

サービスを作る過程で以下を体系的に学習する。

- Prompt Engineering
- Structured Output
- Tool Calling
- RAG
- Embedding
- Memory
- Workflow
- Multi-Agent
- Agent Orchestration
- Evaluation
- Frontend Architecture

すべての学習は
最終サービスへ直接反映されることを前提とする。

---

# Phase Mapping（概要）

ロードマップは2段階に分かれる。各Phaseは「技術を学ぶ」だけでなく「Race Agent／最終サービスのどの機能になるのか」を対応付ける。

## Part 1: Race Agent Development（`roadmap.md`）

単体 Race Agent を育て、Evaluationによる継続改善サイクルを完成させる。

| Phase | Race Agentの成長       | Learningテーマ                  |
| ----- | ---------------------- | ------------------------------- |
| 0     | 開発の土台ができる     | Foundation                      |
| 1     | レース情報を取得できる | Tool Calling                    |
| 2     | 順位予想ができる       | LLM Provider, Structured Output |
| 3     | 理由を説明できる       | Prompt Engineering              |
| 4     | 会話を継続できる       | Memory                          |
| 5     | 過去レースを検索できる | RAG, Embedding                  |
| 6     | 推論Workflowを持つ     | Workflow                        |
| 7     | 評価できる             | Evaluation, LLM Judge           |
| 8     | 改善サイクルが完成する | 継続的改善Workflow              |

## Part 2: Service Expansion（`roadmap-part2.md`・将来）

Race Agent完成後、Persona化とMulti-Agent、チャットUXを積み上げる。

| テーマ              | サービス機能                  |
| ------------------- | ----------------------------- |
| Persona Design      | Persona Agent                 |
| Multi-Agent         | AI討論・反論                  |
| Agent Orchestration | Supervisor・Editor・Consensus |
| Frontend            | チャットUI                    |
| Optimization        | キャッシュ・速度改善          |
| Production          | 本番運用                      |
| Polish              | UX改善・サービス完成          |

運用上の詳細（**Step 表**・成果物・Learning Gate・Phase Gate）は `roadmap.md`（Part 1）/ `roadmap-part2.md`（Part 2）を参照する。

---

# Development Principle

ロードマップは

「技術を覚える順番」

ではなく

**サービスを一歩ずつ完成させながら学習する順番**

として設計する。

各Phase終了時には

- 技術を理解している
- サービスが実際に成長している
- ユーザーが触れる価値が一つ増えている

この3つを満たして次Phaseへ進む。

技術は目的ではない。

**最終サービスを完成させるための手段**である。
