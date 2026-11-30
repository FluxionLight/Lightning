# 验证记录

最近执行日期：2026-11-29（用户本地日期）。所有自动用例使用新建合成 PDF、隔离状态与 Lightning 专属 IPC；未读取原项目的个人 PDF / 笔记来测试。

## 0.8 纸张效果与原生文字选择

新增 8 组浏览器内容检查通过，覆盖每文件纸张设置、夜间嵌图开关、加深颜色、状态持久化、图像页面没有选择层、鼠标拖字不搬动纸张、纯文本复制保留换行、旁页预览及快速切换色彩。原有 144 组逐套通过，旧桌面边缘跟随用例首次遇到帧间时序断言失败，单独重跑整套 17 组通过。11 组触控板和移动输入回归通过。

原生像素检查使用新增合成 `content-sample.pdf`，验证白底替换、彩色内容保持、灰色加深、夜间图片反转 / 保色、图片上方文字、嵌套 Form、透明图片遮罩与裁切、图片型页面无文字、旋转页面字符坐标，以及切换效果后原始渲染逐像素不变。4 项 Rust 单元测试通过，包含纸张设置原子保存与非法设置保护。

真实 Windows WebView2 / PDFium 的 5 项检查通过，使用实际鼠标拖选和复制、纸张及图片开关、图片型页面 Ctrl+A 无整页选区、缩放及翻页后的选择层对齐。结果为 `test-results/native-content/results.json`，截图为 `test-results/native-content/native-paper-content.png`。新增浏览器结果位于 `test-results/content-results.json`。触屏文字长按尚待真实手机复测。

2026-11-30 补齐 Ubuntu 与 Android 0.8.0 安装包。Ubuntu 基于 22.04 构建，4 项 Rust 单元与 PDF / OCR 冒烟通过，24.04 独立环境中实际安装 / 阅读 / 目录 / 纸叠 / 截图 / OCR / 主题 / 卸载通过。Linux 另通过纸张效果、嵌图保色、透明遮罩及旋转文字坐标检查。小字像素断言已兼容不同系统的抗锯齿差异。结果为 `test-results/ubuntu-08/` 和 `test-results/linux-08-paper.log`。

Android APK 版本为 0.8.0 / versionCode 8000，包含 ARM64 与 x86_64，签名与 0.7.0 相同。v2 / v3 签名和 16 KiB 对齐检查通过。在 Android 12 模拟器中覆盖安装，实际通过系统文件选择器打开 PDF 并切换夜间纸张，截图为 `test-results/android-native/read08.png` 和 `dark08.png`。原生包均包含 Lightning MIT 许可证。

Windows 本机 PDF 默认 ProgID 原先仍指向 0.6.0 便携目录，现已指向已安装的 `F:\LightningPDF\Lightning\lightning.exe`。系统关联解析及实际默认方式打开合成 PDF 均确认启动 0.8.0。注册脚本改为读取当前安装目录，并兼容 Windows PowerShell 的 UTF-8 中文。

## 0.7 触控板与 Android

144 组原桌面浏览器交互回归和逻辑检查通过；另有 `pnpm test:input` 的 11 组输入 / 手机检查通过，覆盖原生累计捏合、WebKit 手势、浏览器倍率保持 100%、触控板惯性不连续翻页、空白桌面双指平移、手机布局、CDP 双触点缩放、边缘滑动一次翻页、外接键鼠、画笔中双指缩放以及手机设置面板。结果为 `test-results/input-mobile-results.json`，没有页面异常。

真实 WebKitGTK 中注入 GDK TouchpadPinch，11 项联合检查通过，确认 GTK 层截获捏合并缩放 PDF，应用和浏览器倍率不变。测试入口只在显式 `input-qa` 特性中编译，正式包不含该入口。记录为 `test-results/input-native/ubuntu-native-results.json` 和 `test-results/linux-input-qa.log`。

