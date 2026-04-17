# Forbidden Features (禁止機能)

> 使用しないと確定した機能の一覧。セキュリティ上の爆発半径が大きい、または運用上の不必要な機能。

## Computer Use (絶対禁止)

- **禁止事項**: Anthropic Computer Use API(画面操作・キーボード・マウス自動操作)の使用を永久禁止する
- **根拠**: A10 爆発半径問題。Anthropic 公式が「仮想マシン・Docker・機密データに触れない専用機で動かせ」と明示している。汎用 PC(本 PC)で使用すると業務データ・個人情報・認証情報への無差別アクセスリスクが発生する
- **適用範囲**: 全 project・全 session
- **違反時**: 即座に停止し failure-patterns.md にインシデント記録

## Cowork (現時点不使用)

- **状態**: 現時点で使用しない
- **根拠**: 接続フォルダ経由で機密ファイルが露出するリスク。必要性が発生した時点で別途リスク評価
- **再検討条件**: 使用が必要になった場合、接続フォルダを厳格に制限した上で別途ルール整備

## `--dangerously-skip-permissions` (メイン・サブエージェント両方で絶対禁止)

- **禁止事項**: Claude Code 起動時の `--dangerously-skip-permissions` フラグ、および同等の `bypassPermissions` 設定を使用しない
- **根拠**: 全ツール実行が承認なしで通る。承認疲労による誤承認防止層を失う
- **既存記載**: サブエージェント側は `rules/common/subagent-governance.md` に記載済み。本ファイルでメイン起動も禁止範囲に含める

## 関連

- `rules/common/subagent-governance.md` — サブエージェント governance
- `rules/common/failure-patterns.md` — 違反発生時の永久記録先
- global CLAUDE.md「🔴 ハードルール: 禁止機能」セクション — 本ファイルへのポインタ
