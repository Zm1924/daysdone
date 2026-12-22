# 每日完成 DaysDone

Windows 双击「启动.cmd」。本目录已安装依赖。迁移源码到新电脑时使用 Node.js 24，执行 npm ci、node node_modules/electron/install.js、npm run build、npm start。

## 记录

- 先点日期，再新建任务。任务从所选日期起每天显示。过去的日期可补记，未来不可打卡。
- 圆圈切换完成状态。点任务名称筛选上方日历，再点一次恢复总览。下方列表始终显示选中日的所有任务。
- 总览按当天所有适用任务是否全部完成统计天数。空白表示没有任务或日期尚未到来。
- 数据保存在本设备应用的 localStorage 中。清除应用数据或卸载前请同步。首版暂不支持删除或改名。

## 手动同步

准备一个专用、已存在的 HTTPS WebDAV 目录，支持 Basic 认证、GET、PUT、强 ETag 和条件写入。两台设备使用相同目录及账号，填入应用密码，点击立即同步。每次切换设备时先在原设备同步，再在另一台同步。请先同步已有任务，避免两端独立创建同名任务。

目录下的 daysdone-v1.json 是明文任务数据，请限制目录访问权限。地址和用户名保存在本地，密码不写入应用存储。同一任务同一天的修改按设备时间取较新值，请保持两端系统时间准确。同步时发生的本地新修改请再次同步。

## 开发

- 修改 app.js 或 core.mjs 后运行 npm run build。页面和样式位于 www。
- npm test 运行同步逻辑测试。node smoke.mjs 使用临时用户目录运行 Windows 界面测试。
- 安卓使用 JDK 21、Android SDK 35。配置 ANDROID_HOME 或 android/local.properties 后执行 npm run android，再进入 android 目录运行 .\gradlew.bat assembleDebug。调试包位于 app/build/outputs/apk/debug/app-debug.apk。也可用 Android Studio 打开 android 目录。
- 安卓首次调试建议使用测试目录，依次验证 Windows 上传、安卓拉取、安卓取消并同步、Windows 再次同步。