Ubuntu 24.04 的独立最小环境完成 apt 安装、9 项实际 release / WebKitGTK 2.52.6 / PDFium / Tesseract 联合检查和卸载；此前 22.04 基线检查也通过。4 项 Rust 单元测试、原生 PDF / OCR / 存储冒烟及 Windows 编译检查通过。24.04 结果在 `test-results/ubuntu24/`，安装日志为 `test-results/ubuntu24-verify.log`。尚未使用用户的实际笔记本 / Wayland 会话复测触控板手感。

Android 通用 release APK 包含 ARM64 和 x86_64 PDFium / Rust 库，最低 API 26；签名 v2 / v3 及 16 KiB 对齐检查通过。在真实 Android 12 模拟器中安装 APK，使用系统选取合成 PDF，完成私有副本导入、PDFium 渲染、外接键盘翻页和区域截图预览。截图为 `test-results/android-native/native-read.png`，翻页及捕获界面记录为同目录的 `page2.xml`、`capture.xml`。原生 PNG 保存窗口已打开，保存完成未验证；手机双指输入通过浏览器 CDP 验证，仍待真实手机复测。

本次产物与 SHA-256：

- `release/Lightning_0.7.0_android.apk`，39,473,311 字节：`6d014da415630e526bb0c73ec049b30b04e8623139e890046ffd369783a24e18`。
- `release/Lightning_0.7.0_amd64.deb`，7,272,020 字节：`fa0d37d9cdceeddd53c87f01ff946b5fd56e1123e9eb9e51fe9f5e22b414a262`。

## 0.6 Ubuntu 安装包（历史版本）

Ubuntu 22.04 amd64 / glibc 2.35 构建，Rust 1.98.0、Node 24.17.0、pnpm 11.24.0；锁文件保持不变。前端构建、4 项 Rust 单元测试、原生 PDFium 打开 / 混合页面尺寸 / 像素预算 / 大纲 / 文本 / 截图 / Tesseract OCR / 原子状态保存 / 关闭冒烟通过。Windows 的 `cargo check --locked` 同时通过。

产物 `release/Lightning_0.6.0_amd64.deb` 为真实 Debian amd64 包（7,296,920 字节），包含 ELF 程序、Linux PDFium、相应许可证、桌面入口及 Ubuntu 说明；不携带 Windows DLL。SHA-256：`71f6581765be98b2c8901a897aa96274ffb0581b1545b91418ad4bdcf1d7e5a4`。

另在没有开发工具的 Canonical Ubuntu 22.04 最小环境中通过 apt 安装 `.deb` 和声明的依赖；动态库检查没有缺失，desktop-file-validate 通过，桌面入口为 `lightning %F` / `application/pdf`。真实安装后的 release 在 WebKitGTK 2.50.4 / Xvfb 中完成 9 项联合检查：命令行 PDF 打开、PNG 解码、翻页、目录、纸叠、截图、离线 OCR、外观设置及主题选项面板。使用实际原生 IPC，未模拟 PDF 或 OCR。截图人工核对中文字体、纸张和设置菜单正常。

卸载后 `/usr/bin/lightning` 与随包 PDFium 均移除。安装 / 卸载日志 `test-results/ubuntu-install-verify.log`，联合结果及窗口截图位于 `test-results/ubuntu/`；构建日志为 `test-results/linux-release-build.log`。图形验证使用一次性容器内的软件渲染与独立测试状态，不更改分发程序的默认环境。Ubuntu 24.04 / 26.04 是兼容目标，未单独进行实机测试；GNOME / Wayland、系统文件选择器、剪贴板和长时间手感仍待真实桌面验收。

## 0.6 当前视野放置、按实体扩展与主题选项

144 组浏览器交互检查通过，包含原有 127 组和新增 17 组。新增覆盖空桌面范围、对象外围平移边界、文件自由移远后扩展、当前视野内原生拖放与不同桌面倍率下的新文件、边缘持续拖动跟随、Esc 同时撤销几何和视野、自由纸叠参与范围、完整文件组恢复。平移旧回归改为核对受限位移，仍核对负世界坐标和文件本身可自由搬动。

