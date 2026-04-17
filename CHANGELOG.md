# Changelog

本プロジェクトの更新履歴を記録します。
形式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) に準拠しています。

---

## [1.0.0] - 2026-04-17

### Added

- 初版公開
- 脅威モデル A1〜A10 の整理
- 6 層防御アーキテクチャの解説
- 環境構築チェックリスト(Phase 1〜6)
- 設定ファイル・スクリプトのテンプレート
  - `.claudeignore` サンプル
  - ホームディレクトリ用警告 `CLAUDE.md`
  - `settings.json` サンプル(`permissions.deny` / `permissions.allow` / `hooks`)
  - `PreToolUse` hook スクリプト(`check-allowed-paths.js`)
- ルール文書テンプレート
  - 禁止機能ルール
  - サブエージェント governance
