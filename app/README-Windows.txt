GTD 工作台 · Windows 便携版
============================

1. 把压缩包解压到任意可写目录（桌面、D 盘、用户目录都可以）。
2. 双击「GTD Workbench.exe」运行。
3. 不需要安装、不需要管理员权限、不写注册表、不安装服务。

数据位置
--------
默认使用程序目录下的 data\gtd.sqlite（便携模式）。
如果程序目录不可写，会自动改用 %LOCALAPPDATA%\GTD Workbench。
备份/恢复：应用左下角「数据管理」→ 导出/导入 JSON。
从 macOS 迁移：在 macOS 版里导出 JSON，在 Windows 版里导入即可。

WebView2
--------
Windows 10/11 一般已自带 Edge WebView2。
如果没有，启动器会自动改用默认浏览器打开应用（功能一致，只是窗口变成浏览器标签），
不需要安装额外组件，也不需要管理员权限。

SmartScreen
-----------
本版本未做代码签名，首次运行 Windows 可能提示「Windows 已保护你的电脑」。
点击「更多信息」→「仍要运行」即可；不涉及管理员权限。

退出
----
关闭应用窗口即可退出；浏览器模式下关闭启动器的小窗口会停止本地服务。

排查问题
--------
data\runtime.log   启动与运行日志（含启动失败原因）
data\error.log     最近一次启动异常堆栈
data\smoke-test.log 仅构建自检时产生

如果启动失败，先看 data\error.log / data\runtime.log；
仍然无法解决时，把这两个文件一起反馈。

更多说明见仓库 README 和 docs/04-Windows版构建与使用.md。
