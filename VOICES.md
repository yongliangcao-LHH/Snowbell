# 雪铃谷英文配音 · v1.12.0

游戏共 986 段英文语音。其中 984 段沿用 Kokoro v1.0 的五种合成声线。蓝兔新增的 Moonlight! 和 Full Moon! 分别是 lan-08.wav、lan-09.wav，使用 Windows 本机的 Microsoft Zira Desktop 美式英语音色。所有语音都在本地生成，台词来自游戏的 audio.js。这些声线没有使用影视原声或演员录音。台词由 voice 目录里的 WAV 文件播放。祭坛影片使用素材自带的声音，悟空战使用单独的背景音乐。

| 角色 | 音色 | 语言 | 朗读速度系数 |
| --- | --- | --- | ---: |
| Elsa | af_heart | 美式英语 | 0.92 |
| 明日香 | af_bella | 美式英语 | 1.01 |
| Ana | af_sarah | 美式英语 | 0.95 |
| Saber | bf_emma | 英式英语 | 0.92 |
| 蓝兔 | bf_isabella | 英式英语 | 0.97 |

在 Friends 中点任一角色，再点 Voice。切换角色后点同一按钮，可以对照听五人读同一句话。选角时每人有自己的问候语。选定主角后，她负责朗读公共提示，伙伴仍然使用自己的声音。音乐在说话时自动减弱。

## 开发者重建语音

- [Kokoro-82M 模型说明](https://huggingface.co/hexgrad/Kokoro-82M) 和 [英文声线表](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)
- [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) 和 [本版使用的模型文件](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1)
- 单独准备 Python 环境，安装 `kokoro-onnx==0.6.1` 和 `soundfile`。模型目录中应包含 `kokoro-v1.0.int8.onnx` 和 `voices-v1.0.bin`。在游戏根目录运行 `python tools/render_voice.py MODEL_DIRECTORY`。可加 `--only-missing` 补齐缺少的语音。若全量重建，上述两句也会切换为 bf_isabella。
- 工具将音频裁去首尾多余的静音，统一响度并保留峰值余量，生成 24 kHz、16 位、单声道 PCM。模型、推理环境和临时文件不随游戏发布。
