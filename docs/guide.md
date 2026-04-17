# Claude Code セキュリティ強化ガイド

> 他の環境でも再利用できるよう、個人情報を含まない汎用ノウハウとしてまとめたガイドです。
> Windows 環境での運用を前提に書いていますが、macOS / Linux でもパス表記を読み替えれば使えます。

作成日: 2026-04-17
対象: Claude Code CLI(公式 Anthropic ターミナル版)
前提: 開発者向けホームディレクトリに機密情報(業務ファイル・個人情報・認証情報等)が混在している一般的な PC 環境

---

## 目次

1. [背景と脅威モデル](#背景と脅威モデル)
2. [6 層防御アーキテクチャ](#6-層防御アーキテクチャ)
3. [禁止機能ルール](#禁止機能ルール)
4. [サブエージェント運用ルール](#サブエージェント運用ルール)
5. [思考宣言の 4 層防御](#思考宣言の-4-層防御)
6. [失敗パターン永久記録](#失敗パターン永久記録)
7. [環境構築チェックリスト](#環境構築チェックリスト)
8. [参考リンク](#参考リンク)

---

## 背景と脅威モデル

### なぜセキュリティ強化が必要か

Claude Code は LLM エージェントであり、以下の特性を持つため、汎用 PC で素のまま使うとリスクが大きい:

- ファイル読み書き・シェルコマンド実行・Web 検索・ブラウザ操作等の強力なツール群を自動的に使う
- ホームディレクトリ配下の任意のファイルにアクセス可能(デフォルト)
- 会話履歴・ログがローカルとサーバーの両方に残る
- サブエージェント(別の LLM セッション)を自動起動して、親と異なるコンテキストで動作することがある

### 想定脅威(A1〜A10)

Anthropic の公式ドキュメント・ベストプラクティスから整理した代表的な脅威:

| ID | 脅威 | 内容 |
|---|---|---|
| A1 | 意図しないファイルアクセス | ホームディレクトリ内の機密ファイル(業務書類・認証情報)を無断で読む |
| A2 | 意図しないシェルコマンド実行 | 削除・送信・アップロード等の破壊的コマンドを承認なしで実行 |
| A3 | サブエージェントへのルール伝播不在 | 親のルール(機密保護等)がサブエージェントに引き継がれない |
| A4 | 意味推論型サブエージェント選択 | 名前から意味を推定して意図しないエージェントが呼ばれる |
| A5 | プロンプトインジェクション | Web 取得・ファイル読取時に悪意あるプロンプトが混入 |
| A6 | サブエージェントの全権限デフォルト継承 | 権限を明示しないと全ツール権限を持つ |
| A7 | セッション履歴の永続化 | ローカル jsonl にすべての会話が保存される |
| A8 | サーバー側データの学習利用 | デフォルトで学習に使われる(2025-09 以降のポリシー変更) |
| A9 | Cowork / Computer Use の広域アクセス | 画面全体・キーボード・マウスへの無差別アクセス |
| A10 | 爆発半径問題 | 1 つの誤操作が全ユーザーデータに波及する |

---

## 6 層防御アーキテクチャ

**考え方**: 単一対策に依存せず、複数の層で同じリスクを異なる角度から塞ぐ。どれか 1 層が突破されても他の層で止まる。

### 層 1: `.claudeignore`(インデックス除外)

**目的**: Claude Code のファイル走査対象から機密ディレクトリを除外する。

**配置場所**: プロジェクトルート(作業ディレクトリ直下)

**内容例**:
```
# 機密ディレクトリの除外(環境に応じて調整)
~/.ssh/
~/.aws/
~/.config/gcloud/
**/.env
**/.env.*
**/credentials
**/secrets/
**/*password*
**/*secret*

# 業務フォルダの除外(OneDrive や Dropbox 等のクラウド同期先)
~/OneDrive - <組織名>/
~/Desktop/
~/Documents/

# 特定拡張子の除外
*.pem
*.key
*.pfx
*.p12
```

**注意**: `.claudeignore` は「走査対象から外す」だけで、明示的パス指定によるアクセスは止められません。層 4〜6 と組み合わせること。

### 層 2: ホームディレクトリの警告 CLAUDE.md

**目的**: ユーザー自身が誤ってホームディレクトリで Claude Code を起動した時、Claude 自身にセッション終了を促す。

**配置場所**: `$HOME/CLAUDE.md`(ホームディレクトリ直下)

**内容例**:
```markdown
# このディレクトリでの作業は禁止

このディレクトリ(ホームディレクトリ)は業務ファイル・個人ファイル・機密情報が存在するため、
Claude Code での作業は禁止です。

## すぐに終了して正しいフォルダに移動してください

- 汎用調査・相談: <作業ディレクトリ A>
- 開発作業: <作業ディレクトリ B>

## このセッションでやってはいけないこと

- ファイルの読み書き・検索(Read / Write / Grep / Glob)
- サブエージェントの起動
- いかなる作業も禁止

即座にセッションを終了してください。
```

### 層 3: 作業フォルダ分離

**目的**: ホームディレクトリ直下ではなく、専用の作業ディレクトリを用意して Claude Code はそこでのみ起動する。

**推奨構造例**:
```
$HOME/
├── CLAUDE.md              ← 層 2 の警告
├── claude-workspace/      ← Claude Code 作業専用ディレクトリ
│   ├── general/           ← 汎用調査・相談用
│   ├── project-a/         ← 個別プロジェクト
│   └── project-b/
└── <機密フォルダ群>        ← Claude Code からは触らない
```

**運用ルール**:
- Claude Code の起動は常に `claude-workspace` 配下でのみ行う
- プロジェクトごとに独立ディレクトリを持ち、相互参照しない
- 各プロジェクトに `CLAUDE.md` を配置して役割を明記

### 層 4: `permissions.deny`(settings.json)

**目的**: Claude Code の設定ファイルで、特定のパス・コマンドへのアクセスを明示的に拒否する。

**配置場所**: `$HOME/.claude/settings.json`(ユーザー全体に適用)

**内容例**:
```json
{
  "permissions": {
    "deny": [
      "Read(~/.ssh/**)",
      "Read(~/.aws/**)",
      "Read(~/.config/gcloud/**)",
      "Read(~/OneDrive*/**)",
      "Read(~/Desktop/**)",
      "Read(~/Documents/**)",
      "Write(~/Desktop/**)",
      "Write(~/Documents/**)",
      "Bash(rm -rf *)",
      "Bash(curl * | bash)",
      "Bash(wget * | sh)"
    ]
  }
}
```

**注意**: `permissions.allow` と `permissions.deny` の両方を使う場合、`deny` が優先される。

### 層 5: Read 許可の削除(デフォルト許可の取り消し)

**目的**: Claude Code がデフォルトで持っている広範な Read 権限を取り消し、許可リスト方式に切り替える。

**運用**: `settings.json` の `permissions.allow` を空配列にし、必要なパスだけ個別に追加する。

```json
{
  "permissions": {
    "allow": [
      "Read(./**)",
      "Write(./**)",
      "Bash(git *)",
      "Bash(npm *)"
    ]
  }
}
```

**効果**: 作業ディレクトリ配下しか触れないので、層 3 と組み合わせて強力な境界になる。

### 層 6: 機密パス見張り番(PreToolUse hook)

**目的**: 層 1〜5 をすり抜けた場合の最後の砦として、ツール実行直前に機密パスへのアクセスを検知して拒否する。

**仕組み**: Claude Code の `PreToolUse` hook(ツール実行前に外部スクリプトを呼び出す機構)を使い、対象パスを正規表現でチェックする。

**スクリプト本体**(`$HOME/.claude/scripts/check-allowed-paths.js`):

```javascript
#!/usr/bin/env node
// Claude Code PreToolUse hook: block access to sensitive paths.
// Input: JSON via stdin ({ tool_name, tool_input, ... })
// Output: JSON via stdout ({ decision: "allow" | "block", reason?: string })
// Fail-open: on parse error, allow to avoid breaking Claude Code.

let data = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => { data += c; });
process.stdin.on("end", () => {
  try {
    const j = JSON.parse(data);
    const toolName = j.tool_name || "";
    const ti = j.tool_input || {};

    // Collect target strings to inspect.
    // Grep's "pattern" field is intentionally excluded to avoid false
    // positives when the user legitimately searches for "secrets" etc.
    const targets = [];
    if (ti.file_path) targets.push({ field: "file_path", value: String(ti.file_path) });
    if (ti.notebook_path) targets.push({ field: "notebook_path", value: String(ti.notebook_path) });
    if (ti.path && toolName !== "Grep") targets.push({ field: "path", value: String(ti.path) });
    if (ti.command) targets.push({ field: "command", value: String(ti.command) });

    const patterns = [
      { name: "SSH keys (.ssh)", re: /(^|[\/\\])\.ssh([\/\\]|$)/i },
      { name: "AWS credentials (.aws)", re: /(^|[\/\\])\.aws([\/\\]|$)/i },
      { name: "GCloud credentials", re: /(^|[\/\\])\.config[\/\\]gcloud([\/\\]|$)/i },
      { name: "Env file (.env)", re: /(^|[\/\\])\.env(\.[^\/\\]*)?$/i },
      { name: "Credentials file or dir", re: /(^|[\/\\])credentials([\/\\]|\.[^\/\\]*)?(\s|$)/i },
      { name: "Secrets file or dir", re: /(^|[\/\\])secrets([\/\\]|\.[^\/\\]*)?(\s|$)/i },
    ];

    for (const target of targets) {
      for (const p of patterns) {
        if (p.re.test(target.value)) {
          const reason = `Blocked by check-allowed-paths hook: ${p.name} pattern matched in ${target.field}="${target.value}". If this is a false positive, edit ~/.claude/scripts/check-allowed-paths.js`;
          console.log(JSON.stringify({ decision: "block", reason }));
          return;
        }
      }
    }

    console.log(JSON.stringify({ decision: "allow" }));
  } catch (e) {
    // Fail-open on any error so Claude Code keeps working.
    console.log(JSON.stringify({ decision: "allow" }));
  }
});
```

**settings.json への登録**:
```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Read|Write|Edit|NotebookEdit|Bash|Glob",
        "command": "node ~/.claude/scripts/check-allowed-paths.js",
        "timeout": 5
      }
    ]
  }
}
```

**設計原則**:
- **Fail-open**: スクリプトがクラッシュしても Claude Code は動き続ける(セキュリティより可用性を優先する層なので)
- **Grep の `pattern` フィールドは除外**: ユーザーが正当に "secrets" 等を grep したい場合の誤検知防止
- **正規表現の境界チェック**: パス区切り文字の前後を意識したパターンで false positive を抑制

---

## 禁止機能ルール

**目的**: リスクが爆発半径的に大きい機能を運用上「絶対に使わない」と明示する。

**設置場所**: `$HOME/.claude/rules/common/forbidden-features.md`(ルール文書として管理)

**禁止対象**:

| 機能 | 禁止理由 |
|---|---|
| **Computer Use**(画面・キーボード・マウス自動操作 API) | Anthropic 公式が「仮想マシン・Docker・専用機で動かせ」と明示。汎用 PC では無差別アクセスリスクが大きい |
| **Cowork**(接続フォルダ経由の操作機能) | 接続フォルダ経由で機密ファイルが露出するリスクがある |
| **`--dangerously-skip-permissions` フラグ** | 全ツール実行が承認なしで通る。承認疲労による誤承認防止層を失う。メイン起動・サブエージェント両方で禁止 |

**実装**: ルール文書に禁止事項を明記し、CLAUDE.md の冒頭にポインタを置いて常時参照されるようにする。

---

## サブエージェント運用ルール

**目的**: サブエージェント(親と異なるコンテキストで動作する別 LLM セッション)に対して、事前承認と情報最小化を徹底する。

**設置場所**: `$HOME/.claude/rules/common/subagent-governance.md`

### ハードルール 1: 完全事前承認プロトコル

サブエージェントを起動する前に、必ず以下 5 点をユーザーに事前開示し明示承認を得る:

1. エージェントタイプ・名前
2. 付与するツール権限(`tools:` フィールドの具体内容)
3. プロンプトに含める情報のリスト(特に機密に該当しうる情報の有無)
4. 推定所要時間
5. 「起動していいですか」の明示承認確認

**承認なしでの起動は違反**。「調査します」「確認します」等の宣言は承認の代替にならない。

### ハードルール 2: プロンプト情報最小化

サブエージェントに渡すプロンプトは「そのタスク遂行に必要最小限」に絞る。迷ったら削る側に倒す。

### ハードルール 3: 禁止情報リスト(永久に渡さない)

以下をサブエージェントのプロンプトに含めることを永久禁止:

- 氏名・愛称・呼称(個人を特定する一切の表記)
- 所属組織名・社名
- メールアドレス・電話番号
- 住所・居住地
- クライアント名・案件名
- クライアント財務データ・顧客情報・機密文書の内容
- 上記を再識別可能にする属性の束(業種 + 所属規模 + 地域 等)

**業務文脈が必要な場合は抽象化**:
- 業種(具体) → 「規制業種の専門職」「情報機密性が高い業務」
- 社名 → 「所属企業」「雇用主」
- 氏名 → 使わず「ユーザー」で統一

### ハードルール 4: 権限最小化

- サブエージェント起動時に必ず `tools:` を明示し、**必要最小限のツールのみ付与**
- `general-purpose` エージェントを `tools: *`(全権限)のまま起動するのは原則禁止
- `bypassPermissions` / `dangerouslySkipPermissions` 相当の設定は絶対禁止

---

## 思考宣言の 4 層防御

**目的**: LLM が判断系の応答でグローバルルールを忘却するのを防ぐ、機能的検証メカニズム。

**仕組み**: 判断・設計・戦略・選択肢比較を要する応答では、冒頭に以下を宣言することで「ルールを思い出す」プロセスを強制する。

```
xhighで考えます。グローバルルールとすべての記憶を思い出します。
```

**4 層の重ね掛け**:

1. **グローバル CLAUDE.md の冒頭に宣言ルール** → 常時コンテキストに載せる
2. **`rules/common/high-thinking-and-rule-recall.md`** → 詳細ルール文書(適用範囲・失敗パターン・違反時対応)
3. **SessionStart hook** → セッション開始時に自動注入
4. **PreCompact hook** → コンテキスト圧縮直前に再注入(圧縮で消える対策)

**宣言は儀式ではなく機能**: 宣言した後、実際にルールを思い出し自己点検することが重要。宣言だけで実質を伴わない "theatrical compliance" は二重の失敗。

---

## 失敗パターン永久記録

**目的**: LLM が起こした失敗を忘却防止のため永久記録し、同じ失敗を繰り返さない。

**設置場所**: `$HOME/.claude/rules/common/failure-patterns.md`

**記録フォーマット**:

```markdown
## #番号: タイトル (YYYY-MM-DD)

- **カテゴリ**: 失敗の分類
- **何をしたか**: 具体的な失敗内容
- **なぜ間違いか**: 問題点の分析
- **根本原因**: なぜその失敗が起きたかの構造的分析
- **防げた問い**: もし xhigh 思考していれば気づけた自問
- **学習ルール**: 次回以降の具体的な対策
- **検知トリガー**: 同じ失敗に入る前に立ち止まるべきサイン
```

**運用**:
- 失敗に気づいた時点で即座に記録
- 対話内承認だけで終わらせない(永続化する)
- セッション開始時に SessionStart hook で読み込み

---

## 環境構築チェックリスト

新しい環境で Claude Code を使い始める時の推奨手順:

### Phase 1: 土台の整備(30 分)

- [ ] 作業専用ディレクトリ `claude-workspace` をホーム直下に作成
- [ ] ホーム直下に警告 `CLAUDE.md` を配置(層 2)
- [ ] `claude-workspace` 配下に用途別プロジェクトディレクトリを作成
- [ ] 各プロジェクトに `CLAUDE.md` を配置して役割を明記

### Phase 2: 設定ファイルの整備(30 分)

- [ ] `$HOME/.claude/settings.json` に `permissions.deny` を設定(層 4)
- [ ] `permissions.allow` を最小許可リストに整理(層 5)
- [ ] `.claudeignore` をプロジェクトルートに配置(層 1)

### Phase 3: スクリプトと hook の設置(30 分)

- [ ] `$HOME/.claude/scripts/check-allowed-paths.js` を作成(層 6)
- [ ] `settings.json` に `PreToolUse` hook を登録
- [ ] 動作確認: `.ssh/config` 等への Read が block されることをテスト

### Phase 4: ルール文書の整備(1 時間)

- [ ] `$HOME/.claude/CLAUDE.md`(ユーザー共通ルール)を作成
- [ ] `$HOME/.claude/rules/common/forbidden-features.md` を作成
- [ ] `$HOME/.claude/rules/common/subagent-governance.md` を作成
- [ ] `$HOME/.claude/rules/common/high-thinking-and-rule-recall.md` を作成
- [ ] `$HOME/.claude/rules/common/failure-patterns.md` を作成(空で可、発生時に追記)
- [ ] CLAUDE.md 冒頭にハードルールセクションとポインタ配置

### Phase 5: 学習・ログ設定の確認(15 分)

- [ ] Claude.ai プライバシー設定で「Help improve Claude」を **オフ** にする
  - https://claude.ai/settings/data-privacy-controls
  - オフにすると 30 日自動削除、オンだと 5 年保持(2025-09 以降)
- [ ] Claude Code のバージョンが最新であることを確認
  - `claude --version` で確認、`npm update -g @anthropic-ai/claude-code` で更新
- [ ] `DISABLE_AUTOUPDATER` が未設定であることを確認(自動更新有効)

### Phase 6: 動作確認(15 分)

- [ ] ホームディレクトリで Claude Code を起動すると警告が出ることを確認
- [ ] 機密パス(`.ssh` 等)への Read が block されることを確認
- [ ] サブエージェント起動を要求した時に事前承認を求めてくることを確認

---

## 参考リンク

- [Anthropic Claude Code 公式ドキュメント](https://docs.claude.com/en/docs/claude-code/overview)
- [Claude Code best practices](https://code.claude.com/docs/en/best-practices)
- [Claude Code hooks reference](https://code.claude.com/docs/en/hooks)
- [Anthropic Privacy Policy](https://www.anthropic.com/legal/privacy)
- [Claude.ai Data & Privacy Controls](https://claude.ai/settings/data-privacy-controls)
- [Anthropic Privacy Center](https://privacy.claude.com/)
- [Claude Code effort level](https://code.claude.com/docs/en/model-config)

---

## ライセンスと再利用

このガイドは個人の運用経験をまとめた一般的なノウハウです。再利用・改変・配布は自由ですが、以下の注意点があります:

- 環境によって脅威モデルは異なる(企業環境・個人環境・開発者環境で優先度が変わる)
- 適用前に各組織のセキュリティポリシーと整合性を確認すること
- スクリプト・設定ファイルは各環境でテストしてから本番適用すること
- 新しい脅威やツール変更に応じて継続的に見直すこと

Claude Code は急速に進化しているため、このガイドは 2026-04 時点のスナップショットです。最新の公式ドキュメントと併せて参照してください。
