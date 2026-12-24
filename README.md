# Ambient config 日本語版（アンビエントライト）

**車内アンビエントライトの色とアニメーションを設定するアプリ「Ambient config」の日本語版です。**

BMW のヘッドユニット（iDrive 7 / iDrive 8）で動きます。アプリ ID は `ambient_config_ja`、バージョンは 2.8.33 です。表示は最初から日本語です。このリポジトリ `yu-orz/mgu-ambient-light` は非公開で、MGU Store のソースとして使います。出すアプリはこの 1 つだけです。MGU Store は、ヘッドユニット上でアプリを入れたり更新したりするアプリストアです（[robertnisipeanu/mgu-store](https://github.com/robertnisipeanu/mgu-store)）。

色と明るさは、車内全体、上側ライト、下側ライトのそれぞれに設定します。アニメーションは 5 種類です。走行モードごとに見た目を決められ、よく使う見た目を 6 件までお気に入りに保存できます。アプリはヘッドユニットの起動とともに自動で動くので、閉じていても走行モードの色は働きます。車をロックして離れると、ライトは車のものに戻ります。機能の詳しい説明は、上流の README（英語）の [The apps](README.en.md#1-the-apps) にある Ambient config の行にあります。

元にしたのは [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps)（コミット `22643d8`）です。ライセンスは上流と同じ MIT です（[ライセンスとクレジット](#ライセンスとクレジット)）。

> [!WARNING]
> **これは非公式の趣味のプロジェクトで、BMW とは関係ありません。** BMW AG の承認もサポートも受けていません。ヘッドユニットにカスタムアプリを入れる行為を含めて、利用は自己責任です。操作は車を停めてから行い、走行中は画面を見ないでください。

> [!IMPORTANT]
> **この日本語版は、車ではまだ何も確認していません。** パソコンで確認できたのは、ビルド、テスト、パッケージの中身までです。インストールしたあとは、[車での確認チェックリスト](#車での確認チェックリスト)の順に確かめてください。

上流の README（上流リポジトリの全アプリの説明）: [English](README.en.md) · [中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Русский](README.ru.md) · [한국어](README.ko.md) · [Español](README.es.md)

## 上流との違い

アプリの動きは上流のままです。変えたのは、ID と日本語で表示するための部分だけです。

| 項目 | 上流 `ambient_config` | 日本語版 `ambient_config_ja` |
|---|---|---|
| アプリ ID | `ambient_config` | `ambient_config_ja`（`apps/ambient_config_ja/`） |
| `loggingId` | `OAA4` | `OAJ1` |
| バージョン | 2.8.33 | 2.8.33（同じ） |
| アプリ名 | Ambient config | アンビエントライト |
| 表示言語 | 英語。ヘッドユニットの言語が簡体中文のときは簡体中文 | 日本語に固定。ヘッドユニットの言語には従わない |
| 文言 | 英語と簡体中文 | `kit/runtime/locales/ja.json`（537 項目。元は `ja.tsv`） |
| 車のアプリメニューと設定画面の文言 | ヘッドユニットの言語に従う（英語か簡体中文） | 日本語。33 言語分の文字列テーブルすべてに日本語を入れている |
| 文字の形 | Noto Sans SC から作ったアトラス | Noto Sans CJK JP Regular 2.004 から作ったアトラス 1 枚（59 px、字形 656 個、1024 × 2012） |
| 翻訳のクレジット | なし | 設定画面に「日本語版」の行。画面の隅には何も描かない |

アプリのフォルダーは 16 ファイルあります。上流から変わったのは 2 ファイルです。

- `app.json`: ID、`loggingId`、日本語のタイトルと説明を変えました。
- `main.js`: 色名を日本語で表示する処理と、日本語の文を折り返す処理を加えました。

残りの 14 ファイルは上流と同じです。33 項目ある設定のキーと既定値、車から読む信号、車への書き込みも上流のままです。

日本語のためにキットも変えています。

- `kit/runtime/i18n.js`、`kit/runtime/kitpages.js`
- `kit/tools/` の `build.py`、`localize.py`、`sync_locales.py`、`make_kit.py`、`locale-revisions.json`

`kit/tools/localize.py` の `DEFAULT_LANGUAGES` が `{'ambient_config_ja': 'ja'}` です。そのため、このアプリは `--language` を付けなくても日本語でビルドされます。

ほかの 14 アプリ（`apps/` 以下）と `docs/` は上流のままです。日本語化はしていません。`mgu-repo.json` に出すのは日本語版だけです。

## 車へのインストール

画面の名前は、MGU Store の日本語 UI のものです。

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
   - 有効期限は任意です。MGU Store の README は、切れないように No expiration を選ぶよう勧めています。
2. 車の Store で「設定」→「アカウント」→「トークンを追加」から入力します。
   - スマホから入力するときは、「設定」→「スマホからアクセス」をオンにし、車のホットスポットにつないだスマホで QR コードを読みます。
   - パソコンからは、MGU Store のクローンで `node mgu-install.js token --identity <key>` です。`<key>` は車の root の SSH 秘密鍵です。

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
3. `mgu-repo.json` の指定どおり、`kit/tools/build.py` を Python 3.12 で実行します。`dist/ambient_config_ja@2.8.33.tgz` ができます。
4. そのパッケージをインストールします。

ビルドの間は Store に「ビルド中」と出ます。MGU Store の設定では、ビルドはネットワークなし、10 分以内、リポジトリのコピーと書き込みの合計は 200 MB までです。このビルドはファイルのコピーと圧縮だけで、ダウンロードはしません。車での所要時間は未確認です。

バージョンが同じ 2.8.33 のままでも、ブランチ `main` に新しいコミットがあると、Store はそれを新しいリビジョンとして表示します。コミットのハッシュで区別します。

iDrive 8 では、インストールと削除はヘッドユニットの次回起動後に反映されます。Store のウィジェット画面では文字入力ができないので、ソースやトークンはスマホのページかパソコンから追加します（[MGU Store の README](https://github.com/robertnisipeanu/mgu-store#sources)）。

## 車での確認チェックリスト

2026-12-24 時点では、すべて未確認です。初めてインストールしたあと、停車中に上から順に確かめてください。確かめられたら「状態」を書き換えてください。

| # | 確認すること | よい状態 | 状態 |
|---|---|---|---|
| 1 | ソース | 「ソース」に `yu-orz/mgu-ambient-light`（ブランチ `main`）がある。Store に「アンビエントライト」が 1 つだけ出る | 未確認 |
| 2 | ビルド | 「ビルド中」のあと、エラーなくインストールが終わる | 未確認 |
| 3 | 依存ツール | `idrive7-renderd` と `mgu-inputgate` が入っている | 未確認 |
| 4 | アプリ一覧 | 車のアプリに「アンビエントライト」が出る | 未確認 |
| 5 | 表示言語 | タブ（カラー、アニメーション、走行モード、お気に入り）とボタンが日本語 | 未確認 |
| 6 | 文字 | かなと漢字が抜けずに表示される。枠からはみ出さない | 未確認 |
| 7 | 設定画面 | 設定画面が日本語で、「日本語版」の行がある。画面の隅には何も描かれない | 未確認 |
| 8 | 色 | 色環と明るさを変えると、車内のライトが変わる | 未確認 |
| 9 | 走行モード | 走行モードごとの色が、アプリを閉じていても切り替わる | 未確認 |
| 10 | 純正カラー | 「純正カラー」で BMW 純正の色に戻る | 未確認 |
| 11 | 再起動後 | ヘッドユニットを再起動しても、設定した色と走行モードの色が残る | 未確認 |
| 12 | 私有地で使う機能 | ストローブの設定をオンにすると、ストローブとシーケンサーのタブが出る。ステルスの設定もオンにすると、ステルスのタブが出る。注意書きが日本語で読める。点滅させる必要はありません | 未確認 |

## 既知の制限と警告

### 私有地で使う機能

ストローブ（Strobe）、シーケンサー（Sequencer）、ステルス（Stealth）は、私有地で使うための機能です。上流の注意がそのまま当てはまります。

- 3 つとも既定ではオフです。設定の「ハイビームのストローブとライトショー（私有地でのみ使用可）」をオンにするまで、ストローブとシーケンサーのタブは現れません。ステルスは「ステルス：停車中にヘッドライトを消灯（私有地でのみ使用可）」もオンにすると現れます。
- **公道でヘッドライトを点滅させることは違法で、他の運転者を危険にさらします。**
- **ステルスは停車中にのみ使えます。ヘッドライトを消したまま走行することは違法で危険です。**

アプリのストローブのタブには「私有地でのみ使用してください。」と表示されます。

### アンビエントライトを操作するアプリを 2 つ入れないこと

- 上流版 `ambient_config` と日本語版 `ambient_config_ja` は ID が違うので、両方を入れられます。しかし、どちらも自動で動いて同じライトに書き込みます。上流版は削除してください（[上流版をどうするか](#2-上流版をどうするか)）。
- IterioDev の Comfort ツール（Ambient Light アプリの背後で動くサービス）が自分の色でライトを書き込んでいる間は、このアプリはライトに何も書きません。カラーとアニメーションのタブに「別の照明アプリが動作中」と赤く表示します。Comfort 側の色をオフにするか、Comfort を削除してください。これは上流の動作です。

### 上流の既知の制限

上流の既知の制限とトラブルシューティングは、上流の README（英語）の [Known limits](README.en.md#9-known-limits) と [Troubleshooting and gotchas](README.en.md#8-troubleshooting-and-gotchas) にあります。日本語版も同じです。

### 未確認のこと

- 車での動作すべて（上のチェックリスト）。
- 非公開リポジトリを、車がトークンで読めること。
- ヘッドユニットでのビルド。上流と同じビルドスクリプトですが、このリポジトリの構成では車で実行していません。
- 上流版と日本語版を両方入れたときのライトの挙動。

## パソコンでのビルドとテスト

Linux、Node.js 24.19.0、Python 3.12.16 で確認しています。2026-12-24 に、この節のビルドとテストのコマンドはすべて通りました。

```sh
# ビルド（oap-sdk/ が要ります。下記）
python3.12 kit/tools/build.py ambient_config_ja                  # 日本語 -> dist/ambient_config_ja@2.8.33.tgz と .mgu
python3.12 kit/tools/build.py ambient_config_ja --language en    # 英語 -> dist/ambient_config_ja@2.8.33-en.1.tgz
python3.12 kit/tools/build.py ambient_config_ja --preview-only   # SDK 不要。プレビュー用で、インストールは不可

# パソコンで描いて PNG を出す（preview/ に出ます）
node kit/tools/preview.js dist/ambient_config_ja wait=8 render

# テスト
python3.12 kit/tools/test_ja.py            # カタログ、字形、パッケージの中身
node kit/tools/test_ja.js                  # 実行時の日本語表示
node kit/tools/test_ambient_config.js      # アプリ本体
for t in kit/tools/test_ambient_*.js; do node "$t"; done   # ほかの test_ambient_*.js も含む
```

`--language en` でビルドした英語版は、英語だけの表示になります。ヘッドユニットの言語には従いません。

`node kit/tools/test_ja.js` は、引数なしだと `python3` でプレビュービルドを作り直してから実行します。使う Python を変えるには `MGU_TEST_PYTHON=python3.12 node kit/tools/test_ja.js` とします。

### oap-sdk の準備

`build.py` は `oap-sdk/`（`index.js` と `package.json`）を必要とします。パッケージの中身を確かめるだけなら、空のスタブで足ります。

```sh
mkdir -p oap-sdk
printf 'module.exports = {}; // fixture, never install\n' > oap-sdk/index.js
printf '{"name":"oap-sdk","version":"0.0.0","main":"index.js"}\n' > oap-sdk/package.json
```

`oap-sdk` と `dist` は `.gitignore` にあります。スタブでビルドした `.tgz` や `.mgu` はアプリとして動きません。本物の BMW の SDK は、上流の README（英語）の [3.1](README.en.md#31-get-the-sdk-from-your-unit) の手順で自分の車から取り出します。SDK は BMW の著作物なので、絶対に commit しないでください。本物の SDK を含む `.tgz` や `.mgu` も公開しないでください。

### 翻訳と文字の更新

```sh
python3 kit/tools/sync_locales.py ja     # ja.tsv -> kit/runtime/locales/ja.json
python3 kit/tools/bake_japanese.py       # kit/localization/fonts/cjk-ja.json を作り直す
```

`sync_locales.py` は Python の標準ライブラリーだけで動きます。`bake_japanese.py` には、Pillow の入った Python 3 が要ります。Noto Sans CJK Regular の TTC ファイル（fonts-noto-cjk 2.004）も要ります。スクリプトが SHA-256 で確認します。ビルドにこれらは不要です。アトラスは `kit/localization/fonts/cjk-ja.json` として commit 済みです。

### 車のビルドを真似て確かめる

`mgu-repo.json` の `shared` は、車のビルドがアプリのフォルダーとビルドスクリプトのほかに読むパスの一覧です。2026-12-24 に、その一覧のパスだけをコピーした木を用意しました。そこで `python3.12 kit/tools/build.py ambient_config_ja` を実行し、次のことを確かめました。

- ビルドが成功し、`dist/ambient_config_ja@2.8.33.tgz` が 1 つできる（スタブの SDK で 114 ファイル、約 1.2 MB）。
- パッケージ内の `javascript/kit/locale.json` の言語は `ja` で、537 項目が `kit/runtime/locales/ja.json` と同じ。
- パッケージ内の `javascript/kit/fonts/cjk.json` は、`kit/localization/fonts/cjk-ja.json` とバイト単位で同じ。
- パッケージの中身は、リポジトリ全体からビルドした場合と同じ。
- MGU Store がビルドに渡す環境変数だけを与えても（`LANG` なし、`PYTHONDONTWRITEBYTECODE=1`）、同じ結果。

同じことを確かめるときは、`git ls-files` で `apps/ambient_config_ja` と `shared` のパスを別のフォルダーにコピーします。スタブの `oap-sdk/` を置いてからビルドします。これはパソコン上での確認です。車でのビルドは未確認です。

## 上流との同期と更新

このリポジトリには、上流を指す `upstream` リモートがあります。

```sh
git fetch upstream && git merge upstream/main
```

マージしたら、日本語の確認をやり直します。`python3.12 kit/tools/test_ja.py` と `node kit/tools/test_ja.js` です。`kit/tools/test_ambient_*.js` もすべて実行します。

競合したら、次のものを残します。

- `apps/ambient_config_ja/app.json` の ID（`ambient_config_ja`）と `loggingId`（`OAJ1`）
- `apps/ambient_config_ja/main.js` の日本語表示の処理
- `kit/tools/localize.py` の `DEFAULT_LANGUAGES`

上流がアプリのフォルダー名を変えたときは、`mgu-repo.json` の `path` と `shared` も見直します。

### 上流に新しい文言が増えたとき

1. `kit/runtime/locales/ja.tsv` に、英文と日本語訳をタブで区切った行を追加します。`{0}` のような差し込みは、原文と同じ数にします。
2. `python3 kit/tools/sync_locales.py ja` で `ja.json` を作り直します。
3. `python3.12 kit/tools/test_ja.py` を実行します。このテストは、アプリとキットのモジュール（`mgu`、`gauges`、`kitpages`、`qrlog`、`sheet`）の英文がすべてカタログにあるかを調べます。カタログの字がすべてアトラスにあるかも調べます。字が足りないと失敗します。
4. 字が足りたら `python3 kit/tools/bake_japanese.py` でアトラスを作り直します。

語数（537）やアトラスの字形数（656）が変わったら、この README の数字も更新してください。

### Store への反映

- 車はブランチ `main` の先頭のコミットを読みます。`main` に新しいコミットがあると、Store はそれを新しいリビジョンとして表示します。
- アップデートの対象になるのは、アプリのフォルダー、ビルドスクリプト、`mgu-repo.json` の `shared` に書いたパスです。これらが変わったコミットだけが、アプリのアップデートになります。README だけの変更はアップデートになりません（MGU Store の [PUBLISHING.md](https://github.com/robertnisipeanu/mgu-store/blob/main/docs/PUBLISHING.md) の Build scripts）。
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
