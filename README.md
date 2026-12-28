# Ambient config 日本語版（アンビエントライト）

**車内アンビエントライトの色とアニメーションを設定するアプリ「Ambient config」の日本語版です。**

BMW のヘッドユニット（iDrive 7 / iDrive 8）で動きます。アプリ ID は `ambient_config_ja`、バージョンは 2.8.34 です。表示は最初から日本語です。このリポジトリ `yu-orz/mgu-ambient-light` は非公開で、MGU Store のソースとして使います。出すアプリはこの 1 つだけです。MGU Store は、ヘッドユニット上でアプリを入れたり更新したりするアプリストアです（[robertnisipeanu/mgu-store](https://github.com/robertnisipeanu/mgu-store)）。

色と明るさは、車内全体、上側ライト、下側ライトのそれぞれに設定できます。アニメーションは 5 種類です。走行モードごとに見た目を設定し、お気に入りを 6 件まで保存できます。設計上はヘッドユニットの起動時から動き、画面を閉じても走行モードに合わせて車内の色を切り替えます。施錠して車を離れたあとの純正色への復帰を含め、実車での挙動は未確認です。

元にしたのは [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps)（コミット `22643d8`）です。ライセンスは上流と同じ MIT です（[ライセンスとクレジット](#ライセンスとクレジット)）。

> [!WARNING]
> **これは非公式の趣味のプロジェクトで、BMW とは関係ありません。** BMW AG の承認もサポートも受けていません。ヘッドユニットにカスタムアプリを入れる行為を含めて、利用は自己責任です。操作は車を停めてから行い、走行中は画面を見ないでください。

> [!IMPORTANT]
> **実車未確認のため、配布は保留しています。** この README で扱うのは車内照明とオフラインでの日本語表示です。車両に影響するその他の機能も未検証で、操作手順は扱いません。

上流の README（上流リポジトリの全アプリの説明）: [English](README.en.md) · [中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Русский](README.ru.md) · [한국어](README.ko.md) · [Español](README.es.md)

## 上流との違い

照明制御は上流を引き継いでいます。主な変更は起動画面の操作方法、アプリの識別子、日本語表示、ビルド時の言語選択とパッケージ構成です。

| 項目 | 上流 `ambient_config` | 日本語版 `ambient_config_ja` |
|---|---|---|
| アプリ ID | `ambient_config` | `ambient_config_ja`（`apps/ambient_config_ja/`） |
| `loggingId` | `OAA4` | `OAJ1` |
| バージョン | 2.8.33 | 2.8.34 |
| アプリ名 | Ambient config | アンビエントライト |
| 表示言語 | 英語。ヘッドユニットの言語が簡体中文のときは簡体中文 | 日本語に固定。ヘッドユニットの言語には従わない |
| 文言 | 英語と簡体中文 | `kit/runtime/locales/ja.json`（539 項目。元は `ja.tsv`） |
| 車のアプリメニューと設定画面の文言 | ヘッドユニットの言語に従う（英語か簡体中文） | 日本語。33 言語分の文字列テーブルすべてに日本語を入れている |
| 文字の形 | Noto Sans SC から作ったアトラス | Noto Sans CJK JP Medium 2.004 から作ったアトラス 1 枚（59 px、字形 656 個、1024 × 2025）。同梱アトラスは合計 5201 行 |
| 翻訳のクレジット | なし | 設定画面に「日本語版」の行。画面の隅には何も描かない |

アプリのフォルダーは 16 ファイルあります。上流から変わったのは 2 ファイルです。

- `app.json`: ID、`loggingId`、日本語のタイトルと説明、ビルド時の既定言語と操作バーのボタンを指定します。
- `main.js`: 色名の日本語表示、文の折り返し、起動画面の色見本と操作バーによる項目選択を加えました。

残りの 14 ファイルは上流と同じです。33 項目ある設定のキーと既定値、車から読む信号、車への書き込みも上流のままです。

日本語表示と入力のためにキットも変えています。

- `kit/runtime/display.js`、`kit/runtime/gauges.js` で、操作バーからの選択を使う画面でもボタンを描画し、対応環境ではタッチを受け付けます。
- `kit/runtime/i18n.js`、`kit/runtime/kitpages.js`
- `kit/tools/` の `build.py`、`localize.py`、`sync_locales.py`、`make_kit.py`、`locale-revisions.json`

`app.json` の `language: "ja"` により、`--language` を省略すると日本語でビルドされます。Store が ID の重複を避けるためにフォルダー名と ID を変えても、日本語の指定は残ります。

ほかの 14 アプリ（`apps/` 以下）と `docs/` は上流のままです。日本語化はしていません。`mgu-repo.json` に出すのは日本語版だけです。

## 配布承認後の Store 構成

以下は、レビュー済みのコミットが配布承認を得て非公開の `main` に反映されたあとの構成です。現時点では配布を保留しています。未レビューの `HEAD` から実車へインストールしないでください。

### 前提

- MGU Store が入った BMW であること。このアプリの `mguHmi` は上流と同じ `ID7` と `ID8` です。
- 車から GitHub に接続できること。MGU Store のインターネット接続（USB の LAN アダプター、LTE スティック、USB テザリングのスマートフォン、Wi-Fi など）を使います。方法は [MGU Store の README](https://github.com/robertnisipeanu/mgu-store#internet) にあります。
- 次のツールが入っていること。Store がアプリより先に入れます。
  - `idrive7-renderd` 2.1.18 以上と `mgu-inputgate` 1.1.0 以上。`apps/ambient_config_ja/app.json` の `requires` で要求しています。Store の既定のソース `cauliflowermossgrape/idrive7-apps` が出しているので、そのソースは残しておいてください。このリポジトリには入れていません。同じ ID のツールを 2 つのソースが出すのを避けるためです。
  - `mgu-python` と `mgu-deploy`。MGU Store が Python でビルドするときに必要とするツールです。

### 1. トークンを登録する

このリポジトリは非公開なので、読み取り権限のある GitHub トークンが要ります。

1. github.com で fine-grained の personal access token を作ります。画面の案内は [MGU Store の README](https://github.com/robertnisipeanu/mgu-store#private-repositories) の「Creating a token」にあります。
   - Resource owner は `yu-orz` にします。
   - Repository access は「Only select repositories」にして、`mgu-ambient-light` だけを選びます。
   - Permissions は Contents を Read-only にします。
2. 車の Store で「設定」→「アカウント」→「トークンを追加」から入力します。
   - スマホから入力するときは、「設定」→「スマホからアクセス」をオンにし、車のホットスポットにつないだスマホで QR コードを読みます。

「GitHub でサインイン」でも読めます。その場合は mgu-store の GitHub App をリポジトリにインストールしておきます。

トークンをリポジトリに入れないでください。スクリーンショットに写すことも避けてください。

### 2. 上流版をどうするか

上流の `ambient_config`（英語版）が既に入っている場合は、削除することを勧めます。「インストール済み」で上流版を選び、「削除」です。

- ID が違うので、両方を入れること自体はできます。
- ただし、どちらもヘッドユニットの起動とともに自動で動き、同じライトに書き込みます。日本語版が検知するのは IterioDev の Comfort ツールだけで、上流版は検知しません。両方入れたときにライトがどうなるかは、車で確認していません。
- 設定は引き継がれません。ID が違うためです。色やお気に入りは、日本語版で設定し直してください。
- 上流版で自分の色を設定していたら、削除する前に上流版の「Original colour」で純正の色に戻しておくとよいでしょう。削除後のライトの状態は未確認です。

### 3. ソースを追加する

1. 「ソース」→「ソースを追加」で `yu-orz/mgu-ambient-light` と入力します。`owner/repo` の形にします。
2. 「ブランチ」を選び、`main` を選びます。「ブランチをさがす」で絞り込めます。
3. アプリ「アンビエントライト」（`ambient_config_ja`）が 1 つだけ出ます。「見つからないか非公開」と出たら、トークンとリポジトリ名を確認します。

### 4. インストールする

アプリを選んで「インストール」です。ヘッドユニットが次の順に進めます。

1. ブランチ `main` の最新のコミットをダウンロードします。
2. 車にある BMW の純正アプリから `oap-sdk` を生成します。
3. `mgu-repo.json` の指定どおり、`kit/tools/build.py` を Python 3.12 で実行します。`dist/ambient_config_ja@2.8.34.tgz` ができます。
4. そのパッケージをインストールします。

ビルドの間は Store に「ビルド中」と出ます。MGU Store の設定では、ビルドはネットワークなし、10 分以内、リポジトリのコピーと書き込みの合計は 200 MB までです。このビルドはファイルのコピーと圧縮だけで、ダウンロードはしません。車での所要時間は未確認です。

バージョンが同じ 2.8.34 のままでも、ブランチ `main` に新しいコミットがあると、Store はそれを新しいリビジョンとして表示します。コミットのハッシュで区別します。

iDrive 8 では、インストールと削除はヘッドユニットの次回起動後に反映されます。Store のウィジェット画面では文字入力ができないので、ソースやトークンはスマホのページかパソコンから追加します（[MGU Store の README](https://github.com/robertnisipeanu/mgu-store#sources)）。

## 車での確認チェックリスト

旧版では、全画面でアプリが入力を受け持つ場合に限ってゾーンや明るさのボタンを表示し、それ以外では操作バーに「設定」しかありませんでした。2.8.34 の実車確認は未実施です。配布承認後、レビュー済みの版を使い、停車中に確認してください。プレビューと SDK スタブ入りパッケージは使えません。

### 起動直後のカラー操作

1. Store で `ambient_config_ja` 2.8.34、描画用の `idrive7-renderd` **2.1.18 以上**、コントローラー入力用の `mgu-inputgate` **1.1.0 以上**を確認します。車載ビルドには別途 `mgu-python`（Python 3.12）と `mgu-deploy` が必要です。
2. 起動直後の「カラー」に「車内全体」「上側ライト」「下側ライト」、色環、左右の矢印、白を含む 10 色、明るさの％と「−」「＋」があることを確認します。元の色と明るさを控えます。
3. 全画面でアプリが入力を受け持つときは、ノブを回して項目に合わせ、押して決定します。操作バーが出ているときは「前へ」「次へ」で白枠を移し、「OK」で決定します。「次のタブ」は画面を切り替えます。タッチ対応時は項目を直接タップでき、色環と明るさのダイヤルはドラッグできます。
4. 「上側ライト」を選びます。色環中央の範囲表示だけが切り替わり、選んだだけでは色や明るさが変わらないことを確認します。赤を選んで「−」を押し、上側だけが赤く暗くなることを確認します。
5. 「下側ライト」で青を選んで「＋」を押し、上側が赤のまま下側だけが変わることを確認します。「車内全体」で白を選び、両側が白になることを確認します。明るさの範囲は 5～100% です。
6. 利用できる入力方法ごとに、別のタブから戻った後とアプリを開き直した後にも操作できることを確認します。最後に元の設定へ戻します。純正色を使っていた場合は「純正カラー」で復帰を確認します。

**画面表示と実際の点灯を別々に記録してください。** 選択枠が動かない場合はレイアウトと入力方法を、表示だけ変わる場合はライトの検出状態や「別の照明アプリが動作中」の有無も控えます。車両のライトが見つからない場合は、色見本を選べても実際の点灯は確認できません。

### 記録項目

コミット、ID7 / ID8、アプリと依存ツールの版、レイアウト、入力方法、期待値と観測結果を記録します。ホスト検証とは分け、トークンや車両識別情報が写った記録は残しません。

| # | 確認すること | よい状態 | 状態 |
|---|---|---|---|
| 1 | ソース | 「ソース」に `yu-orz/mgu-ambient-light`（ブランチ `main`）がある。Store に「アンビエントライト」が 1 つだけ出る | 未確認 |
| 2 | ビルド | 「ビルド中」のあと、エラーなくインストールが終わる | 未確認 |
| 3 | 依存ツール | `idrive7-renderd` と `mgu-inputgate` が要件の版以上 | 未確認 |
| 4 | アプリ一覧 | 車のアプリに「アンビエントライト」が出る | 未確認 |
| 5 | 表示言語 | タブ（カラー、アニメーション、走行モード、お気に入り）とボタンが日本語 | 未確認 |
| 6 | 文字 | かなと漢字が抜けずに表示される。枠からはみ出さない | 未確認 |
| 7 | 設定画面 | 設定画面が日本語で、「日本語版」の行がある。画面の隅には何も描かれない | 未確認 |
| 8 | 色 | 色環と明るさを変えると、車内のライトが変わる | 未確認 |
| 9 | 走行モード | 走行モードごとの色が、アプリを閉じていても切り替わる | 未確認 |
| 10 | 純正カラー | 「純正カラー」で BMW 純正の色に戻る | 未確認 |
| 11 | 再起動後 | ヘッドユニットを再起動しても、設定した色と走行モードの色が残る | 未確認 |

## 既知の制限と警告

### アンビエントライトを操作するアプリを 2 つ入れないこと

- 上流版 `ambient_config` と日本語版 `ambient_config_ja` は ID が違うので、両方を入れられます。しかし、どちらも自動で動いて同じライトに書き込みます。上流版は削除してください（[上流版をどうするか](#2-上流版をどうするか)）。
- IterioDev の Comfort ツール（Ambient Light アプリの背後で動くサービス）が自分の色でライトを書き込んでいる間は、このアプリはライトに何も書きません。カラーとアニメーションのタブに「別の照明アプリが動作中」と赤く表示します。Comfort 側の色をオフにするか、Comfort を削除してください。これは上流の動作です。

### 未確認のこと

- 車での動作すべて（上のチェックリスト）。
- 非公開リポジトリを、車がトークンで読めること。
- ヘッドユニットでのビルド。上流と同じビルドスクリプトですが、このリポジトリの構成では車で実行していません。
- 上流版と日本語版を両方入れたときのライトの挙動。

## パソコンでのビルドとテスト

ホスト検証には Linux、Node.js 24.22.1、Python 3.12.3 を使用しました。車載アプリの実行環境は Node.js 8 です。競合検出とランタイムのテストには、一時ディレクトリで Unix ドメインソケットを作成できる環境が必要です。日本語のテストでは翻訳・字形・パッケージ・描画を確認します。車内照明のテストは模擬データを使うため、いずれも実車の挙動を確かめるものではありません。

```sh
(
  set -e
  # 通常ビルドには下記の oap-sdk スタブが必要
  python3.12 kit/tools/build.py ambient_config_ja
  python3.12 kit/tools/build.py ambient_config_ja --language en
  python3.12 kit/tools/test_ja.py
  MGU_TEST_PYTHON=python3.12 node kit/tools/test_ja.js
  MGU_TEST_PYTHON=python3.12 node kit/tools/test_ambient_ui.js
  node kit/tools/test_ambient_config.js
  node kit/tools/test_ambient_rgb.js
  node kit/tools/test_ambient_others.js
  node kit/tools/test_runtime.js
  python3.12 kit/tools/test_id8_ui.py

  # SDK 不要のプレビュー。PNG は preview/ に出る
  python3.12 kit/tools/build.py ambient_config_ja --preview-only
  node kit/tools/preview.js dist/ambient_config_ja wait=8 render
)
```

`--language en` を付けると、ヘッドユニットの言語に従う上流の方式に戻ります。英語に固定する指定ではありません。

`test_ja.js` と `test_ambient_ui.js` は引数を省略するとプレビュービルドを作り直すため、ここでは `MGU_TEST_PYTHON=python3.12` でビルドに使う Python を指定しています。

### oap-sdk の準備

`build.py` は `oap-sdk/`（`index.js` と `package.json`）を必要とします。パッケージの中身を確かめるだけなら、空のスタブで足ります。

```sh
mkdir -p oap-sdk
printf 'module.exports = {}; // fixture, never install\n' > oap-sdk/index.js
printf '{"name":"oap-sdk","version":"0.0.0","main":"index.js"}\n' > oap-sdk/package.json
```

`oap-sdk` と `dist` は `.gitignore` にあります。スタブでビルドした `.tgz` や `.mgu` は実車に入れないでください。本物の BMW SDK もリポジトリに含めません。

### 翻訳と文字の更新

```sh
python3 kit/tools/sync_locales.py ja     # ja.tsv -> kit/runtime/locales/ja.json
python3 kit/tools/bake_japanese.py       # kit/localization/fonts/cjk-ja.json を作り直す
```

`sync_locales.py` は Python の標準ライブラリーだけで動きます。フォントの再生成には、Pillow を読み込める Python と Noto Sans CJK JP Medium の TTC ファイル（fonts-noto-cjk 2.004）を使います。確認環境では Python 3.12 で Pillow を読み込めなかったため、`/usr/bin/python3`（3.10）で `bake_japanese.py` を実行しました。通常のビルドは生成済みの `kit/localization/fonts/cjk-ja.json` を使うので、Pillow と TTC は不要です。

### 車のビルドを真似て確かめる

`mgu-repo.json` の `shared` は、車のビルドがアプリのフォルダーとビルドスクリプトのほかに読むパスの一覧です。別の作業用コピーで、次の内容を確認します。

- SDK スタブでビルドでき、`dist/ambient_config_ja@2.8.34.tgz` が 1 つできる。
- パッケージ内の `javascript/kit/locale.json` の言語は `ja` で、539 項目が `kit/runtime/locales/ja.json` と同じ。
- パッケージ内の `javascript/kit/fonts/cjk.json` は、`kit/localization/fonts/cjk-ja.json` とバイト単位で同じ。
- `LICENSE`、`NOTICE.zh-CN.md`、`javascript/kit/fonts/OFL-NotoSansJP.txt` が入る。

同じことを確かめるときは、`git ls-files` で `apps/ambient_config_ja` と `shared` のパスを別のフォルダーにコピーします。スタブの `oap-sdk/` を置いてからビルドします。これはパソコン上での確認です。車でのビルドは未確認です。

## 上流との同期と更新

このリポジトリには、上流を指す `upstream` リモートがあります。

```sh
git fetch upstream && git merge upstream/main
```

マージしたら、上記の日本語テストと車内照明の `node kit/tools/test_ambient_config.js` を実行します。

競合したら、次のものを残します。

- `apps/ambient_config_ja/app.json` の ID（`ambient_config_ja`）と `loggingId`（`OAJ1`）
- `apps/ambient_config_ja/main.js` の日本語表示の処理
- `apps/ambient_config_ja/app.json` の `language: "ja"` と `mgu-repo.json` の単一アプリ構成

上流がアプリのフォルダー名を変えたときは、`mgu-repo.json` の `path` と `shared` も見直します。

### 上流に新しい文言が増えたとき

1. `kit/runtime/locales/ja.tsv` に、英文と日本語訳をタブで区切った行を追加します。`{0}` のような差し込みは、原文と同じ数にします。
2. `python3 kit/tools/sync_locales.py ja` で `ja.json` を作り直します。
3. `python3 kit/tools/bake_japanese.py` でアトラスを作り直します。
4. `python3.12 kit/tools/test_ja.py` でカタログの収録漏れと字形の欠けを確認します。

語数（539）やアトラスの字形数（656）が変わったら、この README の数字も更新してください。

### 配布承認後の更新判定

- 車はブランチ `main` の先頭のコミットを読みます。`main` に新しいコミットがあると、Store はそれを新しいリビジョンとして表示します。
- アップデートの判定対象は、アプリのフォルダー、ビルドスクリプト、`mgu-repo.json` のアプリの項目と `shared` のパスです。README だけの変更はアップデートになりません（MGU Store の [PUBLISHING.md](https://github.com/robertnisipeanu/mgu-store/blob/main/docs/PUBLISHING.md) の Build scripts）。
- アップデートは自動では入りません。Store の「設定」→「今すぐ確認」でソースを読み直し、「インストール済み」で「アップデート」を選びます。
- `kit/tools/build.py` の読むファイルが増えたら、`mgu-repo.json` の `shared` に追加します。
- `.github/workflows/` は上流のものです。このリポジトリでは GitHub Actions を無効にしています。上流のワークフローがアカウントの利用時間（minutes）を消費しないようにするためです。

## ライセンスとクレジット

- ライセンスは MIT です（[LICENSE](LICENSE)）。Copyright (c) 2026 cauliflowermossgrape。簡体中文訳の著作権は Copyright (c) 2026 小白151（GitHub: JackieZ123430）です。このリポジトリも同じ MIT ライセンスで配布します。
- 元にしたリポジトリは [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps)（コミット `22643d8`）です。[NOTICE.zh-CN.md](NOTICE.zh-CN.md) は、派生物に上流のライセンス、著作権表示、翻訳のクレジットを残し、何を元にしたかを明記するよう求めています。この README がそれを明記しています。
- 日本語版の翻訳と日本語化は yu-orz です（[github.com/yu-orz/mgu-ambient-light](https://github.com/yu-orz/mgu-ambient-light)）。
- 上流の翻訳者のクレジットは `kit/localization/credit.*.json` にあります。日本語版のパッケージには入りませんが、ファイルはそのまま残しています。
  - 簡体中文: 抖音 小白科技杂物社 / BiliBili 小白151 / GitHub JackieZ123430
  - 繁體中文: 加速度SpeedUP（GitHub JSD-SpeedUP）。簡体中文訳を元にしています
  - 한국어: 잼님（한국어판は github.com/jaimeen77-cmyk/appsKOR）
  - Русский: Иван（GitHub Fieldistor）
  - Español: Rubén Ríos（GitHub rubenrios）
- 日本語版のパッケージに入るフォントは、Noto Sans CJK JP のアトラスと、Ubuntu font family から作った英数字のアトラスです。フォントのライセンスは次のとおりです。
  - Noto Sans CJK JP: SIL Open Font License 1.1 です（`kit/localization/fonts/OFL-NotoSansJP.txt`）。日本語の文字に使います。
  - Ubuntu font family: Ubuntu Font Licence 1.0 です。英数字のアトラス（`kit/runtime/fonts/*.json`）の元です。
  - Noto Sans SC、Noto Sans KR、Noto Sans TC: 同じく SIL Open Font License 1.1 です。上流の中国語・韓国語のアトラスです。ライセンスのファイルは次の 3 つです。
    - `kit/runtime/fonts/OFL-NotoSansSC.txt`
    - `kit/localization/fonts/OFL-NotoSansKR.txt`
    - `kit/localization/fonts/OFL-NotoSansTC.txt`
  - Barlow SemiBold: SIL Open Font License 1.1 です（`kit/runtime/fonts/OFL-Barlow.txt`）。
- レンダラーのフォルダー `kit/renderd` は GPL-3.0-or-later です（`kit/renderd/LICENSE`）。中身は Robert Nisipeanu と IterioDev による [mgu-render](https://github.com/robertnisipeanu/mgu-store) です。このリポジトリの最初のレンダラーから持ち込んだ部分は MIT です（`kit/renderd/LICENSE.mgu-renderd`）。コントローラーゲート `kit/renderd/inputgate` も MIT です。レンダラーは別のプロセスで動くので、ソケットでやり取りするアプリは MIT のままです。
- `apps/doom` は GPL-2.0 です（`apps/doom/LICENSE`、`apps/doom/NOTICE`）。ソースは `third_party/doomgeneric` にあります。日本語版のパッケージには入りません。
- BMW の SDK（`oap-sdk`）は BMW の著作物で、このリポジトリにはありません。車が純正アプリから生成します。
