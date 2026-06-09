# テスト手順（今月・配布前）

**公開サイト（フル版相当）:** https://tatsumaru2016.github.io/g-creater/

ローカルで同じビルド: `npm run build:pages` → `npm run preview`（要 base `/g-creater/` のため preview は `npx vite preview --mode pages` 推奨）

---
Webデモと体験版を**すぐ試す**ための入口です。フル版・Tauri・配布URLは後回しで問題ありません。

## いちばん早い（Windows）

| ファイル | 内容 | URL |
|----------|------|-----|
| **`start-test-both.bat`** | エクスプローラでダブルクリック（推奨） | :5173 と :5174 |
| **`start-test-both.ps1`** | PowerShell ターミナル用 | 同上 |

```powershell
# PowerShell から実行する場合（.\start-test-both.bat は文字化けすることがあります）
.\start-test-both.ps1
```

| その他 | |
|--------|--|
| `start-web-demo.bat` / `.ps1` | Webデモのみ http://localhost:5173 |
| `start-trial.bat` / `.ps1` | 体験版のみ http://localhost:5174 |

Webデモ上部の **「体験版をダウンロード」** は、ローカルテスト時 `http://localhost:5174` を開きます（`start-test-both` 推奨）。

## コマンド（全OS）

```bash
npm install
npm run dev:web-demo    # :5173 Webデモ
npm run dev:trial       # :5174 体験版
```

本番ビルドに近い確認:

```bash
npm run serve:web-demo  # build → :4173
npm run serve:trial     # build → :4174
```

## 確認チェックリスト

### Webデモ（`webDemo`）

- [ ] 新規キャンバスは **32×32**、テンプレも 32 以内
- [ ] フレーム **4**、レイヤー **1** で追加が止まる
- [ ] **保存・書き出し・プロジェクトを開く** ができない（トースト/エラー）
- [ ] フォルダ読込ができない
- [ ] バナーから体験版リンク（ローカルなら :5174）が開ける

### 体験版（`trial`）

- [ ] **128×128** まで、フレーム **48**、レイヤー **8**
- [ ] **保存・書き出し・開く** ができる
- [ ] **全タグ一括 ZIP** が出ない / エラー
- [ ] フォルダ読込 **60枚** 上限
- [ ] 日数制限はない（機能上限のみ）

### 休止中（両方とも UI に出ない）

AI生成・共同編集・別窓プレビュー・筆圧・ベジェ・パーツ全フレーム同期

## ポート

| モード | dev | preview（serve:*） |
|--------|-----|---------------------|
| Webデモ | 5173 | 4173 |
| 体験版 | 5174 | 4174 |
| フル（参考） | 5175 | 4175 |

通常の `npm run dev`（開発フル）も **5173** のため、Webデモと同時には使えません。テスト時は `dev:web-demo` / `dev:trial` を使ってください。

## Port 5173 is already in use

前回の Vite が残っているときに出ます。

1. **`stop-servers.bat`** を実行してから、もう一度 `start-test-both.bat`
2. または、以前開いた「G.creater …」の黒い窓で **Ctrl+C** してから再起動

## 画面が真っ黒なとき

1. **F12** → Console に赤エラーがないか確認
2. 起動コマンドが `dev:trial` / `start-trial.bat` か確認（`npm run dev` だけだとフル版扱いでライセンス待ちになることがあります）
3. 表示 → 外観で **UI透過度** が 0 になっていないか確認（修正済み: 最低 40% にクランプ）
4. 直しきれない場合: ブラウザのサイトデータ（localStorage）を削除して再読み込み

## 公開サイトが真っ黒・読み込みのまま止まる

古い Service Worker のキャッシュが原因のことがあります。

1. **Ctrl+Shift+R**（スーパーリロード）
2. それでもダメなら: サイトの鍵アイコン → **サイトデータを削除** → 再読み込み
3. 最新デプロイ後は PWA を Pages では使わない設定にしています

## ウィンドウサイズ

- 推奨: 幅 **960px 以上**、高さ **720px 以上**
- 狭い／低いウィンドウではタイムライン中部がスクロール、ツールバーは横スクロールになります
- レイアウトがおかしいときは **Ctrl+F5** で再読み込み

## バグ報告のとき

- どの起動方法か（bat 名 or npm script）
- Webデモ / 体験版のどちらか
- 再現手順と期待動作