选项检查使用真实主题按钮与菜单，包括 OCR 状态及保存、方向键 / Home / End / Enter、Esc 不触发阅读快捷键、外部收起、模态对话框上层、标签文字不会唤出隐藏原生控件、深浅主题、恢复默认 / 取消同步、禁用状态、启动偏好保存、900×600 边缘定位和重复关闭清理。逻辑检查新增 camera 边界幂等、空桌面和远处实体扩展的纯几何验证。

真实 WebView2 联合验证 31 组通过，新增原生拖入 PDF 的可见放置、实际主题 OCR 菜单、范围边界停止平移和边缘拖文件继续扩展。主题与启动选项也改用真实自绘菜单操作，保留原生 PDFium、PNG / 剪贴板、Windows OCR、纸叠、目录、标签动画、阅读框及多次正常退出 / 进程重启。退出码均为 0，无未捕获异常。

结果为 `test-results/lazy-desk-results.json` 和 `native-webview-results.json`；截图包括 `themed-ocr-options.png`、`themed-dark-options.png`、`lazy-desk-small.png`。0.6.0 前端、普通发布与 NSIS 打包通过，并核对安装包 / 便携版载荷；干净系统安装 / 卸载人工验收仍未执行。

## 0.5.4 纸叠立即显示与自由摆放（历史版本）

127 组浏览器交互检查通过（原有 111 组及新增 16 组），新增验证新文件显示纸叠不改变主文件几何、缩放或 camera，缩略图迟到不重绘正文，单按钮显示 / 隐藏且没有原生下拉弹框，鼠标和键盘越过旧摆放边缘，整份文件移动保持相对位置，Esc 撤销，自由纸叠纳入查看全部，缩放纸叠不跳角，阅读篇幅记忆保持独立坐标，正文滚动 / 缩放时纸叠固定，框与专注模式切换保留正文尺寸和内部位置，完整工作区重开恢复，第二份新文件及 900×600 窗口下仍不跳位。

4 项 Rust 单元测试通过，新增独立 desk 坐标验证与读取兼容性、非法数值 / 缺失轴拒绝，并在原子状态保存测试中核对自由坐标原样恢复。界面逻辑检查同时验证旧归一化位置保留、新坐标拷贝与无穷值过滤。

真实 WebView2 联合验证 27 组通过。新增真实新文件单按钮显示纸叠时正文与场景不变、鼠标越过旧边界拖动、主文件移动保持相对位置、原生 JSON 保存及实际进程重启后恢复自由坐标；保留原生 PDFium、截图 / 剪贴板、Windows OCR、目录、标签反向动画、阅读框及完整文件组恢复。正常退出码均为 0，无未捕获异常。

新增结果为 `test-results/paper-toggle-results.json`，自由摆放截图 `paper-free-placement.png`，原生联合结果仍为 `native-webview-results.json`。0.5.4 前端、普通发布及 NSIS 打包通过并核对载荷，干净系统的安装 / 卸载人工验收仍未执行。

## 0.5.3 每份文件自己的目录按钮（历史版本）

111 组浏览器交互检查通过，目录与桌面交互用例由 15 组扩展为 20 组。新增核对工具栏没有目录入口、每份文件拥有独立按钮、直接点击非当前文件的按钮打开正确目录、各按钮分别反馈展开状态、Enter / 空格切换且不触发桌面平移、Esc 返回所属按钮、长页滚动后按钮仍可见、桌面缩放后按钮大小稳定、专注模式按钮贴在可见纸面、框选时按钮让出完整区域。原有滚动回归同时覆盖鼠标停在目录按钮时，滚轮转交给所属文件。

真实 WebView2 联合验证 24 组通过，新增每个真实 PDF 的独立目录按钮与跨文件直接展开，保留原生渲染、截图、OCR、纸叠、动画、阅读框及多次正常退出 / 重启恢复。没有未捕获异常；普通发布与 NSIS 安装包按 0.5.3 生成并核对载荷。

