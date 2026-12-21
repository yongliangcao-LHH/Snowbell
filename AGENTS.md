# 雪铃谷

用户要求从 v1.3.0 起注明版本号，并用本地 Git 记录每次开发更新。发布版本时同步 VERSION、游戏页面、启动器和更新记录。当前项目的首个基线标签为 v1.2.0，原始家庭包保留在上一级目录。

本机 Git 位于 `C:\Program Files\Git\cmd\git.exe`。若当前 Windows 沙箱账号与仓库所有者不同，可对单次 Git 命令指定 `-c safe.directory=D:/code_space/Snowbell`。不需要修改用户全局配置。

## 自动同步 GitHub

用户已授权将助手完成并通过测试的改动同步到公开仓库 `https://github.com/yongliangcao-LHH/Snowbell.git` 的 `main` 分支。每次开发任务结束时主动完成同步，无需再次询问。若用户当次要求暂不上传或暂不发布，遵从当次要求。不监听本地文件保存，不设置自动提交钩子。

1. 开始前核对分支、`origin` 推送地址、工作区和未推送的提交。仅提交本次任务的文件或改动块，保留用户的其他修改，不夹带无关提交、存档、凭据、预览图或本地 ZIP。
2. 开发游戏新版本时，同步 `VERSION`、`index.html`、`tools/Launcher.cs`、更新记录、说明和测试中的版本号。运行 `tools/build-launcher.ps1` 重建三个启动器。将 README 的下载地址更新为对应版本的 `releases/download/vX.Y.Z/Snowbell_vX.Y.Z.zip`，保留中英文说明。
3. 按改动运行相关测试。发布前运行 `.github/workflows/release.yml` 中的测试、相关浏览器用例及 `python tools/package.py`，检查离线包。测试失败先修复并复测，不推送未通过的改动。
4. 检查暂存差异并用 Git 提交。普通更新执行 `git push origin main`。仅修改文档或开发流程时不升游戏版本。发布游戏新版本时为本次提交创建带说明的 `vX.Y.Z` 标签，用 `git push --atomic origin main refs/tags/vX.Y.Z` 一起推送，替换为实际版本号。不得强推或移动已发布的标签。
5. 核对远程提交和本次标签。新标签会触发 GitHub Actions 打包并发布，跟进运行结果并验证 Release 上的 `Snowbell_vX.Y.Z.zip` 可下载。汇报版本、测试和链接。若连接重置，先检查远端，再用单次 `-c http.version=HTTP/1.1` 重试。未完成时说明保留的本地提交和远端状态。
