# 第三聲

3D 密室逃脫遊戲。電話裡的人請你把書房收回原樣。

**打開就能玩：** https://yiyu0501.github.io/third-knock/

- 手機、平板、電腦都可以，不用下載、不用帳號。建議戴耳機。
- 按「敲三下門」三次就開始，也可以選關卡。迷路的時候看「房子地圖」。
- 手機用搖桿走路，點東西就能動。電腦用滑鼠，或 WASD 加 E。
- 四關，三種結局。卡住的時候等一下，粉筆會圈出下一樣東西。

這裡只有遊戲，沒有攻略。程式碼裡看得到謎底，想自己玩的人先不要翻。

## 用到的東西

| 東西 | 來源 | 授權 |
| --- | --- | --- |
| `vendor/three.*` | three.js r178 | MIT（`vendor/THREE-LICENSE.txt`） |
| `vendor/fonts` | 芫荽 Iansui 的子集 | SIL OFL 1.1（`vendor/fonts/Iansui-OFL.txt`） |
| `vendor/cover` 的標題字 | Noto Serif CJK TC Black | SIL OFL 1.1 |
| `vendor/people` | 用 MakeHuman 的人體底子改的 | CC0 |
| `vendor/voice` | AI 配音，用 Kokoro-82M 和 misaki 字典 | Apache 2.0（`vendor/voice/LICENSE-Apache-2.0.txt`） |

「引擎與房間資料分開」的做法參考了 [The Forgotten Experiment](https://github.com/mintdotgg/mint-playground/tree/main/experiences/forgotten-experiment)（MIT），程式碼是重寫的。