结果沿用 `test-results/document-outline-results.json` 和 `native-webview-results.json`，新增长页按钮截图 `outline-file-button.png`，真实程序截图为 `native-outline.png`。干净系统安装 / 卸载人工验收仍未执行。

## 0.5.2 随文件目录与防止原生选区（历史版本）

106 组浏览器交互检查通过，包含原有 91 组与新增 15 组，原有逻辑检查也通过。新增验证目录在文件左侧展开且不改变桌面布局、随文件及 camera 移动、桌面缩放后字体可读、独立滚动与按所属文件跳转、键盘不误翻页、Esc 关闭、切换文件 / 收纳 / 点击空白自动收起、阅读框外置目录、专注阅读空间归还、窗口边缘与 900×600 可见性、迟到目录结果隔离、读取失败后重试。覆盖实际拖动 / 双击文字、Ctrl+A、原生图片拖动和残留 Range 清理，确认纸叠操作、区域捕获、OCR 文本选择编辑与页码输入仍可用。

真实 WebView2 联合验证 23 组通过：新增目录在当前 PDF 左侧并随文件移动、浏览器选区与图片拖动被阻止、切换文件后目录自动收起。保留原生 PDFium、PNG / 剪贴板、Windows OCR、窗口操作、纸叠独立位置、标签反向动画、阅读框和多次进程重启恢复。各次正常退出码为 0，无未捕获异常。

新增结果为 `test-results/document-outline-results.json`，截图为 `outline-attached.png`、`outline-focus.png`、`outline-small-window.png`，原生联合结果仍为 `native-webview-results.json`。0.5.2 前端、普通发布和 NSIS 打包通过，安装包载荷与便携版核对；干净系统安装 / 卸载人工验收仍未执行。

## 0.5.1 标签动画与纸叠位置（历史版本）

91 组浏览器交互检查通过（原有 76 组与新增 15 组），另有原有逻辑检查通过。新增覆盖收纳缩向正确标签、展开回原处、动画中双向反转、快速多次点击、关闭和模式切换清理、系统减少动态效果、首次渲染中再次收纳、阅读框裁切与内部比例保持、启动不播放收纳动画，以及纸叠在纵向 / 横向正文滚动、边界翻页、退页落点、桌面独立缩放后保持位置。手动搬动文件仍带动纸叠；PDF 倍率变化不改变纸叠位置或尺寸；重启保留独立位置。

真实 WebView2 联合验证 21 组通过，使用新建合成 PDF 与隔离 QA 标识。实际核对纸叠在长页滚动及双向翻页后世界位置不变，标签动画中段缩小、反向无跳变、动画结束释放快照；保留真实 PDFium、截图 / 剪贴板、Windows OCR、窗口三键、阅读框和多次进程重启验证。正常退出码均为 0，无未捕获异常。

新增结果为 `test-results/tab-motion-results.json`，原生结果仍为 `native-webview-results.json`。动画中段截图为 `tab-stow-midpoint.png`、`tab-expand-midpoint.png`、`tab-frame-midpoint.png`、`native-tab-motion.png`。前端与普通发布构建通过；便携版和 NSIS 安装包按 0.5.1 生成并核对载荷，安装 / 卸载的干净系统人工验收仍未执行。

## 0.5 标签收纳、阅读框与工作区恢复（历史版本）

76 组浏览器交互检查通过，包含原有 60 组与新增 16 组工作区检查。新增覆盖原位收纳 / 展开且不关闭原生句柄、全部文件收纳、关闭其他文件不误展开、每文件独立加框、框拖动与宽高调整、Esc 撤销、正文倍率独立、框内裁切与上下翻页落点、内部位置恢复、散纸与框的独立几何、框内纸叠、默认不重开、恢复完整文件组 / 收纳 / 模式 / 位置、从第 1 页开始、专注模式恢复、全收纳组恢复、显式启动路径优先、缺失文件部分恢复与保留、未来版本记录保护。

