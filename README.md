# 每日完成 DaysDone

从 [GitHub Releases](https://github.com/Zm1924/daysdone/releases/latest) 下载 Windows x64 便携版 EXE 或 Android APK。Windows 版双击运行，首次启动需要等待解压。记录保存在当前用户的应用数据目录中。Windows 文件未做代码签名。

## 记录

- 首页「记一件事」直接记录今天做过的事。输入新名称或选择已有任务，同名任务每天记录一次。
- 点击任意过去的日期或今天，查看当天全部记录，可以补记或撤销。撤销仅影响当天。
- 圆点表示当天有记录。点击任务名称可单独查看它的记录日历。左上角菜单的设置可以调整每周起始日、日历标记和任务排序。
- 数据保存在本设备应用的 localStorage 中。清除应用数据或卸载前请同步。

## 分组、备注与统计

- 首页可切换分组和单独任务视图。点「编辑」可修改分组或任务备注，清空分组后归入「未分组」。分组标题可展开和收起。
- 当天备注只显示在对应日期，进入日期详情点击「备注」可修改。任务备注、分组和当天备注都会同步，请两端升级到同一版本后再同步。
- 菜单中的「统计」按每个任务实际有记录的日期计算。首次和最后记录显示日期，补记按所选日期计算。最长连续显示最早达到该长度的区间，最长空缺只计两次记录之间的空白天数。

## 外观与菜单

- 在「菜单 → 主题」中选择松绿、午夜蓝、奶油黄、薰衣草紫、樱花粉或石墨灰。主题保存在当前设备上。
- 新建或编辑任务时，点击分组框查看已有分组，也可以输入新名称。方向键和回车可选择分组。
- 菜单底部可访问 [GitHub 项目仓库](https://github.com/Zm1924/daysdone)。

## 删除任务

在任务列表选择「编辑 → 删除任务」，核对任务名和记录数后确认。删除会清除该任务的全部日期记录和备注，无法撤销。仅删除某天的记录时，请使用日期详情的「撤销记录」。

两端都更新后再使用删除功能。同步文件保留已删除任务的 ID，以免旧副本恢复任务。删除优先于其他设备对同一任务的未同步修改。重新创建同名任务会使用新的 ID。

## 手动同步

在左上角菜单选择「连接 WebDAV」。本次打开期间填写好凭据后，右上角环形箭头可直接同步。重启后需要重新输入密码。

准备一个专用、已存在的 HTTPS WebDAV 目录，支持 Basic 认证、GET、PUT、强 ETag 和条件写入。两台设备使用相同目录及账号，填入应用密码，点击立即同步。每次切换设备时先在原设备同步，再在另一台同步。请先同步已有任务，避免两端独立创建同名任务。

目录下的 daysdone-v1.json 是明文任务数据，请限制目录访问权限。地址和用户名保存在本地，密码不写入应用存储。同一任务同一天的修改按设备时间取较新值，请保持两端系统时间准确。同步时发生的本地新修改请再次同步。

## 开发

- 源码运行使用 Node.js 24，依次执行 npm ci、node node_modules/electron/install.js、npm run build、npm start。之后也可以双击「启动.cmd」。
- Windows 打包需要在 PATH 中提供 NSIS 3 的 makensis。执行 npm run windows，单文件便携版输出到 dist/windows。
- Android 发布版需要运行 npm run android 并在 android 目录执行 .\gradlew.bat assembleRelease。使用 Android SDK Build Tools 的 zipalign 和 apksigner 对未签名的 APK 对齐、签名和验证。更新安装需沿用原签名密钥并递增 versionCode。

- 修改 app.js 或 core.mjs 后运行 npm run build。页面和样式位于 www。
- npm test 运行同步逻辑测试。node smoke.mjs 使用临时用户目录运行 Windows 界面测试。
- 安卓使用 JDK 21、Android SDK 35。配置 ANDROID_HOME 或 android/local.properties 后执行 npm run android，再进入 android 目录运行 .\gradlew.bat assembleDebug。调试包位于 app/build/outputs/apk/debug/app-debug.apk。也可用 Android Studio 打开 android 目录。
- 安卓首次调试建议使用测试目录，依次验证 Windows 上传、安卓拉取、安卓取消并同步、Windows 再次同步。
