# アンビエントライト日本語版の引き継ぎ

対象は車内照明とオフラインでの日本語表示。`ambient_config_ja` 2.8.34（`OAJ1`）は BMW MGU のアプリ実行環境（Node.js 8、iDrive 7 / 8）向けの候補。実車確認の対象は BMW X3 G01 2022 / iDrive 7。配布は保留する。

- `apps/ambient_config_ja/`: アプリと `app.json`。既定言語はマニフェストの `language: "ja"`。Store が ID を変えても日本語を維持する。明示的な英語ビルドはヘッドユニットの言語に従う。
- `kit/runtime/`: 共通実行コードとカタログ。`kit/localization/fonts/`: 生成済みアトラスとフォントライセンス。`kit/tools/`: ビルド、プレビュー、テスト。
- `mgu-repo.json`: Store に出すアプリは日本語版 1 件のみ。アプリと `build.shared` のファイルだけでビルドできるように保つ。

## 車内照明だけを操作する

- BMW の HMI リストと上流の車内照明専用の純正色設定だけを使う。自動起動はプロセスだけ。画面を開いたり照明を変えたりしない。
- ページの前面・フォーカスが確認でき、同じ画面セッションで事前に P と速度 0 が取れている間の手動操作だけを受け付ける。条件がそろったボタン操作と同じターンに呼び出す。未確認の操作は破棄し、自動復元、遅延適用、再送、定期設定は追加しない。
- 車外灯、走行連動、汎用診断の UI や呼び出しを組み込まない。元の作業ツリーにある読み取り専用の試作とは別に扱う。
- 再開時は `git status --short --branch` と `git rev-parse --short HEAD` を確認する。`upstream/main` は上流参照で、配布先とは別。

## まずホストで確認する

```sh
(
  set -e
  python3.12 kit/tools/test_ja.py
  MGU_TEST_PYTHON=python3.12 node kit/tools/test_ja.js
  node kit/tools/test_ambient_config.js
  python3.12 kit/tools/build.py ambient_config_ja --preview-only
)
```

通常ビルドは `python3.12 kit/tools/build.py ambient_config_ja`。[README](README.md#oap-sdk-の準備) の SDK スタブはパッケージ確認専用。プレビューやスタブ入りパッケージは実車に入れない。本物の BMW SDK は取り込まない。

訳文は `kit/runtime/locales/ja.tsv` を直し、`python3 kit/tools/sync_locales.py ja` で JSON を更新する。`python3 kit/tools/bake_japanese.py`（Pillow と Noto Sans CJK JP Medium 2.004 の TTC）でアトラスを作り直し、日本語テストを再実行する。日本語パッケージには `LICENSE`、`NOTICE.zh-CN.md`、日本語フォントの OFL を含める。

## 同期しても配布しない

上流は `cauliflowermossgrape/idrive7-apps` の `22643d8`（MIT）。承認後に `upstream/main` と比較し、ID、言語指定、折り返し、Store の対象と共有パス、上流のクレジットを維持する。非公開 `main` を読む車載ビルドは、レビュー済みのコミットが配布承認を得たあとの構成。未レビューの `HEAD` から実車に入れない。共有、push、公開化やリリースは行わない。

実車での Store ビルド、前面判定と停車信号、文字の欠けや枠はみ出し、純正色の反映は未確認。

旧 RGB 候補のレンダラー前面判定は使わない。HMI が表示・フォーカス・スタックや再接続をどう通知するか、ネイティブの setter をその場で呼べるかは模擬テストでは実証できない。SDK の古い入力再配信にも模擬テストでは保証がない。残る前提をレビューするまで実車試用や配布には進まない。

確認時はコミット、ID7 / ID8、アプリと依存ツールの版、期待値と観測結果を記録する。ホスト検証とは分け、トークンや車両識別情報が写った証跡は残さない。
