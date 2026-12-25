// Simplified Chinese words for createPackSearch. Traditional characters are folded, and words that differ by region are aliases.
// Each line of a table has the icons or the term first, best first, and then the words for them.
const words = (table) =>
  Object.fromEntries(
    table.trim().split("\n").flatMap((line) => {
      const [target, list] = line.trim().split(":");
      return list.trim().split(" ").map((word) => [word, target]);
    })
  );

export default {
  schemaVersion: 1,
  locale: "zh-CN",
  fold: "尋寻銷销刪删儲储載载傳传頁页檔档試试復复複复覆复發发髮发關关閉闭開开啟启啓启連连線线網网絡络設设訊讯號号說说話话編编輯辑鎖锁電电腦脑機机書书籤签簽签標标圖图檢检視视選选單单圓圆錄录歷历曆历顯显隱隐點点擊击縮缩貼贴鏈链結结鈴铃資资歸归幫帮請请還还個个從从動动擴扩麥麦風风時时間间鐘钟鍾钟燈灯陽阳專专務务組组織织語语戶户對对報报錯错誤误確确認认過过濾滤數数據据庫库協协創创會会議议筆笔記记無无斷断離离釘钉應应層层見见讚赞裝装備备驗验證证權权後后來来輸输導导頭头將将這这爲为為为與与別别們们嗎吗鏡镜鍵键鈕钮欄栏邊边側侧轉转換换儀仪錶表盤盘體体題题齒齿輪轮郵邮參参調调愛爱夾夹評评論论區区佈布碟盘範范繪绘產产計计劃划緩缓譯译構构測测級级進进運运執执優优潤润閱阅讀读購购車车類类項项摺折疊叠滾滚鬧闹員员賬账帳账聯联係系統统終终繼继續续規规敗败樂乐靜静頻频貝贝維维嘗尝顏颜嘆叹暫暂隨随藍蓝靈灵匯汇嚮向麽么",
  action: words(`
search: 搜索 查找 查询
arrow-left chevron-left: 返回 后退
arrow-right chevron-right: 前进
arrow-up: 回到顶部 返回顶部
home: 回到首页 返回首页
chevron-right disclosure-caret: 向右展开
chevron-down disclosure-caret chat-expand: 展开
disclosure-caret chat-collapse: 折叠
chat-collapse list-collapse: 收起 最小化
chat-expand: 全屏 最大化
list-collapse: 退出全屏
rotate-ccw: 撤销 撤回 重置
rotate-ccw history: 还原 回滚
history: 恢复版本 查看历史
refresh-cw: 重试 刷新 同步 更新 重新连接
trash-2: 删除 永久删除 清空
minus-circle x: 移除
file-x-2: 移除文件 取消上传
minus-circle: 屏蔽 禁止
circle-x trash-2: 清除
circle-x: 拒绝
save: 保存
mac-app-download: 下载 安装
share mac-app-download: 导出
upload-cloud: 上传 部署 备份
archive: 归档
paper-plane paper-plane-filled: 发送
paper-plane share: 发布
paper-plane corner-down-left check: 提交
share: 分享 转发
share shared-space: 共享
corner-up-left: 回复
corner-down-left: 回车 换行
circle-stop square: 停止
circle-stop: 终止 结束
play play-circle: 播放
play-circle play: 播放视频 观看
play: 运行 启动
play project-command: 执行
bell clock: 提醒
bell: 通知 订阅
triangle-alert circle-alert: 警告
circle-alert circle-x: 报错
shield-alert download-shield: 安全警告
download-shield: 下载警告
x: 关闭 退出
check circle-check: 确认
check: 同意
circle-check: 通过
circle-check task-inline-check check: 完成
check task-selection-check: 勾选
shield-check circle-check: 验证
shield-check: 认证
clipboard-check: 审核 复制成功 已复制
pencil square-pen: 编辑
pencil: 修改 重命名
square-pen: 撰写 新建笔记
file-pen: 编辑文件 编辑文档 签署
pen-tool: 绘制
copy: 复制
copy git-fork: 克隆
link-2 source-link: 复制链接
move: 移动
grip move: 拖动 拖拽
hand: 举手
pin: 固定 置顶
pin-off: 取消固定 取消置顶
pin-filled: 已固定 已置顶
star bookmark heart: 收藏
star-filled bookmark: 已收藏
star-filled: 取消收藏
thumbs-up heart: 点赞
heart thumbs-up: 喜欢
thumbs-down: 点踩 不喜欢
star: 评分
flag: 举报 标记
lock: 锁定 加密
sign-in-door: 登录
sign-in-door invite-person: 注册
power: 退出登录 关机 重启
unplug: 断开 解绑 断开连接
wifi-off: 断开网络 断网
link-2: 连接
eye: 预览 显示密码
sliders-horizontal: 筛选 过滤
chevrons-up-down grip: 排序
invite-person: 邀请 添加好友 添加成员 关注
at-sign: 提及
external-link arrow-up-right: 跳转
arrow-up-right external-link: 打开链接
external-link: 打开新窗口 新标签页打开
folder-plus: 新建文件夹
folder-open: 打开文件夹 选择文件夹
smile-plus: 添加表情
microphone: 录音 语音输入
circle-dot microphone: 录制
aperture: 拍照 截图
qr-code: 扫码
map-pin target: 定位
globe: 翻译
phone: 打电话
wand-2 sparkles: 优化
wand-2: 自动修复
sparkles wand-2: 润色
hammer: 修复 构建
bug: 调试
sparkles: 生成
brain-circuit: 思考
flask-conical: 测试
git-pull-request: 合并
columns-2 file-code-2 source-diff: 对比
columns-2: 分屏
loader-circle: 加载 等待
minus: 减少
compass: 探索
compass route map: 导航
route: 规划路线
book-open: 阅读
presentation: 演示
shared-space users: 协作
panel-left-open: 收起侧边栏 关闭侧边栏 隐藏侧边栏
panel-right-open: 收起右侧栏 关闭右侧栏
system-appearance: 跟随系统
`),
  light: words(`
plus square-plus: 添加 新增
plus: 增加 插入
square-plus plus: 新建 创建
eye: 查看 显示
external-link folder-open: 打开
power: 开启
play: 开始
arrow-right play: 继续
chevrons-up-down task-selection-check: 选择
chevrons-up-down: 切换
sign-in-door chevron-right: 进入
settings: 管理
sliders: 调整
compass eye: 浏览
invite-person plus: 加入
`),
  object: words(`
arrow-left chevron-left: 上一页 向左
arrow-right chevron-right: 下一页 向右
arrow-right download-chevron: 下一步
arrow-up: 向上 顶部
chevron-down: 向下
paperclip: 附件
file file-text: 文件
file-text source-app-doc: 文档
file-text: 报告 笔记
file-pen: 草稿
source-app-artifact: 产物
file-code-2 source-diff: 代码文件
file-code-2 code-2: 脚本
code-2: 代码
folder folder-open: 文件夹
folder: 目录
folder workspace-folder shared-space: 工作区
trash-2: 垃圾桶 回收站
message-circle: 消息 聊天 评论
mail: 邮件 邮箱
link-2 source-link: 链接 来源
content-quote: 引用
rows-3 list-checks: 列表
list-checks: 清单 待办
list-checks task-inline-check: 任务
ellipsis: 省略号 更多
menu: 菜单
home: 首页 房子
history: 历史 记录 最近
history git-branch: 版本
clock: 时间 闹钟 倒计时
calendar: 日历 日期 日程
contact-round: 用户 头像 账号 联系人 个人资料
users: 团队 成员
shared-space: 共享空间
bot assistant-monogram-cc assistant-monogram-g assistant-monogram-m: 助手
bot: 机器人
circle-help: 客服 帮助 常见问题
image: 图片 照片
aperture: 相机
clapperboard play-circle: 视频
play-circle: 播放器
music-2: 音乐 音频
microphone: 麦克风 语音
phone: 电话
smartphone: 手机
system-appearance: 电脑 屏幕
map: 地图
map-pin: 位置 地址
route: 路线
globe: 语言 网页 网络
wifi-off: 离线 无网络
compass: 指南针
info: 信息 详情 说明
circle-x circle-alert: 错误
circle-x: 失败
triangle-alert circle-alert: 异常 风险
circle-check: 成功
circle-alert triangle-alert: 感叹号
loader-circle: 加载中 进度
shield-alert bug: 漏洞
shield-check: 安全 盾牌
shield-check lock: 隐私
lock shield-check: 权限
lock: 密码 只读
settings: 设置 齿轮 配置
sliders sliders-horizontal: 参数 滑块
sliders: 控制
hammer: 工具 锤子
power: 电源 开关
project-command: 命令 快捷键
blocks: 插件 扩展
building-2: 公司 组织
briefcase: 工作
briefcase folder: 项目
source-wiki book-open: 知识库
book-open: 教程
presentation: 幻灯片
qr-code: 二维码
git-branch: 分支
bug: 缺陷
brain-circuit: 模型
sparkles: 智能
wand-2: 魔法棒
flask-conical source-experiment: 实验
bar-chart-3 source-visualization: 图表 统计 数据 分析
table-2: 表格
gauge source-dashboard: 仪表盘
source-dashboard: 看板
gauge: 性能 速度 监控
overview-grid icon-keyline: 网格
moon: 深色模式 夜间模式 月亮
minus-circle moon: 勿扰
sun: 浅色模式 日间模式 太阳 亮度
theme-contrast palette: 主题 外观
theme-contrast: 对比度
palette: 颜色 调色板
type-scale: 字体 排版
type-scale ui-text-scale: 字号
ui-text-scale: 界面文字 字幕
layers-3 layers: 图层
layers: 重叠
layout-template columns-2: 布局
layout-template: 模板
columns-2: 分栏
panel-left panel-right: 侧边栏
panel-left: 左侧栏
panel-right: 右侧栏
panel-top-open: 顶栏
spacing-gap: 间距
corner-radius: 圆角
easing-curve: 缓动
icon-keyline: 参考线
viewport-resize: 视口
pencil: 铅笔
square: 方框 复选框 未选中
task-selection-check: 已选中
circle-dot: 单选
bookmark: 书签 稍后阅读
target: 目标
lightbulb: 灵感 建议 灯泡
lightbulb info: 提示
smile: 表情
heart: 爱心
bell: 铃铛
search: 放大镜
paper-plane: 纸飞机
pin: 图钉
`),
  choice: words(`
arrow-left rotate-ccw: 上一步
circle-stop rotate-ccw x: 取消
mac-app-download upload-cloud: 导入
chat-expand plus: 放大
chat-collapse minus: 缩小
`),
  missing: words(`
circle-stop play: 暂停
rotate-ccw: 重做
: 打印 静音 音量 蓝牙 电池 耳机 购物车 支付
copy: 剪切
clipboard-check copy: 粘贴
lock: 解锁
eye: 隐藏
bell: 关闭通知 取消订阅
phone: 挂断
`),
  alias: words(`
搜索: 检索 搜寻 搜素
后退: 回退
返回: 回到 返会
撤销: 撤消
还原: 恢复
重试: 再试一次 重事
刷新: 重新整理
删除: 删掉 删处 确认删除
移除: 去掉
保存: 储存 存盘 保寸
下载: 下栽
导出: 汇出
导入: 汇入
发送: 传送 发给 发松
分享: 分向
停止: 停只
提醒: 提心
警告: 警示 敬告
关闭: 关掉
确认: 确定
重命名: 改名
复制: 拷贝
固定: 钉选
登录: 登入
退出登录: 登出 注销
文件: 档案
附件: 附键
文件夹: 资料夹
消息: 讯息
链接: 连结
网络: 网路
菜单: 选单
用户: 使用者
账号: 账户
视频: 影片
屏幕: 萤幕
设置: 设定
代码: 程式码
项目: 专案
模板: 范本
日历: 行事历
信息: 资讯
深色模式: 暗黑模式
勿扰: 免打扰
侧边栏: 侧栏
静音: 取消静音 mute
打印: 列印 print
剪切: 剪下
粘贴: 贴上
重做: redo
暂停: pause
解锁: unlock
取消: cancel
无网络: 没有网络 没网
`),
  abbreviation: words(`
delete: del rm
download: dl
upload: ul
settings: cfg conf pref
notification: notif
previous: prev
history: hist
message: msg
error: err
folder: dir
image: img
video: vid
document: doc
account: acct
password: pwd
favorite: fav
command: cmd
copy: cp
move: mv
`),
  skip: "请 帮我 一下 这个 那个 图标 按钮 的 了 把 将 到 从 我 我们 我的 想 并 和 与 及 在 给 对 用 吧 吗 呢 啊 可以 如何 怎么 一个 所有 全部 当前 点击 进行 尝试 立即 自动 一键 重新 选项 中心 大小 功能 界面 窗口 是否 不同 类别 识别 级别 新 栏 框 键 端 页 icon icons button".split(" "),
  negate: "没有 不 不要 不是 不想 不想要 不用 不需要 不能 不会 而不是 并非 无需 勿 请勿 切勿 别 别再".split(" "),
  resume: "是 而是 改为 换成 只 只要 只是 但 但是 要 直接 应该".split(" "),
  either: "还是 或者 或是 或 / 、".split(" "),
};
