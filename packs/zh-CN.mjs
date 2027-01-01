// Simplified Chinese words for createPackSearch.
const words = (table) =>
  Object.fromEntries(
    table.trim().split("\n").flatMap((line) => {
      const [target, list] = line.split(": ");
      return list.split(" ").map((word) => [word, target]);
    })
  );

export default {
  schemaVersion: 1,
  locale: "zh-CN",
  fold: "尋寻銷销刪删儲储載载傳传頁页檔档試试復复複复覆复發发髮发關关閉闭開开啟启啓启連连線线網网絡络設设訊讯號号說说話话編编輯辑鎖锁電电腦脑機机書书籤签簽签標标圖图檢检視视選选單单圓圆錄录歷历曆历顯显隱隐點点擊击縮缩貼贴鏈链結结鈴铃資资歸归幫帮請请還还個个從从動动擴扩麥麦風风時时間间鐘钟鍾钟燈灯陽阳專专務务組组織织語语戶户對对報报錯错誤误確确認认過过濾滤數数據据庫库協协創创會会議议筆笔記记無无斷断離离釘钉應应層层見见讚赞贊赞裝装備备驗验證证証证權权獲获後后來来輸输導导頭头將将這这爲为為为與与別别們们嗎吗鏡镜鍵键鈕钮欄栏邊边側侧轉转換换儀仪錶表盤盘體体題题齒齿輪轮郵邮參参調调愛爱夾夹評评論论區区佈布範范繪绘產产計计劃划緩缓譯译構构測测級级進进運运執执優优潤润閱阅讀读購购車车類类項项摺折疊叠滾滚鬧闹員员賬账帳账聯联係系統统終终繼继續续規规敗败樂乐靜静頻频貝贝維维嘗尝顏颜嘆叹暫暂隨随藍蓝靈灵匯汇嚮向麽么麼么預预覽览瀏浏篩筛製制碼码沒没頂顶詢询擇择詳详異异險险團团隊队實实審审寫写畫画歡欢擾扰紙纸飛飞掃扫綁绑針针識识簡简辦办絕绝註注棄弃丟丢毀毁淺浅樣样監监舉举問问螢萤廣广聲声聽听響响條条齊齐護护衛卫鑰钥衝冲沖冲滿满雙双兩两彈弹廢废達达遞递徑径變变萬万裡里裏里準准冊册詞词處处階阶際际難难雲云順顺領领額额願愿顧顾舊旧雜杂極极漢汉決决潔洁熱热環环現现盡尽眾众穩稳種种稱称積积節节緊紧約约紅红納纳細细經经綜综綠绿總总勝胜脫脱臨临臺台檯台興兴藝艺蓋盖虛虚補补覺觉觀观觸触訂订討讨訪访該该談谈講讲謝谢讓让費费質质買买賣卖軌轨軟软較较輕轻遲迟遷迁邏逻長长門门隻只內内剛刚壓压圍围殼壳夠够學学寬宽寶宝屬属帶带張张強强當当徹彻憑凭態态慣惯慮虑掛挂損损攔拦東东樹树橋桥橫横樓楼減减溫温濟济營营狀状獨独獎奖礙碍禮礼稅税給给縱纵纜缆習习聞闻職职臉脸葉叶蘋苹雖虽親亲許许訴诉課课誰谁負负責责貴贵貨货週周遠远適适遺遗鄰邻釋释鐺铛閃闪陰阴須须駕驾迴回脅胁紋纹氣气畢毕卻却勵励華华歲岁憶忆懸悬擺摆擋挡採采滅灭濕湿漲涨漸渐燒烧爭争牆墙獻献窮穷競竞純纯練练繞绕絲丝綱纲緒绪績绩罰罚義义聖圣聰聪診诊諾诺財财賞赏賽赛趕赶躍跃輔辅辭辞違违邁迈醫医銀银錢钱鐵铁鑑鉴陸陆驅驱國国廠厂廳厅嚴严場场塊块壞坏夢梦奮奋師师幣币慶庆戰战戲戏賀贺凍冻亂乱懷怀煩烦駁驳饋馈簍篓錘锤鉛铅鋼钢幟帜攝摄倫伦馬马撥拨櫃柜溝沟攜携彙汇遊游紀纪緣缘潛潜暢畅擬拟糾纠塗涂揮挥羅罗紐纽歐欧湧涌濃浓傾倾",
  action: words(`
search: 搜索 查找 查询 寻找 查一下 找一找
arrow-left chevron-left: 返回 后退 退回
arrow-right chevron-right: 前进 前往
arrow-up: 回到顶部 返回顶部 上移
home: 回到首页 返回首页 回首页 回主页
chevron-right disclosure-caret: 向右展开
chevron-down disclosure-caret chat-expand: 展开
disclosure-caret chat-collapse: 折叠
chat-collapse list-collapse: 收起 最小化
chat-expand: 全屏 最大化
keyboard-hide: 收起键盘 隐藏键盘 关闭键盘 键盘
bold: 加粗 粗体
italic: 斜体 倾斜
list-collapse: 退出全屏
rotate-ccw: 撤销 撤回 重置
rotate-ccw history: 还原 回滚
history: 恢复版本 查看历史 回溯
refresh-cw: 重试 刷新 同步 更新 重新加载 重新连接
trash-2: 删除 永久删除 彻底删除 清空
minus-circle x: 移除
file-x-2: 移除文件 取消上传
minus-circle: 屏蔽 禁止 拉黑 禁止访问 不允许 不要打扰 拒收 屏蔽消息
circle-x trash-2: 清除
circle-x: 拒绝 驳回 不通过 未通过 验证失败 校验失败 操作失败 出错了 无效
save: 保存
mac-app-download: 下载 安装
share mac-app-download: 导出
upload-cloud: 上传 部署 备份
archive: 归档 封存
paper-plane paper-plane-filled: 发送 发出
paper-plane share: 发布
paper-plane corner-down-left check: 提交
share: 分享 转发
share shared-space: 共享
corner-up-left: 回复 回应
corner-down-left: 回车 换行
circle-stop stop: 停止
stop circle-stop: 停止播放 停止录音
circle-stop: 终止 结束 停下来
pause: 暂停
redo: 重做 反撤销
play play-circle: 播放
play-circle play: 播放视频 观看 看视频
play: 运行 启动
play project-command: 执行
bell clock: 提醒
bell: 通知 订阅
triangle-alert circle-alert: 警告
circle-alert circle-x: 报错 出错
shield-alert download-shield: 安全警告 安全警报 不安全 存在漏洞 危险警告
shield-alert triangle-alert: 有风险
download-shield: 下载警告 下载安全警告 验证下载 安全扫描
x: 关闭 退出 忽略 关上
check circle-check: 确认
check: 同意
circle-check: 通过
circle-check task-inline-check check: 完成
task-inline-check: 完成任务
check task-selection-check: 勾选
shield-check circle-check: 验证
shield-check: 认证
clipboard-check: 审核 复制成功 已复制
pencil square-pen: 编辑
pencil: 修改 重命名
square-pen: 撰写 新建笔记 写文章
file-pen: 编辑文件 编辑文档 签署
pen-tool: 绘制
copy: 复制
copy git-fork: 克隆
link-2 source-link: 复制链接
source-link: 引用来源
move: 移动
grip move: 拖动 拖拽
hand: 举手
pin: 固定 置顶
pin-off: 取消固定 取消置顶 不再固定 不再置顶 解除固定 解除置顶
pin-filled: 已固定 已置顶
star bookmark heart: 收藏
star-filled bookmark: 已收藏
star-filled: 取消收藏 取消星标
thumbs-up heart: 点赞
heart thumbs-up: 喜欢
thumbs-down: 点踩 不喜欢 不赞同 反对
star: 评分
flag: 举报 标记
lock: 锁定 加密
sign-in-door: 登录
sign-in-door invite-person: 注册
power: 退出登录 关机 重启
unplug: 断开 解绑 断开连接 拔掉插头
wifi-off: 断开网络 断网 无法联网 连不上网 断网了
link-2: 连接
eye: 预览 显示密码 查看密码
sliders-horizontal: 筛选 过滤
chevrons-up-down grip: 排序
invite-person: 邀请 添加好友 关注
at-sign: 提及 艾特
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
globe: 翻译 切换语言
phone: 打电话
wand-2 sparkles: 优化
wand-2: 自动修复
sparkles wand-2: 润色
hammer: 修复 构建
bug: 调试
sparkles: 生成
brain-circuit: 思考 推理
flask-conical: 测试
source-experiment: 对照实验
git-pull-request: 合并
git-branch: 切换分支
git-fork: 复刻
columns-2 file-code-2 source-diff: 对比
source-diff: 对比差异
columns-2: 分屏
loader-circle: 加载 等待 正在加载
minus: 减少
compass: 探索 发现
compass route map: 导航
route: 规划路线
book-open: 阅读 学习
presentation: 演示
shared-space users: 协作
panel-left-open: 收起侧边栏 关闭侧边栏 隐藏侧边栏
panel-right-open: 收起右侧栏 关闭右侧栏
system-appearance: 跟随系统
mail: 发邮件
message-circle: 发消息
code-2: 编程
music-2: 听歌
palette: 配色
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
sliders: 调整 调节
compass eye: 浏览
invite-person plus: 加入
`),
  object: words(`
arrow-left chevron-left: 上一页 上一个 向左
arrow-right chevron-right: 下一页 下一个 向右
arrow-right download-chevron: 下一步
arrow-up: 向上 顶部
chevron-down: 向下 下拉
paperclip: 附件
file file-text: 文件
file-text source-app-doc: 文档
source-app-doc: 源文档
file-text: 报告 笔记 文章 日志
file-pen: 草稿
source-app-artifact: 产物
file-code-2 source-diff: 代码文件
file-code-2 code-2: 脚本
source-diff: 差异
code-2: 代码 源码
folder folder-open: 文件夹
folder: 目录
folder workspace-folder shared-space: 工作区
workspace-folder: 工作空间
trash-2: 垃圾桶 回收站 废纸篓
message-circle: 消息 聊天 评论 反馈
mail: 邮件 邮箱 信封
link-2 source-link: 链接 来源
content-quote: 引用
rows-3 list-checks: 列表
list-checks: 清单 待办
list-checks task-inline-check: 任务
ellipsis: 省略号 更多
menu: 菜单
home: 首页 主页 房子
history: 历史 记录 最近
history git-branch: 版本
clock: 时间 闹钟 倒计时
calendar: 日历 日期 日程
contact-round: 用户 头像 账号 联系人 个人资料
users: 团队 成员 通讯录
shared-space: 共享空间
bot assistant-monogram-cc assistant-monogram-g assistant-monogram-m: 助手
bot: 机器人
circle-help: 客服 帮助 常见问题
image: 图片 照片 相册
aperture: 相机 光圈
clapperboard play-circle: 视频
clapperboard: 电影
play-circle: 播放器
music-2: 音乐 音频 音符
microphone: 麦克风 语音
waveform: 波形 声波 音频波形 音浪
phone: 电话 通话
smartphone: 手机
system-appearance: 电脑 屏幕
map: 地图
map-pin: 位置 地址
route: 路线
globe: 语言 网页 网络 地球
wifi-off: 离线 无网络 离线状态 没信号
compass: 指南针
info: 信息 详情 说明
circle-x circle-alert: 错误
circle-x: 失败
triangle-alert circle-alert: 异常 风险 危险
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
source-wiki: 百科
book-open: 教程 手册
presentation: 幻灯片
qr-code: 二维码
git-branch: 分支
git-pull-request: 合并请求
bug: 缺陷
brain-circuit: 模型
sparkles: 智能
wand-2: 魔法棒
flask-conical source-experiment: 实验
flask-conical: 烧瓶
bar-chart-3 source-visualization: 图表 统计 数据 分析
bar-chart-3: 柱状图
source-visualization: 可视化
table-2: 表格
gauge source-dashboard: 仪表盘
source-dashboard: 看板
gauge: 性能 速度 监控
overview-grid icon-keyline: 网格
moon: 深色模式 夜间模式 月亮 深色
minus-circle moon: 勿扰
sun: 浅色模式 日间模式 太阳 亮度 浅色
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
pen-tool: 钢笔
square: 方框 复选框 未选中 没选中 未勾选 没勾选 取消勾选 未完成
task-selection-check: 已选中
circle-dot: 单选
bookmark: 书签 稍后阅读
flag: 旗帜
target: 目标
lightbulb: 灵感 建议 灯泡
lightbulb info: 提示
smile: 表情
heart: 爱心
bell: 铃铛
search: 放大镜
paper-plane: 纸飞机
pin: 图钉
hand: 手掌
clipboard-check: 剪贴板
external-link: 外部链接
`),
  choice: words(`
arrow-left rotate-ccw: 上一步
circle-stop rotate-ccw x: 取消
mac-app-download upload-cloud: 导入
chat-expand plus: 放大
chat-collapse minus: 缩小
`),
  missing: words(`
: 打印 静音 音量 蓝牙 电池 耳机 购物车 支付
copy: 剪切
clipboard-check copy: 粘贴
lock: 解锁
eye: 隐藏
bell: 关闭通知 取消订阅
phone: 挂断
`),
  root: words(`
arrow-left chevron-left: 左
arrow-right chevron-right: 右
arrow-up: 上
chevron-down: 下
search: 搜 查 找 寻
trash-2: 删
trash-2 minus-circle: 除
move minus-circle: 移
rotate-ccw: 撤
arrow-left rotate-ccw: 退
arrow-left: 返
arrow-left corner-up-left rotate-ccw: 回
save archive: 存
pencil: 改
square-pen pencil: 写
pencil file-pen: 编
paper-plane: 发
upload-cloud paper-plane: 传
chat-expand chevron-down: 展
disclosure-caret chat-collapse: 折
x power: 关
circle-stop: 停
play play-circle: 播
lock: 锁
pin: 钉
flag star bookmark: 标
star: 星
bookmark star: 藏
refresh-cw: 刷
copy rotate-ccw: 复
`),
  alias: words(`
搜索: 检索 搜寻 搜素 搜所 检素 搜一下
查找: 查照
后退: 回退
返回: 回到 返会 反回
撤销: 撤消 车销 反悔
还原: 恢复 复原
重试: 再试一次 重事 重是
刷新: 重新整理 刷心
删除: 删掉 删处 山除 确认删除
移除: 去掉 移出
保存: 储存 存储 存盘 保寸 保村
下载: 下栽 下再
上传: 上穿
导出: 汇出 导处
导入: 汇入 导如
归档: 归当
发送: 传送 发给 发松
分享: 分向 分想
回复: 回附 回信
停止: 停只
提醒: 提心 题醒 提行
通知: 通之
警告: 警示 敬告 警高
关闭: 关掉 关必
确认: 确定
勾选: 打勾
编辑: 编缉
重命名: 改名
复制: 拷贝 复至
固定: 钉选
置顶: 置定
取消固定: 取消钉选
收藏: 收臧
锁定: 锁顶
登录: 登入 登陆 登路
退出登录: 登出 注销
预览: 预栏
筛选: 筛炫
过滤: 过虑
折叠: 折迭
展开: 展楷
扫码: 扫一扫
拍照: 摄影
标记: 标计
统计: 统记
帮助: 帮住
取消: 取销 cancel
文件: 档案
附件: 附键 付件
文件夹: 资料夹
消息: 讯息
评论: 评伦
邮件: 电子邮件
链接: 连结 超链接 链节
网络: 网路
无网络: 没有网络 没网
菜单: 选单
用户: 使用者
账号: 账户 帐号
视频: 影片 视屏
屏幕: 萤幕
日历: 行事历
历史: 历时
信息: 资讯
设置: 设定 设至
密码: 密马
代码: 程式码
项目: 专案
模板: 范本 模版
书签: 书千
侧边栏: 侧栏
深色模式: 暗黑模式
勿扰: 免打扰
静音: 取消静音 mute
打印: 列印 print
剪切: 剪下
粘贴: 贴上
解锁: unlock
隐藏: 不显示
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
  skip: "请 请问 帮我 帮忙 麻烦 一下 一点 这个 那个 某个 图标 按钮 的 地 得 了 着 过 掉 完 去 好 住 把 将 到 从 朝 往 向 让 被 我 我们 我的 想 需要 希望 并 和 与 及 也 都 再 先 就 才 在 给 对 用 吧 吗 呢 啊 呀 啦 哦 嘛 可以 能否 能不能 如何 怎么 怎样 什么 在哪 哪里 一个 一条 一份 一篇 一张 所有 全部 当前 刚才 刚刚 以前 之前 这里 这边 那里 里面 当中 上面 下面 旁边 时候 内容 东西 出来 进去 下去 上去 回去 回来 起来 下来 点击 进行 尝试 立即 自动 一键 重新 选项 中心 大小 功能 界面 窗口 是否 不同 有没有 是不是 可不可以 不小心 不知道 不清楚 不好意思 别人 别的 其他 个 类别 识别 级别 新 栏 框 键 端 页 icon icons button".split(" "),
  negate: "没有 不 不要 不是 不想 不想要 不用 不需要 不能 不会 而不是 并非 也不是 无需 不必 没必要 勿 请勿 切勿 别 别再 千万别 不再".split(" "),
  resume: "是 而是 不过 想要 改为 换成 改用 转而 不如 只 只要 只是 但 但是 要 直接 应该".split(" "),
  either: "还是 或者 或是 或 / 、".split(" "),
};
