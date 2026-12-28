# GoKS-v1.2 | Go棋譜Studio / GoKifuStudio for Windows x64

## 日本語

棋譜編集・KataGo解析・対局用の Go棋譜Studio v1.2 です。**GoKS-v1.2.zip** をすべて展開し、**GoKS.exe** を起動してください。日本語・英語の説明書は Manual.html で開けます。

### v1.1からの主な変更

- **対局時計**　日本語と英語で残り4分、3分、2分、1分を案内します。残り10秒から「いち、に、さん…」と数え、「じゅう」で残り1秒です。「対局」→「対局時計の音」で言語の選択、声の高さの調整、試聴ができます。従来の電子音も選べます。
- **KataGoのセットアップ**　「エンジン」→「PC情報を確認」で推奨版を確認し、「推奨・選択版をセットアップ」で KataGo v1.19.0 とモデルを取得・登録できます。CUDA・TensorRT は手動登録です。
- **重点解析**　盤上で指定した複数の着手や本譜の次の一手に探索を集中できます。全局解析でも選択中の手順に沿って次の一手を重点解析できます。KataGo v1.19以降が必要です。
- **人間型AI**　黒白別に20級～9段の棋力と、現代またはAI普及前の棋風を選べます。
- **速度測定**　5秒間の測定結果にモデル名、CFG名、直近3回の中央値を表示します。同じモデルと探索設定で比較してください。
- **先番とコミ**　置き石なしで黒から打つ「先番」はコミ0.5目です。新しい互先の碁盤では8～19路の初期コミは6.5目、4～7路は0目です。

### 動作環境

エンジンとモデルは別途取得します。棋譜編集と人間同士の対局には不要です。日英の音声は本体に内蔵され、初期設定では画面の言語に連動します。音声の追加ダウンロードは不要です。

実機での動作報告がある組み合わせは、ONNX DirectML と GeForce RTX 4080 SUPER、ROCm gfx103X と Ryzen 9 7950X 内蔵の AMD Radeon Graphics です。ONNX OpenVINO と ROCm gfx110X・gfx1151・gfx120X は、今回の公開時点では実機未確認です。起動できない場合は「Eigen CPU」を選んでお試しください。

## English

Extract **GoKS-v1.2.zip** and run **GoKS.exe**. Open Manual.html for the bilingual guide. Choose the Windows ZIP under Assets. The source archives contain no executable.

### Changes since v1.1

- **Spoken clock** — Japanese and English calls at 4, 3, 2 and 1 minute remaining. The count starts at one with 10 seconds left and reaches ten with 1 second left. In Match, choose Game clock sound to select a language, preview the built-in voice, adjust pitch or select beeps.
- **Engine setup** — Check PC information under Engine, review the recommendation and install KataGo v1.19.0 with a model. Register CUDA and TensorRT manually.
- **Focused analysis** — Prioritize multiple selected moves or the next recorded move, including on the selected line during full-game analysis. Requires KataGo v1.19 or later.
- **Human-style AI** — Choose a rank from 20 kyu to 9 dan and a modern or pre-AI style separately for Black and White.
- **Speed test** — Five-second results include the model, configuration file and rolling three-run median. Compare runs with the same model and search settings.
- **Black first and komi** — Black first uses no handicap stones and gives White 0.5 points. New even games default to 6.5 points on boards of size 8–19 and zero on boards of size 4–7.

### Compatibility

Engines and models are separate downloads. Record editing and games between humans work without an engine. The built-in Japanese and English announcements work offline and follow the display language by default.

Users reported successful runs with ONNX DirectML on a GeForce RTX 4080 SUPER and ROCm gfx103X on the integrated AMD Radeon Graphics of a Ryzen 9 7950X. We have no hardware test reports yet for ONNX OpenVINO or ROCm gfx110X, gfx1151 or gfx120X. If startup fails, try Eigen CPU.
