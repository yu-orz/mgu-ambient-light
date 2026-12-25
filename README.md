# Ambient config 日本語版（アンビエントライト）

**停車中に、車内アンビエントライトを BMW の純正色に切り替えるアプリです。**

アプリ ID は `ambient_config_ja`、候補バージョンは 2.8.34 です。実車確認の対象は BMW X3 G01 2022 / iDrive 7 です。表示は最初から日本語です。このリポジトリ `yu-orz/mgu-ambient-light` は非公開で、承認後に MGU Store のソースとして使います。掲載するアプリはこの 1 つです。

画面の「純正色 1〜12」から選びます。番号と実際の色の対応は車両によって異なります。任意の RGB、ゾーン別の色、明るさ、お気に入りは変更できません。自動起動では画面を開かず、照明も変えません。

P に入れて停車し、この画面を開きます。「純正色を選んでください」と出たら、iDrive コントローラーで色にカーソルを合わせて押します。まだ確認中の場合は送信しません。確認が終わっても元の操作は再実行されません。選び直すには、いったん別の色にカーソルを移してください。

選択すると BMW の純正カラー設定を変更します。前の色に戻したい場合は、純正の設定画面か、このアプリで選び直してください。アプリによる自動復元や再適用はありません。「色を送信しました」は送信先の応答を示すもので、実際の発光や車両での保存を確認した表示ではありません。