真实 WebView2 检查增至 20 组，正常退出 / 重启均返回 0。新增真实标签收纳展开、阅读框独立缩放和框内翻页、无启动文件参数时重开上次组并恢复收纳与框内比例、再次重启验证从第 1 页开始。对框内下缘的检查按真实 clientHeight 排除 Windows 原生横向滚动条占用。

新增结果为 `test-results/workspace-results.json`，真实进程结果仍为 `native-webview-results.json`。截图为 `workspace-frame.png`、`workspace-settings.png` 和 `native-workspace.png`，均使用生成的合成 PDF。

## 0.4.1 验证记录（历史版本）

60 组浏览器交互检查通过，含原有 51 组与新增 9 组 Ctrl+wheel 检查：鼠标下非当前文件缩放、鼠标锚点保持、反向缩小、空白与纸叠不触发整体缩放、连续大范围缩放时默认纸叠恒定、手动大纸叠不被较小正文压小、独立桌面倍率、专注模式、渲染未完成时跨文件缩放。

真实 WebView2 检查增至 16 组。新增按住 Ctrl 连续指向两个真实 PDF 的原生输入检查，分别确认正文宽度变为各自 1.1 倍、其余纸张不会被连带缩放、camera 与四摞旁页纸叠宽度不变；之后继续通过外观操作、自绘窗口关闭与重启恢复，验证缩放后仍可正常操作。无未捕获异常。

新增结果为 `test-results/document-zoom-results.json`，保留原生联合结果 `native-webview-results.json`。用例使用生成的 PDF 和隔离状态。

## 0.4 验证记录（历史版本）

51 组浏览器交互检查通过：原阅读 18 组、纸张桌面 / 外观 18 组、侧栏与滚动 15 组。新增覆盖单行标签与窗口三键、默认展开的图标工具栏、应用菜单展开与收起、窗口命令、鼠标指向非当前文件、小纸张翻页、大纸张先滚动、前进页首页退页尾贴可视边缘、顶部 / 底部边界、超出阅读区的画笔与框选裁切、横竖混排、桌面锚点、两个大文件交替滚动、渲染未完成时切换目标文件、camera 缩放后的屏幕滚轮距离、900×600 侧栏与阅读空间。

真实 WebView2 检查 15 组通过。QA 与正式版均使用无原生额外标题栏配置；实际核对最小化、最大化 / 还原，三次通过自绘关闭键保存后退出。新增真实大纸张滚动、文档隔离、可视上下边缘落点；保留原生 PDFium、旁页纸叠、临时笔、截图 / 剪贴板、Windows OCR、背景导入和两次重启恢复。退出码均为 0，无未捕获异常。

新增结果为 `test-results/scroll-shell-results.json`；截图为 `sidebar-desk.png`、`sidebar-menu.png`、`sidebar-900x600.png`。真实程序截图使用 `native-desk.png`。测试都用新建合成 PDF，不读取用户个人文档。

## 0.3 验证记录（历史版本）

18 组原阅读回归与 18 组桌面 / 外观回归通过。新增验收直接检查纸张与 PDF 图片边界相等、没有内部裁切或滚动条、真实重叠区域命中最上层纸张、拖纸面移动与 Esc 撤销、camera 平移不改纸张坐标、负坐标摆放、查看全部、等比例缩放、横竖混排、两份文档的四摞邻页同时保留、专注往返、平移缩放后的截图、画笔不误拖动、放大桌面后更新清晰位图、布局与外观重开恢复，以及四份不同文件同屏和空格拖动平移。900×600 下可找回全部纸张，关闭文件只释放自己的页面和纸叠。

Rust 3 项单元测试与 PDFium / Windows OCR 冒烟通过。真实 WebView2 联合验证为 13 组，包含真实 PDF 纸面无窗口边框、直接拖动、独立前后页纸叠，以及原有剪贴板、OCR、外观持久化和两次进程重启锚点验证。测试使用独立 QA 标识与合成 PDF。

