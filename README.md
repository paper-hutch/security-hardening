# Claude Code Security Hardening

> 汎用 PC で Claude Code を使うときのセキュリティ強化テンプレート集

Windows / macOS / Linux のホームディレクトリに業務ファイル・個人ファイル・認証情報が混在している、一般的な開発者 PC 環境を想定したセキュリティ設定の 6 層防御アーキテクチャと、そのまま使える設定ファイル・スクリプト・ルール文書のテンプレートを提供します。

煽らず、実装可能で、検証済みのものだけをまとめています。

---

## 目次

- [このリポジトリで得られるもの](#このリポジトリで得られるもの)
- [対象読者](#対象読者)
- [6 層防御の概要](#6-層防御の概要)
- [使い方](#使い方)
- [ディレクトリ構成](#ディレクトリ構成)
- [ライセンス](#ライセンス)
- [著者](#著者)

---

## このリポジトリで得られるもの

1. **脅威モデル**(A1〜A10): LLM エージェントを汎用 PC で使うときに想定されるリスクの整理
2. **6 層防御アーキテクチャ**: `.claudeignore` から `PreToolUse` hook まで、複数レイヤーで同じリスクを塞ぐ構成
3. **そのまま使えるテンプレート**: `settings.json`, `CLAUDE.md`, ルール文書, PreToolUse hook スクリプト
4. **環境構築チェックリスト**: Phase 1〜6、所要 3 時間弱で完了する手順
5. **運用ルール**: 禁止機能 / サブエージェント governance / 思考宣言 / 失敗パターン記録

---

## 対象読者

- Claude Code を個人の汎用 PC で使っている / 使い始めたい開発者
- ホームディレクトリに機密情報(業務ファイル・認証情報)が混在している環境で、Claude Code のアクセス範囲を絞りたい人
- LLM エージェントのセキュリティリスクを具体的に制御したい人
- 煽らず、検証済みの手順で環境構築したい人

---

## 6 層防御の概要

| 層 | 目的 | 手段 |
|---|---|---|
| 層 1 | インデックス除外 | `.claudeignore` |
| 層 2 | 誤起動の警告 | ホームディレクトリの `CLAUDE.md` |
| 層 3 | 作業フォルダ分離 | `claude-workspace/` 専用ディレクトリ |
| 層 4 | ツールごとの拒否 | `settings.json` の `permissions.deny` |
| 層 5 | 最小許可リスト | `settings.json` の `permissions.allow` |
| 層 6 | ツール実行直前の関門 | `PreToolUse` hook スクリプト |

詳細は [docs/guide.md](docs/guide.md) を参照してください。

---

## 使い方

### クイックスタート(最短 30 分)

```bash
# 1. リポジトリをクローン
git clone https://github.com/paper-hutch/security-hardening.git
cd security-hardening

# 2. テンプレートを自分の環境にコピー
cp templates/settings.json.example ~/.claude/settings.json
cp templates/check-allowed-paths.js ~/.claude/scripts/check-allowed-paths.js
cp templates/home_CLAUDE.md ~/CLAUDE.md
cp templates/claudeignore_example <作業ディレクトリ>/.claudeignore

# 3. 設定内容を環境に応じて調整
# (詳細は docs/guide.md の Phase 1〜6 を参照)

# 4. 動作確認
# Claude Code を起動し、~/.ssh/config の Read が block されることを確認
```

### 段階的に導入する場合

[docs/guide.md](docs/guide.md) の「環境構築チェックリスト」に従って Phase 1 から順に実施してください。

---

## ディレクトリ構成

```
.
├── README.md            # このファイル
├── LICENSE              # MIT License
├── CHANGELOG.md         # 更新履歴
├── docs/
│   └── guide.md         # 本体ガイド(脅威モデル + 6 層防御 + チェックリスト)
└── templates/
    ├── claudeignore_example         # .claudeignore のサンプル
    ├── home_CLAUDE.md               # ホームディレクトリ配置用の警告 CLAUDE.md
    ├── settings.json.example        # ~/.claude/settings.json のサンプル
    ├── check-allowed-paths.js       # PreToolUse hook スクリプト
    └── rules/
        ├── forbidden-features.md    # 禁止機能ルール
        └── subagent-governance.md   # サブエージェント governance
```

---

## ライセンス

[MIT License](LICENSE) で公開しています。商用・非商用を問わず自由に利用・改変・再配布できます。ただし保証はありません。

---

## 著者

**paper-hutch**(ペーパーハッチ)

匿名の書き手です。1979 年の欧州共同体『対日経済戦略報告書』で日本が "rabbit hutches" (ウサギ小屋) と評された一件に着想を得たペンネームです。揶揄を引き受けつつ、狭い紙の小屋から丁寧に書くことを大切にしています。

- GitHub: [@paper-hutch](https://github.com/paper-hutch)
- Zenn: [@paper_hutch](https://zenn.dev/paper_hutch)
- note: [@paper_hutch](https://note.com/paper_hutch)
- Threads: [@paper_hutch](https://www.threads.net/@paper_hutch)

煽らず、淡々と、出典を明示する方針で書いています。

---

## 免責事項

- このリポジトリの内容は 2026-04 時点のスナップショットです。Claude Code は急速に進化しているため、公式ドキュメントと併せて参照してください
- 適用前に各環境で動作確認をしてから本番適用してください
- 各組織のセキュリティポリシーと整合性を確認してから導入してください
- 本内容を使用したことによる直接的・間接的な損害について、著者は一切の責任を負いません

---

## 貢献・フィードバック

- バグ報告・改善提案は GitHub Issues へ
- 新しい脅威モデルや追加の防御層の提案も歓迎します