元にしたのは [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps)（コミット `22643d8`）です。ライセンスは上流と同じ MIT です（[ライセンスとクレジット](#ライセンスとクレジット)）。

> [!WARNING]
> **これは非公式の趣味のプロジェクトで、BMW とは関係ありません。** BMW AG の承認もサポートも受けていません。ヘッドユニットにカスタムアプリを入れる行為を含めて、利用は自己責任です。操作は車を停めてから行い、走行中は画面を見ないでください。

> [!IMPORTANT]
> **配布・実車試用は保留しています。** 旧 RGB 候補では、画面を離れた通知がある場合は取り消せましたが、レンダラーの前面状態が不明なときにも送信できました。この候補はレンダラーを使わず、純正画面の通知と純正色の単発送信に切り替えています。実車の通知順序、再接続、送信呼び出しと実際の発光は未確認です。

上流の README（上流リポジトリの全アプリの説明）: [English](README.en.md) · [中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Русский](README.ru.md) · [한국어](README.ko.md) · [Español](README.es.md)

## 上流との違い

上流の `ComfortFunctionIuK` の純正色選択だけを使います。同じ上流には BMW の別のプロファイル用インターフェースや、走行モード連動・元色への自動復元もありますが、この候補には含めません。上流版のバックグラウンド制御は同アプリの仕様で、他のアプリに同じ問題があるとは確認していません。

| 項目 | 上流 `ambient_config` | 日本語版 `ambient_config_ja` |
|---|---|---|
| アプリ ID | `ambient_config` | `ambient_config_ja`（`apps/ambient_config_ja/`） |
| `loggingId` | `OAA4` | `OAJ1` |
| バージョン | 2.8.33 | 2.8.34（候補） |
| アプリ名 | Ambient config | アンビエントライト |
| 表示言語 | 英語。ヘッドユニットの言語が簡体中文のときは簡体中文 | 日本語に固定。ヘッドユニットの言語には従わない |
| 文言 | 英語と簡体中文 | `kit/runtime/locales/ja.json`（元は `ja.tsv`） |
| 車のアプリメニューと選択画面 | ヘッドユニットの言語に従う（英語か簡体中文） | 日本語。33 言語分の文字列テーブルすべてに日本語を入れている |
| 文字の形 | Noto Sans SC から作ったアトラス | 選択画面は HMI 標準表示。同梱アトラスは Noto Sans CJK JP Medium 2.004（59 px、字形 661 個、1024 × 2025） |
| 翻訳のクレジット | なし | 選択画面の末尾に「日本語版」の行 |

- `foreground.js` は専用ページとボタンの HMI 通知を直接受け取ります。操作は現在の純正ボタンの `{ row: 0 }` だけを受け付けます。空の通知や、行を報告しない SDK では送信しません。タッチでボタンのフォーカスが報告されない環境では、コントローラーを使ってください。
- `ambient.js` は前面にいる間だけ P・速度 0・現在の純正色を先に読み、750 ms 未満の結果だけを使います。接続が切れたり、確認が取れなくなったりしたら、前のボタン操作は無効になります。「純正色を選んでください」がもう一度出たら、色にカーソルを合わせ直して押してください。通常の更新で確認が途切れなければ合わせ直す必要はありません。条件がそろった操作だけが、その通知の中でプロキシを 1 回呼びます。後送・再試行はありません。
- 模擬テストは、ボタンの通知からプロキシの呼び出しまでを確認しています。同じボタンにフォーカスが戻った後で古い `{ row: 0 }` が届くと、新しい操作と区別できません。再配信が実際の SDK で起きることは確認されていません。通知なしの再接続や、SDK 内の送信待ち・車側での反映も未確認です。

`app.json` の `language: "ja"` により、`--language` を省略すると日本語でビルドされます。Store が ID の重複を避けるためにフォルダー名と ID を変えても、日本語の指定は残ります。

ほかの 14 アプリ（`apps/` 以下）と `docs/` は上流のままです。日本語化はしていません。`mgu-repo.json` に出すのは日本語版だけです。

## 配布承認後の Store 構成

以下は、レビュー済みのコミットが配布承認を得て非公開の `main` に反映されたあとの構成です。現時点では配布を保留しています。未レビューの `HEAD` から実車へインストールしないでください。

### 前提

- MGU Store が入った BMW であること。このアプリの `mguHmi` は上流と同じ `ID7` と `ID8` です。
- 車から GitHub に接続できること。MGU Store のインターネット接続（USB の LAN アダプター、LTE スティック、USB テザリングのスマートフォン、Wi-Fi など）を使います。方法は [MGU Store の README](https://github.com/robertnisipeanu/mgu-store#internet) にあります。
- `mgu-python` と `mgu-deploy`。MGU Store が Python でビルドするときに必要とするツールです。色の選択に `idrive7-renderd` や `mgu-inputgate` は使いません。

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
- ただし、他のアプリと同じライトを操作できます。この候補は他アプリの操作を検知しないため、併用しないでください。
- 上流アプリの設定やお気に入りは引き継がず、このアプリからも復元しません。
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

バージョンが同じでも、ブランチ `main` に新しいコミットがあると、Store はコミットのハッシュでリビジョンを区別します。

iDrive 8 では、インストールと削除はヘッドユニットの次回起動後に反映されます。Store のウィジェット画面では文字入力ができないので、ソースやトークンはスマホのページかパソコンから追加します（[MGU Store の README](https://github.com/robertnisipeanu/mgu-store#sources)）。

## 車での確認チェックリスト

すべて未確認です。承認後に停車中に確認する項目です。結果にはコミット、ID7 / ID8、アプリと依存ツールの版を添え、ホストの検証結果とは分けて記録します。

| # | 確認すること | よい状態 | 状態 |
|---|---|---|---|
| 1 | ソース | 「ソース」に `yu-orz/mgu-ambient-light`（ブランチ `main`）がある。Store に「アンビエントライト」が 1 つだけ出る | 未確認 |
| 2 | ビルド | 「ビルド中」のあと、エラーなくインストールが終わる | 未確認 |
| 3 | 純正インターフェース | 前面の通知、P・速度 0、純正色の取得が揃う | 未確認 |
| 4 | アプリ一覧 | 車のアプリに「アンビエントライト」が出る | 未確認 |
| 5 | 表示言語 | 選択ボタンと状態表示が日本語 | 未確認 |
| 6 | 文字 | かなと漢字が抜けずに表示される。枠からはみ出さない | 未確認 |
| 7 | 操作 | iDrive コントローラーで選択行にカーソルを合わせて押せる | 未確認 |
| 8 | 色 | 前面表示・P・速度 0 のときに操作すると車内のライトが変わる。明るさは変わらない | 未確認 |
| 9 | 前面と停車の確認 | 画面を離れた場合や、P・速度 0 を確認できない場合には送信しない | 未確認 |
| 10 | 純正カラー | 車側の純正設定画面にも選んだ色が反映されるかを確認する | 未確認 |
| 11 | 再起動後 | 自動で画面を開かず、保存色も適用しない | 未確認 |

## 既知の制限と警告

### アンビエントライトを操作するアプリを 2 つ入れないこと

- 上流版 `ambient_config` と日本語版 `ambient_config_ja` は、どちらも同じライトを操作します（[上流版をどうするか](#2-上流版をどうするか)）。
- `ComfortFunctionIuK`（純正色の読み取り・設定）、P、速度、前面／フォーカスのどれかを確認できなければ変更できません。純正色が別のインターフェースにしかない車に対し、自動で別のルートから送信する機能はありません。
- 通知が揃わないときは画面を閉じて開き直してください。開き直しても前面の通知が揃わない環境では使えません。

### 未確認のこと

- 車での動作すべて（上のチェックリスト）。
- 非公開リポジトリを、車がトークンで読めること。
- ヘッドユニットでのビルド。上流と同じビルドスクリプトですが、このリポジトリの構成では車で実行していません。
- 上流版と日本語版を両方入れたときのライトの挙動。

## パソコンでのビルドとテスト

確認環境は Linux、Node.js 24.19.0、Python 3.12.16 です。日本語のテストでは翻訳・字形・パッケージ・描画を確認します。車内照明のテストは模擬データを使うため、いずれも実車の挙動を確かめるものではありません。

```sh
(
  set -e
  # 通常ビルドはテスト内で、別ディレクトリに作った SDK スタブを使用
  python3.12 kit/tools/test_ja.py
  MGU_TEST_PYTHON=python3.12 node kit/tools/test_ja.js
  node kit/tools/test_ambient_config.js
  # SDK 不要の ID7 / ID8 選択画面リソース生成
  python3.12 kit/tools/build.py ambient_config_ja --preview-only
)
```

`--language en` を付けると、ヘッドユニットの言語に従う上流の方式に戻ります。英語に固定する指定ではありません。

`test_ja.js` はプレビュービルドを作り直すため、ここでは `MGU_TEST_PYTHON=python3.12` でビルドに使う Python を指定しています。

### oap-sdk の準備

`build.py` の通常ビルドには `oap-sdk/` が必要です。`test_ja.py` が作業ツリー外で空の SDK スタブを作り、パッケージをビルドしてから削除します。スタブでビルドした `.tgz` や `.mgu` は実車に入れないでください。本物の BMW SDK もリポジトリに含めません。

### 翻訳と文字の更新

```sh
python3 kit/tools/sync_locales.py ja     # ja.tsv -> kit/runtime/locales/ja.json
python3 kit/tools/bake_japanese.py       # kit/localization/fonts/cjk-ja.json を作り直す
```

`sync_locales.py` は Python の標準ライブラリーだけで動きます。フォントの再生成には、Pillow を読み込める Python と Noto Sans CJK JP Medium の TTC ファイル（fonts-noto-cjk 2.004）を使います。確認環境では Python 3.12 で Pillow を読み込めなかったため、`/usr/bin/python3`（3.10）で `bake_japanese.py` を実行しました。通常のビルドは生成済みの `kit/localization/fonts/cjk-ja.json` を使うので、Pillow と TTC は不要です。

### 車のビルドを真似て確かめる

`mgu-repo.json` の `shared` は、車のビルドがアプリのフォルダーとビルドスクリプトのほかに読むパスの一覧です。別の作業用コピーで、次の内容を確認します。

- SDK スタブでビルドでき、`dist/ambient_config_ja@2.8.34.tgz` が 1 つできる。
- パッケージ内の `javascript/kit/locale.json` の言語は `ja` で、文言は `kit/runtime/locales/ja.json` と同じ。
- アプリの自動起動フラグ、マニフェストの信号、同梱するアプリコードが候補の構成どおり。
- パッケージ内の `javascript/kit/fonts/cjk.json` は、`kit/localization/fonts/cjk-ja.json` とバイト単位で同じ。
- `LICENSE`、`NOTICE.zh-CN.md`、`javascript/kit/fonts/OFL-NotoSansJP.txt` が入る。

`test_ja.py` は、アプリと `shared` のパスだけを一時ディレクトリにコピーして確認します。車でのビルドは未確認です。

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

アトラスの字形数が変わったら、この README の数字も更新してください。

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