结果：`test-results/browser-results.json`、`desk-results.json`、`native-webview-results.json`；真实程序截图 `native-desk.png`，浏览器浅色 / 深色 / 窄窗口截图为 `desk-light.png`、`desk-dark.png`、`desk-900x600.png`。

## 0.2 验证记录（历史版本）

本次完成 18 组原阅读回归 + 13 组新增桌面 / 外观回归、3 项 Rust 单元测试、原生 PDFium / OCR 冒烟，以及 12 组真实 WebView2 联合验证。普通发布构建和 NSIS 安装包成功生成。仍不把构建成功等同于干净机器的安装 / 卸载人工验收。

新增浏览器场景包括：两份真实页面 DOM 同屏、各自翻页和滚动、失焦文档完成最新目标、自由拖动与置前、Esc 撤销、独立尺寸、专注往返不改布局、桌面缩放下的归一化截图坐标、主题预览取消、自定义色 / 深浅模式 / 图片 / 不透明度保存、重开恢复、恢复默认、900×600 滚动桌面、关闭文档后剩余画笔仍可用。无未捕获异常。

真实 WebView2 增加了双原生 PDF 同屏与独立翻页、外观对话框保存主题色、原生 PNG 背景导入和压缩副本持久化、重启后主题色 / 背景 / 不透明度恢复。保留原生截图 / 剪贴板、系统 OCR、正常退出及两次进程重启的锚点核对。原生拖放测试夹具必须包含真实事件的 position 字段，已修正并通过；没有用模拟 IPC 替代这些调用。

结果文件为 `test-results/desk-results.json`、`browser-results.json`、`native-webview-results.json`。实际双文档截图为 `test-results/native-desk.png`；浅色 / 深色 / 窄窗口浏览器证据为 `desk-light.png`、`desk-dark.png`、`desk-900x600.png`。

原构建目录的 EXE 被占用 / 无法替换时，未结束现有程序；改用 `src-tauri/target-v0.2.0` 构建和交付，保留 0.1 版本。

## 已执行

| 层次 | 结果与范围 |
| --- | --- |
| TypeScript / Vite | `pnpm build` 通过，严格类型检查，前端资源成功生成 |
| Rust 编译 | `cargo check --offline --manifest-path src-tauri/Cargo.toml` 通过 |
| 纯逻辑 | 状态归一化、画笔边界、调度去重 / 最新目标 / 错误后继续 / 关闭、文档串行保存、回到已保存状态取消旧快照通过 |
| Rust 单元 | 3 项通过：精确裁切及非法边界；状态原子替换、非法倍率拒绝、损坏状态保护；外观参数校验与损坏配置保护 |
| Edge 浏览器 | 31 组通过，无未捕获异常，使用本项目 `tests/helpers/mock-tauri.mjs` |
| PDFium 原生 | 合成 10 页 PDF：打开、PNG 渲染、横竖 / 长页、像素预算、非法页码 / NaN 拒绝、2 项大纲、文本读取、关闭后拒绝渲染通过 |
| 原生捕获 | PDF 原图 PNG 裁切通过；Windows 系统 OCR 返回非空文本，已实际识别合成页 |
| 独立 release | Tauri 先构建前端再编译 release 通过，独立目录 + ZIP 已生成，DLL 与上游归档 SHA-256 一致 |
| NSIS 安装包 | `pnpm tauri bundle --bundles nsis --no-binary-patching` 通过，0.2 约 5.21MiB；未执行安装 / 卸载 |
| 真实应用窗口 | 从独立分发目录启动成功，系统返回 Lightning 窗口与 WebView2 子进程；computer-use 画面读取两次超时，后改用实际 WebView2 的 CDP 验证 |
| 真实 WebView2 / IPC | 12 组通过：相同业务源码、专用 QA identifier + 明确调试配置，真实 PDFium / Windows OCR；无模拟 IPC，无未捕获异常 |
| 实际进程重启 | 正常退出返回 0；页码 / 纸叠形式 / 待返回锚点跨进程恢复，同页返回消费后再次重启不复活 |

## 浏览器回归分组

1. 打开与规范路径重复激活。
2. 下一页页首、上一页页尾、当前页书签回页首。
3. 一次性锚点恢复与成功消费。
4. 纸叠独立大小、阅读篇幅记忆、长按展开 / 松开复原且不翻页。
5. Esc 取消拖动、不提交几何。
6. 快速连续翻页后反向、最新目标胜出、动画清理有界。
7. 横竖混排使用目标页真实尺寸。
8. 文档标签隔离、关闭重开恢复锚点 / 纸叠形式 / 篇幅。
9. 按住超时不消失、渐隐中续写恢复整组、最后松开渐隐。
10. 荧光笔透明度、清除保留笔种、Esc 退出、画笔偏好保存。
11. 快捷键录入 / 冲突、Ctrl+Enter 可用、按住命令随修饰键松开释放。
12. 独立 PNG 选区与类型化输出。
13. OCR trim 保留段落，导航后丢弃过时结果。
14. 900×600 工具栏无应用横向溢出。
15. 保存失败保持未保存并可重试，无假成功。
16. 锚点渲染失败 / 返回被导航打断仍保留；成功消费后重开不复活；重载后普通阅读、画笔偏好保留。
17. 动画结束锚点恢复可用；小窗口约束显示，扩大后恢复保存几何。
18. 输入框焦点不翻页；损坏状态保护不写入、不报已保存。

减少动态效果也包含在流程中：切换系统媒体偏好后直接完成页面切换，无飞行对象。截图证据为 `test-results/welcome.png`、`paper-reader.png`、`reader-900x600.png`，结果列表为 `browser-results.json`。

## 真实 WebView2 联合验证

`tests/tauri.qa.json` 使用 `com.lightning.pdfreader.qa`，明确启用调试功能与本机 19226 端口。测试文件和浏览器配置在每次新建的 `test-results/native-app/run-*` 内，文档状态也按该次合成文件身份隔离。该 QA 程序与正式版使用同一业务源码与构建前端，仅测试配置 / devtools 不同；交付 EXE 和安装器没有调试端口。

实际通过：启动参数打开合成 PDF、PNG 显示、原生大纲、缩放及双向落点、纸叠邻页和动画结束状态、一次性锚点、SVG 临时笔 / Esc、原始 PDF 区域 PNG、本机图片剪贴板、Windows OCR 编辑结果、正常退出收尾、两次真实进程重启恢复与锚点消费。截图 `test-results/native-webview.png` 为真实 WebView2，结果为 `native-webview-results.json`。

## 复现

```powershell
pnpm test
pnpm test:native
pnpm test:webview
pnpm release
```

测试不会调用聊天 / Agent / 笔记 mock，不引用原项目 node_modules 或 target。原生冒烟直接调用引擎与存储，与浏览器模拟分开报告。首轮 Rust 在线索引访问因本机 TLS 凭据环境失败，使用本机已有 Cargo 缓存完成独立离线编译；没有依赖原工程构建产物。

便携版中的 `SHA256.txt` 记录 EXE 与 PDFium 校验值；ZIP 包含完整运行目录。安装包已解包核对，内部 EXE / DLL 与便携版哈希一致，许可证齐全；没有自动执行安装。

Windows 原生窗口自动化采用 computer-use 技能，画面捕获失败后按技能停止重复输入。首轮仅设置环境变量的 CDP 连接未启动端口，检查子进程参数后改用明确的 QA 窗口配置并通过联合验证。`pnpm test:webview` 会构建测试副本，结束后恢复普通构建目标；需要本机可运行的 WebView2 与桌面进程权限。这一记录与浏览器模拟、引擎冒烟分开，不把它们混称为正式包的全场景人工验收。

## 尚需人工覆盖

用户自己的长篇 / 扫描 / 加密 / 损坏 PDF、连续长时间阅读手感、不同显示器 DPI、真实系统文件拖放、干净机器的 WebView2 安装与 NSIS 安装 / 卸载。自动联合回归不替代这些场景的人工作业。
